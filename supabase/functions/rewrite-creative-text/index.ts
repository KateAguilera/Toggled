import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { OpenAI } from 'https://deno.land/x/openai@v4.33.0/mod.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

const corsHeaders = getCorsHeaders();

const OPENAI_TEXT_MODEL = 'gpt-5-mini-2025-08-07';

function countWords(text: string): number {
  return (text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function clampHeaderConstraints(currentHeader: string) {
  const trimmed = (currentHeader || '').trim();
  return {
    exactWords: trimmed ? countWords(trimmed) : null,
    maxChars: trimmed ? trimmed.length : null,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing authorization header');

    // Auth verification
    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Service role client for DB operations
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const body = await req.json();
    const workspaceId = body?.workspaceId;
    const creativeId = body?.creativeId;

    console.log('[rewrite-creative-text] Request:', { workspaceId, creativeId });

    if (!workspaceId) throw new Error('workspaceId is required');
    if (!creativeId) throw new Error('creativeId is required');

    // SECURITY: Validate IDs are valid UUIDs to prevent injection
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_REGEX.test(workspaceId)) throw new Error('Invalid workspaceId format');
    if (!UUID_REGEX.test(creativeId)) throw new Error('Invalid creativeId format');

    // Verify user owns the workspace
    const { data: workspace, error: wsError } = await supabase
      .from('workspaces')
      .select('id, owner_id')
      .eq('id', workspaceId)
      .single();

    if (wsError || !workspace || workspace.owner_id !== user.id) {
      throw new Error('Access denied: you do not own this workspace');
    }

    // Fetch creative and verify it belongs to a campaign in this workspace
    const { data: creative, error: creativeError } = await supabase
      .from('creatives')
      .select('*, campaign:campaigns(workspace_id)')
      .eq('id', creativeId)
      .single();

    if (creativeError || !creative) {
      throw new Error('Creative not found');
    }

    // SECURITY: Verify the creative belongs to the claimed workspace
    if (creative.campaign?.workspace_id !== workspaceId) {
      throw new Error('Creative does not belong to this workspace');
    }

    console.log('[rewrite-creative-text] Creative loaded:', creative.layout_type);

    // Fetch brand settings
    const { data: brandSettings, error: brandError } = await supabase
      .from('brand_settings')
      .select('*')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (brandError || !brandSettings) {
      throw new Error('Brand settings not found');
    }

    console.log('[rewrite-creative-text] Brand settings loaded:', brandSettings.brand_name);

    // Determine creative role from layout_type
    let creativeRole = 'marketing creative';
    if (creative.layout_type.includes('teaser')) {
      creativeRole = 'teaser (soft introduction to hint at an offer)';
    } else if (creative.layout_type.includes('offer')) {
      creativeRole = 'offer (main promotional content with clear value)';
    } else if (creative.layout_type.includes('lastcall') || creative.layout_type.includes('reminder')) {
      creativeRole = 'reminder (urgency-driven last call message)';
    }

    // Build brand context for AI
    const brandContext = `
Brand Name: ${brandSettings.brand_name}
Tone of Voice: ${brandSettings.tone_of_voice || 'professional'}
Audience: ${brandSettings.audience || 'general'}
Summary: ${brandSettings.summary || 'A brand.'}
Values: ${(brandSettings.values || []).join(', ') || 'Not specified'}
`.trim();

    // Build AI prompt
    const headerNow = (creative.header_text || '').toString();
    const headerConstraints = clampHeaderConstraints(headerNow);
    const prompt = `
You are an expert copywriter. Rewrite the following Valentine's Day campaign creative text to match the brand's voice and style.

${brandContext}

Creative Type: ${creativeRole}

Current Text:
- Header: "${creative.header_text || ''}"
- Description: "${creative.description_text || ''}"
- CTA: "${creative.cta_text || ''}"

Instructions:
- Keep the Valentine's Day theme
- Match the brand's tone of voice and audience
- Maintain appropriate length for each field (header: short & punchy, description: 1-2 sentences, CTA: 2-4 words)
${headerConstraints.exactWords ? `- Header MUST be EXACTLY ${headerConstraints.exactWords} words` : ''}
${headerConstraints.maxChars ? `- Header MUST be MAX ${headerConstraints.maxChars} characters (including spaces)` : ''}
- For ${creativeRole}, ensure the message serves its purpose
- Return ONLY a JSON object with the three fields

Response format:
{
  "header_text": "rewritten header",
  "description_text": "rewritten description",
  "cta_text": "rewritten CTA"
}
`.trim();

    console.log('[rewrite-creative-text] Calling OpenAI...');

    const openai = new OpenAI({ apiKey: Deno.env.get('OPENAI_API_KEY') ?? '' });

    const callOpenAIJson = async (p: string, temperature: number) => {
      const chatCompletion = await openai.chat.completions.create({
        model: OPENAI_TEXT_MODEL,
        messages: [{ role: 'user', content: p }],
        temperature,
        max_tokens: 300,
      });
      const raw = chatCompletion.choices[0].message.content?.trim();
      if (!raw) throw new Error('AI returned no response');
      try {
        return JSON.parse(raw) as {
          header_text: string;
          description_text: string;
          cta_text: string;
        };
      } catch (_e) {
        console.error('[rewrite-creative-text] Failed to parse AI response:', raw);
        throw new Error('AI response was not valid JSON');
      }
    };

    let rewrittenText = await callOpenAIJson(prompt, 0.8);

    // If header constraints exist and are violated, retry once with a strict correction note.
    if (headerConstraints.exactWords || headerConstraints.maxChars) {
      const headerOut = (rewrittenText.header_text || '').toString().trim();
      const okWords = headerConstraints.exactWords
        ? countWords(headerOut) === headerConstraints.exactWords
        : true;
      const okChars = headerConstraints.maxChars
        ? headerOut.length <= headerConstraints.maxChars
        : true;

      if (!okWords || !okChars) {
        const retryPrompt = `
${prompt}

RETRY: Your header did not meet constraints.
Return JSON again. The header MUST be rewritten to satisfy:
${headerConstraints.exactWords ? `- EXACTLY ${headerConstraints.exactWords} words` : ''}
${headerConstraints.maxChars ? `- MAX ${headerConstraints.maxChars} characters` : ''}
`.trim();
        rewrittenText = await callOpenAIJson(retryPrompt, 0.3);
      }
    }

    // Update creative in database
    const { data: updatedCreative, error: updateError } = await supabase
      .from('creatives')
      .update({
        header_text: rewrittenText.header_text,
        description_text: rewrittenText.description_text,
        cta_text: rewrittenText.cta_text,
        updated_at: new Date().toISOString(),
      })
      .eq('id', creativeId)
      .select()
      .single();

    if (updateError || !updatedCreative) {
      console.error('[rewrite-creative-text] Update error:', updateError);
      throw new Error('Failed to update creative');
    }

    console.log('[rewrite-creative-text] Creative updated successfully');

    return new Response(
      JSON.stringify({
        success: true,
        creative: updatedCreative,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[rewrite-creative-text] Error:', error);
    
    const errorMessage = 'An error occurred during text rewriting';
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
