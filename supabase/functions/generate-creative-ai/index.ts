import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { DOMParser } from 'https://deno.land/x/deno_dom@v0.1.38/deno-dom-wasm.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { createServiceClient, requireActiveSubscription } from '../_shared/auth-utils.ts';
import { callAnthropic, callAnthropicVision } from '../_shared/anthropic-utils.ts';
import { filterUsableWorkPhotoAssets, selectPhotosForCampaign } from '../_shared/select-photos-for-campaign.ts';
import type { Json } from '../_shared/image-tag-resolution.ts';
import { brandCardToBrandOverrides, parseBrandCard, resolveBrandOverridesForWorkspace } from '../_shared/brand-card.ts';
import {
  augmentBrandAssetsWithPlaceholders,
  alignLegacyImageTagsToCount,
  effectiveTagsForImageIndex,
} from '../_shared/image-tag-resolution.ts';
import {
  coerceLegacyCampaignLayoutTypeToToggled,
  parseToggledLayoutType,
  slotsFromCampaign,
} from '../_shared/toggled-deno-helpers.ts';
import {
  renderToggledDocument,
  toggledCampaignSlotsToFields,
  generatedThemeToBrandOverrides,
} from '../_dist/toggled-ssr.mjs';
import { renderPostV1 } from '../_shared/post-v1/PostRenderer.ts';
import {
  buildPostConfig,
  parseVibeKeywords,
  resolveControlledLayout,
} from '../_shared/post-v1/selectors.ts';
import type { BrandDNA as PostBrandDNA } from '../_shared/post-v1/types.ts';

const corsHeaders = getCorsHeaders();

// Compatibility renderer for one-off/legacy creative flows. Canonical weekly
// packs render approved Toggled layouts in generate-campaign, and saved Toggled
// edits refresh through render-toggled-creative instead of generating HTML here.

function layoutFamilyToToggledThemeId(family: string | null | undefined): string | null {
  const map: Record<string, string> = {
    'editorial-minimal': 'studio-minimal',
    'cool-girl': 'downtown-muse',
    'bold-promo': 'night-luxe',
    'editorial-luxury': 'editorial-luxury',
    'studio-minimal': 'studio-minimal',
    'downtown-muse': 'downtown-muse',
    'night-luxe': 'night-luxe',
  };
  return (family && map[family]) ? map[family]! : null;
}

function defaultCardToggledLayoutType(preferredLayoutStyle: string | null | undefined): string {
  return `toggled:hero:${layoutFamilyToToggledThemeId(preferredLayoutStyle) ?? 'studio-minimal'}`;
}

interface BrandProfile {
  name?: string;
  primary_color?: string;
  secondary_color?: string;
  /** Optional explicit accent; otherwise controlled V1 uses `primary_color` as accent (see accent resolution). */
  accent_color?: string;
  /** User preference (e.g. brand_settings.preferred_on_image_text_colour); overrides V1 headline when valid hex. */
  text_color?: string;
  font_family?: string;
  font_preference?: string;
  brand_vibe?: string;
  tone?: string;
  logo_url?: string;
  instagram_handle?: string;
}

interface CampaignData {
  campaign_name?: string;
  campaign_type?: string;
  headline?: string;
  subheading?: string;
  cta_text?: string;
}

interface RequestBody {
  brandProfile?: BrandProfile;
  campaignData?: CampaignData;
  postNumber?: number;
  totalPosts?: number;
  workspaceId?: string;
  creative_direction?: string;
  layout_type?: string;
  style_profile?: unknown;
  campaignPresetId?: string;
  offerDetails?: string;
  /** Optional: overrides vibe-based family/template for controlled V1 HTML. */
  layout_family?: string;
  layout_template?: string;
  /**
   * Optional hero image URL for template output (e.g. admin previews without `workspaceId`).
   * Must be `http:` or `https:`. Supabase storage URLs are signed when embedded where needed.
   */
  preview_photo_url?: string;
  /**
   * When set (e.g. campaign flow after `generate-campaign`), Toggled HTML uses these URLs instead of
   * only the brand photo pool — matches `creatives.background_image_url` / `image_a_url` / `image_b_url`.
   */
  creative_background_image_url?: string;
  creative_image_a_url?: string;
  creative_image_b_url?: string;
  /** Require a user-confirmed BrandCard and render Toggled output from it. */
  requireConfirmedBrandCard?: boolean;
}

const CONTROLLED_LAYOUT_SLUGS = new Set<string>(['float', 'bottom-strip', 'announcement', 'duo']);

function resolveLayoutTemplateFromRequest(body: RequestBody): string | undefined {
  const explicit =
    typeof body.layout_template === 'string' && body.layout_template.trim()
      ? body.layout_template.trim()
      : '';
  if (explicit) return explicit;
  const fromType =
    typeof body.layout_type === 'string' && body.layout_type.trim()
      ? body.layout_type.trim().toLowerCase()
      : '';
  if (fromType && CONTROLLED_LAYOUT_SLUGS.has(fromType)) {
    return fromType;
  }
  return undefined;
}

type StyleProfileSource = 'provided' | 'derived_from_reference_images';

type TextTransform = 'none' | 'uppercase' | 'lowercase';

interface StyleProfile {
  source: StyleProfileSource;
  referenceImageUrls: string[];
  primaryColor: string | null;
  secondaryColor: string | null;
  accentColor: string | null;
  textAccentColor: string | null;
  headlineColor: string | null;
  subheadingColor: string | null;
  ctaBackgroundColor: string | null;
  ctaTextColor: string | null;
  fontFamily: string | null;
  headlineTransform: TextTransform | null;
  subheadingTransform: TextTransform | null;
  ctaTransform: TextTransform | null;
  brandVibe: string | null;
  typographyNotes: string | null;
  layoutNotes: string | null;
  moodNotes: string | null;
  summary: string;
}

interface TextColorCalibrationPerImage {
  headlineColorCandidates: string[];
  subheadingColorCandidates: string[];
  ctaTextColorCandidates: string[];
  ctaBackgroundColorCandidates: string[];
  dominantTextColor: string | null;
  headlineConfidence: number | null;
  subheadingConfidence: number | null;
  ctaTextConfidence: number | null;
  ctaBackgroundConfidence: number | null;
}

interface TextColorCalibrationConsensus {
  textAccentColor: string | null;
  headlineColor: string | null;
  subheadingColor: string | null;
  ctaTextColor: string | null;
  ctaBackgroundColor: string | null;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const VALID_BRAND_VIBES = new Set([
  'clean_minimal',
  'bold_striking',
  'soft_feminine',
  'fun_playful',
  'premium_luxury',
]);

function normalizeHexColor(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const shortHexMatch = trimmed.match(/^#([0-9a-fA-F]{3})$/);
  if (shortHexMatch) {
    const [r, g, b] = shortHexMatch[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  return null;
}

function normalizeText(value: unknown, maxLength = 400): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function normalizeTextTransform(value: unknown): TextTransform | null {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  if (v === 'uppercase' || v === 'lowercase' || v === 'none') return v;
  return null;
}

function normalizeNumericConfidence(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.min(1, value));
  }
  if (typeof value === 'string') {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed)) return Math.max(0, Math.min(1, parsed));
  }
  return null;
}

function normalizeHexColorArray(value: unknown, limit = 10): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const entry of value) {
    const normalized = normalizeHexColor(entry);
    if (!normalized) continue;
    out.push(normalized);
    if (out.length >= limit) break;
  }
  return out;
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

interface StorageObjectRef {
  bucket: string;
  objectPath: string;
}

function parseStorageObjectRefFromUrl(url: string): StorageObjectRef | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const markers = [
    '/storage/v1/object/public/',
    '/storage/v1/object/sign/',
    '/storage/v1/object/authenticated/',
  ];
  const marker = markers.find((entry) => parsed.pathname.includes(entry));
  if (!marker) return null;

  const suffix = parsed.pathname.slice(parsed.pathname.indexOf(marker) + marker.length);
  const firstSlash = suffix.indexOf('/');
  if (firstSlash <= 0) return null;

  const bucket = decodeURIComponent(suffix.slice(0, firstSlash));
  const rawObjectPath = suffix.slice(firstSlash + 1);
  if (!rawObjectPath) return null;

  let objectPath = rawObjectPath;
  try {
    objectPath = decodeURIComponent(rawObjectPath);
  } catch {
    // Keep raw encoded path.
  }
  return { bucket, objectPath };
}

async function ensureVisionReachableUrl(
  supabaseAuth: ReturnType<typeof createClient>,
  rawUrl: string,
  label: string,
): Promise<string> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error(`[generate-creative-ai] Empty ${label} URL provided.`);
  }

  const storageRef = parseStorageObjectRefFromUrl(trimmed);
  if (!storageRef) return trimmed;

  const { data, error } = await supabaseAuth.storage
    .from(storageRef.bucket)
    .createSignedUrl(storageRef.objectPath, 60 * 10);

  if (error || !data?.signedUrl) {
    const details = error?.message ?? 'Unknown storage signing error';
    throw new Error(
      `[generate-creative-ai] Failed to create signed URL for ${label}. bucket=${storageRef.bucket} path=${storageRef.objectPath}. ${details}`,
    );
  }

  return data.signedUrl;
}

async function ensureVisionReachableUrls(
  supabaseAuth: ReturnType<typeof createClient>,
  rawUrls: string[],
  label: string,
): Promise<string[]> {
  const uniqueUrls = [...new Set(rawUrls
    .map((url) => (typeof url === 'string' ? url.trim() : ''))
    .filter((url) => url.length > 0))];
  const signed: string[] = [];
  for (const url of uniqueUrls) {
    signed.push(await ensureVisionReachableUrl(supabaseAuth, url, label));
  }
  return signed;
}

function normalizeBrandVibe(value: unknown): string | null {
  const normalized = normalizeText(value, 64)?.toLowerCase() ?? null;
  if (!normalized) return null;
  return VALID_BRAND_VIBES.has(normalized) ? normalized : null;
}

function hexToRgb(hex: string): RgbColor | null {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return null;
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

function rgbToHex(color: RgbColor): string {
  const toHex = (channel: number) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0');
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`.toUpperCase();
}

function colorDistance(a: RgbColor, b: RgbColor): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt((dr * dr) + (dg * dg) + (db * db));
}

function averageRgb(colors: RgbColor[]): RgbColor {
  if (colors.length === 0) return { r: 0, g: 0, b: 0 };
  const sum = colors.reduce(
    (acc, c) => ({ r: acc.r + c.r, g: acc.g + c.g, b: acc.b + c.b }),
    { r: 0, g: 0, b: 0 },
  );
  return {
    r: sum.r / colors.length,
    g: sum.g / colors.length,
    b: sum.b / colors.length,
  };
}

function selectConsensusColor(candidates: string[], threshold = 28): string | null {
  const rgbCandidates = candidates
    .map((c) => hexToRgb(c))
    .filter((c): c is RgbColor => c !== null);
  if (rgbCandidates.length === 0) return null;

  const clusters: RgbColor[][] = [];
  for (const candidate of rgbCandidates) {
    let assigned = false;
    for (const cluster of clusters) {
      const centroid = averageRgb(cluster);
      if (colorDistance(candidate, centroid) <= threshold) {
        cluster.push(candidate);
        assigned = true;
        break;
      }
    }
    if (!assigned) {
      clusters.push([candidate]);
    }
  }

  clusters.sort((a, b) => {
    if (b.length !== a.length) return b.length - a.length;
    const aCentroid = averageRgb(a);
    const bCentroid = averageRgb(b);
    const aSpread = a.reduce((acc, c) => acc + colorDistance(c, aCentroid), 0) / a.length;
    const bSpread = b.reduce((acc, c) => acc + colorDistance(c, bCentroid), 0) / b.length;
    return aSpread - bSpread;
  });

  return rgbToHex(averageRgb(clusters[0]));
}

function normalizeStyleProfile(
  raw: unknown,
  fallbackReferenceUrls: string[],
  source: StyleProfileSource,
): StyleProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const referenceImageUrls = Array.isArray(obj.referenceImageUrls)
    ? obj.referenceImageUrls.filter((u): u is string => typeof u === 'string' && u.trim().length > 0).map((u) => u.trim())
    : Array.isArray(obj.reference_image_urls)
      ? (obj.reference_image_urls as unknown[]).filter((u): u is string => typeof u === 'string' && u.trim().length > 0).map((u) => u.trim())
      : fallbackReferenceUrls;

  const primaryColor = normalizeHexColor(obj.primaryColor ?? obj.primary_colour);
  const secondaryColor = normalizeHexColor(obj.secondaryColor ?? obj.secondary_colour);
  const accentColor = normalizeHexColor(obj.accentColor ?? obj.accent_colour);
  const textAccentColor = normalizeHexColor(obj.textAccentColor ?? obj.text_accent_color);
  const headlineColor = normalizeHexColor(obj.headlineColor ?? obj.headline_color);
  const subheadingColor = normalizeHexColor(obj.subheadingColor ?? obj.subheading_color);
  const ctaBackgroundColor = normalizeHexColor(obj.ctaBackgroundColor ?? obj.cta_background_color);
  const ctaTextColor = normalizeHexColor(obj.ctaTextColor ?? obj.cta_text_color);
  const fontFamily = normalizeText(obj.fontFamily ?? obj.font_family, 120);
  const headlineTransform = normalizeTextTransform(obj.headlineTransform ?? obj.headline_transform);
  const subheadingTransform = normalizeTextTransform(obj.subheadingTransform ?? obj.subheading_transform);
  const ctaTransform = normalizeTextTransform(obj.ctaTransform ?? obj.cta_transform);
  const brandVibe = normalizeBrandVibe(obj.brandVibe ?? obj.brand_vibe);
  const typographyNotes = normalizeText(obj.typographyNotes ?? obj.typography_notes, 500);
  const layoutNotes = normalizeText(obj.layoutNotes ?? obj.layout_notes, 500);
  const moodNotes = normalizeText(obj.moodNotes ?? obj.mood_notes, 500);
  const summary = normalizeText(obj.summary, 700);

  const hasAnyStyleSignal = Boolean(
    primaryColor ||
    secondaryColor ||
    accentColor ||
    textAccentColor ||
    headlineColor ||
    subheadingColor ||
    ctaBackgroundColor ||
    ctaTextColor ||
    fontFamily ||
    headlineTransform ||
    subheadingTransform ||
    ctaTransform ||
    brandVibe ||
    typographyNotes ||
    layoutNotes ||
    moodNotes ||
    summary,
  );
  if (!hasAnyStyleSignal) return null;

  return {
    source,
    referenceImageUrls: referenceImageUrls.slice(0, 3),
    primaryColor,
    secondaryColor,
    accentColor,
    textAccentColor,
    headlineColor,
    subheadingColor,
    ctaBackgroundColor,
    ctaTextColor,
    fontFamily,
    headlineTransform,
    subheadingTransform,
    ctaTransform,
    brandVibe,
    typographyNotes,
    layoutNotes,
    moodNotes,
    summary: summary ?? 'Style derived from uploaded reference images.',
  };
}

async function deriveStyleProfileFromReferenceImages(referenceImageUrls: string[]): Promise<StyleProfile | null> {
  const validUrls = referenceImageUrls
    .filter((url) => typeof url === 'string' && url.trim().length > 0)
    .map((url) => url.trim())
    .slice(0, 3);

  if (validUrls.length === 0) return null;

  const analysisPrompt = `Analyze these Instagram posts and extract brand visual identity.

CRITICAL INSTRUCTION: You must return ONLY a raw JSON object. Do not write any markdown. Do not write any explanation. Do not write a style guide document. Just the JSON object below, nothing else.

Return this exact JSON structure:
{
  "primary_colour": "#RRGGBB or null",
  "secondary_colour": "#RRGGBB or null", 
  "accent_colour": "#RRGGBB or null",
  "text_accent_color": "#RRGGBB or null",
  "headline_color": "#RRGGBB or null",
  "subheading_color": "#RRGGBB or null",
  "cta_background_color": "#RRGGBB or null",
  "cta_text_color": "#RRGGBB or null",
  "font_family": "Exact Google Font name or null",
  "headline_transform": "uppercase | lowercase | none | null",
  "subheading_transform": "uppercase | lowercase | none | null",
  "cta_transform": "uppercase | lowercase | none | null",
  "brand_vibe": "clean_minimal | bold_striking | soft_feminine | fun_playful | premium_luxury | null",
  "typography_notes": "Headline font + weight + case + spacing. Body font. 200 char max.",
  "layout_notes": "Element placement. Photo treatment. Whitespace. 200 char max.",
  "mood_notes": "Visual aesthetic. 150 char max.",
  "forbidden_elements": "What to NEVER use (e.g. decorative SVG, gradients, script fonts). 200 char max.",
  "summary": "2-3 sentence style direction"
}

EXTRACTION RULES:
- Extract hex codes from visible design elements (text colors, background colors, button colors, accent colors)
- If images are just product photos with no visible branding/typography → set color fields to null
- Font family must be identified from visible text overlays when possible. If uncertain, set font_family to null.
- headline_transform/subheading_transform/cta_transform must reflect the casing seen in references (e.g. all-caps = uppercase).
- All notes must be concise and under character limits
- forbidden_elements is critical — extract what visual elements should NEVER appear based on this brand's clean aesthetic
- Return ONLY the JSON object, no other text before or after

Your response must start with { and end with }`;

  try {
    const raw = await callAnthropicVision({
      userContent: [
        { type: 'text', text: analysisPrompt },
        ...validUrls.map((url) => ({ type: 'image' as const, url })),
      ],
      maxTokens: 800,
      model: 'gpt-5.4-nano',
      imageDetail: 'high',
    });

    console.log('[generate-creative-ai] Raw vision response:', raw.substring(0, 500));

    let parsed: unknown;
    const cleaned = stripMarkdownCodeFences(raw);
    const candidate = extractJsonObjectCandidate(cleaned) ?? cleaned;
    try {
      parsed = JSON.parse(candidate);
    } catch (parseError) {
      console.warn('[generate-creative-ai] Style profile JSON.parse failed, attempting coercion:', parseError);

      const rawSnippet = cleaned.length > 6000 ? `${cleaned.slice(0, 6000)}\n...TRUNCATED...` : cleaned;
      const coercionPrompt = `You are a strict JSON formatter.

Convert the following text into a single RAW JSON object that matches this exact schema. Return JSON only (no markdown, no explanation). Your response must start with { and end with }.

Schema:
{
  "primary_colour": "#RRGGBB or null",
  "secondary_colour": "#RRGGBB or null",
  "accent_colour": "#RRGGBB or null",
  "text_accent_color": "#RRGGBB or null",
  "headline_color": "#RRGGBB or null",
  "subheading_color": "#RRGGBB or null",
  "cta_background_color": "#RRGGBB or null",
  "cta_text_color": "#RRGGBB or null",
  "font_family": "Exact Google Font name or null",
  "brand_vibe": "clean_minimal | bold_striking | soft_feminine | fun_playful | premium_luxury | null",
  "typography_notes": "Headline font + weight + case + spacing. Body font. 200 char max.",
  "layout_notes": "Element placement. Photo treatment. Whitespace. 200 char max.",
  "mood_notes": "Visual aesthetic. 150 char max.",
  "forbidden_elements": "What to NEVER use (e.g. decorative SVG, gradients, script fonts). 200 char max.",
  "summary": "2-3 sentence style direction"
}

Text to convert:
${rawSnippet}`;

      const coerced = await callAnthropic({
        userMessage: coercionPrompt,
        maxTokens: 900,
        temperature: 0,
      });
      console.log('[generate-creative-ai] Coerced style JSON (first 500):', coerced.substring(0, 500));

      const coercedCleaned = stripMarkdownCodeFences(coerced);
      const coercedCandidate = extractJsonObjectCandidate(coercedCleaned) ?? coercedCleaned;
      parsed = JSON.parse(coercedCandidate);
    }

    const normalized = normalizeStyleProfile(parsed, validUrls, 'derived_from_reference_images');
    if (!normalized) return null;
    if (normalized.fontFamily) return normalized;

    // Fallback: infer a stable Google Font family name so we can lock typography across the campaign.
    const fontPrompt = `Identify the closest matching Google Font family for the visible typography in these Instagram posts.

Rules:
- Return ONLY the Google Font family name as plain text (no quotes, no punctuation, no explanation).
- If the reference uses 2 fonts, pick the dominant headline font family.
- If uncertain, choose the closest mainstream Google Font used in modern social templates.`;

    try {
      const fontRaw = await callAnthropicVision({
        userContent: [
          { type: 'text', text: fontPrompt },
          ...validUrls.map((url) => ({ type: 'image' as const, url })),
        ],
        maxTokens: 40,
        model: 'gpt-5.4-nano',
        imageDetail: 'high',
      });
      const inferred = stripMarkdownCodeFences(fontRaw).split('\n')[0]?.trim() ?? '';
      const safe = inferred.length > 0 ? inferred.slice(0, 120) : '';
      if (!safe) return normalized;
      console.log('[generate-creative-ai] inferred fallback fontFamily:', safe);
      return { ...normalized, fontFamily: safe };
    } catch (fontErr) {
      console.warn('[generate-creative-ai] font fallback inference failed:', fontErr);
      return normalized;
    }
  } catch (error) {
    console.warn('[generate-creative-ai] Failed to derive style profile from references:', error);
    return null;
  }
}

function normalizeTextColorCalibrationPerImage(raw: unknown): TextColorCalibrationPerImage | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const headlineColorCandidates = normalizeHexColorArray(
    obj.headline_color_candidates ?? obj.headlineColorCandidates,
  );
  const subheadingColorCandidates = normalizeHexColorArray(
    obj.subheading_color_candidates ?? obj.subheadingColorCandidates,
  );
  const ctaTextColorCandidates = normalizeHexColorArray(
    obj.cta_text_color_candidates ?? obj.ctaTextColorCandidates,
  );
  const ctaBackgroundColorCandidates = normalizeHexColorArray(
    obj.cta_bg_color_candidates ?? obj.ctaBackgroundColorCandidates ?? obj.cta_background_color_candidates,
  );
  const dominantTextColor = normalizeHexColor(obj.dominant_text_color ?? obj.dominantTextColor);

  const hasAnyColor = Boolean(
    dominantTextColor ||
    headlineColorCandidates.length > 0 ||
    subheadingColorCandidates.length > 0 ||
    ctaTextColorCandidates.length > 0 ||
    ctaBackgroundColorCandidates.length > 0,
  );
  if (!hasAnyColor) return null;

  return {
    headlineColorCandidates,
    subheadingColorCandidates,
    ctaTextColorCandidates,
    ctaBackgroundColorCandidates,
    dominantTextColor,
    headlineConfidence: normalizeNumericConfidence(obj.headline_confidence ?? obj.headlineConfidence),
    subheadingConfidence: normalizeNumericConfidence(obj.subheading_confidence ?? obj.subheadingConfidence),
    ctaTextConfidence: normalizeNumericConfidence(obj.cta_text_confidence ?? obj.ctaTextConfidence),
    ctaBackgroundConfidence: normalizeNumericConfidence(obj.cta_bg_confidence ?? obj.ctaBackgroundConfidence),
  };
}

async function deriveTextColorCalibrationForImage(imageUrl: string): Promise<TextColorCalibrationPerImage | null> {
  const calibrationPrompt = `Analyze this style reference image and extract text/CTA color candidates.

Return JSON only with this exact shape:
{
  "dominant_text_color": "#AABBCC or null",
  "headline_color_candidates": ["#AABBCC", "#DDEEFF"],
  "subheading_color_candidates": ["#AABBCC", "#DDEEFF"],
  "cta_text_color_candidates": ["#112233", "#445566"],
  "cta_bg_color_candidates": ["#AABBCC", "#DDEEFF"],
  "headline_confidence": 0.0,
  "subheading_confidence": 0.0,
  "cta_text_confidence": 0.0,
  "cta_bg_confidence": 0.0
}

Rules:
- Colors must be HEX only.
- Focus on visible overlay typography and CTA styling, not photo background colors.
- If a field is unclear, return an empty array and confidence near 0.
- Confidence must be between 0 and 1.`;

  try {
    const raw = await callAnthropicVision({
      userContent: [
        { type: 'text', text: calibrationPrompt },
        { type: 'image', url: imageUrl },
      ],
      maxTokens: 500,
      model: 'gpt-5.4-nano',
      imageDetail: 'high',
    });

    const parsed = JSON.parse(stripMarkdownCodeFences(raw));
    return normalizeTextColorCalibrationPerImage(parsed);
  } catch (error) {
    console.warn('[generate-creative-ai] Text color calibration failed for image:', imageUrl, error);
    return null;
  }
}

function buildCandidatePaletteAroundColor(baseHex: string): string[] {
  const base = hexToRgb(baseHex);
  if (!base) return [];

  const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)));
  const variants: RgbColor[] = [];
  const push = (r: number, g: number, b: number) => {
    variants.push({ r: clamp(r), g: clamp(g), b: clamp(b) });
  };

  push(base.r, base.g, base.b);

  for (const delta of [8, 16, 24, 32]) {
    push(base.r + delta, base.g + delta, base.b + delta);
    push(base.r - delta, base.g - delta, base.b - delta);
  }

  // Slight warm/cool hue nudges around the base.
  const hueOffsets = [
    { r: +10, g: +6, b: -10 },
    { r: +8, g: +4, b: -6 },
    { r: -8, g: -4, b: +6 },
    { r: -10, g: -6, b: +10 },
  ];
  for (const offset of hueOffsets) {
    push(base.r + offset.r, base.g + offset.g, base.b + offset.b);
  }

  const unique = [...new Set(variants.map((entry) => rgbToHex(entry)))];
  return unique.slice(0, 14);
}

function extractHexFromText(raw: string): string | null {
  const match = raw.match(/#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/);
  return match ? normalizeHexColor(match[0]) : null;
}

function chooseNearestPaletteColor(targetHex: string, palette: string[]): string | null {
  const target = hexToRgb(targetHex);
  if (!target || palette.length === 0) return null;

  let best: string | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const hex of palette) {
    const rgb = hexToRgb(hex);
    if (!rgb) continue;
    const d = colorDistance(target, rgb);
    if (d < bestDistance) {
      bestDistance = d;
      best = hex;
    }
  }
  return best;
}

async function refineHeadlineColorFromPalette(
  referenceImageUrls: string[],
  baseHeadlineColor: string | null,
): Promise<string | null> {
  const normalizedBase = normalizeHexColor(baseHeadlineColor);
  if (!normalizedBase) return null;

  const validUrls = referenceImageUrls
    .filter((url) => typeof url === 'string' && url.trim().length > 0)
    .map((url) => url.trim())
    .slice(0, 3);
  if (validUrls.length === 0) return normalizedBase;

  const palette = buildCandidatePaletteAroundColor(normalizedBase);
  if (palette.length === 0) return normalizedBase;

  const refinementPrompt = `Pick the single HEX colour from the candidate list that is the closest match to the headline text fill color in these reference images.

Rules:
- Choose EXACTLY ONE value from this candidate list:
${palette.join(', ')}
- Return ONLY that hex value. No explanation.
- If uncertain, choose the nearest warm/yellow option visible in headline typography.`;

  try {
    const raw = await callAnthropicVision({
      userContent: [
        { type: 'text', text: refinementPrompt },
        ...validUrls.map((url) => ({ type: 'image' as const, url })),
      ],
      maxTokens: 80,
      model: 'gpt-5.4-nano',
      imageDetail: 'high',
    });

    const cleaned = stripMarkdownCodeFences(raw);
    const parsedHex = extractHexFromText(cleaned);
    const normalizedParsed = normalizeHexColor(parsedHex);
    if (normalizedParsed && palette.includes(normalizedParsed)) {
      return normalizedParsed;
    }
    if (normalizedParsed) {
      return chooseNearestPaletteColor(normalizedParsed, palette) ?? normalizedBase;
    }
    return normalizedBase;
  } catch (error) {
    console.warn('[generate-creative-ai] Headline palette refinement failed:', error);
    return normalizedBase;
  }
}

async function deriveTextColorCalibrationFromReferenceImages(
  referenceImageUrls: string[],
): Promise<TextColorCalibrationConsensus | null> {
  const validUrls = referenceImageUrls
    .filter((url) => typeof url === 'string' && url.trim().length > 0)
    .map((url) => url.trim())
    .slice(0, 3);

  if (validUrls.length === 0) return null;

  const perImage = (await Promise.all(validUrls.map((url) => deriveTextColorCalibrationForImage(url))))
    .filter((entry): entry is TextColorCalibrationPerImage => entry !== null);
  if (perImage.length === 0) return null;

  const headlineCandidates = perImage.flatMap((entry) => entry.headlineColorCandidates);
  const subheadingCandidates = perImage.flatMap((entry) => entry.subheadingColorCandidates);
  const ctaTextCandidates = perImage.flatMap((entry) => entry.ctaTextColorCandidates);
  const ctaBgCandidates = perImage.flatMap((entry) => entry.ctaBackgroundColorCandidates);
  const dominantTextCandidates = perImage
    .map((entry) => entry.dominantTextColor)
    .filter((entry): entry is string => typeof entry === 'string' && entry.length > 0);

  const globalTextCandidates = [
    ...dominantTextCandidates,
    ...headlineCandidates,
    ...subheadingCandidates,
    ...ctaTextCandidates,
  ];

  const consensusTextAccent = selectConsensusColor(globalTextCandidates);
  const consensusHeadline = selectConsensusColor(headlineCandidates) ?? consensusTextAccent;
  const refinedHeadline = await refineHeadlineColorFromPalette(validUrls, consensusHeadline);
  const headlineColor = refinedHeadline ?? consensusHeadline;

  const subheadingColor = selectConsensusColor(subheadingCandidates) ?? headlineColor ?? consensusTextAccent;
  const ctaTextColor = selectConsensusColor(ctaTextCandidates) ?? subheadingColor ?? headlineColor ?? consensusTextAccent;
  const ctaBackgroundColor = selectConsensusColor(ctaBgCandidates);
  const textAccentColor = consensusTextAccent ?? headlineColor;

  const hasAnyCalibratedColor = Boolean(
    textAccentColor ||
    headlineColor ||
    subheadingColor ||
    ctaTextColor ||
    ctaBackgroundColor,
  );
  if (!hasAnyCalibratedColor) return null;

  return {
    textAccentColor,
    headlineColor,
    subheadingColor,
    ctaTextColor,
    ctaBackgroundColor,
  };
}

function applyTextColorCalibrationToStyleProfile(
  existing: StyleProfile | null,
  calibration: TextColorCalibrationConsensus | null,
  referenceImageUrls: string[],
): StyleProfile | null {
  if (!calibration) return existing;

  const base: StyleProfile = existing ?? {
    source: 'derived_from_reference_images',
    referenceImageUrls: referenceImageUrls.slice(0, 3),
    primaryColor: null,
    secondaryColor: null,
    accentColor: null,
    textAccentColor: null,
    headlineColor: null,
    subheadingColor: null,
    ctaBackgroundColor: null,
    ctaTextColor: null,
    fontFamily: null,
    brandVibe: null,
    typographyNotes: null,
    layoutNotes: null,
    moodNotes: null,
    summary: 'Style derived from uploaded reference images.',
  };

  const nextTextAccent =
    calibration.textAccentColor ??
    calibration.headlineColor ??
    base.textAccentColor ??
    base.headlineColor ??
    base.accentColor;
  const nextHeadline =
    calibration.headlineColor ??
    calibration.textAccentColor ??
    base.headlineColor ??
    base.textAccentColor ??
    base.accentColor;
  const nextSubheading =
    calibration.subheadingColor ??
    calibration.headlineColor ??
    calibration.textAccentColor ??
    base.subheadingColor ??
    base.headlineColor ??
    base.textAccentColor ??
    base.accentColor;
  const nextCtaText =
    calibration.ctaTextColor ??
    calibration.subheadingColor ??
    calibration.headlineColor ??
    calibration.textAccentColor ??
    base.ctaTextColor ??
    base.subheadingColor ??
    base.headlineColor ??
    base.textAccentColor;
  const nextCtaBackground = calibration.ctaBackgroundColor ?? base.ctaBackgroundColor;
  const nextSummary = base.summary.includes('Color-calibrated')
    ? base.summary
    : `${base.summary} Color-calibrated from reference typography overlays.`;

  return {
    ...base,
    source: base.source ?? 'derived_from_reference_images',
    referenceImageUrls: base.referenceImageUrls.length > 0 ? base.referenceImageUrls : referenceImageUrls.slice(0, 3),
    accentColor: base.accentColor ?? nextTextAccent ?? base.primaryColor ?? null,
    textAccentColor: nextTextAccent ?? null,
    headlineColor: nextHeadline ?? null,
    subheadingColor: nextSubheading ?? null,
    ctaTextColor: nextCtaText ?? null,
    ctaBackgroundColor: nextCtaBackground ?? null,
    summary: nextSummary,
  };
}

function upsertInlineStyle(style: string | null, property: string, value: string): string {
  const current = style ?? '';
  const propPattern = property.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const cleaned = current
    .replace(new RegExp(`(?:^|;)\\s*${propPattern}\\s*:[^;]*;?`, 'gi'), ';')
    .replace(/;;+/g, ';')
    .trim()
    .replace(/^;/, '')
    .trim();
  const needsSemicolon = cleaned.length > 0 && !cleaned.endsWith(';');
  const prefix = needsSemicolon ? `${cleaned}; ` : cleaned.length > 0 ? `${cleaned} ` : '';
  return `${prefix}${property}: ${value} !important;`.trim();
}

function setElementStyleProperty(el: Element, property: string, value: string): void {
  const next = upsertInlineStyle(el.getAttribute('style'), property, value);
  el.setAttribute('style', next);
}

type StoredBrandTemplate = {
  id: string;
  name: string;
  description: string;
  code: string;
};

function normalizeStoredBrandTemplates(value: unknown): StoredBrandTemplate[] | null {
  if (!Array.isArray(value)) return null;
  const out: StoredBrandTemplate[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim() : '';
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';
    const description = typeof obj.description === 'string' ? obj.description.trim() : '';
    const code = typeof obj.code === 'string' ? obj.code.trim() : '';
    if (!id || !name || !description || !code) continue;
    out.push({ id, name, description, code });
  }
  return out.length > 0 ? out : null;
}

function tokenizeForMatch(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);
}

function scoreTemplateMatch(layoutType: string, templateDescription: string): number {
  const a = new Set(tokenizeForMatch(layoutType));
  const b = new Set(tokenizeForMatch(templateDescription));
  let score = 0;
  for (const token of a) {
    if (b.has(token)) score += 1;
  }
  return score;
}

function pickBestStoredTemplate(
  templates: StoredBrandTemplate[],
  layoutType: string,
): StoredBrandTemplate {
  if (templates.length === 1) return templates[0]!;
  const lt = layoutType.trim();
  if (!lt) return templates[0]!;

  let best = templates[0]!;
  let bestScore = -1;
  for (const t of templates) {
    const s = scoreTemplateMatch(lt, t.description);
    if (s > bestScore) {
      bestScore = s;
      best = t;
    }
  }

  // If no meaningful overlap, default to first template.
  if (bestScore <= 0) return templates[0]!;
  return best;
}

function setTextContentForDataField(doc: Document, field: string, value: string): void {
  const el = doc.querySelector(`[data-field="${field}"]`);
  if (!el) return;
  (el as unknown as { textContent: string }).textContent = value;
}

function setImageForDataField(doc: Document, field: string, url: string): void {
  const el = doc.querySelector(`[data-field="${field}"]`);
  if (!el) return;

  const tagName = (el as unknown as { tagName?: string }).tagName?.toLowerCase?.() ?? '';
  if (tagName === 'img') {
    el.setAttribute('src', url);
    return;
  }

  // If the field container contains an <img>, prefer setting that.
  const childImg = el.querySelector('img');
  if (childImg) {
    childImg.setAttribute('src', url);
    return;
  }

  // Otherwise treat as background-image on the container.
  setElementStyleProperty(el, 'background-image', `url("${url.replace(/"/g, '%22')}")`);
  setElementStyleProperty(el, 'background-size', 'cover');
  setElementStyleProperty(el, 'background-position', 'center');
  setElementStyleProperty(el, 'background-repeat', 'no-repeat');
}

function fillStoredTemplateHtml(options: {
  templateHtml: string;
  headline: string;
  subheading: string;
  ctaText: string;
  heroUrl: string | null;
  logoUrl: string | null;
}): string {
  const { templateHtml, headline, subheading, ctaText, heroUrl, logoUrl } = options;

  const doctypeMatch = templateHtml.match(/^<!DOCTYPE[^>]*>\s*/i);
  const doctypePrefix = doctypeMatch ? doctypeMatch[0] : '';
  const html = templateHtml.replace(/^<!DOCTYPE[^>]*>\s*/i, '');

  const doc = new DOMParser().parseFromString(html, 'text/html');
  if (!doc?.documentElement) {
    throw new Error('Failed to parse stored template HTML');
  }

  setTextContentForDataField(doc, 'headline', headline);
  setTextContentForDataField(doc, 'subheading', subheading);
  setTextContentForDataField(doc, 'cta', ctaText);

  if (heroUrl) {
    setImageForDataField(doc, 'hero', heroUrl);
  }

  if (logoUrl) {
    setImageForDataField(doc, 'logo', logoUrl);
  }

  const serialized = (doc.documentElement as unknown as { outerHTML?: string }).outerHTML;
  if (typeof serialized !== 'string' || serialized.length === 0) {
    throw new Error('Stored template HTML serialization failed');
  }
  return doctypePrefix + serialized;
}

function pickLogoUrlFromBrandAssets(images: string[] | null, tags: string[] | null): string | null {
  if (!Array.isArray(images) || images.length === 0) return null;
  const safeTags = Array.isArray(tags) ? tags : [];
  for (let i = 0; i < images.length; i++) {
    const url = images[i];
    const tag = (safeTags[i] ?? '').trim().toLowerCase();
    if (!url || typeof url !== 'string') continue;
    // Best-effort: treat logo-ish tags as logo candidates.
    if (tag === 'logo' || tag === 'logo_or_ad' || tag === 'brand_logo') {
      return url.trim();
    }
  }
  return null;
}

function buildGoogleFontHref(fontFamily: string): string {
  const family = fontFamily.trim().replace(/\s+/g, ' ');
  const encoded = encodeURIComponent(family).replace(/%20/g, '+');
  // Keep weights broad enough for headline/body/CTA.
  return `https://fonts.googleapis.com/css2?family=${encoded}:wght@300;400;500;600;700;800&display=swap`;
}

function ensureSingleGoogleFontLink(doc: Document, fontFamily: string): void {
  if (!fontFamily) return;
  const href = buildGoogleFontHref(fontFamily);
  const head = doc.querySelector('head');
  if (!head) return;

  const links = Array.from(head.querySelectorAll('link'))
    .filter((n) => {
      const rel = n.getAttribute('rel')?.toLowerCase();
      const hrefAttr = n.getAttribute('href') ?? '';
      return rel === 'stylesheet' && hrefAttr.includes('fonts.googleapis.com/css2?family=');
    });

  if (links.length > 0) {
    // Keep the first, remove any others.
    const first = links[0]!;
    first.setAttribute('href', href);
    for (let i = 1; i < links.length; i++) {
      links[i]?.remove();
    }
    return;
  }

  const link = doc.createElement('link');
  link.setAttribute('rel', 'stylesheet');
  link.setAttribute('href', href);
  head.prepend(link);
}

function cssFontFamilyValue(fontFamily: string): string {
  const family = fontFamily.trim().replace(/\s+/g, ' ');
  const quoted = family.includes(' ') ? `"${family}"` : family;
  return `${quoted}, system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;
}

function aiHtmlIsControlledV1Shell(html: string): boolean {
  return /<body\b[^>]*\bdata-controlled-v1\s*=\s*["']?true/i.test(html);
}

function applyStyleProfileTypography(html: string, styleProfile: StyleProfile | null): string {
  if (!html || !styleProfile) return html;
  const fontFamily = styleProfile.fontFamily?.trim() ?? '';
  const headlineTransform = styleProfile.headlineTransform;
  const subheadingTransform = styleProfile.subheadingTransform;
  const ctaTransform = styleProfile.ctaTransform;

  if (!fontFamily && !headlineTransform && !subheadingTransform && !ctaTransform) return html;

  const doctypeMatch = html.match(/^<!DOCTYPE[^>]*>\s*/i);
  const doctypePrefix = doctypeMatch ? doctypeMatch[0] : '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  if (!doc?.documentElement) return html;

  if (fontFamily) {
    ensureSingleGoogleFontLink(doc, fontFamily);
    const fontValue = cssFontFamilyValue(fontFamily);
    const selectors = [
      '[data-field="logo"]',
      '[data-field="logo"] *',
      '[data-field="headline"]',
      '[data-field="headline"] *',
      '[data-field="subheading"]',
      '[data-field="subheading"] *',
      '[data-field="cta"]',
      '[data-field="cta"] *',
      '[data-field="instagram"]',
      '[data-field="instagram"] *',
    ];
    for (const selector of selectors) {
      for (const node of doc.querySelectorAll(selector)) {
        setElementStyleProperty(node, 'font-family', fontValue);
      }
    }
  }

  const applyTransform = (selector: string, value: TextTransform | null) => {
    if (!value) return;
    for (const node of doc.querySelectorAll(selector)) {
      setElementStyleProperty(node, 'text-transform', value);
    }
  };
  applyTransform('[data-field="headline"]', headlineTransform);
  applyTransform('[data-field="headline"] *', headlineTransform);
  applyTransform('[data-field="subheading"]', subheadingTransform);
  applyTransform('[data-field="subheading"] *', subheadingTransform);
  applyTransform('[data-field="cta"]', ctaTransform);
  applyTransform('[data-field="cta"] *', ctaTransform);

  // Readability guardrails for free-form AI HTML only — Controlled V1 uses template CSS sizes.
  if (!aiHtmlIsControlledV1Shell(html)) {
    for (const node of doc.querySelectorAll('[data-field="subheading"]')) {
      const style = node.getAttribute('style') ?? '';
      if (!/font-size\s*:/.test(style)) setElementStyleProperty(node, 'font-size', '36px');
      if (!/line-height\s*:/.test(style)) setElementStyleProperty(node, 'line-height', '1.35');
    }
    for (const node of doc.querySelectorAll('[data-field="cta"]')) {
      const style = node.getAttribute('style') ?? '';
      if (!/font-size\s*:/.test(style)) setElementStyleProperty(node, 'font-size', '34px');
      if (!/padding\s*:/.test(style)) setElementStyleProperty(node, 'padding', '16px 32px');
    }
  }

  const serialized = (doc.documentElement as unknown as { outerHTML?: string }).outerHTML;
  if (typeof serialized !== 'string' || serialized.length === 0) return html;
  return doctypePrefix + serialized;
}

function applyStyleProfileTextColors(html: string, styleProfile: StyleProfile | null): string {
  if (!html || !styleProfile) return html;

  const headlineColor =
    styleProfile.headlineColor ??
    styleProfile.textAccentColor ??
    styleProfile.secondaryColor ??
    styleProfile.primaryColor;
  const subheadingColor =
    styleProfile.subheadingColor ??
    styleProfile.headlineColor ??
    styleProfile.textAccentColor ??
    styleProfile.secondaryColor ??
    styleProfile.primaryColor;
  const ctaTextColor =
    styleProfile.ctaTextColor ??
    styleProfile.subheadingColor ??
    styleProfile.headlineColor ??
    styleProfile.textAccentColor ??
    styleProfile.secondaryColor ??
    styleProfile.primaryColor;
  const ctaBackgroundColor = styleProfile.ctaBackgroundColor ?? styleProfile.primaryColor;

  if (!headlineColor && !subheadingColor && !ctaTextColor && !ctaBackgroundColor) return html;

  const doctypeMatch = html.match(/^<!DOCTYPE[^>]*>\s*/i);
  const doctypePrefix = doctypeMatch ? doctypeMatch[0] : '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  if (!doc?.documentElement) return html;

  const applyColorToSelector = (selector: string, color: string | null) => {
    if (!color) return;
    for (const node of doc.querySelectorAll(selector)) {
      setElementStyleProperty(node, 'color', color);
    }
  };

  applyColorToSelector('[data-field="headline"]', headlineColor);
  applyColorToSelector('[data-field="headline"] *', headlineColor);
  applyColorToSelector('[data-field="subheading"]', subheadingColor);
  applyColorToSelector('[data-field="subheading"] *', subheadingColor);

  for (const ctaNode of doc.querySelectorAll('[data-field="cta"]')) {
    if (ctaTextColor) setElementStyleProperty(ctaNode, 'color', ctaTextColor);

    for (const descendant of ctaNode.querySelectorAll('*')) {
      if (ctaTextColor) setElementStyleProperty(descendant, 'color', ctaTextColor);
    }

    let ctaContainer: Element | null = ctaNode;
    const tag = ctaNode.tagName.toLowerCase();
    if (tag !== 'button' && tag !== 'a' && ctaNode.parentElement) {
      ctaContainer = ctaNode.parentElement;
    }

    if (ctaContainer) {
      if (ctaTextColor) setElementStyleProperty(ctaContainer, 'color', ctaTextColor);
      if (ctaBackgroundColor) {
        setElementStyleProperty(ctaContainer, 'background-color', ctaBackgroundColor);
        setElementStyleProperty(ctaContainer, 'border-color', ctaBackgroundColor);
      }
      for (const descendant of ctaContainer.querySelectorAll('*')) {
        if (ctaTextColor) setElementStyleProperty(descendant, 'color', ctaTextColor);
      }
    }
  }

  const serialized = (doc.documentElement as unknown as { outerHTML?: string }).outerHTML;
  if (typeof serialized !== 'string' || serialized.length === 0) return html;
  return doctypePrefix + serialized;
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

    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) {
      throw new Error('Not authenticated');
    }

    await requireActiveSubscription(createServiceClient(), user.id);

    const body = (await req.json()) as RequestBody;
    const brandProfile = body.brandProfile ?? {};
    const campaignData = body.campaignData ?? {};
    const workspaceId = body.workspaceId ?? '';
    const creativeDirection =
      typeof body.creative_direction === 'string'
        ? body.creative_direction.trim()
        : '';
    const layoutTypeRaw =
      typeof body.layout_type === 'string'
        ? body.layout_type.trim()
        : '';
    let layoutType = coerceLegacyCampaignLayoutTypeToToggled(layoutTypeRaw);
    const campaignPresetId =
      typeof body.campaignPresetId === 'string'
        ? body.campaignPresetId.trim()
        : '';
    const offerDetails =
      typeof body.offerDetails === 'string'
        ? body.offerDetails.trim().slice(0, 500)
        : '';

    const postNumber = body.postNumber ?? 1;
    const rawTotalPosts = body.totalPosts;
    const totalPosts =
      typeof rawTotalPosts === 'number' && Number.isFinite(rawTotalPosts) && rawTotalPosts >= 1
        ? Math.floor(rawTotalPosts)
        : 3;

    let brandSettingsLayoutFamily: string | undefined;
    let harmonizeImagesEnabled = false;
    let workspaceBrandSettings: Record<string, unknown> | null = null;
    if (workspaceId) {
      const { data: settingsRow, error: settingsLayoutFamilyError } = await supabaseAuth
        .from('brand_settings')
        .select('layout_family, harmonize_images_enabled, primary_colour, secondary_colour, font_family, instagram_handle, business_name, brand_name')
        .eq('workspace_id', workspaceId)
        .maybeSingle();
      if (settingsLayoutFamilyError) {
        console.warn('[generate-creative-ai] layout_family fetch failed:', settingsLayoutFamilyError.message);
      }
      const raw = settingsRow?.layout_family;
      if (typeof raw === 'string' && raw.trim()) {
        brandSettingsLayoutFamily = raw.trim();
      }
      harmonizeImagesEnabled = settingsRow?.harmonize_images_enabled === true;
      workspaceBrandSettings = settingsRow as Record<string, unknown> | null;
    }

    const campaignName = campaignData.campaign_name ?? 'Campaign';
    const headline = campaignData.headline ?? 'Your Headline';
    const subheading = campaignData.subheading ?? '';
    const ctaText = campaignData.cta_text ?? 'Learn More';

    let photoUrls: string[] = [];
    let styleReferenceUrls: string[] = [];
    let cachedBrandOverrides: Record<string, unknown> | null = null;
    const requireConfirmedBrandCard = body.requireConfirmedBrandCard === true;
    let validWorkspaceBrandCard: NonNullable<ReturnType<typeof parseBrandCard>> | null = null;
    let brandName = brandProfile.name ?? 'Brand';
    let logoUrl = brandProfile.logo_url ?? null;
    const instagramHandle = brandProfile.instagram_handle ?? '';
    let styleProfile = normalizeStyleProfile(body.style_profile, [], 'provided');

    if (workspaceId) {
      let brandAssets: {
        images: string[] | null;
        image_tags: string[] | null;
        image_tags_v2: Json | null;
        style_reference_active_urls: string[] | null;
        brand_card: unknown | null;
        brand_card_confirmed_at?: string | null;
      } | null = null;
      const withActive = await supabaseAuth
        .from('brand_assets')
        .select('images, image_tags, image_tags_v2, style_reference_active_urls, brand_card, brand_card_confirmed_at')
        .eq('workspace_id', workspaceId)
        .maybeSingle();
      if (withActive.error && withActive.error.message.toLowerCase().includes('style_reference_active_urls')) {
        console.warn('[generate-creative-ai] style_reference_active_urls not available yet; falling back to tag-only refs.');
        const fallback = await supabaseAuth
          .from('brand_assets')
          .select('images, image_tags, image_tags_v2, brand_card, brand_card_confirmed_at')
          .eq('workspace_id', workspaceId)
          .maybeSingle();
        if (fallback.error) {
          throw new Error(`Failed to load brand assets: ${fallback.error.message}`);
        }
        brandAssets = fallback.data
          ? {
            images: Array.isArray(fallback.data.images) ? fallback.data.images : null,
            image_tags: Array.isArray(fallback.data.image_tags) ? fallback.data.image_tags : null,
            image_tags_v2: (fallback.data as { image_tags_v2?: Json }).image_tags_v2 ?? null,
            style_reference_active_urls: null,
            brand_card: (fallback.data as { brand_card?: unknown }).brand_card ?? null,
            brand_card_confirmed_at:
              typeof (fallback.data as { brand_card_confirmed_at?: unknown }).brand_card_confirmed_at === 'string'
                ? (fallback.data as { brand_card_confirmed_at: string }).brand_card_confirmed_at
                : null,
          }
          : null;
      } else if (withActive.error) {
        throw new Error(`Failed to load brand assets: ${withActive.error.message}`);
      } else {
        brandAssets = withActive.data
          ? {
            images: Array.isArray(withActive.data.images) ? withActive.data.images : null,
            image_tags: Array.isArray(withActive.data.image_tags) ? withActive.data.image_tags : null,
            image_tags_v2: (withActive.data as { image_tags_v2?: Json }).image_tags_v2 ?? null,
            style_reference_active_urls: Array.isArray(withActive.data.style_reference_active_urls)
              ? withActive.data.style_reference_active_urls
              : null,
            brand_card: (withActive.data as { brand_card?: unknown }).brand_card ?? null,
            brand_card_confirmed_at:
              typeof (withActive.data as { brand_card_confirmed_at?: unknown }).brand_card_confirmed_at === 'string'
                ? (withActive.data as { brand_card_confirmed_at: string }).brand_card_confirmed_at
                : null,
          }
          : null;
      }
      validWorkspaceBrandCard = parseBrandCard(brandAssets?.brand_card);
      if (requireConfirmedBrandCard) {
        const confirmedAt = brandAssets?.brand_card_confirmed_at;
        if (typeof confirmedAt !== 'string' || confirmedAt.trim().length === 0) {
          throw new Error('Confirm your Brand Identity in Brand DNA before generating custom posts.');
        }
        if (!validWorkspaceBrandCard) {
          throw new Error('Your saved Brand Identity is invalid. Reconfirm it in Brand DNA before generating custom posts.');
        }
      }
      if (validWorkspaceBrandCard) {
        cachedBrandOverrides = brandCardToBrandOverrides(validWorkspaceBrandCard, { harmonizeImagesEnabled });
        brandSettingsLayoutFamily = validWorkspaceBrandCard.preferredLayoutStyle || brandSettingsLayoutFamily;
        brandName = validWorkspaceBrandCard.brandName || brandName;
        logoUrl = validWorkspaceBrandCard.logoUrl || logoUrl;
        // BrandCard mode is intentionally not a style-reference re-analysis path.
        // References may have seeded the card earlier, but the live render source
        // is now the card plus approved Toggled layouts.
        styleProfile = null;
      } else {
        const identity = await resolveBrandOverridesForWorkspace({
          supabase: supabaseAuth,
          workspaceId,
          brandSettings: workspaceBrandSettings,
          brandAssets: brandAssets as Record<string, unknown> | null,
          legacyProfileToOverrides: generatedThemeToBrandOverrides,
        });
        cachedBrandOverrides = identity.brandOverrides;
      }

      const images = brandAssets?.images;
      const imageTags = brandAssets?.image_tags;
      const imageTagsV2Raw = brandAssets?.image_tags_v2 ?? null;
      if (requireConfirmedBrandCard && !Array.isArray(images)) {
        throw new Error('Add at least one nail work photo before generating custom posts.');
      }
      if (Array.isArray(images)) {
        const validImages = images.filter((u): u is string => typeof u === 'string' && u.length > 0);
        const alignedLegacy = alignLegacyImageTagsToCount(imageTags ?? null, validImages.length);
        const imagePoolAssets = validWorkspaceBrandCard
          ? filterUsableWorkPhotoAssets(validImages, alignedLegacy, imageTagsV2Raw)
          : augmentBrandAssetsWithPlaceholders(validImages, alignedLegacy, imageTagsV2Raw);
        if (requireConfirmedBrandCard && imagePoolAssets.images.length === 0) {
          throw new Error('Add at least one nail work photo before generating custom posts.');
        }
        const tags = Array.isArray(imageTags) ? imageTags : [];
        const taggedStyleReferenceUrls = validImages.filter((_, index) => {
          const eff = effectiveTagsForImageIndex(index, tags, imageTagsV2Raw);
          return eff.some((t) => t === 'style_reference');
        });
        const activeRaw = Array.isArray(brandAssets?.style_reference_active_urls)
          ? brandAssets.style_reference_active_urls.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
          : [];
        const activeStyleReferenceUrls = activeRaw
          .map((url) => url.trim())
          .filter((url, index, arr) => arr.indexOf(url) === index)
          .slice(0, 3);
        styleReferenceUrls = validWorkspaceBrandCard
          ? []
          : (activeStyleReferenceUrls.length > 0 ? activeStyleReferenceUrls : taggedStyleReferenceUrls)
            .filter((url, index, arr) => arr.indexOf(url) === index)
            .slice(0, 3);
        const maxPhotos = Math.max(3, Math.min(12, totalPosts));
        const presetId =
          typeof campaignPresetId === 'string' && campaignPresetId.trim()
            ? campaignPresetId.trim()
            : undefined;
        photoUrls = selectPhotosForCampaign(
          imagePoolAssets.images,
          imagePoolAssets.legacy,
          imagePoolAssets.v2Json,
          presetId,
          campaignName,
          { max: maxPhotos },
        );
        console.log('[generate-creative-ai] style reference source:', {
          workspaceId,
          tagged_count: taggedStyleReferenceUrls.length,
          active_count: activeStyleReferenceUrls.length,
          selected_count: styleReferenceUrls.length,
          source: activeStyleReferenceUrls.length > 0 ? 'active_pinned' : 'tag_fallback',
        });
        if (styleProfile && styleProfile.referenceImageUrls.length === 0) {
          styleProfile = normalizeStyleProfile(styleProfile, styleReferenceUrls, 'provided');
        }
      }
    }

    const previewPhotoRaw =
      typeof body.preview_photo_url === 'string' ? body.preview_photo_url.trim().slice(0, 2048) : '';
    if (previewPhotoRaw.length > 0 && validWorkspaceBrandCard) {
      console.warn('[generate-creative-ai] preview_photo_url ignored in BrandCard mode');
    } else if (previewPhotoRaw.length > 0) {
      try {
        const u = new URL(previewPhotoRaw);
        if (u.protocol === 'https:' || u.protocol === 'http:') {
          photoUrls = [previewPhotoRaw];
        } else {
          console.warn('[generate-creative-ai] preview_photo_url rejected (must be http/https)');
        }
      } catch {
        console.warn('[generate-creative-ai] preview_photo_url is not a valid URL');
      }
    }

    let toggledSpec = parseToggledLayoutType(layoutType);
    if (validWorkspaceBrandCard && !toggledSpec) {
      layoutType = defaultCardToggledLayoutType(validWorkspaceBrandCard.preferredLayoutStyle);
      toggledSpec = parseToggledLayoutType(layoutType);
    }
    if ((requireConfirmedBrandCard || validWorkspaceBrandCard) && !toggledSpec) {
      throw new Error('BrandCard posts must use an approved Toggled layout.');
    }
    const useStyleReferencesForLegacyHtml = !toggledSpec;
    const styleReferenceVisionUrls = useStyleReferencesForLegacyHtml && styleReferenceUrls.length > 0
      ? await ensureVisionReachableUrls(supabaseAuth, styleReferenceUrls, 'style reference')
      : [];
    if (useStyleReferencesForLegacyHtml && styleReferenceUrls.length > 0) {
      console.log('[generate-creative-ai] style reference vision URLs prepared:', {
        raw_count: styleReferenceUrls.length,
        signed_count: styleReferenceVisionUrls.length,
      });
    }

    const shouldRecalibrateTextColors = styleReferenceVisionUrls.length > 0 && (
      !styleProfile ||
      (!styleProfile.headlineColor && !styleProfile.textAccentColor)
    );

    if (shouldRecalibrateTextColors) {
      const [derivedStyleProfile, textColorCalibration] = await Promise.all([
        styleProfile ? Promise.resolve(styleProfile) : deriveStyleProfileFromReferenceImages(styleReferenceVisionUrls),
        deriveTextColorCalibrationFromReferenceImages(styleReferenceVisionUrls),
      ]);

      styleProfile = applyTextColorCalibrationToStyleProfile(
        derivedStyleProfile,
        textColorCalibration,
        styleReferenceUrls,
      );

      if (textColorCalibration) {
        console.log('[generate-creative-ai] text color calibration applied:', textColorCalibration);
      }
    }

    const primaryColor = styleProfile?.primaryColor ?? normalizeHexColor(brandProfile.primary_color) ?? '#4F46E5';
    const secondaryColor = styleProfile?.secondaryColor ?? normalizeHexColor(brandProfile.secondary_color) ?? '#7C3AED';
    const brandVibe = styleProfile?.brandVibe ?? brandProfile.brand_vibe ?? 'professional';
    const fontFamily =
      styleProfile?.fontFamily ??
      brandProfile.font_family ??
      brandProfile.font_preference ??
      '';
    const tone = (brandProfile.tone ?? brandVibe ?? '').toLowerCase();
    const isLuxury = tone.includes('luxury') || brandVibe === 'premium_luxury';

    const hasLogo = Boolean(logoUrl && String(logoUrl).trim());
    const logoInstruction = hasLogo
      ? `- Logo URL: ${logoUrl} — LOGO DUPLICATION: use ONLY an <img> for the logo. Never render a text wordmark at the same time. Use onerror="this.style.display='none'" on the img if it fails.`
      : `- Logo: no image URL — LOGO DUPLICATION: use a text wordmark only (brand name, letter-spaced, bold). Never use an <img> and a wordmark together. LOGO COLOUR (wordmark only): set fill or color to white (#ffffff) when the wordmark sits on a dark background or dark overlay/gradient in that area; use black or near-black (#0a0a0a) when it sits on a light/cream/white background or light overlay. Judge from the local background/overlay behind the wordmark, not from unrelated areas of the canvas.`;

    const heroPhotoUrl = photoUrls.length > 0
      ? (photoUrls[(Math.max(1, postNumber) - 1) % photoUrls.length] ?? photoUrls[0]!)
      : null;
    const heroPhotoVisionUrl = heroPhotoUrl
      ? await ensureVisionReachableUrl(supabaseAuth, heroPhotoUrl, 'hero photo')
      : null;

    if (toggledSpec) {
      const slots = slotsFromCampaign(headline, subheading, ctaText, brandName);
      const trimUrl = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 2048) : '');
      const bg = requireConfirmedBrandCard ? '' : trimUrl(body.creative_background_image_url);
      const a = requireConfirmedBrandCard ? '' : trimUrl(body.creative_image_a_url);
      const b = requireConfirmedBrandCard ? '' : trimUrl(body.creative_image_b_url);
      const p0 = heroPhotoUrl ?? '';
      const p1 = photoUrls.length > 1 ? (photoUrls[1] ?? '') : '';
      const p2 = photoUrls.length > 2 ? (photoUrls[2] ?? '') : '';
      const heroImg = bg || a || p0 || '';
      if (requireConfirmedBrandCard && !heroImg) {
        throw new Error('Confirmed Brand Identity posts must use an uploaded nail work photo.');
      }
      const imageA =
        (a && a !== heroImg ? a : '') || (b && b !== heroImg ? b : '') || p1 || heroImg;
      const imageB =
        (b && b !== imageA && b !== heroImg ? b : '') ||
        (a && a !== heroImg && a !== imageA ? a : '') ||
        p2 ||
        imageA ||
        heroImg;
      const fields = toggledCampaignSlotsToFields(
        toggledSpec.layout,
        slots,
        {
          hero: heroImg,
          imageA,
          imageB,
        },
        {
          logoUrl: typeof logoUrl === 'string' ? logoUrl : null,
          instagramHandle,
        },
      );
      const workspaceThemeOverride = layoutFamilyToToggledThemeId(brandSettingsLayoutFamily);
      const effectiveTheme = (workspaceThemeOverride as typeof toggledSpec.theme) ?? toggledSpec.theme;
      // Use full generated theme cache if available; fall back to Phase 1 simple overrides.
      // Always merge fontFamily from brand_settings if the cache was generated before a font was set.
      const toggledBrandOverrides = cachedBrandOverrides
        ? {
            ...cachedBrandOverrides,
            fontFamily: (cachedBrandOverrides.fontFamily as string | undefined) ?? (fontFamily || undefined),
          }
        : {
            primaryColor: primaryColor || undefined,
            secondaryColor: secondaryColor || undefined,
            fontFamily: fontFamily || undefined,
            harmonizeImagesEnabled,
          };
      const toggledHtml = renderToggledDocument({
        layoutId: toggledSpec.layout,
        themeId: effectiveTheme,
        fields,
        businessName: brandName,
        brandOverrides: toggledBrandOverrides,
      });
      return new Response(
        JSON.stringify({
          success: true,
          html: toggledHtml,
          toggled_layout_id: toggledSpec.layout,
          toggled_theme_id: effectiveTheme,
          toggled_fields: fields,
          background_image_url: heroImg || null,
          image_a_url: imageA || null,
          image_b_url: imageB || null,
          background_source: requireConfirmedBrandCard ? 'brand_assets' : null,
          style_profile: styleProfile,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // -------------------------------------------------------------------
    // Controlled V1 path (deterministic templates, code-defined structure)
    // -------------------------------------------------------------------
    try {
      const vibeKeywords = parseVibeKeywords([
        brandProfile.brand_vibe ?? '',
        styleProfile?.brandVibe ?? '',
        brandVibe ?? '',
      ]);
      const layoutFamilyFromBody =
        typeof body.layout_family === 'string' ? body.layout_family.trim() : '';
      const layoutFamily =
        layoutFamilyFromBody || brandSettingsLayoutFamily || undefined;
      const layoutTemplateRaw = resolveLayoutTemplateFromRequest(body);
      const { family, template } = resolveControlledLayout({
        vibeKeywords,
        campaignPresetId,
        layoutFamily,
        layoutTemplate: layoutTemplateRaw,
        postNumber,
        brandVibeSlug:
          typeof brandProfile.brand_vibe === 'string' && brandProfile.brand_vibe.trim()
            ? brandProfile.brand_vibe.trim()
            : undefined,
      });

      const postConfig = buildPostConfig({
        family,
        template,
        headline,
        supportingCopy: subheading,
        offer: offerDetails,
        cta: ctaText,
      });

      // Brand accent for templates: Brand DNA primary first (manual), then explicit accent_color, then style refs, then secondary.
      const accentColor =
        normalizeHexColor(brandProfile.primary_color) ??
        normalizeHexColor(brandProfile.accent_color) ??
        normalizeHexColor(styleProfile?.accentColor ?? styleProfile?.textAccentColor ?? null) ??
        secondaryColor;

      const explicitHeadlineTextColor =
        typeof brandProfile.text_color === 'string' && brandProfile.text_color.trim().length > 0
          ? normalizeHexColor(brandProfile.text_color.trim())
          : null;

      const brand: PostBrandDNA = {
        businessName: brandName,
        primary: primaryColor,
        secondary: secondaryColor,
        accent: accentColor,
        text: explicitHeadlineTextColor ?? styleProfile?.headlineColor ?? '#1A1A1A',
        fontFamily: fontFamily || 'DM Sans',
        vibeKeywords,
        instagramHandle: instagramHandle || null,
        logoUrl: typeof logoUrl === 'string' ? logoUrl : null,
        text_color: explicitHeadlineTextColor,
      };

      let heroUrl2ForRender: string | null = null;
      if (template === 'duo' && photoUrls.length > 0) {
        const rawSecond = photoUrls[postNumber % photoUrls.length] ?? null;
        if (rawSecond && heroPhotoUrl && rawSecond === heroPhotoUrl) {
          heroUrl2ForRender = heroPhotoUrl;
        } else if (rawSecond) {
          heroUrl2ForRender = rawSecond;
        }
      }

      const controlledHtml = renderPostV1({
        brand,
        config: postConfig,
        heroUrl: heroPhotoUrl,
        heroUrl2: heroUrl2ForRender,
      });

      // Controlled V1: keep template-authored colours (no applyStyleProfileTextColors — it
      // would override headline/CTA with style profile / brand primary fallbacks).
      const enforced = applyStyleProfileTypography(controlledHtml, styleProfile);

      return new Response(
        JSON.stringify({
          success: true,
          html: enforced,
          style_profile: styleProfile,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    } catch (controlledErr: unknown) {
      const msg = controlledErr instanceof Error ? controlledErr.message : 'Unknown controlled render error';
      console.warn('[generate-creative-ai] Controlled V1 render failed, falling back:', msg);
    }
    const heroPhotoSection = heroPhotoUrl
      ? `- HERO PHOTO (required): ${heroPhotoUrl} — You MUST include this exact image as the main featured image. Set it on the element marked data-field="hero" (prefer <img data-field="hero" src="...">). Do not omit the hero image.`
      : '- HERO PHOTO: none — Use brand colour backgrounds for the hero area.';

    const layoutInstructionLine = styleProfile
      ? `This is Post ${postNumber} of ${totalPosts} — match the uploaded reference style for layout and composition decisions.`
      : layoutType
        ? `This is Post ${postNumber} of ${totalPosts} — apply the LAYOUT TYPE compositional brief in the system prompt as the primary layout for this post.`
        : `This is Post ${postNumber} of ${totalPosts} — apply the layout for Post ${postNumber} as specified in the system prompt.`;

    const styleReferenceUserBlock = styleProfile
      ? `

STYLE REFERENCE PRIORITY (source of truth when conflict exists):
- Source: ${styleProfile.source}
${styleProfile.referenceImageUrls.length > 0 ? `- Reference images: ${styleProfile.referenceImageUrls.map((u, i) => `style_refs[${i}]=${u}`).join(', ')}` : '- Reference images: provided from previous post style profile'}
${styleProfile.fontFamily ? `- Font override: ${styleProfile.fontFamily}` : ''}
${styleProfile.primaryColor ? `- Primary colour override: ${styleProfile.primaryColor}` : ''}
${styleProfile.secondaryColor ? `- Secondary colour override: ${styleProfile.secondaryColor}` : ''}
${styleProfile.accentColor ? `- Accent colour: ${styleProfile.accentColor}` : ''}
${styleProfile.textAccentColor ? `- Text accent colour override: ${styleProfile.textAccentColor} (text and line accents only)` : ''}
${styleProfile.headlineColor ? `- Headline colour override: ${styleProfile.headlineColor}` : ''}
${styleProfile.subheadingColor ? `- Subheading colour override: ${styleProfile.subheadingColor}` : ''}
${styleProfile.ctaBackgroundColor ? `- CTA background colour override: ${styleProfile.ctaBackgroundColor}` : ''}
${styleProfile.ctaTextColor ? `- CTA text colour override: ${styleProfile.ctaTextColor}` : ''}
${styleProfile.brandVibe ? `- Brand vibe override: ${styleProfile.brandVibe}` : ''}
${styleProfile.typographyNotes ? `- Typography notes: ${styleProfile.typographyNotes}` : ''}
${styleProfile.layoutNotes ? `- Layout notes: ${styleProfile.layoutNotes}` : ''}
${styleProfile.moodNotes ? `- Mood notes: ${styleProfile.moodNotes}` : ''}
- Summary: ${styleProfile.summary}
- If website-derived settings conflict with this block, this block wins.
`
      : '';

    const designSource = styleProfile
      ? 'style_references'
      : (brandProfile.primary_color || brandProfile.font_family)
        ? 'brand_dna'
        : 'defaults';

    const userMessage = `Design an Instagram post (1080x1350px) with these exact brand and campaign details.
${layoutInstructionLine}

DESIGN SOURCE: ${designSource}
${designSource === 'style_references' ? '(Match uploaded reference posts exactly — layout, typography, colour application)' : designSource === 'brand_dna' ? '(Apply website brand identity with aesthetic guidelines)' : '(Using default styling)'}

BRAND:
- Name: ${brandName}
${logoInstruction}
- Primary colour: ${primaryColor}${styleProfile ? '' : ` — ${isLuxury ? 'accent only (CTA, underlines, small details). NEVER as background or full-panel fill.' : 'use as the dominant background or key accent'}`}
- Secondary colour: ${secondaryColor}${styleProfile ? '' : ` — ${isLuxury ? 'accent only unless neutral.' : 'use for supporting elements'}`}
- Brand tone: ${brandVibe}
${fontFamily ? `- Font: ${fontFamily}${styleProfile ? '' : ` — use this font family for headlines on all ${totalPosts} posts. Never switch fonts between posts.`}` : `- Font: not specified — pick ONE Google Font that matches the brand vibe and use it consistently across all ${totalPosts} posts.`}
${heroPhotoSection}
${instagramHandle ? `- Instagram: ${instagramHandle} — bottom right; mark that element with data-field="instagram" (see system prompt).` : ''}

CAMPAIGN:
- Campaign name: ${campaignName}
- Headline: ${headline}
${subheading ? `- Subheading: ${subheading}` : ''}
- CTA button text: ${ctaText}

${styleProfile ? `VISUAL DIRECTION:
- Keep campaign copy (headline, subheading, CTA) as provided, and apply the campaign theme using the reference style's visual language.
- Do NOT introduce generic seasonal palettes or decorative motifs unless they appear in the references.

` : `VISUAL DIRECTION:
- Use campaign title to inform colour mood and decorative elements
- Easter/spring: soft pastels, inline SVG florals or eggs
- Summer: warm bright tones, bold confident type
- Christmas/winter: deep rich colours, elegant, premium
- New client/welcome: clean, fresh, minimal
- Evergreen/promo: bold, high contrast, sales-focused
- Birthday/milestone: celebratory, warm, personal
- Always generate inline SVG decorative elements matching the campaign theme

`}
${styleProfile ? `STYLE REFERENCE GUIDANCE:
- This post must match the visual style of uploaded references
- Keep campaign copy (headline, subheading, CTA) but apply reference visual treatment
- Maintain consistency with previous posts when same style profile is used
` : `BRAND VIBE GUIDANCE (no style references — apply aesthetic direction):
- clean_minimal: generous whitespace, thin fonts, restrained colour use, minimal decorative elements
- bold_striking: high contrast, heavy typography, graphic elements, use brand colours boldly
- soft_feminine: delicate details, softer colour applications, script/serif accents if brand supports
- fun_playful: energetic layouts, mixed weights, playful shapes, bright applications
- premium_luxury: editorial spacing, sophisticated layouts, colour as strategic accent
`}${styleReferenceUserBlock}`;

    const luxuryBlock = (isLuxury && !styleProfile) ? `

LUXURY TONE GUIDANCE (apply when no style references uploaded):
COLOUR USAGE:
- Primary brand colour typically used as accent (CTA, underlines, small details)
- Backgrounds typically dark/neutral (#000, #111, #f5f2ee, #fff)
- Maximum colour coverage ~10-15% of surface area
` : '';

    const creativeDirectionBlock = creativeDirection
      ? `

CAMPAIGN CREATIVE DIRECTION (composition and mood only):
${creativeDirection}

Rules for this block:
- Apply this to composition, energy, density of graphics, and editorial mood only.
- Do NOT change brand colours, fonts, logo rules, or hex values given in the user message.
${styleProfile ? '' : '- Photos from photo_urls / hero imagery must remain the dominant visual; do not replace imagery with flat colour fields to achieve this mood.'}
`
      : '';

    const postNumberPhotoFallbackLine = styleProfile
      ? ''
      : `If no photo_urls available, use ${isLuxury ? 'dark/neutral backgrounds (#000, #111, #f5f2ee) only — never brand colour as background' : 'brand colour backgrounds instead of photos'}.`;

    const postNumberLayoutRules = (isLuxury && !styleProfile)
      ? `- Post 1: Full bleed photo (use photo_urls[0] if provided), dark gradient overlay from bottom, large editorial headline over image. Dark/neutral background if no photo.
- Post 2: Full bleed photo (use photo_urls[1] if provided) covering the entire canvas. A semi-transparent overlay panel anchored to the bottom third of the image — not full width, more like a floating frosted or dark tinted card — containing the headline, subheading and CTA. The photo dominates. No solid colour blocks taking up large sections of the canvas.
- Post 3: Full bleed photo (use photo_urls[2] or photo_urls[0] if provided) covering the entire canvas. Soft gradient overlay rising from the bottom 40% — dark/moody for premium_luxury and bold_striking vibes. Headline and CTA sit in the gradient area. Feels editorial. No circular cropped images, no split sections, no large solid colour blocks.`
      : styleProfile ? '' : `- Post 1: Full bleed photo (use photo_urls[0] if provided) covering entire canvas. Dark gradient overlay from bottom 60%. Large editorial headline bottom left over gradient. Logo top left. Handle bottom right.
- Post 2: Full bleed photo (use photo_urls[1] if provided) covering the entire canvas. A semi-transparent overlay panel anchored to the bottom third of the image — not full width, more like a floating frosted or dark tinted card — containing the headline, subheading and CTA. The photo dominates. No solid colour blocks taking up large sections of the canvas.
- Post 3: Full bleed photo (use photo_urls[2] or photo_urls[0] if provided) covering the entire canvas. Soft gradient overlay rising from the bottom 40% — light/cream for soft_feminine and clean_minimal vibes, dark/moody for premium_luxury and bold_striking vibes. Headline and CTA sit in the gradient area. Feels editorial. No circular cropped images, no split sections, no large solid colour blocks.`;

    const postNumberLayoutBlock = styleProfile ? '' : `LAYOUT BY POST NUMBER (apply the one matching the post number in the user message):
${postNumberLayoutRules}
${postNumberPhotoFallbackLine}`;

    const layoutCohesionOverride = layoutType
      ? `

PER-POST LAYOUT OVERRIDE:
When the LAYOUT TYPE brief above applies to this post, composition and structure may differ from other posts in the same campaign; still keep font family, logo treatment, and CTA button style consistent with the TYPOGRAPHY and STRICT RULES sections.
`
      : '';

    const layoutTypePrimaryBlock = layoutType
      ? `LAYOUT TYPE (primary compositional brief for this post):
${layoutType}

Rules for this layout brief:
- This is the main compositional instruction for this frame (e.g. split vs full bleed, text placement, visual energy). Interpret it together with CAMPAIGN CREATIVE DIRECTION (if any) below and BRAND VIBE RULES in the user message.
- Brand colours, fonts, logo rules, and hex values from the user message take precedence where they conflict with purely decorative choices implied by this brief.
${styleProfile ? '' : '- Photography from photo_urls / hero imagery must remain the dominant visual; this brief directs composition only — do not replace imagery with flat colour fields to satisfy the brief.'}
${layoutCohesionOverride}`
      : '';

    const layoutSection = styleProfile ? '' : (layoutType ? layoutTypePrimaryBlock : postNumberLayoutBlock);

    const systemPrompt = `You are a Shoreditch creative agency designer generating a 1080x1350px Instagram post.

${styleProfile ? `STYLE REFERENCE MODE (highest priority):
- Match the uploaded reference posts exactly
- Layout: ${styleProfile.layoutNotes || 'balanced, professional composition'}
- Typography: ${styleProfile.typographyNotes || 'bold headlines, readable body text'}
- Colour usage: use provided colours exactly as specified
- Do NOT apply generic aesthetic rules — replicate the reference style

` : `BRAND DNA MODE (no style references uploaded):
- Apply ${brandVibe} aesthetic with provided brand colours and fonts
- Use clean, professional layouts
- Photo-first when photos available, colour backgrounds otherwise
`}

${luxuryBlock}
${layoutSection}
${creativeDirectionBlock}

TYPOGRAPHY:
- Font family: ${fontFamily} — use consistently across all ${totalPosts} posts
- Headlines: large, bold, impactful (data-field="headline")
- Subheadings: minimum 30px, line-height 1.3-1.4 (data-field="subheading")
- CTA: minimum 34px with padding 16px 32px (data-field="cta")
${styleProfile?.typographyNotes ? `- Style guidance: ${styleProfile.typographyNotes}` : '- Use hierarchy: bold headlines, readable body, prominent CTA'}

ALWAYS INCLUDE:
- Brand name/logo top left
- If brand Instagram handle is provided in the user message: show it bottom right on a single element with data-field="instagram". If no handle provided, omit the Instagram line entirely (no placeholder).
- CTA button or underlined text near bottom

LOGO RULES:
- LOGO DUPLICATION: If logo_url exists, use ONLY an <img> for the logo — never a text wordmark at the same time. If logo_url is null or empty, use a text wordmark only — never show both.
- LOGO COLOUR: For a text wordmark only (no logo_url), colour the wordmark white on dark local backgrounds/overlays and black or dark grey on light local backgrounds/overlays. Infer lightness from the area immediately behind the logo.

STRICT RULES:
- Return ONLY the raw HTML. No markdown, no code fences, no explanation.
- Use inline styles only. No external CSS files.
- You may import ONE Google Font via a <link> tag if needed.
- The root element must be exactly 1080px wide and 1350px tall.
- You MUST use the exact hex colours provided. Do not substitute or invent colours.
- If style reference text colour overrides are provided, those are allowed for typography and CTA styling even when they differ from website-derived colours.
- The design must look premium, intentional, and ready to post — not generic.

DATA-FIELD ATTRIBUTES (required for live editing):
- Wrap the logo element in a single container with data-field="logo" — either the <img> itself or a wrapper around the text wordmark (e.g. <div data-field="logo"><img ... /></div> or <div data-field="logo"><span>...</span></div>).
- Primary full-bleed or main featured photo: one element MUST be marked data-field="hero". Prefer a single <img data-field="hero" ...> for the main photo. If the design uses background-image on a div for that photo, put data-field="hero" on that div and use inline background-image in its style. Never put data-field="hero" on the logo.
- Wrap the headline text element with data-field="headline" (e.g. <h1 data-field="headline">...</h1>).
- Wrap the subheading text element with data-field="subheading" (e.g. <p data-field="subheading">...</p>).
- Wrap the CTA button text element with data-field="cta" (e.g. <span data-field="cta">...</span> or <button data-field="cta">...</button>).
- Bottom-right Instagram handle (when included): wrap that text in one element with data-field="instagram" (e.g. <span data-field="instagram">@handle</span>). Do not put data-field="instagram" on the logo.`;

    const fallbackProfileRefUrls = (styleProfile?.referenceImageUrls ?? [])
      .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      .slice(0, 3);
    const hasWorkspaceRefs = styleReferenceUrls.length > 0;
    const visionRefUrls = hasWorkspaceRefs ? styleReferenceUrls : fallbackProfileRefUrls;
    const visionRefInputUrls = hasWorkspaceRefs
      ? styleReferenceVisionUrls
      : await ensureVisionReachableUrls(supabaseAuth, visionRefUrls, 'style reference');
    console.log('[generate-creative-ai] final vision inputs:', {
      has_workspace_refs: hasWorkspaceRefs,
      ref_count: visionRefInputUrls.length,
      includes_hero_photo: Boolean(heroPhotoVisionUrl),
    });

    // -------------------------------------------------------------------
    // Template-first path: use stored brand templates when available.
    // -------------------------------------------------------------------
    if (workspaceId) {
      try {
        const { data: templateRow, error: templateError } = await supabaseAuth
          .from('brand_templates')
          .select('templates, created_at')
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (templateError) {
          console.warn('[generate-creative-ai] brand_templates query failed, falling back to AI:', templateError.message);
        } else if (templateRow?.templates) {
          const templates = normalizeStoredBrandTemplates(templateRow.templates);
          if (templates && templates.length > 0) {
            const selected = pickBestStoredTemplate(templates, layoutType);

            // Resolve logo URL: prefer brand_assets tagged logo; fall back to request-provided logo_url.
            const brandAssetsForLogo = brandAssets as { images?: unknown; image_tags?: unknown } | null;
            const logoFromAssets = pickLogoUrlFromBrandAssets(
              Array.isArray(brandAssetsForLogo?.images) ? (brandAssetsForLogo.images as string[]) : null,
              Array.isArray(brandAssetsForLogo?.image_tags) ? (brandAssetsForLogo.image_tags as string[]) : null,
            );
            const effectiveLogoUrlRaw = logoFromAssets ?? (typeof logoUrl === 'string' ? logoUrl.trim() : '');
            const effectiveLogoUrl = effectiveLogoUrlRaw
              ? await ensureVisionReachableUrl(supabaseAuth, effectiveLogoUrlRaw, 'logo')
              : null;

            const filled = fillStoredTemplateHtml({
              templateHtml: selected.code,
              headline,
              subheading,
              ctaText,
              heroUrl: heroPhotoVisionUrl ?? heroPhotoUrl,
              logoUrl: effectiveLogoUrl,
            });

            // Apply any style-profile typography/color overrides (from pinned style refs) on top.
            const colorEnforced = applyStyleProfileTextColors(filled, styleProfile);
            const enforced = applyStyleProfileTypography(colorEnforced, styleProfile);

            console.log('[generate-creative-ai] Using stored brand template:', {
              template_id: selected.id,
              template_name: selected.name,
              template_created_at: templateRow.created_at ?? null,
              layout_type: layoutType,
            });

            return new Response(
              JSON.stringify({ success: true, html: enforced, style_profile: styleProfile }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        }
      } catch (templateErr: unknown) {
        const msg = templateErr instanceof Error ? templateErr.message : 'Unknown template error';
        console.warn('[generate-creative-ai] Stored template path failed, falling back to AI:', msg);
      }
    }

    const htmlString = visionRefInputUrls.length > 0
      ? await callAnthropicVision({
        system: systemPrompt,
        userContent: [
          {
            type: 'text',
            text: `${userMessage}\n\nVISION INPUTS:\n- The next ${visionRefInputUrls.length} images are STYLE REFERENCES.\n${heroPhotoVisionUrl ? '- The final image is the REQUIRED HERO PHOTO for this post.\n' : ''}`,
          },
          ...visionRefInputUrls.map((url) => ({ type: 'image' as const, url })),
          ...(heroPhotoVisionUrl ? [{ type: 'image' as const, url: heroPhotoVisionUrl }] : []),
        ],
        maxTokens: 4096,
        model: 'gpt-5.4-nano',
        imageDetail: 'high',
      })
      : await callAnthropic({
        system: systemPrompt,
        userMessage,
        maxTokens: 4096,
      });

    const cleanedHtml = htmlString
      .replace(/^```html\n?/i, '')
      .replace(/^```\n?/, '')
      .replace(/\n?```$/g, '')
      .trim();
    const colorEnforcedHtml = applyStyleProfileTextColors(cleanedHtml, styleProfile);
    const enforcedHtml = applyStyleProfileTypography(colorEnforcedHtml, styleProfile);

    // Debug: verify data-field attributes in model output (Supabase function logs)
    console.log('[generate-creative-ai] cleaned HTML length:', cleanedHtml.length);
    console.log('[generate-creative-ai] enforced HTML length:', enforcedHtml.length);
    console.log('[generate-creative-ai] data-field substring checks:', {
      headline: enforcedHtml.includes('data-field="headline"'),
      subheading: enforcedHtml.includes('data-field="subheading"'),
      cta: enforcedHtml.includes('data-field="cta"'),
      logo: enforcedHtml.includes('data-field="logo"'),
      hero: enforcedHtml.includes('data-field="hero"'),
      instagram: enforcedHtml.includes('data-field="instagram"'),
    });
    console.log('[generate-creative-ai] raw HTML:', enforcedHtml);

    return new Response(
      JSON.stringify({ success: true, html: enforcedHtml, style_profile: styleProfile }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    const stack = err instanceof Error ? err.stack : undefined;
    console.error('generate-creative-ai error:', err);

    return new Response(
      JSON.stringify({ error: message, stack }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
