import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  generateVisualStyleSummary,
  buildCleanImagePrompt,
  transformPromptToScene,
  type BrandSettings,
  type VisualStyleSummary
} from '../_shared/brand-style-utils.ts';
import {
  generateMultipleVariants,
  uploadVariantsToStorage,
  type VariantResult
} from '../_shared/flux-image-utils.ts';
import { validateExternalUrl, validateUUID } from '../_shared/auth-utils.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

const corsHeaders = getCorsHeaders();

const OPENAI_TEXT_MODEL = 'gpt-5-mini-2025-08-07';

// Normalized Brand DNA structure for AI generation
interface NormalizedBrandDNA {
  brand_name: string;
  logo_url: string | null;
  colour_palette: string[];
  tone_of_voice: string;
  style_notes: string;
  example_image_urls: string[];
  summary: string;
  audience: string;
}

// Creative plan structure returned by the text model (copy only, no image prompt)
interface CreativePlan {
  copy: {
    headline: string;
    subheadline: string;
    cta_text: string;
  };
  layout: {
    layout_description: string;
    blocks: Array<{
      name: string;
      position: string;
    }>;
    logo_placement_hint: string;
  };
  colours: {
    background: string;
    accent_1: string;
    accent_2: string;
    text_primary: string;
    text_inverse: string;
  };
}

/**
 * Normalize brand_settings into a consistent Brand DNA structure for AI
 */
function normalizeBrandDNA(brandSettings: any): NormalizedBrandDNA {
  return {
    brand_name: brandSettings.brand_name || 'Brand',
    logo_url: brandSettings.logo_url || null,
    colour_palette: brandSettings.colours || [],
    tone_of_voice: brandSettings.tone_of_voice || 'professional',
    style_notes: brandSettings.summary || '',
    example_image_urls: brandSettings.example_images || [],
    summary: brandSettings.summary || '',
    audience: brandSettings.audience || ''
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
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

    // Create client with service role for database operations (bypasses RLS)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const body = await req.json();
    const workspaceId = body?.workspaceId ?? body?.workspace_id;
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim().slice(0, 2000) : '';
    const userReferenceImage = body?.referenceImageUrl || null; // Optional user-selected reference

    // Validate user-provided reference image URL to prevent SSRF
    if (userReferenceImage) {
      try {
        validateExternalUrl(userReferenceImage);
      } catch (e) {
        throw new Error('Invalid reference image URL');
      }
    }

    if (!workspaceId) throw new Error('workspaceId is required');
    validateUUID(workspaceId, 'workspaceId');
    if (!prompt) throw new Error('prompt is required');

    // Verify user owns this workspace
    const { data: wsCheck, error: wsCheckError } = await supabase
      .from('workspaces')
      .select('id, owner_id')
      .eq('id', workspaceId)
      .single();

    if (wsCheckError || !wsCheck || wsCheck.owner_id !== user.id) {
      throw new Error('Workspace not found or access denied');
    }

    console.log(`[generate-image-lab] 🚀 Starting CLEAN PIPELINE generation for workspace: ${workspaceId}`);
    console.log(`[generate-image-lab] User prompt: "${prompt}"`);

    // Fetch brand settings
    const { data: brandSettings, error: brandError } = await supabase
      .from('brand_settings')
      .select('*')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (brandError || !brandSettings) {
      throw new Error('Brand settings not found for workspace');
    }

    console.log(`[generate-image-lab] Brand loaded: ${brandSettings.brand_name}`);
    console.log(`[generate-image-lab] Colors: ${brandSettings.colours?.length || 0}`);
    console.log(`[generate-image-lab] Example images: ${brandSettings.example_images?.length || 0}`);

    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    const replicateKey = Deno.env.get('REPLICATE_API_TOKEN');
    if (!replicateKey) {
      throw new Error('REPLICATE_API_TOKEN is not configured');
    }

    // ===================================================================
    // STEP 1: Generate Visual Style Summary (can be cached in future)
    // ===================================================================
    console.log(`[generate-image-lab] Step 1: Generating visual style summary...`);
    
    const visualStyleSummary: VisualStyleSummary = await generateVisualStyleSummary(
      brandSettings,
      brandSettings.example_images || undefined,
      openaiKey
    );
    
    console.log(`[generate-image-lab] ✅ Visual style summary created`);
    console.log(`[generate-image-lab] Color palette: ${visualStyleSummary.colorPalette.join(', ')}`);
    console.log(`[generate-image-lab] Style keywords: ${visualStyleSummary.styleKeywords.join(', ')}`);
    console.log(`[generate-image-lab] Mood: ${visualStyleSummary.mood}`);
    console.log(`[generate-image-lab] Summary: ${visualStyleSummary.summary}`);

    // ===================================================================
    // STEP 2: Generate marketing copy (headline, body, CTA)
    // ===================================================================
    console.log(`[generate-image-lab] Step 2: Generating marketing copy with ${OPENAI_TEXT_MODEL}...`);
    console.log(`[generate-image-lab] Campaign concept: "${prompt}"`);
    
    const normalizedBrand = normalizeBrandDNA(brandSettings);

    const systemMessage = {
      role: 'system',
      content: `You are a senior marketing copywriter.

Your goal: Create compelling marketing copy for a social media campaign.

IMPORTANT: You are creating COPY ONLY (headline, subheadline, CTA). 
The visual/image will be generated separately, so do NOT include image descriptions.

Return ONLY valid JSON, no markdown fences.`
    };

    const userMessage = {
      role: 'user',
      content: `
Brand: ${normalizedBrand.brand_name}
Tone: ${normalizedBrand.tone_of_voice}
Audience: ${normalizedBrand.audience}
Brand Summary: ${normalizedBrand.summary}

Campaign Concept: ${prompt}

Create marketing copy for this campaign.

Return this EXACT JSON structure:
{
  "copy": {
    "headline": "Strong, punchy headline (max 10 words)",
    "subheadline": "Supporting context (2-3 sentences, max 30 words)",
    "cta_text": "Action-oriented CTA (2-4 words)"
  },
  "layout": {
    "layout_description": "Suggested text layout for editor",
    "blocks": [
      { "name": "headline", "position": "top" },
      { "name": "visual", "position": "centre" },
      { "name": "cta", "position": "bottom" }
    ],
    "logo_placement_hint": "bottom-right"
  },
  "colours": {
    "background": "${normalizedBrand.colour_palette[0] || '#FFFFFF'}",
    "accent_1": "${normalizedBrand.colour_palette[1] || '#000000'}",
    "accent_2": "${normalizedBrand.colour_palette[2] || '#666666'}",
    "text_primary": "#000000",
    "text_inverse": "#FFFFFF"
  }
}`.trim()
    };

    const messages = [systemMessage, userMessage];

    const textModelResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENAI_TEXT_MODEL,
        temperature: 0.7,
        messages,
      }),
    });

    if (!textModelResponse.ok) {
      const errText = await textModelResponse.text();
      console.error('OpenAI text model error:', errText);
      throw new Error('AI generation failed. Please try again.');
    }

    const completion = await textModelResponse.json();
    const rawContent = completion.choices?.[0]?.message?.content ?? '';

    console.log(`[generate-image-lab] Raw GPT response: ${rawContent.substring(0, 300)}...`);

    // Parse the creative plan (copy only, no image prompt)
    let creativePlan: CreativePlan;
    try {
      const cleaned = rawContent.replace(/```json/g, '').replace(/```/g, '').trim();
      creativePlan = JSON.parse(cleaned);
      
      console.log(`[generate-image-lab] ✅ Marketing copy generated successfully`);
      console.log(`[generate-image-lab] 📝 Headline: ${creativePlan.copy?.headline}`);
      console.log(`[generate-image-lab] 📝 Subheadline: ${creativePlan.copy?.subheadline}`);
      console.log(`[generate-image-lab] 📝 CTA: ${creativePlan.copy?.cta_text}`);
    } catch (parseError) {
      console.error('[generate-image-lab] JSON parse failed:', parseError);
      console.error('[generate-image-lab] Raw content:', rawContent);
      throw new Error(`Failed to parse GPT response as JSON: ${parseError.message}`);
    }

    // ===================================================================
    // STEP 3: Transform user prompt to visual scene description
    // ===================================================================
    console.log(`[generate-image-lab] Step 3: Transforming prompt to scene description...`);
    
    const sceneDescription = await transformPromptToScene(prompt, openaiKey);
    
    console.log(`[generate-image-lab] ✅ Scene description: "${sceneDescription}"`);

    // ===================================================================
    // STEP 4: Build clean image prompt (NO text, NO logos)
    // ===================================================================
    console.log(`[generate-image-lab] Step 4: Building clean image prompt...`);
    
    const cleanPrompt = buildCleanImagePrompt({
      sceneDescription,
      visualStyleSummary: visualStyleSummary,
      aspectRatio: '1:1',
      emphasizeColors: true
    });

    console.log(`[generate-image-lab] ✅ Clean prompt built (${cleanPrompt.length} chars)`);
    console.log(`[generate-image-lab] Prompt preview: ${cleanPrompt.substring(0, 200)}...`);

    // ===================================================================
    // STEP 5: Generate multiple image variants
    // ===================================================================
    console.log(`[generate-image-lab] Step 5: Generating 3 image variants...`);
    
    const variants: VariantResult[] = await generateMultipleVariants({
      prompt: cleanPrompt,
      numVariants: 3,
      width: 1080,
      height: 1080,
      seedVariation: true,
      promptVariation: false
    }, replicateKey);

    console.log(`[generate-image-lab] ✅ Generated ${variants.length} variants successfully`);

    // ===================================================================
    // STEP 6: Upload all variants to Supabase Storage
    // ===================================================================
    console.log(`[generate-image-lab] Step 6: Uploading variants to storage...`);
    
    const uploadedVariants = await uploadVariantsToStorage(
      variants,
      supabase,
      'generated-content',
      workspaceId,
      'clean-lab'
    );

    console.log(`[generate-image-lab] ✅ All variants uploaded successfully`);

    // ===================================================================
    // STEP 7: Save variants to database and return response
    // ===================================================================
    console.log(`[generate-image-lab] Step 7: Saving to database...`);
    
    // Save each variant to database
    const variantRecords = uploadedVariants.map((variant, index) => ({
      workspace_id: workspaceId,
      prompt: prompt,
      image_url: variant.url,
      provider: 'flux-dev',
      metadata: {
        generation_mode: 'clean',
        variant_index: variant.variantIndex,
        seed: variant.seed,
        creative_plan: creativePlan,
        visual_style_summary: visualStyleSummary,
        scene_description: sceneDescription,
        source: 'image-lab-v4-clean',
        models_used: {
          text: OPENAI_TEXT_MODEL,
          image: 'flux-dev',
          scene_transform: 'gpt-5-mini-2025-08-07'
        },
        clean_pipeline: true,
        total_variants: uploadedVariants.length
      }
    }));

    const { data: inserted, error: insertError } = await supabase
      .from('generated_images')
      .insert(variantRecords)
      .select('*');

    if (insertError) {
      console.error('[generate-image-lab] Database insert error:', insertError);
      // Don't fail the request, just log it
    } else {
      console.log(`[generate-image-lab] ✅ Saved ${variantRecords.length} variants to database`);
    }

    // Build response with all variants
    const generatedVariants = uploadedVariants.map((variant, index) => ({
      variant_index: variant.variantIndex,
      background_image_url: variant.url,
      seed: variant.seed,
      copy: creativePlan.copy || {},
      layout: creativePlan.layout || {},
      colours: creativePlan.colours || {},
      brand_logo_url: normalizedBrand.logo_url
    }));

    console.log(`[generate-image-lab] ✅ CLEAN PIPELINE Generation complete!`);
    console.log(`[generate-image-lab] Generated ${generatedVariants.length} clean background variants`);
    console.log(`[generate-image-lab] Copy: "${creativePlan.copy?.headline}"`);
    console.log(`[generate-image-lab] Note: Text and logos should be overlaid in frontend editor`);

    return new Response(
      JSON.stringify({ 
        success: true,
        generation_mode: 'clean',
        variants: generatedVariants,
        // Legacy format for backwards compatibility (use first variant)
        generated: [generatedVariants[0]],
        metadata: {
          visual_style_summary: visualStyleSummary.summary,
          scene_description: sceneDescription,
          total_variants: generatedVariants.length
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[generate-image-lab] Error:', error);
    
    // SECURITY: Only expose safe, expected error messages to the client
    const safeMessages = [
      'Missing authorization header',
      'Not authenticated',
      'workspaceId is required',
      'Invalid workspaceId format',
      'prompt is required',
      'Workspace not found or access denied',
      'Brand settings not found for workspace',
      'OPENAI_API_KEY is not configured',
      'REPLICATE_API_TOKEN is not configured',
      'AI generation failed. Please try again.',
      'Invalid reference image URL',
    ];
    const rawMessage = error instanceof Error ? error.message : '';
    const errorMessage = safeMessages.includes(rawMessage) ? rawMessage : 'An error occurred. Please try again.';

    console.error('[generate-image-lab] Error message:', rawMessage);

    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
