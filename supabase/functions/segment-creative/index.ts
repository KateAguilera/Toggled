import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { intelligentSegmentation } from '../_shared/segmentation-utils.ts';
import { validateExternalUrl, validateUUID } from '../_shared/auth-utils.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

const corsHeaders = getCorsHeaders();

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify user
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { workspaceId, imageUrl, originalPrompt, strategy = 'simple' } = await req.json();

    // Validate imageUrl against SSRF
    if (imageUrl) {
      try {
        validateExternalUrl(imageUrl);
      } catch (e) {
        return new Response(
          JSON.stringify({ error: 'Invalid image URL: URLs pointing to internal networks are not allowed' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Verify user owns this workspace
    if (workspaceId) {
      const { data: wsCheck, error: wsCheckError } = await supabase
        .from('workspaces')
        .select('id, owner_id')
        .eq('id', workspaceId)
        .single();

      if (wsCheckError || !wsCheck || wsCheck.owner_id !== user.id) {
        return new Response(
          JSON.stringify({ error: 'Workspace not found or access denied' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (!workspaceId || !imageUrl) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: workspaceId, imageUrl' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    validateUUID(workspaceId, 'workspaceId');

    console.log('[segment-creative] Starting segmentation...');
    console.log('[segment-creative] Workspace:', workspaceId);
    console.log('[segment-creative] Image:', imageUrl);
    console.log('[segment-creative] Strategy:', strategy);

    // Get API keys from environment
    const removeBgApiKey = Deno.env.get('REMOVE_BG_API_KEY');
    const replicateToken = Deno.env.get('REPLICATE_API_TOKEN');

    if (!removeBgApiKey) {
      console.warn('[segment-creative] REMOVE_BG_API_KEY not set, segmentation will be limited');
    }

    if (!replicateToken) {
      throw new Error('REPLICATE_API_TOKEN not set');
    }

    // Determine canvas dimensions from image URL or use defaults
    const canvasWidth = 1080;
    const canvasHeight = 1080;

    // Create initial record
    const { data: creative, error: createError } = await supabase
      .from('segmented_creatives')
      .insert({
        workspace_id: workspaceId,
        original_image_url: imageUrl,
        original_prompt: originalPrompt || null,
        segmentation_status: 'processing',
        layers: [],
        canvas_width: canvasWidth,
        canvas_height: canvasHeight
      })
      .select()
      .single();

    if (createError) {
      console.error('[segment-creative] Create error:', createError);
      throw createError;
    }

    console.log('[segment-creative] Creative record created:', creative.id);

    // Perform segmentation
    let layers;
    let segmentationError = null;

    try {
      if (!removeBgApiKey) {
        // Fallback: use original image as single layer
        console.log('[segment-creative] No Remove.bg key, using fallback single layer');
        layers = [{
          id: 'original',
          type: 'background',
          url: imageUrl,
          bbox: { x: 0, y: 0, width: canvasWidth, height: canvasHeight },
          zIndex: 0,
          metadata: { label: 'Original Image', confidence: 1.0 }
        }];
      } else {
        layers = await intelligentSegmentation(imageUrl, {
          removeBgApiKey,
          replicateToken,
          supabaseClient: supabase,
          workspaceId,
          strategy
        });
      }
    } catch (segError) {
      console.error('[segment-creative] Segmentation error:', segError);
      segmentationError = segError.message;
      
      // Fallback to single layer on error
      layers = [{
        id: 'original',
        type: 'background',
        url: imageUrl,
        bbox: { x: 0, y: 0, width: canvasWidth, height: canvasHeight },
        zIndex: 0,
        metadata: { label: 'Original Image', confidence: 1.0 }
      }];
    }

    // Update with results
    const { error: updateError } = await supabase
      .from('segmented_creatives')
      .update({
        layers,
        segmentation_status: segmentationError ? 'failed' : 'completed',
        segmentation_error: segmentationError
      })
      .eq('id', creative.id);

    if (updateError) {
      console.error('[segment-creative] Update error:', updateError);
      throw updateError;
    }

    console.log('[segment-creative] ✅ Segmentation complete');
    console.log('[segment-creative] Layers:', layers.length);

    return new Response(
      JSON.stringify({
        success: true,
        creativeId: creative.id,
        layerCount: layers.length,
        status: segmentationError ? 'failed' : 'completed',
        error: segmentationError
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('[segment-creative] Error:', error);

    // SECURITY: Only expose safe, expected error messages to the client
    const safeMessages = [
      'Missing Supabase environment variables',
      'REPLICATE_API_TOKEN not set',
      'Missing required fields: workspaceId, imageUrl',
      'Invalid workspaceId format',
      'Workspace not found or access denied',
      'Invalid image URL: URLs pointing to internal networks are not allowed',
    ];
    const rawMessage = error instanceof Error ? error.message : '';
    const errorMessage = safeMessages.includes(rawMessage) ? rawMessage : 'An error occurred. Please try again.';

    return new Response(
      JSON.stringify({
        error: errorMessage,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});




