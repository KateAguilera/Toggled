import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { callAnthropicVision } from '../_shared/anthropic-utils.ts';
import {
  AuthError,
  errorResponse,
  requireAuth,
  requireWorkspaceAccess,
  validateExternalUrl,
  validateUUID,
} from '../_shared/auth-utils.ts';

const corsHeaders = getCorsHeaders();

const VIBE_SLUGS = ['cool-girl', 'editorial-minimal', 'bold-promo'] as const;
type VibeSlug = (typeof VIBE_SLUGS)[number];

const STYLE_PROMPT = `You analyze 1-5 reference images for a beauty brand onboarding flow.

Reply with ONLY a single JSON object — no markdown fences, no other text:
{"primary_hex":"#RRGGBB","secondary_hex":"#RRGGBB","brand_vibe":"cool-girl"|"editorial-minimal"|"bold-promo"}

Rules:
- primary_hex: dominant brand or accent colour as 6-digit hex with leading #.
- secondary_hex: supporting colour (background tendency, second accent) as 6-digit hex with leading #.
- brand_vibe must be exactly one of these slugs:
  - cool-girl — warm, curated, personality-driven, playful fashion-forward moodboards
  - editorial-minimal — clean, magazine-like, lots of whitespace, understated premium
  - bold-promo — high contrast, loud typography, promotional poster energy

Base your answer on the combined look of all images.`;

function extractJsonObject(text: string): unknown | null {
  const trimmed = text.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

function isHex6(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value.trim());
}

function normalizeVibe(raw: unknown): VibeSlug | null {
  if (typeof raw !== 'string') return null;
  const t = raw.trim().toLowerCase().replace(/_/g, '-');
  if ((VIBE_SLUGS as readonly string[]).includes(t)) return t as VibeSlug;
  return null;
}

function parseStyleResult(text: string): { primary_hex: string; secondary_hex: string; brand_vibe: VibeSlug } {
  const parsed = extractJsonObject(text);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Model did not return valid JSON');
  }
  const o = parsed as Record<string, unknown>;
  const primary = isHex6(o.primary_hex) ? o.primary_hex.trim() : null;
  const secondary = isHex6(o.secondary_hex) ? o.secondary_hex.trim() : null;
  const vibe = normalizeVibe(o.brand_vibe);
  if (!primary || !secondary || !vibe) {
    throw new Error('JSON missing valid primary_hex, secondary_hex, or brand_vibe');
  }
  return { primary_hex: primary, secondary_hex: secondary, brand_vibe: vibe };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const { user, supabaseAuth } = await requireAuth(req);

    const apiKey = Deno.env.get('OPENAI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'AI service not configured' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const body = await req.json();
    const workspaceId = validateUUID(body?.workspaceId, 'workspaceId');
    await requireWorkspaceAccess(supabaseAuth, workspaceId, user.id);

    const rawUrls = body?.imageUrls;
    if (!Array.isArray(rawUrls) || rawUrls.length < 1 || rawUrls.length > 5) {
      throw new AuthError('imageUrls must be an array of 1–5 strings', 400);
    }

    const imageUrls: string[] = [];
    for (const u of rawUrls) {
      if (typeof u !== 'string' || !u.trim()) {
        throw new AuthError('Each imageUrl must be a non-empty string', 400);
      }
      validateExternalUrl(u.trim());
      imageUrls.push(u.trim());
    }

    const userContent: Array<{ type: 'text'; text: string } | { type: 'image'; url: string }> = [
      { type: 'text', text: STYLE_PROMPT },
      ...imageUrls.map((url) => ({ type: 'image' as const, url })),
    ];

    const rawText = await callAnthropicVision({
      apiKey,
      userContent,
      maxTokens: 256,
      model: 'gpt-4o-mini',
      imageDetail: 'low',
    });

    let style: { primary_hex: string; secondary_hex: string; brand_vibe: VibeSlug };
    try {
      style = parseStyleResult(rawText);
    } catch (parseErr) {
      const msg = parseErr instanceof Error ? parseErr.message : 'Parse failed';
      return new Response(
        JSON.stringify({ error: `Could not parse style result: ${msg}` }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    return new Response(JSON.stringify({ style }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err, corsHeaders);
    }
    console.error('[extract-onboarding-reference-style]', err);
    return errorResponse(err, corsHeaders);
  }
});
