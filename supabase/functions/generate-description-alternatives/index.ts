import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { validateUUID } from '../_shared/auth-utils.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

const corsHeaders = getCorsHeaders();

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');

// Copy generation constraints by layout type
const DESCRIPTION_CONSTRAINTS = {
  story: { maxChars: 100, guidance: '1-2 short lines' },
  feed: { maxChars: 120, guidance: '2-3 short lines' },
  square: { maxChars: 140, guidance: '2-3 lines' },
  hero: { maxChars: 160, guidance: '2-4 lines' },
};

/**
 * Generate alternative description text options
 */
async function generateDescriptionAlternatives(
  creative: any,
  campaign: any,
  brandDNA: any,
  count: number
): Promise<string[]> {
  const constraints = DESCRIPTION_CONSTRAINTS[creative.layout_type as keyof typeof DESCRIPTION_CONSTRAINTS] || DESCRIPTION_CONSTRAINTS.square;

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
          content: 'You are a marketing copywriter specializing in concise descriptions. Generate clear, compelling alternatives.',
        },
        {
          role: 'user',
          content: `Generate ${count} alternative descriptions for this creative:

Campaign: ${campaign.prompt}
Header: ${creative.header_text || 'N/A'}
Current description: ${creative.description_text || 'N/A'}
Layout: ${creative.layout_type} (${creative.aspect_ratio})
Brand: ${brandDNA.brand_name || 'Brand'}
Tone: ${brandDNA.tone_of_voice || 'professional'}

CONSTRAINTS:
- ${constraints.guidance}
- Max ${constraints.maxChars} characters
- Must fit cleanly in the template
- No long paragraphs

Return valid JSON only as an array of strings:
["Description 1", "Description 2", "Description 3"]`,
        },
      ],
      temperature: 0.8,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.statusText}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;
  
  // Extract JSON from markdown code blocks if present
  const jsonMatch = content.match(/```(?:json)?\s*(\[[\s\S]*\])\s*```/) || content.match(/(\[[\s\S]*\])/);
  if (!jsonMatch) {
    throw new Error('Failed to parse alternatives from OpenAI response');
  }

  return JSON.parse(jsonMatch[1]);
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
    const { creativeId } = body;
    // SECURITY: Clamp count to prevent abuse (expensive AI calls)
    const count = Math.min(Math.max(Number(body.count) || 3, 1), 10);

    if (!creativeId) {
      throw new Error('Missing required field: creativeId');
    }
    validateUUID(creativeId, 'creativeId');

    console.log('Generating description alternatives for creative:', creativeId);

    // Fetch creative with campaign
    const { data: creative, error: creativeError } = await supabase
      .from('creatives')
      .select('*, campaign:campaigns(*)')
      .eq('id', creativeId)
      .single();

    if (creativeError) throw new Error(`Failed to fetch creative: ${creativeError.message}`);

    // Verify user owns the workspace
    const workspaceId = creative.campaign?.workspace_id;
    const { data: workspace, error: wsError } = await supabase
      .from('workspaces')
      .select('id, owner_id')
      .eq('id', workspaceId)
      .single();

    if (wsError || !workspace || workspace.owner_id !== user.id) {
      throw new Error('Access denied: you do not own this workspace');
    }

    // Fetch Brand DNA
    const { data: brandSettings, error: brandError } = await supabase
      .from('brand_settings')
      .select('*')
      .eq('workspace_id', creative.campaign.workspace_id)
      .single();

    if (brandError) throw new Error(`Failed to fetch brand settings: ${brandError.message}`);

    // Generate alternatives
    const alternatives = await generateDescriptionAlternatives(creative, creative.campaign, brandSettings, count);

    console.log('Generated alternatives:', alternatives.length);

    return new Response(
      JSON.stringify({
        success: true,
        alternatives,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error generating description alternatives:', error);

    // SECURITY: Only expose safe, expected error messages to the client
    const safeMessages = [
      'Missing authorization header',
      'Not authenticated',
      'Missing required field: creativeId',
      'Invalid creativeId format',
      'Access denied: you do not own this workspace',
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




