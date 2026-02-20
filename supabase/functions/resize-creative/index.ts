import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
    return new Response(null, { headers: corsHeaders });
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

    // Validate platform and variant
    if (!PLATFORM_SIZES[platform as keyof typeof PLATFORM_SIZES]) {
      throw new Error(`Invalid platform: ${platform}`);
    }
    
    const platformSizes = PLATFORM_SIZES[platform as keyof typeof PLATFORM_SIZES];
    if (!platformSizes[variantType as keyof typeof platformSizes]) {
      throw new Error(`Invalid variant type: ${variantType} for platform: ${platform}`);
    }

    const targetSize = platformSizes[variantType as keyof typeof platformSizes];

    // Fetch creative data
    const { data: creative, error: creativeError } = await supabase
      .from('creatives')
      .select('*')
      .eq('id', creativeId)
      .single();

    if (creativeError) throw creativeError;
    if (!creative) throw new Error('Creative not found');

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

    if (variantError) throw variantError;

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
    
    let errorMessage = 'Unexpected error';
    
    if (error instanceof Error) {
      errorMessage = error.message;
    } else if (typeof error === 'object' && error !== null) {
      errorMessage = JSON.stringify(error);
    } else if (typeof error === 'string') {
      errorMessage = error;
    }
    
    console.error('resize-creative error message:', errorMessage);
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});



