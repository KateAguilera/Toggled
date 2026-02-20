import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getTemplateRules, supportsCopyGeneration } from '../_shared/template-rules-loader.ts';
import { enforceRules, type GeneratedCopy, type CopyRules } from '../_shared/copy-validation-utils.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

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

const OPENAI_MODEL = 'gpt-5-mini-2025-08-07';

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function stripOuterQuotes(text: string): string {
  return text.replace(/^["']|["']$/g, '');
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

    // SECURITY: Validate fieldType to prevent prompt injection via unexpected values
    const ALLOWED_FIELD_TYPES = ['header', 'social_copy', 'text'];
    if (!ALLOWED_FIELD_TYPES.includes(fieldType)) {
      throw new Error('Invalid fieldType');
    }
    const constraints = body?.constraints && typeof body.constraints === 'object'
      ? {
          exactWords: typeof body.constraints.exactWords === 'number' ? body.constraints.exactWords : undefined,
          maxChars: typeof body.constraints.maxChars === 'number' ? body.constraints.maxChars : undefined,
        }
      : undefined;
    
    // NEW MODE: Template-aware generation for creatives
    if (creativeId) {
      // SECURITY: Validate creativeId is a valid UUID to prevent injection
      const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (typeof creativeId !== 'string' || !UUID_REGEX.test(creativeId)) {
        throw new Error('Invalid creativeId format');
      }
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

    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    // Build context
    const contentExamples = Array.isArray(brandSettings.content_examples) 
      ? brandSettings.content_examples.filter(Boolean) 
      : [];
    
    const examplesSection = contentExamples.length > 0
      ? `\n\nExamples of the brand's best content:\n${contentExamples.map((ex, i) => `${i + 1}. "${ex}"`).join('\n')}`
      : '';

    const brandContext = `
Brand Name: ${brandSettings.brand_name}
Tone of Voice: ${brandSettings.tone_of_voice || 'Professional and engaging'}
Audience: ${brandSettings.audience || 'General audience'}
Summary: ${brandSettings.summary || 'N/A'}${examplesSection}
`.trim();

    // Build field-specific instructions
    let fieldInstructions = '';
    if (fieldType === 'header') {
      fieldInstructions = 'This is a headline/header text. Keep it short, punchy, and attention-grabbing (max 8-10 words). Make it bold and impactful.';
    } else if (fieldType === 'social_copy') {
      fieldInstructions = 'This is social media copy/description. Make it engaging, conversational, and optimized for social media (2-3 sentences max). Include personality and emotion.';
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

    const callOpenAIText = async (prompt: string, temperature: number) => {
      const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: OPENAI_MODEL,
          temperature,
          messages: [
            {
              role: 'system',
              content:
                'You are an expert marketing copywriter. Respond with concise, high-quality marketing copy that matches the brand voice. Never use quotes around your response, just return the raw text.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
        }),
      });

      if (!aiResponse.ok) {
        const errorText = await aiResponse.text();
        console.error('OpenAI API error:', errorText);
        throw new Error('AI text enhancement failed. Please try again.');
      }

      const completion = await aiResponse.json();
      return completion.choices?.[0]?.message?.content?.trim() ?? '';
    };

    let enhancedText = await callOpenAIText(userPrompt, 0.7);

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
      enhancedText = await callOpenAIText(retryPrompt.trim(), 0.3);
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

  // Fetch brand settings
  const { data: brandSettings, error: brandError } = await supabase
    .from('brand_settings')
    .select('*')
    .eq('workspace_id', campaign.workspace_id)
    .maybeSingle();

  if (brandError || !brandSettings) {
    throw new Error('Brand settings not found');
  }

  // Get industry profile
  const industryConfigs = industryConfigsData as Record<string, any>;
  const industryProfile = industryConfigs[industryToUse]?.aiProfile || industryConfigs['general']?.aiProfile;
  
  // Build tone and keywords
  const toneOfVoice = brandSettings.tone_of_voice || industryProfile?.toneOfVoice || 'professional, engaging';
  const keywords = industryProfile?.keywords || [];
  const avoidWords = industryProfile?.avoidWords || [];

  // Generate copy with OpenAI
  const openaiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openaiKey) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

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
Keywords to use: ${keywords.join(', ')}
Words to avoid: ${avoidWords.join(', ')}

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
  let generatedCopy = await callOpenAI(openaiKey, prompt);

  // Enforce rules with retry capability
  const regenerateField = async (field: string, stricterPrompt: string) => {
    const retryPrompt = `
${prompt}

RETRY: The ${field} did not meet requirements. ${stricterPrompt}

Return ONLY a JSON object with the corrected field.
`.trim();
    
    const retryResult = await callOpenAI(openaiKey, retryPrompt);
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
 * Call OpenAI and parse JSON response
 */
async function callOpenAI(apiKey: string, prompt: string): Promise<GeneratedCopy> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0.7,
      messages: [
        {
          role: 'system',
          content: 'You are an expert marketing copywriter. Always respond with valid JSON only, no markdown formatting.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('OpenAI API error:', errorText);
    throw new Error('AI text enhancement failed. Please try again.');
  }

  const completion = await response.json();
  const content = completion.choices?.[0]?.message?.content?.trim() ?? '';

  if (!content) {
    throw new Error('No content generated');
  }

  // Parse JSON (remove markdown code blocks if present)
  const cleanedContent = content.replace(/```json\n?|\n?```/g, '').trim();
  
  try {
    return JSON.parse(cleanedContent);
  } catch (e) {
    console.error('Failed to parse OpenAI response:', cleanedContent);
    throw new Error('Invalid JSON response from AI');
  }
}
