import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { callAnthropic } from '../_shared/anthropic-utils.ts';
import {
  AuthError,
  createServiceClient,
  errorResponse,
  requireWorkspaceAccess,
  validateUUID,
} from '../_shared/auth-utils.ts';

const corsHeaders = getCorsHeaders();

const LAYOUT_FAMILIES = ['editorial-minimal', 'cool-girl', 'bold-promo'] as const;
type LayoutFamily = (typeof LAYOUT_FAMILIES)[number];

const LAYOUT_TEMPLATES = ['float', 'bottom-strip', 'announcement', 'duo'] as const;
type LayoutTemplate = (typeof LAYOUT_TEMPLATES)[number];

interface InterpretedContentIdea {
  headline: string;
  subheading: string;
  cta_text: string;
  layout_family: LayoutFamily;
  layout_template: LayoutTemplate;
  layout_type: string;
  creative_direction: string;
}

function stripMarkdownCodeFences(value: string): string {
  return value
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function extractJsonObjectCandidate(value: string): string | null {
  if (!value) return null;
  const start = value.indexOf('{');
  const end = value.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  return value.slice(start, end + 1).trim();
}

function clampFamily(raw: unknown): LayoutFamily {
  if (typeof raw !== 'string') return 'bold-promo';
  const t = raw.trim().toLowerCase();
  return (LAYOUT_FAMILIES as readonly string[]).includes(t) ? t as LayoutFamily : 'bold-promo';
}

function clampTemplate(raw: unknown): LayoutTemplate {
  if (typeof raw !== 'string') return 'float';
  const t = raw.trim().toLowerCase();
  return (LAYOUT_TEMPLATES as readonly string[]).includes(t) ? t as LayoutTemplate : 'float';
}

function asNonEmptyString(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  const s = value.trim();
  if (!s) return fallback;
  return s.slice(0, maxLen);
}

async function interpretWithModel(
  idea: string,
  brandSummary: string,
): Promise<Omit<InterpretedContentIdea, 'layout_family' | 'layout_template'> & {
  layout_family: string;
  layout_template: string;
}> {
  const system = `You output ONLY valid JSON. No markdown, no code fences, no preamble or explanation.

Return a single JSON object with exactly these keys (all strings):
- headline: short punchy headline for a social graphic (max ~80 chars)
- subheading: supporting line (max ~160 chars)
- cta_text: button CTA (max ~40 chars)
- layout_family: one of: editorial-minimal | cool-girl | bold-promo
- layout_template: one of: float | bottom-strip | announcement | duo
- layout_type: a short prose layout brief for designers (max ~200 chars), e.g. "hero left, copy stack right"
- creative_direction: mood, composition, and lighting notes (aim for max ~400 chars of prose; stay concise if you add seasonal detail)

Seasonal and holiday themes (creative_direction only):
- Read the user's idea (not only brand context). If it clearly implies a seasonal, holiday, or cultural theme—e.g. Halloween, Christmas, Valentine's / Valentine's Day, Easter, summer, winter holidays, back-to-school, New Year, etc.—detect it and enrich creative_direction with mood, copy tone, lighting, and composition notes that express that theme on top of the brand from the brand context.
- Brand colours, fonts, and identity always stay primary. The theme comes through in copy tone, overall mood, subtle accents, and composition direction—not by replacing the brand palette or typography.
- Guidance examples (adapt to the idea; do not copy verbatim): Halloween—dark moody overlays or gradients, spooky or playful copy tone, gothic or high-contrast compositional energy, while keeping brand colours as the primary palette. Christmas—warm festive accents and celebratory tone layered on brand primaries. Valentine's—romantic, soft energy in mood and composition without overriding brand colours.
- Never instruct the layout or visuals to swap brand colours for a full holiday palette; only add seasonal accent, tone, mood, and composition on top of brand primaries.
- When a seasonal/holiday cue is present, creative_direction MUST include an explicit short sentence in natural prose: that brand colours and fonts stay primary, and the named theme appears as a subtle accent layer (e.g. "Keep brand colours and fonts as primary; apply Halloween mood as a subtle accent layer."—use the actual theme name, not brackets).
- If the idea has no clear seasonal/holiday/thematic cue, do not invent one; keep creative_direction as general mood, composition, and lighting aligned with the brand—omit the accent-layer boilerplate.

Choose layout_family and layout_template to match the user's idea and brand vibe.`;

  const userMessage = `Brand context (may be sparse):\n${brandSummary}\n\nUser content idea:\n${idea}`;

  const raw = await callAnthropic({
    system,
    userMessage,
    maxTokens: 900,
    temperature: 0.25,
  });

  const stripped = stripMarkdownCodeFences(raw);
  const candidate = extractJsonObjectCandidate(stripped) ?? stripped;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    throw new Error('Model returned invalid JSON');
  }

  return {
    headline: asNonEmptyString(parsed.headline, 'Your message', 120),
    subheading: asNonEmptyString(parsed.subheading, '', 200),
    cta_text: asNonEmptyString(parsed.cta_text, 'Learn more', 48),
    layout_family: typeof parsed.layout_family === 'string' ? parsed.layout_family : 'bold-promo',
    layout_template: typeof parsed.layout_template === 'string' ? parsed.layout_template : 'float',
    layout_type: asNonEmptyString(parsed.layout_type, 'balanced social square', 220),
    creative_direction: asNonEmptyString(
      parsed.creative_direction,
      'Clean, on-brand social creative.',
      450,
    ),
  };
}

function buildBrandSummary(row: Record<string, unknown> | null): string {
  if (!row) return '(No brand settings yet.)';
  const parts: string[] = [];
  const name = row.business_name ?? row.brand_name;
  if (typeof name === 'string' && name.trim()) parts.push(`Business: ${name.trim()}`);
  const vibe = row.brand_vibe ?? row.tone_of_voice ?? row.tone;
  if (typeof vibe === 'string' && vibe.trim()) parts.push(`Vibe/tone: ${vibe.trim()}`);
  if (typeof row.industry === 'string' && row.industry.trim()) {
    parts.push(`Industry: ${row.industry.trim()}`);
  }
  if (typeof row.summary === 'string' && row.summary.trim()) {
    parts.push(`Summary: ${row.summary.trim().slice(0, 400)}`);
  }
  return parts.length ? parts.join('\n') : '(Brand settings exist but many fields are empty.)';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new AuthError('Missing authorization header', 401);
    }

    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) {
      throw new AuthError('Not authenticated', 401);
    }

    const body = await req.json() as { workspaceId?: unknown; idea?: unknown };
    const workspaceId = typeof body.workspaceId === 'string' ? body.workspaceId.trim() : '';
    const idea = typeof body.idea === 'string' ? body.idea.trim() : '';

    if (!workspaceId) {
      throw new AuthError('Missing workspaceId', 400);
    }
    validateUUID(workspaceId, 'workspaceId');
    if (!idea) {
      throw new AuthError('Missing or empty idea', 400);
    }
    if (idea.length > 4000) {
      throw new AuthError('Idea is too long (max 4000 characters)', 400);
    }

    const supabaseService = createServiceClient();
    await requireWorkspaceAccess(supabaseService, workspaceId, user.id);

    const { data: brandSettings, error: brandError } = await supabaseService
      .from('brand_settings')
      .select(
        'brand_name, business_name, brand_vibe, tone_of_voice, tone, industry, summary, primary_colour, font_family',
      )
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (brandError) {
      console.warn('[interpret-ai-content-idea] brand_settings:', brandError.message);
    }

    const brandSummary = buildBrandSummary(
      brandSettings && typeof brandSettings === 'object'
        ? brandSettings as Record<string, unknown>
        : null,
    );

    const rawResult = await interpretWithModel(idea, brandSummary);

    const result: InterpretedContentIdea = {
      headline: rawResult.headline,
      subheading: rawResult.subheading,
      cta_text: rawResult.cta_text,
      layout_family: clampFamily(rawResult.layout_family),
      layout_template: clampTemplate(rawResult.layout_template),
      layout_type: rawResult.layout_type,
      creative_direction: rawResult.creative_direction,
    };

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('[interpret-ai-content-idea]', error);
    return errorResponse(error, corsHeaders);
  }
});
