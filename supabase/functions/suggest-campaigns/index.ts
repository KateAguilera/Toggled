import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { validateUUID } from '../_shared/auth-utils.ts';

const corsHeaders = getCorsHeaders();

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');

interface CampaignSuggestion {
  title: string;
  description: string;
  suggestedPrompt: string;
}

/**
 * Generate campaign suggestions based on Brand DNA
 */
async function suggestCampaigns(brandDNA: any): Promise<CampaignSuggestion[]> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-5-mini-2025-08-07',
      messages: [
        {
          role: 'system',
          content: 'You are a marketing strategist who generates creative campaign ideas based on business context.',
        },
        {
          role: 'user',
          content: `Based on this business, suggest 3-6 marketing campaign ideas:

Brand: ${brandDNA.brand_name || 'Brand'}
Domain: ${brandDNA.domain || 'N/A'}
Tagline: ${brandDNA.tagline || 'N/A'}
Values: ${(brandDNA.brand_values || []).join(', ') || 'N/A'}
Audience: ${brandDNA.audience || 'general audience'}
Tone: ${brandDNA.tone_of_voice || 'professional'}

For each campaign, provide:
- title: Short, catchy campaign title
- description: 1-2 sentences describing the campaign
- suggestedPrompt: What a user would type to generate this campaign (natural language)

Return valid JSON only:
{
  "suggestions": [
    {
      "title": "Campaign Title",
      "description": "Campaign description",
      "suggestedPrompt": "User prompt"
    }
  ]
}`,
        },
      ],
      temperature: 0.9,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.statusText}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;
  
  // Extract JSON from markdown code blocks if present
  const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/) || content.match(/(\{[\s\S]*\})/);
  if (!jsonMatch) {
    throw new Error('Failed to parse suggestions from OpenAI response');
  }

  const parsed = JSON.parse(jsonMatch[1]);
  return parsed.suggestions || [];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing authorization header');

    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const body = await req.json();
    const { workspaceId } = body;

    if (!workspaceId) {
      throw new Error('Missing required field: workspaceId');
    }
    validateUUID(workspaceId, 'workspaceId');

    // Verify user owns this workspace
    const { data: wsCheck, error: wsCheckError } = await supabase
      .from('workspaces')
      .select('id, owner_id')
      .eq('id', workspaceId)
      .single();

    if (wsCheckError || !wsCheck || wsCheck.owner_id !== user.id) {
      throw new Error('Workspace not found or access denied');
    }

    console.log('Generating campaign suggestions for workspace:', workspaceId);

    // Fetch Brand DNA
    const { data: brandSettings, error: brandError } = await supabase
      .from('brand_settings')
      .select('*')
      .eq('workspace_id', workspaceId)
      .single();

    if (brandError) throw new Error(`Failed to fetch brand settings: ${brandError.message}`);

    // Generate suggestions
    const suggestions = await suggestCampaigns(brandSettings);

    console.log('Generated suggestions:', suggestions.length);

    return new Response(
      JSON.stringify({
        success: true,
        suggestions,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error generating campaign suggestions:', error);

    // SECURITY: Only expose safe, expected error messages to the client
    const safeMessages = [
      'Missing authorization header',
      'Not authenticated',
      'Missing required field: workspaceId',
      'Workspace not found or access denied',
    ];
    const rawMessage = error instanceof Error ? error.message : '';
    const errorMessage = safeMessages.includes(rawMessage) ? rawMessage : 'An error occurred. Please try again.';

    return new Response(
      JSON.stringify({
        error: errorMessage,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

