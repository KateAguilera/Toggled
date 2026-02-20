import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { validateUUID } from '../_shared/auth-utils.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

const corsHeaders = getCorsHeaders();

// Platform size configurations
const PLATFORM_SIZES = {
  instagram: {
    square: { width: 1080, height: 1080 },
    portrait: { width: 1080, height: 1350 },
    story: { width: 1080, height: 1920 }
  },
  facebook: {
    square: { width: 1080, height: 1080 },
    link: { width: 1200, height: 630 }
  },
  linkedin: {
    standard: { width: 1200, height: 627 }
  }
};

// Scale template to new dimensions
function scaleTemplate(template: any, targetWidth: number, targetHeight: number) {
  const scaleX = targetWidth / template.canvasWidth;
  const scaleY = targetHeight / template.canvasHeight;
  
  return {
    ...template,
    canvasWidth: targetWidth,
    canvasHeight: targetHeight,
    layers: template.layers.map((layer: any) => {
      // Scale position and size
      const scaledLayer = {
        ...layer,
        x: Math.round(layer.x * scaleX),
        y: Math.round(layer.y * scaleY),
        width: Math.round(layer.width * scaleX),
        height: Math.round(layer.height * scaleY),
      };
      
      // Scale font size for text layers
      if (layer.type === 'text' && layer.fontSize) {
        scaledLayer.fontSize = Math.round(layer.fontSize * Math.min(scaleX, scaleY));
      }
      
      return scaledLayer;
    })
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    // Create client for auth verification
    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Create client with service role for database operations
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const body = await req.json();
    const { creativeId, platform, variantType } = body;

    if (!creativeId || !platform || !variantType) {
      throw new Error('Missing required parameters: creativeId, platform, variantType');
    }

    validateUUID(creativeId, 'creativeId');

    // Validate platform and variant
    if (!PLATFORM_SIZES[platform as keyof typeof PLATFORM_SIZES]) {
      throw new Error('Invalid platform');
    }
    
    const platformSizes = PLATFORM_SIZES[platform as keyof typeof PLATFORM_SIZES];
    if (!platformSizes[variantType as keyof typeof platformSizes]) {
      throw new Error('Invalid variant type');
    }

    const targetSize = platformSizes[variantType as keyof typeof platformSizes];

    // Fetch creative data
    const { data: creative, error: creativeError } = await supabase
      .from('creatives')
      .select('*')
      .eq('id', creativeId)
      .single();

    if (creativeError) {
      console.error('Creative fetch error:', creativeError);
      throw new Error('Creative not found');
    }
    if (!creative) throw new Error('Creative not found');

    // Fetch campaign to get workspace_id for ownership verification
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .select('workspace_id')
      .eq('id', creative.campaign_id)
      .single();

    if (campaignError || !campaign) {
      throw new Error('Campaign not found');
    }

    // Verify user owns the workspace
    const { data: workspace, error: wsError } = await supabase
      .from('workspaces')
      .select('id, owner_id')
      .eq('id', campaign.workspace_id)
      .single();

    if (wsError || !workspace || workspace.owner_id !== user.id) {
      throw new Error('Access denied: you do not own this workspace');
    }

    // Note: In a real implementation, we would:
    // 1. Fetch the template definition from the templates config
    // 2. Scale the template to target dimensions
    // 3. Render the creative using a headless browser or image generation library
    // 4. Upload the generated image to Supabase Storage
    //
    // For now, we'll create a placeholder that stores the metadata
    // The actual image rendering would require additional setup (e.g., Puppeteer, canvas)

    console.log('Resizing creative:', {
      creativeId,
      platform,
      variantType,
      targetSize,
      originalSize: `${creative.aspect_ratio}`
    });

    // Generate storage path
    const fileName = `${creativeId}/${platform}_${variantType}.png`;
    const storagePath = `creatives/${fileName}`;
    
    // For now, we'll use a placeholder URL
    // In production, you would:
    // 1. Render the creative at the new dimensions
    // 2. Upload to Supabase Storage
    // 3. Get the public URL
    const imageUrl = `https://via.placeholder.com/${targetSize.width}x${targetSize.height}.png?text=${platform}+${variantType}`;

    // Store variant in database
    const { data: variant, error: variantError } = await supabase
      .from('creative_platform_variants')
      .upsert({
        creative_id: creativeId,
        platform,
        variant_type: variantType,
        width: targetSize.width,
        height: targetSize.height,
        image_url: imageUrl,
      }, {
        onConflict: 'creative_id,platform,variant_type'
      })
      .select()
      .single();

    if (variantError) {
      console.error('Variant insert error:', variantError);
      throw new Error('Failed to save variant');
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        variant,
        message: 'Creative variant created successfully'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('resize-creative error:', error);

    // Only expose safe, expected error messages to the client
    const safeMessages = [
      'Missing authorization header',
      'Not authenticated',
      'Missing required parameters: creativeId, platform, variantType',
      'Invalid creativeId format',
      'Creative not found',
      'Campaign not found',
      'Access denied: you do not own this workspace',
      'Failed to save variant',
      'Invalid platform',
      'Invalid variant type',
    ];
    const rawMessage = error instanceof Error ? error.message : '';
    const isSafe = safeMessages.includes(rawMessage);
    const errorMessage = isSafe ? rawMessage : 'An error occurred. Please try again.';

    console.error('resize-creative error message:', rawMessage);

    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});



