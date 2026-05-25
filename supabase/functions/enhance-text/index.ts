import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getTemplateRules, supportsCopyGeneration } from '../_shared/template-rules-loader.ts';
import { enforceRules, type GeneratedCopy, type CopyRules } from '../_shared/copy-validation-utils.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { callAnthropic } from '../_shared/anthropic-utils.ts';

// Hardcoded industry configs (TODO: Move to shared module)
const industryConfigsData = {
  "hair_salon": {
    "id": "hair_salon",
    "name": "Hair Salon / Stylist",
    "aiProfile": {
      "toneOfVoice": "confident, stylish, transformative",
      "keywords": ["transformation", "style", "confidence", "beauty", "look"],
      "avoidWords": ["cheap", "basic", "quick"],
      "imageSubjects": ["hair transformation", "salon result", "styled hair"],
      "imageStyle": "professional salon photography, vibrant, before/after reveal"
    }
  },
  "spa": {
    "id": "spa",
    "name": "Spa / Wellness",
    "aiProfile": {
      "toneOfVoice": "calming, luxurious, restorative",
      "keywords": ["relax", "renew", "tranquil", "escape", "wellness"],
      "avoidWords": ["stress", "rush", "busy"],
      "imageSubjects": ["spa treatment", "relaxation", "wellness moment"],
      "imageStyle": "serene spa photography, soft lighting, peaceful atmosphere"
    }
  },
  "nail_tech": {
    "id": "nail_tech",
    "name": "Nail Technician",
    "aiProfile": {
      "toneOfVoice": "creative, precise, detail-oriented",
      "keywords": ["flawless", "artistry", "design", "detail", "precision"],
      "avoidWords": ["messy", "rushed", "simple"],
      "imageSubjects": ["nail art", "manicure result", "nail design close-up"],
      "imageStyle": "macro photography, sharp focus, vibrant colors, hand model"
    }
  },
  "general": {
    "id": "general",
    "name": "General Business",
    "aiProfile": {
      "toneOfVoice": "professional, confident, approachable",
      "keywords": ["quality", "professional", "trusted", "results", "service"],
      "avoidWords": ["amateur", "cheap", "unproven"],
      "imageSubjects": ["professional service", "quality result", "business transformation"],
      "imageStyle": "professional photography, clean, modern aesthetic"
    }
  }
};

const corsHeaders = getCorsHeaders();

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function stripOuterQuotes(text: string): string {
  return text.replace(/^["']|["']$/g, '');
}

function cleanOptionalString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function coalesceText(...candidates: unknown[]): string {
  for (const candidate of candidates) {
    const cleaned = cleanOptionalString(candidate);
    if (cleaned) return cleaned;
  }
  return '';
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((v) => cleanOptionalString(v)).filter(Boolean);
}

function meetsConstraints(text: string, constraints?: { exactWords?: number; maxChars?: number }): boolean {
  if (!constraints) return true;
  const cleaned = text.trim();
  if (typeof constraints.exactWords === 'number') {
    if (countWords(cleaned) !== constraints.exactWords) return false;
  }
  if (typeof constraints.maxChars === 'number') {
    if (cleaned.length > constraints.maxChars) return false;
  }
  return true;
}

async function loadBrandVoiceContext(supabase: any, workspaceId: string) {
  const { data: brandSettings, error: brandError } = await supabase
    .from('brand_settings')
    .select('*')
    .eq('workspace_id', workspaceId)
    .maybeSingle();

  if (brandError || !brandSettings) {
    throw new Error('Brand settings not found');
  }

  const { data: brandVoice, error: brandVoiceError } = await supabase
    .from('brand_voice')
    .select('tone, audience, keywords, bio')
    .eq('workspace_id', workspaceId)
    .maybeSingle();

  if (brandVoiceError) {
    console.warn('[enhance-text] brand_voice query failed:', brandVoiceError.message);
  }

  const bs = brandSettings as Record<string, unknown>;
  const toneOfVoice =
    coalesceText(bs.tone_of_voice, bs.brand_vibe, brandVoice?.tone, bs.tone) ||
    'professional and engaging';
  const audience = coalesceText(bs.audience, brandVoice?.audience) || 'general audience';
  const contentExamples = asStringArray(bs.content_examples);
  const examplesSection =
    contentExamples.length > 0
      ? `\n\nExamples of the brand's best content:\n${contentExamples
          .map((ex, i) => `${i + 1}. "${ex}"`)
          .join('\n')}`
      : '';

  return { brandSettings, brandVoice, toneOfVoice, audience, examplesSection };
}

type OnImageCreativeColumn = 'header_text' | 'description_text' | 'cta_text';

async function handleOnImageFieldEnhance(
  supabase: any,
  creativeId: string,
  userId: string,
  params: {
    field: OnImageCreativeColumn;
    currentText: string;
    customPrompt: string;
    templateContext: string;
    creativeContext: unknown;
    constraints?: { exactWords?: number; maxChars?: number };
  },
) {
  const { field, currentText, customPrompt, templateContext, creativeContext, constraints } = params;

  const { data: creative, error: creativeError } = await supabase
    .from('creatives')
    .select('*')
    .eq('id', creativeId)
    .single();

  if (creativeError || !creative) {
    throw new Error('Creative not found');
  }

  const { data: campaign, error: campaignError } = await supabase
    .from('campaigns')
    .select('id, workspace_id, title, description, industry, creative_direction')
    .eq('id', creative.campaign_id)
    .single();

  if (campaignError || !campaign) {
    throw new Error('Campaign not found');
  }

  const { data: wsCheck, error: wsCheckError } = await supabase
    .from('workspaces')
    .select('id, owner_id')
    .eq('id', campaign.workspace_id)
    .single();

  if (wsCheckError || !wsCheck || wsCheck.owner_id !== userId) {
    throw new Error('Workspace not found or access denied');
  }

  const { brandSettings, toneOfVoice, audience, examplesSection } = await loadBrandVoiceContext(
    supabase,
    campaign.workspace_id,
  );

  const creativeDirection = coalesceText(
    (campaign as { creative_direction?: unknown }).creative_direction,
    (creativeContext as { campaignCreativeDirection?: unknown } | null)?.campaignCreativeDirection,
  );

  const ctx = (creativeContext && typeof creativeContext === 'object')
    ? (creativeContext as Record<string, unknown>)
    : {};

  const onImageHeader = coalesceText(ctx.headerText, creative.header_text);
  const onImageDescription = coalesceText(ctx.descriptionText, creative.description_text);
  const onImageCta = coalesceText(ctx.ctaText, creative.cta_text);
  const onImageRole = cleanOptionalString(ctx.role);
  const onImageLayout = coalesceText(ctx.layoutType, creative.layout_type);
  const instagramHandle = coalesceText(ctx.instagramHandle, brandSettings.instagram_handle);

  const onImageLines = [
    onImageRole ? `Role: ${onImageRole}` : '',
    onImageLayout ? `Layout: ${onImageLayout}` : '',
    onImageHeader ? `Current headline: "${onImageHeader}"` : '',
    onImageDescription ? `Current subheading: "${onImageDescription}"` : '',
    onImageCta ? `Current CTA: "${onImageCta}"` : '',
  ].filter(Boolean);
  const onImageSection = onImageLines.length > 0 ? `\n\nCreative context:\n${onImageLines.join('\n')}` : '';

  const campaignLines = [
    cleanOptionalString(campaign.title) ? `Campaign title: ${campaign.title}` : '',
    cleanOptionalString(campaign.description) ? `Campaign description: ${campaign.description}` : '',
    creativeDirection ? `Creative direction: ${creativeDirection}` : '',
    cleanOptionalString(campaign.industry) ? `Industry: ${campaign.industry}` : '',
  ].filter(Boolean);
  const campaignSection = campaignLines.length > 0 ? `\n\nCampaign context:\n${campaignLines.join('\n')}` : '';

  const templateContextSection = templateContext
    ? `\n\nTemplate context (occasion/theme): ${templateContext}`
    : '';

  const handleSection = instagramHandle
    ? `\n\nInstagram handle (reference if appropriate): @${String(instagramHandle).replace(/^@/, '')}`
    : '';

  const fieldGuide =
    field === 'header_text'
      ? 'headline / header (on-image, short and punchy)'
      : field === 'description_text'
        ? 'subheading / supporting line (on-image)'
        : 'call-to-action line (on-image, concise)';

  const constraintBlock =
    constraints && (constraints.exactWords || constraints.maxChars)
      ? `\n\nHARD CONSTRAINTS:\n${
          typeof constraints.exactWords === 'number' ? `- EXACTLY ${constraints.exactWords} words\n` : ''
        }${
          typeof constraints.maxChars === 'number'
            ? `- MAX ${constraints.maxChars} characters (including spaces)\n`
            : ''
        }`
      : '';

  const approxHint =
    currentText && !constraints
      ? `\n\nKeep similar length to the current text (roughly ${countWords(currentText)} words, ${currentText.length} characters) unless the task requires otherwise.`
      : '';

  const taskLine = customPrompt
    ? `Task: ${customPrompt}`
    : `Task: Rewrite ONLY the ${fieldGuide} in the brand's tone of voice. Preserve meaning; improve rhythm and brand fit.`;

  const userPrompt = `
Brand name: ${String(brandSettings.brand_name ?? 'Brand')}
Tone of voice: ${toneOfVoice}
Target audience: ${audience}
Brand summary: ${String(brandSettings.summary || 'N/A')}${examplesSection}${campaignSection}${onImageSection}${templateContextSection}${handleSection}

The field to rewrite is: ${fieldGuide}.
${constraintBlock}${approxHint}

${taskLine}

Current value for this field only:
"${currentText}"

Respond with ONLY the rewritten text for that field — no quotes, no markdown, no label prefix.`.trim();

  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

  let rawText = await callAnthropic({
    system:
      'You are an expert social copywriter for visual creatives. Return ONLY the final line of copy (no quotes, no markdown).',
    userMessage: userPrompt,
    apiKey,
    model: 'gpt-4o-mini',
    temperature: 0.7,
    maxTokens: 400,
  });

  let cleaned = stripOuterQuotes((rawText || '').trim()).trim();
  if (!cleaned) {
    throw new Error('No text generated');
  }

  if (constraints && !meetsConstraints(cleaned, constraints)) {
    const retryPrompt = `${userPrompt}\n\nRETRY: Output must satisfy HARD CONSTRAINTS exactly. Return ONLY the text.`;
    rawText = await callAnthropic({
      system: 'Return ONLY the final copy text.',
      userMessage: retryPrompt,
      apiKey,
      model: 'gpt-4o-mini',
      temperature: 0.5,
      maxTokens: 400,
    });
    cleaned = stripOuterQuotes((rawText || '').trim()).trim();
    if (!cleaned) {
      throw new Error('No text generated after retry');
    }
  }

  const updatePayload: Record<string, string> = { [field]: cleaned };
  const { data: updated, error: updateError } = await supabase
    .from('creatives')
    .update(updatePayload)
    .eq('id', creativeId)
    .select()
    .single();

  if (updateError) {
    console.error('[enhance-text] on-image field update error:', updateError);
    throw new Error('Failed to update creative');
  }

  return new Response(
    JSON.stringify({ success: true, text: cleaned, creative: updated }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  );
}

async function handleCreativeCaptionGeneration(
  supabase: any,
  creativeId: string,
  userId: string,
  params: {
    currentText: string;
    customPrompt: string;
    templateContext: string;
    creativeContext: unknown;
  },
) {
  const { currentText, customPrompt, templateContext, creativeContext } = params;

  const { data: creative, error: creativeError } = await supabase
    .from('creatives')
    .select('id, campaign_id, layout_type, header_text, description_text, cta_text, caption_text')
    .eq('id', creativeId)
    .single();

  if (creativeError || !creative) {
    throw new Error('Creative not found');
  }

  const { data: campaign, error: campaignError } = await supabase
    .from('campaigns')
    .select('id, workspace_id, title, description, industry, creative_direction')
    .eq('id', creative.campaign_id)
    .single();

  if (campaignError || !campaign) {
    throw new Error('Campaign not found');
  }

  const { data: wsCheck, error: wsCheckError } = await supabase
    .from('workspaces')
    .select('id, owner_id')
    .eq('id', campaign.workspace_id)
    .single();

  if (wsCheckError || !wsCheck || wsCheck.owner_id !== userId) {
    throw new Error('Workspace not found or access denied');
  }

  const { brandSettings, toneOfVoice, audience, examplesSection } = await loadBrandVoiceContext(
    supabase,
    campaign.workspace_id,
  );

  const creativeDirection = coalesceText(
    (campaign as { creative_direction?: unknown } | null)?.creative_direction,
    (creativeContext as { campaignCreativeDirection?: unknown } | null)?.campaignCreativeDirection,
  );

  const ctx = (creativeContext && typeof creativeContext === 'object')
    ? (creativeContext as Record<string, unknown>)
    : {};

  const onImageHeader = coalesceText(ctx.headerText, creative.header_text);
  const onImageDescription = coalesceText(ctx.descriptionText, creative.description_text);
  const onImageCta = coalesceText(ctx.ctaText, creative.cta_text);
  const onImageRole = cleanOptionalString(ctx.role);
  const onImageLayout = coalesceText(ctx.layoutType, creative.layout_type);
  const instagramHandle = coalesceText(ctx.instagramHandle, brandSettings.instagram_handle);

  const onImageLines = [
    onImageRole ? `Role: ${onImageRole}` : '',
    onImageLayout ? `Layout: ${onImageLayout}` : '',
    onImageHeader ? `On-image headline: "${onImageHeader}"` : '',
    onImageDescription ? `On-image subheading: "${onImageDescription}"` : '',
    onImageCta ? `On-image CTA: "${onImageCta}"` : '',
  ].filter(Boolean);

  const onImageSection = onImageLines.length > 0 ? `\n\nCreative context:\n${onImageLines.join('\n')}` : '';

  const campaignLines = [
    cleanOptionalString(campaign.title) ? `Campaign title: ${campaign.title}` : '',
    cleanOptionalString(campaign.description) ? `Campaign description: ${campaign.description}` : '',
    creativeDirection ? `Creative direction: ${creativeDirection}` : '',
    cleanOptionalString(campaign.industry) ? `Industry: ${campaign.industry}` : '',
  ].filter(Boolean);
  const campaignSection = campaignLines.length > 0 ? `\n\nCampaign context:\n${campaignLines.join('\n')}` : '';

  const templateContextSection = templateContext
    ? `\n\nTemplate context (occasion/theme): ${templateContext}`
    : '';

  const handleSection = instagramHandle ? `\n\nInstagram handle to reference if appropriate: @${instagramHandle.replace(/^@/, '')}` : '';

  const taskLine = customPrompt
    ? `Task: ${customPrompt}`
    : currentText
      ? 'Task: Rewrite the existing caption to be more on-brand.'
      : 'Task: Write a new caption.';

  const rewriteSection = currentText ? `\n\nCurrent caption:\n"${currentText}"` : '';

  const userPrompt = `
Brand name: ${brandSettings.brand_name}
Tone of voice: ${toneOfVoice}
Target audience: ${audience}
Brand summary: ${brandSettings.summary || 'N/A'}${examplesSection}${campaignSection}${onImageSection}${templateContextSection}${handleSection}

${taskLine}

Write ONE Instagram caption.
- Make it feel like the brand (tone, rhythm, phrasing).
- Make it clearly related to the on-image message and campaign context.
- 1–3 short paragraphs.
- Include a natural CTA (comment, book, shop, learn more, etc.).
- Optional: 2–6 relevant hashtags (avoid spammy generic tags).
- Do NOT include markdown or quotes.

Respond with ONLY the caption text.`.trim();

  const openaiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openaiKey) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

  const rawText = await callAnthropic({
    system:
      'You are an expert social media copywriter. Return ONLY the final caption text (no quotes, no markdown).',
    userMessage: userPrompt,
    apiKey: openaiKey,
    model: 'gpt-4o-mini',
    temperature: 0.8,
    maxTokens: 500,
  });

  const cleaned = stripOuterQuotes((rawText || '').trim()).trim();
  if (!cleaned) {
    throw new Error('No text generated');
  }

  return new Response(
    JSON.stringify({ success: true, text: cleaned }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  );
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

    // Support both legacy and new modes
    const creativeId = body?.creativeId;
    const workspaceId = body?.workspaceId ?? body?.workspace_id;
    const currentText = typeof body?.currentText === 'string' ? body.currentText.trim().slice(0, 2000) : '';
    const fieldType = body?.fieldType || 'text'; // 'header' or 'social_copy'
    const customPrompt = typeof body?.customPrompt === 'string' ? body.customPrompt.trim().slice(0, 1000) : '';
    const templateContext = typeof body?.templateContext === 'string' ? body.templateContext.trim().slice(0, 500) : '';
    const creativeContext = body?.creativeContext ?? null;

    // SECURITY: Validate fieldType to prevent prompt injection via unexpected values
    const ALLOWED_FIELD_TYPES = ['header', 'social_copy', 'text', 'description', 'cta'];
    if (!ALLOWED_FIELD_TYPES.includes(fieldType)) {
      throw new Error('Invalid fieldType');
    }
    const constraints = body?.constraints && typeof body.constraints === 'object'
      ? {
          exactWords: typeof body.constraints.exactWords === 'number' ? body.constraints.exactWords : undefined,
          maxChars: typeof body.constraints.maxChars === 'number' ? body.constraints.maxChars : undefined,
        }
      : undefined;
    
    // NEW MODE: Creative-aware generation
    if (creativeId) {
      // SECURITY: Validate creativeId is a valid UUID to prevent injection
      const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (typeof creativeId !== 'string' || !UUID_REGEX.test(creativeId)) {
        throw new Error('Invalid creativeId format');
      }
      if (fieldType === 'social_copy') {
        return await handleCreativeCaptionGeneration(supabase, creativeId, user.id, {
          currentText,
          customPrompt,
          templateContext,
          creativeContext,
        });
      }

      if (fieldType === 'header' || fieldType === 'description' || fieldType === 'cta') {
        const columnMap: Record<string, OnImageCreativeColumn> = {
          header: 'header_text',
          description: 'description_text',
          cta: 'cta_text',
        };
        const col = columnMap[fieldType];
        return await handleOnImageFieldEnhance(supabase, creativeId, user.id, {
          field: col,
          currentText,
          customPrompt,
          templateContext,
          creativeContext,
          constraints:
            fieldType === 'header' && currentText
              ? {
                  exactWords: countWords(currentText),
                  maxChars: currentText.length,
                }
              : undefined,
        });
      }

      // Full template JSON rewrite (e.g. airdrop_notification) — requires template rules
      return await handleTemplateAwareGeneration(supabase, creativeId, user.id, body.industry);
    }
    
    // LEGACY MODE: Simple text enhancement (existing behavior)

    if (!workspaceId) {
      throw new Error('workspaceId is required');
    }

    // SECURITY: Validate workspaceId is a valid UUID to prevent injection
    const WS_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (typeof workspaceId !== 'string' || !WS_UUID_REGEX.test(workspaceId)) {
      throw new Error('Invalid workspaceId format');
    }

    // Verify user owns this workspace
    const { data: wsCheck, error: wsCheckError } = await supabase
      .from('workspaces')
      .select('id, owner_id')
      .eq('id', workspaceId)
      .single();

    if (wsCheckError || !wsCheck || wsCheck.owner_id !== user.id) {
      throw new Error('Workspace not found or access denied');
    }

    // Fetch brand settings
    const { data: brandSettings, error: brandError } = await supabase
      .from('brand_settings')
      .select('*')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (brandError || !brandSettings) {
      throw new Error('Brand settings not found for workspace');
    }

    const { data: brandVoice, error: brandVoiceError } = await supabase
      .from('brand_voice')
      .select('tone, audience')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (brandVoiceError) {
      console.warn('[enhance-text] brand_voice query failed (legacy mode):', brandVoiceError.message);
    }

    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    const toneOfVoice =
      coalesceText(
        brandSettings.tone_of_voice,
        brandSettings.brand_vibe,
        brandVoice?.tone,
        brandSettings.tone,
      ) || 'Professional and engaging';

    const audience =
      coalesceText(brandSettings.audience, brandVoice?.audience) || 'General audience';

    // Build context
    const contentExamples = Array.isArray(brandSettings.content_examples) 
      ? brandSettings.content_examples.filter(Boolean) 
      : [];
    
    const examplesSection = contentExamples.length > 0
      ? `\n\nExamples of the brand's best content:\n${contentExamples.map((ex, i) => `${i + 1}. "${ex}"`).join('\n')}`
      : '';

    const brandContext = `
Brand Name: ${brandSettings.brand_name}
Tone of Voice: ${toneOfVoice}
Audience: ${audience}
Summary: ${brandSettings.summary || 'N/A'}${examplesSection}
`.trim();

    // Build field-specific instructions
    let fieldInstructions = '';
    if (fieldType === 'header') {
      fieldInstructions = 'This is a headline/header text. Keep it short, punchy, and attention-grabbing (max 8-10 words). Make it bold and impactful.';
    } else if (fieldType === 'social_copy') {
      fieldInstructions = 'This is an Instagram caption. Make it engaging, conversational, and optimized for social media. 1–3 short paragraphs, plus an optional small set of relevant hashtags (avoid spam). Include personality and emotion.';
    } else {
      fieldInstructions = 'This is marketing text. Make it compelling and on-brand.';
    }
    
    const constraintInstructions =
      fieldType === 'header' && currentText && constraints && (constraints.exactWords || constraints.maxChars)
        ? `\n\nHARD CONSTRAINTS (must match the current header sizing):\n${
            typeof constraints.exactWords === 'number' ? `- EXACTLY ${constraints.exactWords} words\n` : ''
          }${
            typeof constraints.maxChars === 'number' ? `- MAX ${constraints.maxChars} characters (including spaces)\n` : ''
          }Do not exceed these limits.`
        : '';

    // Build the prompt
    const templateContextSection = templateContext ? `\n\nTemplate Context: ${templateContext}\nIMPORTANT: Make sure the copy is relevant to this theme/occasion.` : '';
    
    let userPrompt = '';
    if (currentText) {
      userPrompt = `
${brandContext}${templateContextSection}

Task: ${customPrompt || `Rewrite the following ${fieldType} in the brand's tone of voice.`}

${fieldInstructions}
${constraintInstructions}

Current text: "${currentText}"

${contentExamples.length > 0 ? 'IMPORTANT: Match the writing style, tone, and format from the content examples above.' : ''}

Respond with ONLY the improved text, no explanations or quotes.`.trim();
    } else {
      userPrompt = `
${brandContext}${templateContextSection}

Task: ${customPrompt || `Create compelling ${fieldType} text.`}

${fieldInstructions}
${constraintInstructions}

${contentExamples.length > 0 ? 'IMPORTANT: Match the writing style, tone, and format from the content examples above.' : ''}

Respond with ONLY the text, no explanations or quotes.`.trim();
    }

    const callAnthropicText = async (prompt: string) => {
      return callAnthropic({
        system:
          'You are an expert marketing copywriter. Respond with concise, high-quality marketing copy that matches the brand voice. Never use quotes around your response, just return the raw text.',
        userMessage: prompt,
        apiKey: openaiKey,
        model: 'gpt-4o-mini',
      });
    };

    let enhancedText = await callAnthropicText(userPrompt);

    if (!enhancedText) {
      throw new Error('No text generated');
    }

    // Remove quotes if present
    let cleanedText = stripOuterQuotes(enhancedText).trim();

    // If header constraints were requested and the model violated them, retry once with a strict correction.
    if (fieldType === 'header' && currentText && constraints && !meetsConstraints(cleanedText, constraints)) {
      const targetWords = typeof constraints.exactWords === 'number' ? constraints.exactWords : countWords(currentText);
      const targetMaxChars =
        typeof constraints.maxChars === 'number' ? constraints.maxChars : currentText.length;
      const retryPrompt = `
${userPrompt}

RETRY (your previous output violated constraints):
- Required EXACTLY ${targetWords} words
- Required MAX ${targetMaxChars} characters (including spaces)

Return ONLY the rewritten header text.`;
      enhancedText = await callAnthropicText(retryPrompt.trim());
      cleanedText = stripOuterQuotes(enhancedText).trim();
    }

    return new Response(
      JSON.stringify({ success: true, text: cleanedText }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('enhance-text error:', error);

    const errorMessage = 'An error occurred during text enhancement';

    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});

/**
 * NEW: Template-aware AI text generation
 * Generates text for all fields based on template rules
 */
async function handleTemplateAwareGeneration(supabase: any, creativeId: string, userId: string, industry?: string) {
  // Fetch creative
  const { data: creative, error: creativeError } = await supabase
    .from('creatives')
    .select('*')
    .eq('id', creativeId)
    .single();

  if (creativeError || !creative) {
    throw new Error('Creative not found');
  }

  // Fetch campaign to get workspace_id and industry
  const { data: campaign, error: campaignError } = await supabase
    .from('campaigns')
    .select('workspace_id, industry')
    .eq('id', creative.campaign_id)
    .single();

  if (campaignError || !campaign) {
    throw new Error('Campaign not found');
  }

  // Verify user owns this workspace
  const { data: wsCheck, error: wsCheckError } = await supabase
    .from('workspaces')
    .select('id, owner_id')
    .eq('id', campaign.workspace_id)
    .single();

  if (wsCheckError || !wsCheck || wsCheck.owner_id !== userId) {
    throw new Error('Workspace not found or access denied');
  }

  const industryToUse = industry || campaign.industry || 'general';

  // Load template rules
  const templateRules = getTemplateRules(creative.layout_type);
  if (!templateRules || !templateRules.copyRules) {
    throw new Error(`Template ${creative.layout_type} does not support AI copy generation`);
  }

  const { brandSettings, toneOfVoice, audience, examplesSection } = await loadBrandVoiceContext(
    supabase,
    campaign.workspace_id,
  );

  // Get industry profile (keywords / avoid only — tone comes from brand DNA via loadBrandVoiceContext)
  const industryConfigs = industryConfigsData as Record<string, any>;
  const industryProfile = industryConfigs[industryToUse]?.aiProfile || industryConfigs['general']?.aiProfile;

  const keywords = industryProfile?.keywords || [];
  const avoidWords = industryProfile?.avoidWords || [];

  const copyRules = templateRules.copyRules;
  
  // Build rules description for prompt
  const rulesDescription = [];
  if (copyRules.header_text) {
    const rule = copyRules.header_text;
    if (rule.exactWords) rulesDescription.push(`- header_text: EXACTLY ${rule.exactWords} words`);
    else if (rule.maxWords) rulesDescription.push(`- header_text: max ${rule.maxWords} words`);
    else if (rule.maxChars) rulesDescription.push(`- header_text: max ${rule.maxChars} characters`);
  }
  if (copyRules.description_text) {
    const rule = copyRules.description_text;
    if (rule.exactWords) rulesDescription.push(`- description_text: EXACTLY ${rule.exactWords} words`);
    else if (rule.maxWords) rulesDescription.push(`- description_text: max ${rule.maxWords} words`);
    else if (rule.maxChars) rulesDescription.push(`- description_text: max ${rule.maxChars} characters`);
  }
  if (copyRules.cta_text) {
    const rule = copyRules.cta_text;
    if (rule.exactWords) rulesDescription.push(`- cta_text: EXACTLY ${rule.exactWords} words`);
    else if (rule.maxWords) rulesDescription.push(`- cta_text: max ${rule.maxWords} words`);
    else if (rule.maxChars) rulesDescription.push(`- cta_text: max ${rule.maxChars} characters`);
  }

  const prompt = `
You are a marketing copywriter creating content for a ${creative.layout_type} template in the ${industryToUse} industry.

Brand: ${brandSettings.brand_name}
Tone: ${toneOfVoice}
Target audience: ${audience}
Keywords to use: ${keywords.join(', ')}
Words to avoid: ${avoidWords.join(', ')}${examplesSection}

STRICT RULES (you MUST follow these exactly):
${rulesDescription.join('\n')}

Return ONLY a JSON object with these fields (no markdown, no code blocks):
{
  "header_text": "...",
  "description_text": "..."${copyRules.cta_text ? ',\n  "cta_text": "..."' : ''}
}

CRITICAL: Follow the word/character limits EXACTLY. Do not exceed them.
`.trim();

  // Generate initial copy
  let generatedCopy = await callAnthropicForCopy(prompt);

  // Enforce rules with retry capability
  const regenerateField = async (field: string, stricterPrompt: string) => {
    const retryPrompt = `
${prompt}

RETRY: The ${field} did not meet requirements. ${stricterPrompt}

Return ONLY a JSON object with the corrected field.
`.trim();

    const retryResult = await callAnthropicForCopy(retryPrompt);
    return retryResult[field as keyof GeneratedCopy] || '';
  };

  generatedCopy = await enforceRules(generatedCopy, copyRules, regenerateField);

  // Update creative in database
  const updateData: any = {};
  if (generatedCopy.header_text) updateData.header_text = generatedCopy.header_text;
  if (generatedCopy.description_text) updateData.description_text = generatedCopy.description_text;
  if (generatedCopy.cta_text) updateData.cta_text = generatedCopy.cta_text;

  const { data: updatedCreative, error: updateError } = await supabase
    .from('creatives')
    .update(updateData)
    .eq('id', creativeId)
    .select()
    .single();

  if (updateError) {
    console.error('Update error:', updateError);
    throw new Error('Failed to update creative');
  }

  return new Response(
    JSON.stringify({ success: true, creative: updatedCreative }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  );
}

/**
 * Call Anthropic and parse JSON response
 */
async function callAnthropicForCopy(prompt: string): Promise<GeneratedCopy> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured');
  }
  const content = await callAnthropic({
    system: 'You are an expert marketing copywriter. Always respond with valid JSON only, no markdown formatting.',
    userMessage: prompt,
    apiKey,
    model: 'gpt-4o-mini',
  });

  if (!content) {
    throw new Error('No content generated');
  }

  const cleanedContent = content.replace(/```json\n?|\n?```/g, '').trim();

  try {
    return JSON.parse(cleanedContent);
  } catch (e) {
    console.error('Failed to parse Anthropic response:', cleanedContent);
    throw new Error('Invalid JSON response from AI');
  }
}
