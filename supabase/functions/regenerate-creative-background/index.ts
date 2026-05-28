import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { validateUUID } from '../_shared/auth-utils.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

const corsHeaders = getCorsHeaders();

type IndustryKey = 'hair_salon' | 'nail_tech' | 'spa' | 'general';

const CONTENT_SAFETY_SUFFIX =
  'Non-sexual, non-nude, fully clothed where applicable, adult model only, no minors, no fetish content, no medical context, no text, no logos, no watermark.';

const INDUSTRY_IMAGE_RECIPES: Record<
  IndustryKey,
  {
    label: string;
    subjectIdeas: string[];
    prompt: string;
    fallbackPrompt?: string;
  }
> = {
  hair_salon: {
    label: 'hair salon',
    subjectIdeas: [
      'studio portrait with glossy styled hair',
      'fresh blowout',
      'hair shine close-up',
    ],
    prompt:
      `High-end editorial beauty photography, head-and-shoulders portrait of an adult woman with glossy healthy styled hair (fresh salon blowout), soft studio lighting, 85mm lens, shallow depth of field, clean neutral grey background, subject centred with extra space for cropping, premium salon advertising photo, ultra realistic, no text, no logos, no watermark. ${CONTENT_SAFETY_SUFFIX}`,
    // Fallback removes explicit “woman portrait” to reduce false-positive filters
    fallbackPrompt:
      `High-end editorial beauty photography, premium salon advertising photo featuring glossy healthy styled hair (fresh salon blowout), clean neutral grey background, soft studio lighting, 85mm lens look, shallow depth of field, subject centred with extra space for cropping, ultra realistic, no text, no logos, no watermark. ${CONTENT_SAFETY_SUFFIX}`,
  },
  nail_tech: {
    label: 'nail studio',
    subjectIdeas: [
      'macro close-up manicure',
      'hands resting on neutral surface, nails in focus',
    ],
    prompt:
      `Premium macro product photography in a nail studio, nail polish bottles and clean manicure tools on a neutral surface, elegant minimal aesthetic, crisp focus, soft diffused studio lighting, neutral background, high-end beauty editorial style, crop-safe centred composition, ultra realistic, no text, no logos, no watermark. ${CONTENT_SAFETY_SUFFIX}`,
    // Fallback keeps it even more generic/product-style to reduce filter triggers
    fallbackPrompt:
      `Premium macro product photography in a nail studio, clean neutral surface with minimalist manicure tools, crisp focus, soft diffused studio lighting, neutral background, crop-safe centred composition, ultra realistic, no text, no logos, no watermark. ${CONTENT_SAFETY_SUFFIX}`,
  },
  spa: {
    label: 'spa',
    subjectIdeas: [
      'serene spa still life (towels/stone/water)',
      'calm portrait with dewy skin',
    ],
    prompt:
      `Luxury spa still-life photography, neatly folded white towels, natural stone, subtle candle glow, soft steam/haze, warm neutral palette, soft diffused lighting, minimal uncluttered composition, premium wellness advertising photo, subject centred with space for cropping, ultra realistic, no text, no logos, no watermark. ${CONTENT_SAFETY_SUFFIX}`,
  },
  general: {
    label: 'small business',
    subjectIdeas: ['premium commercial lifestyle photo', 'clean product/brand still life'],
    prompt:
      `Premium commercial photography for a small business, clean minimal scene, subject centred with extra space for cropping, soft diffused lighting, high-end editorial style, uncluttered neutral background, ultra realistic, no text, no logos, no watermark. ${CONTENT_SAFETY_SUFFIX}`,
  },
};

function normalizeIndustry(value: unknown): IndustryKey {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (v === 'hair_salon') return 'hair_salon';
  if (v === 'nail_tech') return 'nail_tech';
  if (v === 'spa') return 'spa';
  return 'general';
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
    const creativeId = body?.creativeId;
    const industry = body?.industry;

    if (!creativeId) {
      throw new Error('creativeId is required');
    }
    validateUUID(creativeId, 'creativeId');

    // Fetch creative
    const { data: creative, error: creativeError } = await supabase
      .from('creatives')
      .select('*')
      .eq('id', creativeId)
      .single();

    if (creativeError || !creative) {
      throw new Error('Creative not found');
    }

    // Fetch campaign to get workspace_id
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .select('workspace_id, industry')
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

    // Note: keeping brand settings fetch out for now; this function uses strict template prompts.
    // (We can incorporate brand image_style later if desired.)
    const industryKey = normalizeIndustry(industry ?? campaign.industry);
    const recipe = INDUSTRY_IMAGE_RECIPES[industryKey];
    const prompt = recipe.prompt;

    console.log('[regenerate-creative-background] Generating image with prompt:', prompt);

    // Generate image using OpenAI DALL-E 3 (faster and more reliable)
    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    // DALL·E 3 generally returns 1 image per request. To generate multiple options, we make
    // multiple sequential requests and use the first returned (MVP).
    // Speed: generate a single option (DALL·E requests can be slow, especially with HD).
    const numOptions = 1;
    const generatedUrls: string[] = [];

    for (let i = 0; i < numOptions; i++) {
      const tryGenerate = async (candidatePrompt: string) => {
        const resp = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openaiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-image-1-mini',
            prompt: candidatePrompt,
            n: 1,
            size: '1024x1792', // Portrait orientation (closest to 4:5)
            quality: 'hd', // upgraded for noticeably better results
            response_format: 'url',
          }),
        });

        if (!resp.ok) {
          const errorText = await resp.text();
          throw new Error(errorText);
        }

        const imageData = await resp.json();
        return imageData.data?.[0]?.url as string | undefined;
      };

      try {
        const url = await tryGenerate(prompt);
        if (url) generatedUrls.push(url);
      } catch (e) {
        const raw = e instanceof Error ? e.message : String(e);
        const isPolicy =
          raw.includes('content_policy_violation') ||
          raw.includes('content filters') ||
          raw.includes('image_generation_user_error');

        // If blocked by policy, retry once with a safer fallback prompt (if available)
        if (isPolicy && recipe.fallbackPrompt) {
          console.warn('[regenerate-creative-background] Prompt blocked by policy. Retrying with fallback prompt.');
          const fallbackUrl = await tryGenerate(recipe.fallbackPrompt);
          if (fallbackUrl) generatedUrls.push(fallbackUrl);
        } else {
          console.error('OpenAI API error:', raw);
          throw new Error('Image generation failed. Please try again.');
        }
      }
    }

    const imageUrl = generatedUrls[0];
    if (!imageUrl) throw new Error('No image URL in OpenAI response');

    console.log('[regenerate-creative-background] Image generated:', imageUrl);

    // Download the image
    const downloadResponse = await fetch(imageUrl);
    if (!downloadResponse.ok) {
      throw new Error('Failed to download generated image');
    }

    const imageBlob = await downloadResponse.blob();
    const imageBuffer = await imageBlob.arrayBuffer();

    // Upload to Supabase storage
    const fileName = `${user.id}/creative-${creativeId}-${Date.now()}.jpg`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('creative-assets')
      .upload(fileName, imageBuffer, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      throw new Error('Failed to upload generated image');
    }

    const supabaseUrl = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/$/, '');
    const persistUrl = `${supabaseUrl}/storage/v1/object/public/creative-assets/${fileName}`;

    console.log('[regenerate-creative-background] Image uploaded to:', persistUrl);

    // Update creative with new image URL
    const { data: updatedCreative, error: updateError } = await supabase
      .from('creatives')
      .update({ background_image_url: persistUrl })
      .eq('id', creativeId)
      .select()
      .single();

    if (updateError) {
      console.error('Update error:', updateError);
      throw new Error('Failed to update creative');
    }

    const { data: signedImage } = await supabase.storage
      .from('creative-assets')
      .createSignedUrl(fileName, 60 * 60);

    return new Response(
      JSON.stringify({
        success: true,
        creative: updatedCreative,
        imageUrl: signedImage?.signedUrl ?? persistUrl,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('[regenerate-creative-background] error:', error);

    // Only expose safe, expected error messages to the client
    const safeMessages = [
      'Missing authorization header',
      'Not authenticated',
      'creativeId is required',
      'Invalid creativeId format',
      'Creative not found',
      'Campaign not found',
      'Access denied: you do not own this workspace',
      'OPENAI_API_KEY is not configured',
      'Image generation failed. Please try again.',
      'Failed to download generated image',
      'Failed to upload generated image',
      'Failed to update creative',
    ];
    const rawMessage = error instanceof Error ? error.message : '';
    const errorMessage = safeMessages.includes(rawMessage) ? rawMessage : 'An error occurred. Please try again.';

    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
