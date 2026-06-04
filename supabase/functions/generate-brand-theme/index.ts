import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import {
  AuthError,
  errorResponse,
  requireAuth,
  requireWorkspaceAccess,
  validateUUID,
} from '../_shared/auth-utils.ts';
import { callAnthropic, callAnthropicVision } from '../_shared/anthropic-utils.ts';

const corsHeaders = getCorsHeaders();

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type HeadingStyle =
  | 'light-editorial'
  | 'bold-uppercase'
  | 'modern-medium'
  | 'serif-elegant'
  | 'heavy-condensed';

interface GeneratedThemeCache {
  baseThemeId: 'studio-minimal' | 'downtown-muse' | 'night-luxe';
  backgroundColor: string;
  textColor: string;
  mutedTextColor: string;
  accentColor: string;
  surfaceColor: string;
  borderColor: string;
  heroOverlay: string;
  promoVariant: 'stacked' | 'fullbleed';
  ctaRadiusClass: string;
  radiusCard: string;
  innerSpacing: number;
  headingStyle: HeadingStyle;
  imageBrightness: number;
  imageContrast: number;
  imageSaturation: number;
  fontFamily?: string;
  generatedAt: string;
}

// ---------------------------------------------------------------------------
// Validation — strict, so bad AI output never reaches the renderer
// ---------------------------------------------------------------------------

const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;
const HEADING_STYLES = new Set<string>([
  'light-editorial', 'bold-uppercase', 'modern-medium', 'serif-elegant', 'heavy-condensed',
]);
const BASE_THEME_IDS = new Set<string>(['studio-minimal', 'downtown-muse', 'night-luxe']);
const PROMO_VARIANTS = new Set<string>(['stacked', 'fullbleed']);
const CTA_RADIUS_CLASSES = new Set<string>(['rounded-full', 'rounded-sm', 'rounded-none']);

function extractJsonObject(text: string): unknown {
  const t = text.trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence?.[1]?.trim() ?? t;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try { return JSON.parse(candidate.slice(start, end + 1)); } catch { return null; }
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || isNaN(v)) return fallback;
  return Math.min(max, Math.max(min, v));
}

/** Expand 3-digit hex (#RGB) to 6-digit (#RRGGBB), or return as-is. */
function normalizeHex(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (HEX_REGEX.test(s)) return s;
  const short = /^#([0-9a-fA-F]{3})$/.exec(s);
  if (short) {
    const [, h] = short;
    return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`;
  }
  return null;
}

/** Snap a number to the nearest allowed spacing value. */
function snapSpacing(v: unknown): number {
  const ORDERED = [16, 20, 24, 28];
  const n = typeof v === 'number' && !isNaN(v) ? v : 20;
  return ORDERED.reduce((prev, cur) => Math.abs(cur - n) < Math.abs(prev - n) ? cur : prev);
}

/** Snap radiusCard to nearest allowed pixel value. */
function snapRadiusCard(v: unknown): string {
  const ORDERED = [16, 24, 32];
  const n = typeof v === 'string'
    ? parseInt(v, 10)
    : typeof v === 'number' ? v : 24;
  const closest = ORDERED.reduce((prev, cur) => Math.abs(cur - n) < Math.abs(prev - n) ? cur : prev);
  return `${closest}px`;
}

function validateTheme(raw: unknown, fontFamily: string | undefined): GeneratedThemeCache | null {
  if (!raw || typeof raw !== 'object') return null;
  const t = raw as Record<string, unknown>;

  const colourFields = [
    'backgroundColor', 'textColor', 'mutedTextColor',
    'accentColor', 'surfaceColor', 'borderColor',
  ] as const;
  const normalizedColors: Record<string, string> = {};
  for (const field of colourFields) {
    const hex = normalizeHex(t[field]);
    if (!hex) {
      console.warn(`[generate-brand-theme] validation failed: ${field} =`, t[field]);
      return null;
    }
    normalizedColors[field] = hex;
  }

  if (!BASE_THEME_IDS.has(t.baseThemeId as string)) {
    console.warn('[generate-brand-theme] validation failed: baseThemeId =', t.baseThemeId);
    return null;
  }
  if (!HEADING_STYLES.has(t.headingStyle as string)) {
    console.warn('[generate-brand-theme] validation failed: headingStyle =', t.headingStyle);
    return null;
  }
  if (!PROMO_VARIANTS.has(t.promoVariant as string)) {
    console.warn('[generate-brand-theme] validation failed: promoVariant =', t.promoVariant);
    return null;
  }
  // CTA radius: snap to nearest valid value instead of rejecting
  const ctaRadius = CTA_RADIUS_CLASSES.has(t.ctaRadiusClass as string)
    ? (t.ctaRadiusClass as string)
    : 'rounded-sm';

  // heroOverlay: accept any non-empty string; fall back to a safe gradient
  const heroOverlay = typeof t.heroOverlay === 'string' && t.heroOverlay.trim().length > 5
    ? t.heroOverlay.trim()
    : 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)';

  return {
    baseThemeId: t.baseThemeId as GeneratedThemeCache['baseThemeId'],
    backgroundColor: normalizedColors.backgroundColor,
    textColor: normalizedColors.textColor,
    mutedTextColor: normalizedColors.mutedTextColor,
    accentColor: normalizedColors.accentColor,
    surfaceColor: normalizedColors.surfaceColor,
    borderColor: normalizedColors.borderColor,
    heroOverlay,
    promoVariant: t.promoVariant as 'stacked' | 'fullbleed',
    ctaRadiusClass: ctaRadius,
    radiusCard: snapRadiusCard(t.radiusCard),
    innerSpacing: snapSpacing(t.innerSpacing),
    headingStyle: t.headingStyle as HeadingStyle,
    imageBrightness: clampNum(t.imageBrightness, 0.8, 1.1, 1.0),
    imageContrast: clampNum(t.imageContrast, 0.9, 1.2, 1.0),
    imageSaturation: clampNum(t.imageSaturation, 0.7, 1.15, 1.0),
    fontFamily: fontFamily || undefined,
    generatedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// URL signing — re-sign Supabase storage URLs so vision can reach them
// ---------------------------------------------------------------------------

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

/**
 * If a URL points to this project's Supabase storage, issue a fresh 10-min
 * signed URL. Other URLs are returned unchanged.
 */
async function ensureVisionUrl(url: string): Promise<string> {
  try {
    const u = new URL(url);
    const supabaseHost = new URL(SUPABASE_URL).hostname;
    if (u.hostname !== supabaseHost) return url;

    // Path: /storage/v1/object/{type}/{bucket}/{...path}
    const match = u.pathname.match(/^\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/(.+)/);
    if (!match) return url;
    const [, bucket, objectPath] = match;

    const signResp = await fetch(
      `${SUPABASE_URL}/storage/v1/object/sign/${bucket}/${objectPath}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expiresIn: 600 }),
      },
    );
    if (!signResp.ok) return url;
    const { signedURL } = await signResp.json() as { signedURL?: string };
    return signedURL ? `${SUPABASE_URL}${signedURL}` : url;
  } catch {
    return url;
  }
}

// ---------------------------------------------------------------------------
// Layout family → base theme ID
// ---------------------------------------------------------------------------

const LAYOUT_TO_BASE_THEME: Record<string, string> = {
  'editorial-minimal': 'studio-minimal',
  'cool-girl': 'downtown-muse',
  'bold-promo': 'night-luxe',
};

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

const VISION_PROMPT = `Analyse these brand reference images and return ONLY a JSON object (no markdown, no extra text):
{
  "composition": "minimal-whitespace" | "dense-layered" | "balanced",
  "colorMood": "warm" | "cool" | "neutral" | "high-contrast",
  "typographyPersonality": "editorial-light" | "bold-uppercase" | "modern-medium" | "serif-elegant" | "heavy-condensed",
  "imageRelationship": "text-overlaid" | "text-beside" | "text-separate",
  "overallEnergy": "calm" | "dynamic" | "luxury" | "playful" | "authoritative"
}`;

function buildThemePrompt(params: {
  primaryColour: string;
  secondaryColour: string;
  fontFamily: string;
  layoutFamily: string;
  brandVibe: string;
  toneOfVoice: string;
  industry: string;
  visualStyle: string;
}): string {
  const baseThemeId = LAYOUT_TO_BASE_THEME[params.layoutFamily] ?? 'studio-minimal';
  return `You are a visual design system generator for a social media content platform.

Given a brand's identity fingerprint, generate a complete visual theme as a JSON object.
Output ONLY valid JSON. No markdown. No explanation. No comments.

Brand fingerprint:
- Primary colour: ${params.primaryColour}
- Secondary colour: ${params.secondaryColour}
- Preferred font: ${params.fontFamily || 'not specified'}
- Layout family: ${params.layoutFamily || 'editorial-minimal'}
- Brand vibe: ${params.brandVibe || 'editorial_minimal'}
- Tone of voice: ${params.toneOfVoice || 'professional'}
- Industry: ${params.industry || 'not specified'}
${params.visualStyle ? `- Visual style from reference images: ${params.visualStyle}` : ''}

DESIGN RULES:
1. baseThemeId MUST be exactly "${baseThemeId}" — do not change this.
2. headingStyle must be exactly one of these five values:
   "light-editorial"  — thin weight, refined, tight tracking. For editorial, luxury, lifestyle brands with calm presence.
   "bold-uppercase"   — maximum weight, ALL CAPS, tight tracking. For bold fashion, nightlife, high-energy brands.
   "modern-medium"    — medium weight, moderate tracking. For contemporary, accessible, tech-forward brands.
   "serif-elegant"    — light weight, minimal tracking. For heritage, wellness, premium artisan brands. Pairs with serif fonts.
   "heavy-condensed"  — bold, compressed, ALL CAPS. For promotional, streetwear, fitness, direct-response brands.
3. promoVariant: "stacked" for lifestyle/luxury/editorial/wellness. "fullbleed" for bold fashion/nightlife/promo brands.
4. ctaRadiusClass: "rounded-full" for soft/feminine/wellness/friendly. "rounded-sm" for modern/neutral. "rounded-none" for clinical/editorial/minimal/sharp/architectural brands.
5. accentColor MUST equal the brand primaryColour (${params.primaryColour}) — copy it exactly.
6. backgroundColor and textColor MUST pass WCAG AA contrast (min 4.5:1 for body text).
7. radiusCard: "16px" for sharp/clinical/architectural, "24px" for balanced/neutral, "32px" for soft/rounded/friendly.
8. innerSpacing: 16 for dense/editorial, 20 for balanced, 24 for airy/luxury, 28 for very spacious/high-whitespace.
9. All colour values must be 6-digit hex codes starting with #.
10. heroOverlay must be a valid CSS linear-gradient string.

Required JSON structure (output this exact structure with no additional keys):
{
  "baseThemeId": "${baseThemeId}",
  "backgroundColor": "#xxxxxx",
  "textColor": "#xxxxxx",
  "mutedTextColor": "#xxxxxx",
  "accentColor": "${params.primaryColour}",
  "surfaceColor": "#xxxxxx",
  "borderColor": "#xxxxxx",
  "heroOverlay": "linear-gradient(to top, rgba(R,G,B,0.X), transparent)",
  "promoVariant": "stacked or fullbleed",
  "ctaRadiusClass": "rounded-full or rounded-sm or rounded-none",
  "radiusCard": "16px or 24px or 32px",
  "innerSpacing": 16 or 20 or 24 or 28,
  "headingStyle": "one of five styles above",
  "imageBrightness": 0.85 to 1.05,
  "imageContrast": 0.95 to 1.15,
  "imageSaturation": 0.75 to 1.10
}`;
}

// ---------------------------------------------------------------------------
// Main handler
// ---------------------------------------------------------------------------

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return handleCorsPreFlight();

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

    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    const workspaceId = validateUUID(body?.workspaceId, 'workspaceId');
    await requireWorkspaceAccess(supabaseAuth, workspaceId, user.id);

    // ------------------------------------------------------------------
    // Load brand settings
    // ------------------------------------------------------------------
    const { data: settings, error: settingsError } = await supabaseAuth
      .from('brand_settings')
      .select('primary_colour, secondary_colour, font_family, layout_family, brand_vibe, tone_of_voice, industry')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (settingsError) {
      console.error('[generate-brand-theme] brand_settings error:', settingsError.message);
      return new Response(
        JSON.stringify({ error: 'Failed to load brand settings' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const primaryColour = (typeof settings?.primary_colour === 'string' ? settings.primary_colour.trim() : '') || '#4F46E5';
    const secondaryColour = (typeof settings?.secondary_colour === 'string' ? settings.secondary_colour.trim() : '') || '#7C3AED';
    const fontFamily = typeof settings?.font_family === 'string' ? settings.font_family.trim() : '';
    const layoutFamily = typeof settings?.layout_family === 'string' ? settings.layout_family.trim() : 'editorial-minimal';
    const brandVibe = typeof settings?.brand_vibe === 'string' ? settings.brand_vibe.trim() : '';
    const toneOfVoice = typeof settings?.tone_of_voice === 'string' ? settings.tone_of_voice.trim() : '';
    const industry = typeof settings?.industry === 'string' ? settings.industry.trim() : '';

    // ------------------------------------------------------------------
    // Load style reference images from brand_assets
    // ------------------------------------------------------------------
    const { data: assets } = await supabaseAuth
      .from('brand_assets')
      .select('style_reference_active_urls')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    const rawRefUrls: string[] = Array.isArray(assets?.style_reference_active_urls)
      ? (assets.style_reference_active_urls as unknown[])
          .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
          .slice(0, 3)
      : [];

    // Sign Supabase storage URLs so GPT-4o can fetch them
    const signedRefUrls = await Promise.all(rawRefUrls.map(ensureVisionUrl));
    const visionUrls = signedRefUrls.filter(Boolean);

    // ------------------------------------------------------------------
    // Call 1 (optional): Vision style descriptor from reference images
    // ------------------------------------------------------------------
    let visualStyle = '';
    if (visionUrls.length > 0) {
      try {
        const visionContent: Array<{ type: 'text'; text: string } | { type: 'image'; url: string }> = [
          { type: 'text', text: VISION_PROMPT },
          ...visionUrls.map((url) => ({ type: 'image' as const, url })),
        ];
        const visionRaw = await callAnthropicVision({
          apiKey,
          userContent: visionContent,
          maxTokens: 300,
          model: 'gpt-4o',
          imageDetail: 'high',
        });
        const visionParsed = extractJsonObject(visionRaw);
        if (visionParsed && typeof visionParsed === 'object') {
          visualStyle = JSON.stringify(visionParsed);
        }
      } catch (visionErr) {
        // Vision failure is non-fatal — continue with text-only generation
        console.warn('[generate-brand-theme] vision call failed:', visionErr instanceof Error ? visionErr.message : visionErr);
      }
    }

    // ------------------------------------------------------------------
    // Call 2: Generate full theme JSON from brand fingerprint
    // ------------------------------------------------------------------
    const themePrompt = buildThemePrompt({
      primaryColour,
      secondaryColour,
      fontFamily,
      layoutFamily,
      brandVibe,
      toneOfVoice,
      industry,
      visualStyle,
    });

    const themeRaw = await callAnthropic({
      apiKey,
      userMessage: themePrompt,
      maxTokens: 600,
      temperature: 0,
      model: 'gpt-4o',
    });

    const parsedJson = extractJsonObject(themeRaw);
    const validated = validateTheme(parsedJson, fontFamily || undefined);

    if (!validated) {
      console.error('[generate-brand-theme] validation failed. Raw output:', themeRaw.slice(0, 500));
      return new Response(
        JSON.stringify({
          error: 'Theme generation produced invalid output. Using fallback theme.',
          fallback: true,
        }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // ------------------------------------------------------------------
    // Write to style_profile_cache
    // ------------------------------------------------------------------
    const { error: cacheError } = await supabaseAuth
      .from('brand_assets')
      .update({
        style_profile_cache: validated as unknown as Record<string, unknown>,
        style_profile_cache_updated_at: validated.generatedAt,
      })
      .eq('workspace_id', workspaceId);

    if (cacheError) {
      // Log but don't fail the request — caller still gets the theme
      console.error('[generate-brand-theme] cache write failed:', cacheError.message);
    }

    return new Response(
      JSON.stringify({ theme: validated }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );

  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err, corsHeaders);
    }
    console.error('[generate-brand-theme]', err);
    return errorResponse(err, corsHeaders);
  }
});
