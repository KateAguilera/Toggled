import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const OPENAI_MODEL = 'gpt-4o-mini';

const normalizeStringArray = (value: unknown): string[] => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/[,#]/)
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
  return [];
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    // Create client for auth verification (with user token)
    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) {
      throw new Error('Not authenticated');
    }

    // Create client with service role for database operations (bypasses RLS)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const body = await req.json();
    const workspaceId = body?.workspaceId ?? body?.workspace_id;
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';

    if (!workspaceId) {
      throw new Error('workspaceId is required');
    }
    if (!prompt) {
      throw new Error('prompt is required');
    }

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

    const contentExamples = Array.isArray(brandSettings.content_examples) 
      ? brandSettings.content_examples.filter(Boolean) 
      : [];
    
    const examplesSection = contentExamples.length > 0
      ? `\n\nExamples of the brand's best content:\n${contentExamples.map((ex, i) => `${i + 1}. "${ex}"`).join('\n')}`
      : '';

    const brandSummary = `
Brand Name: ${brandSettings.brand_name}
Tone of Voice: ${brandSettings.tone_of_voice || 'Not provided'}
Audience: ${brandSettings.audience || 'Not provided'}
Summary: ${brandSettings.summary || 'Not provided'}
Primary Colour: ${brandSettings.primary_colour || 'Not provided'}
Secondary Colour: ${brandSettings.secondary_colour || 'Not provided'}
Palette: ${(brandSettings.colours || []).join(', ') || 'Not provided'}
Values: ${(brandSettings.values || []).join(', ') || 'Not provided'}${examplesSection}
`.trim();

    const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        temperature: 0.65,
        messages: [
          {
            role: 'system',
            content:
              'You are an elite marketing strategist. Reply ONLY with valid JSON. Never include Markdown fences. Create concise, high-impact marketing copy.',
          },
          {
            role: 'user',
            content: `
You are generating ONE compelling marketing post for this brand.

Brand context:
${brandSummary}

Creative brief:
${prompt}

${contentExamples.length > 0 ? `IMPORTANT: Use the provided content examples above to match the brand's writing style, tone, and format.` : ''}

Respond with JSON using this schema:
{
  "variations": [
    {
      "title": "Short compelling headline",
      "hook": "Optional hook sentence",
      "body": "Main body copy in 2-3 sentences",
      "cta": "Clear call-to-action",
      "hashtags": ["#tag1", "#tag2", "#tag3"],
      "imagePrompt": "Optional visual direction aligned with the brand"
    }
  ]
}
Create the best possible post that captures the brand's voice and meets the creative brief.
`.trim(),
          },
        ],
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      throw new Error(`OpenAI error: ${errorText}`);
    }

    const completion = await aiResponse.json();
    const rawContent = completion.choices?.[0]?.message?.content ?? '';
    const cleaned = rawContent.replace(/```json/g, '').replace(/```/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (err) {
      console.error('Failed to parse AI response', cleaned);
      throw new Error('AI response was not valid JSON');
    }

    const variations = Array.isArray(parsed?.variations) ? parsed.variations : [];
    if (variations.length === 0) {
      throw new Error('No variations generated');
    }

    const brandSnapshot = {
      brand_name: brandSettings.brand_name,
      tone_of_voice: brandSettings.tone_of_voice,
      audience: brandSettings.audience,
      summary: brandSettings.summary,
      colours: brandSettings.colours,
      primary_colour: brandSettings.primary_colour,
      secondary_colour: brandSettings.secondary_colour,
    };

    const defaultImagePrompt = `Create a ${brandSettings.brand_name} visual using ${(
      brandSettings.colours || []
    )
      .slice(0, 3)
      .join(', ') || 'brand colours'} with a ${brandSettings.tone_of_voice || 'professional'} tone.`;

    const rows = variations.map((variation: Record<string, any>) => {
      return {
        workspace_id: workspaceId,
        type: 'text',
        input: {
          prompt,
          brand_snapshot: brandSnapshot,
        },
        output: variation,
      };
    });

    const { data: inserted, error: insertError } = await supabase
      .from('generated_content')
      .insert(rows)
      .select('*');

    if (insertError) {
      throw insertError;
    }

    return new Response(
      JSON.stringify({ success: true, generated: inserted }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('generate-content-lab error:', error);
    
    // Better error message extraction
    let errorMessage = 'Unexpected error';
    
    if (error instanceof Error) {
      errorMessage = error.message;
    } else if (typeof error === 'object' && error !== null) {
      errorMessage = JSON.stringify(error);
    } else if (typeof error === 'string') {
      errorMessage = error;
    }
    
    console.error('generate-content-lab error message:', errorMessage);
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});


