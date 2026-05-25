import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { validateUUID } from '../_shared/auth-utils.ts';
import { getTemplateRules } from '../_shared/template-rules-loader.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { callAnthropic } from '../_shared/anthropic-utils.ts';

const corsHeaders = getCorsHeaders();

// Copy generation constraints by format bucket (fallback when no template rules exist)
const HEADER_CONSTRAINTS = {
  story: { maxChars: 40, guidance: '1-2 short impactful words' },
  feed: { maxChars: 50, guidance: 'Punchy, attention-grabbing' },
  square: { maxChars: 60, guidance: 'Balanced, centered' },
  hero: { maxChars: 80, guidance: 'Can be longer' },
};

function inferFormatBucket(layoutType: string, aspectRatio: string | null | undefined): keyof typeof HEADER_CONSTRAINTS {
  const ar = (aspectRatio || '').toString().trim();
  if (ar === '9:16' || ar.includes('9:16')) return 'story';
  if (ar === '1:1' || ar.includes('1:1') || ar === '1080x1080') return 'square';
  if (ar === '4:5' || ar.includes('4:5') || ar === '1080x1350') return 'feed';
  if (ar === '16:9' || ar.includes('16:9')) return 'hero';

  // Public templates always set aspect_ratio, but keep a safe fallback.
  if (layoutType.startsWith('public:')) return 'feed';
  return 'square';
}

/**
 * Generate alternative header text options
 */
async function generateHeaderAlternatives(
  creative: any,
  campaign: any,
  brandDNA: any,
  count: number
): Promise<string[]> {
  const layoutType = typeof creative?.layout_type === 'string' ? creative.layout_type : '';
  const bucket = inferFormatBucket(layoutType, creative?.aspect_ratio);
  const baseConstraints = HEADER_CONSTRAINTS[bucket] || HEADER_CONSTRAINTS.square;

  const templateRules = layoutType ? getTemplateRules(layoutType) : null;
  const headerRules = templateRules?.copyRules?.header_text;

  const maxChars = typeof headerRules?.maxChars === 'number' ? headerRules.maxChars : baseConstraints.maxChars;
  const hardConstraints: string[] = [];
  if (typeof headerRules?.exactWords === 'number') {
    hardConstraints.push(`- EXACTLY ${headerRules.exactWords} words`);
  }
  if (typeof headerRules?.maxWords === 'number') {
    hardConstraints.push(`- Max ${headerRules.maxWords} words`);
  }

  const content = await callAnthropic({
    system: 'You are a marketing copywriter specializing in headlines. Generate concise, impactful alternatives.',
    userMessage: `Generate ${count} alternative headers for this creative:

Campaign: ${campaign.prompt}
Current header: ${creative.header_text || 'N/A'}
Layout: ${creative.layout_type} (${creative.aspect_ratio})
Brand: ${brandDNA.brand_name || 'Brand'}
Tagline: ${brandDNA.tagline || ''}
Tone: ${brandDNA.tone_of_voice || 'professional'}

CONSTRAINTS:
- ${baseConstraints.guidance}
- Max ${maxChars} characters
- Must fit cleanly in the template
${hardConstraints.length > 0 ? `\nHARD CONSTRAINTS (must obey exactly):\n${hardConstraints.join('\n')}` : ''}

Return valid JSON only as an array of strings:
["Header 1", "Header 2", "Header 3"]`,
  });
  
  // Extract JSON from markdown code blocks if present
  const jsonMatch = content.match(/```(?:json)?\s*(\[[\s\S]*\])\s*```/) || content.match(/(\[[\s\S]*\])/);
  if (!jsonMatch) {
    throw new Error('Failed to parse alternatives from AI response');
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

    console.log('Generating header alternatives for creative:', creativeId);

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
    const alternatives = await generateHeaderAlternatives(creative, creative.campaign, brandSettings, count);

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
    console.error('Error generating header alternatives:', error);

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




