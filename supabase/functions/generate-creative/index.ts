import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getLayoutTemplate } from '../_shared/layout-templates.ts';
import { generateWithFlux, uploadImageToSupabaseStorage, generateStorageFilename } from '../_shared/flux-image-utils.ts';
import { buildBrandStyleDescription } from '../_shared/brand-style-utils.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing authorization header');

    // Create client for auth verification
    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Create client with service role for database operations
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const body = await req.json();
    const { 
      workspaceId, 
      headline, 
      subheadline, 
      bodyCopy, 
      ctaText, 
      postType = 'default', 
      aspectRatio = '4:5' 
    } = body;

    if (!workspaceId) throw new Error('workspaceId is required');
    if (!headline) throw new Error('headline is required');

    console.log('[generate-creative] Starting creative generation:', {
      workspaceId,
      postType,
      aspectRatio
    });

    // 1. Get brand settings
    const { data: brandSettings, error: brandError } = await supabase
      .from('brand_settings')
      .select('*')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (brandError) {
      console.error('[generate-creative] Error fetching brand settings:', brandError);
      throw new Error('Failed to fetch brand settings');
    }

    console.log('[generate-creative] Brand settings loaded');

    // 2. Generate layout template
    const layout = getLayoutTemplate(postType, aspectRatio, brandSettings);
    console.log('[generate-creative] Layout generated:', layout.layout_type);

    // 3. Use solid color background for now (skip Flux generation for speed)
    // TODO: Add optional background generation later
    console.log('[generate-creative] Using solid color background for speed');
    
    // Create a simple gradient background using brand colors
    const primaryColor = brandSettings?.primary_colour || '#4F46E5';
    const secondaryColor = brandSettings?.secondary_colour || '#7C3AED';
    
    // For now, use a placeholder or null - the editor will handle solid color backgrounds
    const permanentBgUrl = null;

    console.log('[generate-creative] Background ready');

    // 4. Save to database
    const { data: creative, error: insertError } = await supabase
      .from('generated_creatives')
      .insert({
        workspace_id: workspaceId,
        headline: headline || '',
        subheadline: subheadline || '',
        body_copy: bodyCopy || '',
        cta_text: ctaText || '',
        layout_json: layout,
        background_image_url: permanentBgUrl,
        post_type: postType,
        aspect_ratio: aspectRatio
      })
      .select()
      .single();

    if (insertError) {
      console.error('[generate-creative] Database insert error:', insertError);
      throw new Error(`Failed to save creative: ${insertError.message}`);
    }

    console.log('[generate-creative] ✅ Creative created successfully:', creative.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        creative 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[generate-creative] Error:', error);
    
    let errorMessage = 'Unexpected error';
    
    if (error instanceof Error) {
      errorMessage = error.message;
    } else if (typeof error === 'object' && error !== null) {
      errorMessage = JSON.stringify(error);
    } else if (typeof error === 'string') {
      errorMessage = error;
    }
    
    console.error('[generate-creative] Error message:', errorMessage);
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

