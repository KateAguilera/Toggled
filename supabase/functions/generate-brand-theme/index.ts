import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import {
  AuthError,
  errorResponse,
  requireAuth,
  requireWorkspaceAccess,
  validateUUID,
} from '../_shared/auth-utils.ts';
import { callAnthropic, callAnthropicVision } from '../_shared/anthropic-utils.ts';
import { extractBrandPaletteFromImageUrls } from '../_shared/palette-extractor.ts';
import { classifyFontIdsFromReferenceImages } from '../_shared/font-classifier.ts';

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

type VisualWorldId =
  | 'y2k_webcore'
  | 'soft_luxury'
  | 'editorial_luxury'
  | 'bold_editorial'
  | 'clinical_minimal'
  | 'clean_premium';

type ImageFrameStyle =
  | 'none'
  | 'thin-border'
  | 'soft-card'
  | 'editorial-crop'
  | 'full-bleed'
  | 'drop-shadow'
  | 'double-frame'
  | 'border';

type ImageCropStyle =
  | 'natural'
  | 'detail'
  | 'full-bleed'
  | 'framed'
  | 'square'
  | 'circle'
  | 'portrait'
  | 'original';

type BrandTailwindOverrides = {
  containerClass?: string;
  headingClass?: string;
  cardClass?: string;
};

interface GeneratedThemeCache {
  baseThemeId: 'studio-minimal' | 'downtown-muse' | 'night-luxe' | 'editorial-luxury';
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
  headingScale: 'small' | 'medium' | 'large' | 'oversized';
  headingWeight: 'light' | 'regular' | 'medium' | 'bold' | 'black';
  letterSpacing: 'tight' | 'normal' | 'wide';
  imageBrightness: number;
  imageContrast: number;
  imageSaturation: number;
  textAlign: 'left' | 'center';
  layoutMood: 'editorial' | 'minimal' | 'premium' | 'bold' | 'playful' | 'clinical';
  textPlacement: 'top-left' | 'bottom-left' | 'center' | 'split-panel' | 'caption-strip';
  imageFrameStyle: ImageFrameStyle;
  imageCropStyle: ImageCropStyle;
  overlayStrength: 'none' | 'soft' | 'medium' | 'strong';
  photoDominance: 'high' | 'balanced' | 'low';
  logoTreatment: 'hidden' | 'subtle' | 'visible';
  textCase: 'sentence' | 'uppercase' | 'lowercase';
  density: 'airy' | 'balanced' | 'compact';
  borderWeight: 'none' | 'hairline' | 'standard' | 'bold';
  brandMarkPosition: 'none' | 'top-right' | 'bottom-left' | 'bottom-right';
  ctaStyle: 'none' | 'text-link' | 'pill' | 'button' | 'label';
  visualWorldId: VisualWorldId;
  visualWorldConfidence: number;
  visualWorldNotes: string;
  visualWorldTraits: string[];
  selectedReferenceDirection: string;
  brandArtDirection: Record<string, unknown>;
  referenceInfluence: 'low' | 'medium' | 'high';
  source: 'website' | 'style_reference' | 'manual' | 'fallback';
  confidence: number;
  referenceSummary: string;
  referenceConflict: 'none' | 'minor' | 'major';
  referenceDirections: string[];
  contributingReferenceUrls?: string[];
  bodyTextTreatment?: string;
  contrastLevel?: 'low' | 'medium' | 'high';
  motifCompositionRules?: string[];
  secondaryAccentColor?: string;
  styleNotes: string;
  doNotUse: string[];
  tailwindOverrides?: BrandTailwindOverrides;
  fontFamily?: string;
  fontSource?: 'brand_settings' | 'reference_inferred' | 'ai_suggested' | 'fallback';
  fontConfidence?: number;
  generatedAt: string;
}

type BrandStyleCacheEntry = {
  id: string;
  label: string;
  source: 'brand_defaults' | 'style_reference';
  referenceUrl: string | null;
  contributingReferenceUrls?: string[];
  profile: GeneratedThemeCache;
};

type BrandStyleProfileCacheV2 = {
  schemaVersion: 2;
  activeStyleId: string;
  styles: BrandStyleCacheEntry[];
  generatedAt: string;
  phase1BrandCardTokens?: Phase1BrandCardTokens | null;
};

type Phase1BrandCardTokens = {
  source: 'brand_style_references';
  sourceReferenceUrls: string[];
  palette: {
    background: string;
    surface: string;
    ink: string;
    accent: string;
    neutrals: string[];
    confidence: 'high' | 'medium' | 'low';
    reason: string;
  };
  typography: {
    headingFontId: string;
    labelFontId: string;
    bodyFontId: string;
    headingConfidence: number;
    labelConfidence: number;
    bodyConfidence: number;
    fallbackUsed: boolean;
    reconciliationReasons?: Record<string, string>;
  };
};

// ---------------------------------------------------------------------------
// Validation — strict, so bad AI output never reaches the renderer
// ---------------------------------------------------------------------------

const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;
const HEADING_STYLES = new Set<string>([
  'light-editorial', 'bold-uppercase', 'modern-medium', 'serif-elegant', 'heavy-condensed',
]);
const BASE_THEME_IDS = new Set<string>(['studio-minimal', 'downtown-muse', 'night-luxe', 'editorial-luxury']);
const PROMO_VARIANTS = new Set<string>(['stacked', 'fullbleed']);
const CTA_RADIUS_CLASSES = new Set<string>(['rounded-full', 'rounded-sm', 'rounded-none']);
const TEXT_ALIGN_VALUES = new Set<string>(['left', 'center']);
const PHOTO_DOMINANCE_VALUES = new Set<string>(['high', 'balanced', 'low']);
const LOGO_TREATMENT_VALUES = new Set<string>(['hidden', 'subtle', 'visible']);
const TEXT_CASE_VALUES = new Set<string>(['sentence', 'uppercase', 'lowercase']);
const DENSITY_VALUES = new Set<string>(['airy', 'balanced', 'compact']);
const REFERENCE_INFLUENCE_VALUES = new Set<string>(['low', 'medium', 'high']);
const HEADING_SCALE_VALUES = new Set<string>(['small', 'medium', 'large', 'oversized']);
const HEADING_WEIGHT_VALUES = new Set<string>(['light', 'regular', 'medium', 'bold', 'black']);
const LETTER_SPACING_VALUES = new Set<string>(['tight', 'normal', 'wide']);
const LAYOUT_MOOD_VALUES = new Set<string>(['editorial', 'minimal', 'premium', 'bold', 'playful', 'clinical']);
const TEXT_PLACEMENT_VALUES = new Set<string>(['top-left', 'bottom-left', 'center', 'split-panel', 'caption-strip']);
const IMAGE_FRAME_STYLE_VALUES = new Set<string>(['none', 'thin-border', 'soft-card', 'editorial-crop', 'full-bleed', 'drop-shadow', 'double-frame', 'border']);
const IMAGE_CROP_STYLE_VALUES = new Set<string>(['natural', 'detail', 'full-bleed', 'framed', 'square', 'circle', 'portrait', 'original']);
const OVERLAY_STRENGTH_VALUES = new Set<string>(['none', 'soft', 'medium', 'strong']);
const BORDER_WEIGHT_VALUES = new Set<string>(['none', 'hairline', 'standard', 'bold']);
const BRAND_MARK_POSITION_VALUES = new Set<string>(['none', 'top-right', 'bottom-left', 'bottom-right']);
const CTA_STYLE_VALUES = new Set<string>(['none', 'text-link', 'pill', 'button', 'label']);
const VISUAL_WORLD_VALUES = new Set<string>(['y2k_webcore', 'soft_luxury', 'editorial_luxury', 'bold_editorial', 'clinical_minimal', 'clean_premium']);
const REFERENCE_CONFLICT_VALUES = new Set<string>(['none', 'minor', 'major']);
const PROFILE_SOURCE_VALUES = new Set<string>(['website', 'style_reference', 'manual', 'fallback']);
const FONT_SOURCE_VALUES = new Set<string>(['brand_settings', 'reference_inferred', 'ai_suggested', 'fallback']);
const SAFE_GOOGLE_FONTS = new Set<string>([
  'Inter', 'DM Sans', 'Plus Jakarta Sans', 'Outfit', 'Nunito', 'Lato', 'Raleway',
  'Poppins', 'Montserrat', 'Open Sans', 'Source Sans 3', 'Jost', 'Mulish',
  'Urbanist', 'Barlow', 'Work Sans', 'Cormorant Garamond', 'Playfair Display',
  'Libre Baskerville', 'Lora', 'EB Garamond', 'DM Serif Display', 'Fraunces',
  'Spectral', 'Bodoni Moda', 'Bebas Neue', 'Anton', 'Oswald', 'Space Grotesk',
  'Syne', 'JetBrains Mono', 'Space Mono',
]);

const TAILWIND_EXACT_ALLOWED = new Set<string>([
  'italic',
  'not-italic',
  'uppercase',
  'lowercase',
  'normal-case',
  'underline',
  'no-underline',
  'line-through',
  'border-dashed',
  'border-double',
]);

const TAILWIND_PREFIX_ALLOWED = [
  'shadow-',
  'rotate-',
  '-rotate-',
  'skew-x-',
  '-skew-x-',
  'skew-y-',
  '-skew-y-',
  'font-',
  'tracking-',
  'ring-',
];

const TAILWIND_BLOCKED_PREFIXES = [
  'absolute', 'relative', 'fixed', 'sticky',
  'inset-', 'top-', 'right-', 'bottom-', 'left-',
  'z-', 'w-', 'h-', 'min-w-', 'min-h-', 'max-w-', 'max-h-',
  'flex', 'grid', 'block', 'inline', 'hidden',
  'overflow-', 'object-', 'aspect-',
  'p-', 'px-', 'py-', 'pt-', 'pr-', 'pb-', 'pl-',
  'm-', 'mx-', 'my-', 'mt-', 'mr-', 'mb-', 'ml-',
  'gap-',
  'translate-', '-translate-', 'scale-', '-scale-',
  'opacity-', 'pointer-events-',
];

const TAILWIND_DANGEROUS_CHARACTERS = /[\[\];{}<>"'\\`@]|url\(|var\(|calc\(|expression/i;

function sanitizeTailwindClassList(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const validated: string[] = [];

  for (const candidate of raw.trim().split(/\s+/)) {
    const className = candidate.trim();
    if (!className || className.length > 80) continue;
    if (TAILWIND_DANGEROUS_CHARACTERS.test(className)) continue;
    if (TAILWIND_BLOCKED_PREFIXES.some((prefix) => className.startsWith(prefix))) continue;

    if (TAILWIND_EXACT_ALLOWED.has(className)) {
      validated.push(className);
      continue;
    }

    if (TAILWIND_PREFIX_ALLOWED.some((prefix) => className.startsWith(prefix))) {
      validated.push(className);
    }
  }

  return validated.slice(0, 12).join(' ');
}

function sanitizeTailwindOverrides(raw: unknown): BrandTailwindOverrides | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const overrides = raw as Record<string, unknown>;
  const containerClass = sanitizeTailwindClassList(overrides.containerClass);
  const headingClass = sanitizeTailwindClassList(overrides.headingClass);
  const cardClass = sanitizeTailwindClassList(overrides.cardClass);

  if (!containerClass && !headingClass && !cardClass) return undefined;

  return {
    ...(containerClass ? { containerClass } : {}),
    ...(headingClass ? { headingClass } : {}),
    ...(cardClass ? { cardClass } : {}),
  };
}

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

function clampString(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

function stringArray(v: unknown, maxItems = 8, maxLength = 80): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((item) => clampString(item, maxLength))
    .filter(Boolean)
    .slice(0, maxItems);
}

function rawArtDirection(t: Record<string, unknown>, visualWorldId: VisualWorldId): Record<string, unknown> {
  const raw = t.brandArtDirection;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return {
      ...(raw as Record<string, unknown>),
      visualWorldId,
    };
  }
  return {
    visualWorldId,
    worldLabel: visualWorldId === 'y2k_webcore'
      ? 'Y2K nail zine'
      : visualWorldId === 'soft_luxury'
        ? 'Soft luxury'
        : visualWorldId === 'editorial_luxury'
          ? 'Editorial luxury'
          : visualWorldId === 'clinical_minimal'
            ? 'Clinical minimal'
            : visualWorldId === 'bold_editorial'
              ? 'Bold editorial'
              : 'Clean premium',
    paletteRoles: {},
    typographyRoles: {},
    compositionRules: [],
    motifs: [],
    imageRules: [],
    textRules: {},
    confidence: typeof t.visualWorldConfidence === 'number' ? t.visualWorldConfidence : t.confidence,
  };
}

function enumValue<T extends string>(set: Set<string>, value: unknown, fallback: T): T {
  return set.has(value as string) ? value as T : fallback;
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

  const textAlign: 'left' | 'center' = TEXT_ALIGN_VALUES.has(t.textAlign as string)
    ? (t.textAlign as 'left' | 'center')
    : 'left';
  const photoDominance: 'high' | 'balanced' | 'low' = PHOTO_DOMINANCE_VALUES.has(t.photoDominance as string)
    ? (t.photoDominance as 'high' | 'balanced' | 'low')
    : 'high';
  const logoTreatment: 'hidden' | 'subtle' | 'visible' = LOGO_TREATMENT_VALUES.has(t.logoTreatment as string)
    ? (t.logoTreatment as 'hidden' | 'subtle' | 'visible')
    : 'subtle';
  const textCase: 'sentence' | 'uppercase' | 'lowercase' = TEXT_CASE_VALUES.has(t.textCase as string)
    ? (t.textCase as 'sentence' | 'uppercase' | 'lowercase')
    : 'sentence';
  const density: 'airy' | 'balanced' | 'compact' = DENSITY_VALUES.has(t.density as string)
    ? (t.density as 'airy' | 'balanced' | 'compact')
    : 'balanced';
  const referenceInfluence: 'low' | 'medium' | 'high' = REFERENCE_INFLUENCE_VALUES.has(t.referenceInfluence as string)
    ? (t.referenceInfluence as 'low' | 'medium' | 'high')
    : 'medium';
  const headingScale = enumValue<'small' | 'medium' | 'large' | 'oversized'>(HEADING_SCALE_VALUES, t.headingScale, 'large');
  const headingWeight = enumValue<'light' | 'regular' | 'medium' | 'bold' | 'black'>(HEADING_WEIGHT_VALUES, t.headingWeight, 'medium');
  const letterSpacing = enumValue<'tight' | 'normal' | 'wide'>(LETTER_SPACING_VALUES, t.letterSpacing, 'tight');
  const layoutMood = enumValue<'editorial' | 'minimal' | 'premium' | 'bold' | 'playful' | 'clinical'>(LAYOUT_MOOD_VALUES, t.layoutMood, 'premium');
  const textPlacement = enumValue<'top-left' | 'bottom-left' | 'center' | 'split-panel' | 'caption-strip'>(TEXT_PLACEMENT_VALUES, t.textPlacement, 'caption-strip');
  const imageFrameStyle = enumValue<ImageFrameStyle>(IMAGE_FRAME_STYLE_VALUES, t.imageFrameStyle, 'soft-card');
  const imageCropStyle = enumValue<ImageCropStyle>(IMAGE_CROP_STYLE_VALUES, t.imageCropStyle, 'natural');
  const overlayStrength = enumValue<'none' | 'soft' | 'medium' | 'strong'>(OVERLAY_STRENGTH_VALUES, t.overlayStrength, 'none');
  const borderWeight = enumValue<'none' | 'hairline' | 'standard' | 'bold'>(BORDER_WEIGHT_VALUES, t.borderWeight, 'hairline');
  const brandMarkPosition = enumValue<'none' | 'top-right' | 'bottom-left' | 'bottom-right'>(BRAND_MARK_POSITION_VALUES, t.brandMarkPosition, 'top-right');
  const ctaStyle = enumValue<'none' | 'text-link' | 'pill' | 'button' | 'label'>(CTA_STYLE_VALUES, t.ctaStyle, 'pill');
  const visualWorldId = enumValue<VisualWorldId>(VISUAL_WORLD_VALUES, t.visualWorldId, 'clean_premium');
  const referenceConflict = enumValue<'none' | 'minor' | 'major'>(REFERENCE_CONFLICT_VALUES, t.referenceConflict, 'none');
  const source: 'website' | 'style_reference' | 'manual' | 'fallback' = PROFILE_SOURCE_VALUES.has(t.source as string)
    ? (t.source as 'website' | 'style_reference' | 'manual' | 'fallback')
    : 'website';
  const aiFont = typeof t.fontFamily === 'string' && SAFE_GOOGLE_FONTS.has(t.fontFamily.trim())
    ? t.fontFamily.trim()
    : '';
  const referenceLed = t.source === 'style_reference' || t.referenceInfluence === 'high';
  const resolvedFont = referenceLed && aiFont ? aiFont : fontFamily || aiFont || undefined;
  const fontSource: 'brand_settings' | 'reference_inferred' | 'ai_suggested' | 'fallback' = referenceLed && aiFont
    ? 'reference_inferred'
    : fontFamily
      ? 'brand_settings'
      : aiFont
        ? 'reference_inferred'
        : FONT_SOURCE_VALUES.has(t.fontSource as string)
          ? (t.fontSource as 'brand_settings' | 'reference_inferred' | 'ai_suggested' | 'fallback')
          : 'fallback';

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
    headingScale,
    headingWeight,
    letterSpacing,
    imageBrightness: clampNum(t.imageBrightness, 0.8, 1.1, 1.0),
    imageContrast: clampNum(t.imageContrast, 0.9, 1.2, 1.0),
    imageSaturation: clampNum(t.imageSaturation, 0.7, 1.15, 1.0),
    textAlign,
    layoutMood,
    textPlacement,
    imageFrameStyle,
    imageCropStyle,
    overlayStrength,
    photoDominance,
    logoTreatment,
    textCase,
    density,
    borderWeight,
    brandMarkPosition,
    ctaStyle,
    visualWorldId,
    visualWorldConfidence: Math.round(clampNum(t.visualWorldConfidence, 0, 100, t.source === 'style_reference' ? 80 : 50)),
    visualWorldNotes: clampString(t.visualWorldNotes, 400),
    visualWorldTraits: stringArray(t.visualWorldTraits, 8, 80),
    selectedReferenceDirection: clampString(t.selectedReferenceDirection, 100),
    brandArtDirection: rawArtDirection(t, visualWorldId),
    referenceInfluence,
    source,
    confidence: Math.round(clampNum(t.confidence, 0, 100, 70)),
    referenceSummary: clampString(t.referenceSummary, 500),
    referenceConflict,
    referenceDirections: stringArray(t.referenceDirections, 3, 80),
    contributingReferenceUrls: stringArray(t.contributingReferenceUrls, 8, 500),
    bodyTextTreatment: clampString(t.bodyTextTreatment, 120),
    contrastLevel: enumValue<'low' | 'medium' | 'high'>(new Set(['low', 'medium', 'high']), t.contrastLevel, visualWorldId === 'editorial_luxury' ? 'high' : 'medium'),
    motifCompositionRules: stringArray(t.motifCompositionRules, 8, 120),
    secondaryAccentColor: normalizeHex(t.secondaryAccentColor) ?? undefined,
    styleNotes: clampString(t.styleNotes, 500),
    doNotUse: stringArray(t.doNotUse),
    tailwindOverrides: sanitizeTailwindOverrides(t.tailwindOverrides),
    fontFamily: resolvedFont,
    fontSource,
    fontConfidence: Math.round(clampNum(t.fontConfidence, 0, 100, resolvedFont ? 80 : 40)),
    generatedAt: new Date().toISOString(),
  };
}

function visionString(value: Record<string, unknown>, key: string): string {
  const raw = value[key];
  if (typeof raw === 'string') return raw.toLowerCase();
  if (Array.isArray(raw)) return raw.map((item) => String(item).toLowerCase()).join(' ');
  return '';
}

function signalMatches(signal: string, pattern: RegExp): boolean {
  return pattern.test(signal);
}

function neutralReferenceTypography(theme: Pick<GeneratedThemeCache, 'headingScale' | 'headingWeight' | 'textCase'>): {
  headingScale: GeneratedThemeCache['headingScale'];
  headingWeight: GeneratedThemeCache['headingWeight'];
  textCase: GeneratedThemeCache['textCase'];
} {
  return {
    // Visual-world buckets describe layout/vibe, not type styling. Keep them from
    // stamping old preset aesthetics like black uppercase oversized headlines onto
    // brands whose actual font classification is restrained/editorial.
    headingScale: theme.headingScale === 'oversized' ? 'large' : theme.headingScale,
    headingWeight: theme.headingWeight === 'black' || theme.headingWeight === 'bold' ? 'medium' : theme.headingWeight,
    textCase: 'sentence',
  };
}

function coerceReferenceTheme(theme: GeneratedThemeCache, visionParsed: unknown): GeneratedThemeCache {
  if (!visionParsed || typeof visionParsed !== 'object' || Array.isArray(visionParsed)) return theme;
  const v = visionParsed as Record<string, unknown>;
  const visualWorldSignal = visionString(v, 'visualWorldId');
  const layoutMoodSignal = visionString(v, 'layoutMood');
  const signal = [
    visionString(v, 'composition'),
    visionString(v, 'colorMood'),
    visionString(v, 'dominantPalette'),
    visionString(v, 'typographyPersonality'),
    visionString(v, 'imageRelationship'),
    visionString(v, 'overallEnergy'),
    visionString(v, 'styleSummary'),
    visionString(v, 'sharedPatterns'),
    visionString(v, 'outliers'),
    visionString(v, 'possibleDirections'),
    layoutMoodSignal,
    visualWorldSignal,
    visionString(v, 'visualWorldTraits'),
  ].join(' ');
  const y2kWebcore = signalMatches(signal, /(y2k|webcore|browser|pixel|pixelated|chrome|metal|punk|sticker|zine|acid|cyber|desktop|window|new style)/i);
  const boldEditorial = y2kWebcore || signalMatches(signal, /(bold|high-contrast|dynamic|editorial|full-bleed|street|graphic|fashion|magazine|campaign|black|gold|metallic|chrome|poster)/i);
  const premium = signalMatches(signal, /(luxury|premium|airy|serif|nude|soft|elegant|gloss|glossy|beauty|manicure|nail|skin|peach|cream|champagne|refined|polished|editorial-light|caption-strip|soft-card)/i);
  const explicitClinical = signalMatches(signal, /(clinical|clinic|medical|derma|dermatology|treatment room|sterile|service-led|price list|service menu|appointment card|practitioner|therapy|wellness clinic)/i);
  const clinicalRequested = visualWorldSignal.includes('clinical_minimal') || layoutMoodSignal === 'clinical';
  const clinical = (explicitClinical || clinicalRequested) && !boldEditorial && !premium;
  const bestAccent = normalizeHex(v.bestAccentColor) ?? normalizeHex((Array.isArray(v.dominantPalette) ? v.dominantPalette[0] : null));
  const bestBackground = normalizeHex(v.bestBackgroundColor);
  const bestSurface = normalizeHex(v.bestSurfaceColor);
  const bestText = normalizeHex(v.bestTextColor);
  const suggestedFont = typeof v.suggestedFontFamily === 'string' && SAFE_GOOGLE_FONTS.has(v.suggestedFontFamily.trim())
    ? v.suggestedFontFamily.trim()
    : '';
  const referenceTypography = neutralReferenceTypography(theme);

  if (boldEditorial) {
    const accent = bestAccent && bestAccent.toUpperCase() !== '#FF6900' ? bestAccent : '#E98DBB';
    return {
      ...theme,
      baseThemeId: 'downtown-muse',
      backgroundColor: y2kWebcore ? '#202846' : bestBackground && bestBackground.toUpperCase() !== '#FFFFFF' ? bestBackground : '#121421',
      surfaceColor: y2kWebcore ? '#EA95BE' : bestSurface && bestSurface.toUpperCase() !== '#F8F8F8' ? bestSurface : '#D6DEEF',
      textColor: '#FFFFFF',
      mutedTextColor: y2kWebcore ? '#E7ECFF' : '#D9E1F2',
      accentColor: y2kWebcore ? '#E8FF7A' : accent,
      borderColor: y2kWebcore ? '#FFFFFF' : '#34384A',
      fontFamily: suggestedFont || (y2kWebcore ? 'Bebas Neue' : theme.headingStyle === 'heavy-condensed' ? 'Anton' : 'Bebas Neue'),
      fontSource: 'reference_inferred',
      fontConfidence: Math.max(theme.fontConfidence ?? 0, 88),
      headingStyle: y2kWebcore ? 'heavy-condensed' : theme.headingStyle === 'serif-elegant' ? 'bold-uppercase' : theme.headingStyle,
      headingScale: referenceTypography.headingScale,
      headingWeight: referenceTypography.headingWeight,
      letterSpacing: 'tight',
      layoutMood: y2kWebcore ? 'editorial' : 'bold',
      textPlacement: 'bottom-left',
      imageFrameStyle: y2kWebcore ? 'editorial-crop' : 'full-bleed',
      imageCropStyle: 'detail',
      overlayStrength: 'medium',
      photoDominance: 'high',
      logoTreatment: 'visible',
      textCase: referenceTypography.textCase,
      density: 'compact',
      borderWeight: 'bold',
      brandMarkPosition: 'bottom-right',
      ctaStyle: y2kWebcore ? 'label' : 'button',
      visualWorldId: y2kWebcore ? 'y2k_webcore' : 'bold_editorial',
      visualWorldConfidence: Math.max(theme.visualWorldConfidence ?? 0, y2kWebcore ? 94 : 86),
      visualWorldNotes: y2kWebcore
        ? 'Y2K nail-zine look with browser frames, pixel promo type, sticker labels, and punk/editorial image crops.'
        : 'Bold editorial look with oversized type, full-bleed imagery, and high contrast.',
      visualWorldTraits: y2kWebcore
        ? ['browser-window frames', 'pixel promo cards', 'oversized compressed headings', 'punk nail-zine photo crops', 'acid sticker CTAs']
        : ['oversized editorial headings', 'full-bleed image treatment', 'high contrast palette'],
      selectedReferenceDirection: y2kWebcore ? 'Y2K nail zine' : theme.selectedReferenceDirection,
      brandArtDirection: y2kWebcore
        ? {
            visualWorldId: 'y2k_webcore',
            worldLabel: 'Y2K nail zine',
            paletteRoles: {
              background: '#202846',
              card: '#EA95BE',
              ink: '#FFFFFF',
              accent: '#E8FF7A',
              highlight: '#577D9A',
              shadow: '#111217',
            },
            typographyRoles: {
              headlineFont: suggestedFont || 'Bebas Neue',
              labelFont: 'Space Mono',
              bodyFont: suggestedFont || 'Oswald',
              headlineScale: 'oversized',
              textCase: 'uppercase',
              letterSpacing: 'tight',
            },
            compositionRules: ['browser-frame', 'pixel-card', 'photo-first poster', 'drop-board', 'zine labels'],
            motifs: ['browser chrome', 'pixel badge', 'sticker label', 'acid accent', 'editorial crop'],
            imageRules: ['work photo dominant', 'do not cover hands or nail detail', 'use salon interiors only for service/space context'],
            textRules: { maxHeadlineChars: 30, maxSubtitleChars: 74, ctaStyle: 'label' },
            referenceConflict: theme.referenceConflict,
            referenceDirections: theme.referenceDirections,
            confidence: 94,
          }
        : theme.brandArtDirection,
      referenceInfluence: 'high',
      source: 'style_reference',
      confidence: Math.max(theme.confidence, 88),
      referenceSummary: y2kWebcore
        ? 'Y2K nail-zine references: oversized compressed type, browser-window framing, pixel sale graphics, punk/editorial photos, and pink/blue/black/acid accents.'
        : theme.referenceSummary || 'Bold editorial reference style with oversized type, full-bleed imagery, and high contrast.',
      styleNotes: y2kWebcore
        ? 'Y2K webcore: browser frames, pixel-card energy, compressed type, sticker CTAs, and photo-first nail zine layouts.'
        : theme.styleNotes || 'Bold editorial reference style with oversized type and full-bleed image treatment.',
    };
  }

  if (premium) {
    return {
      ...theme,
      backgroundColor: bestBackground ?? theme.backgroundColor,
      surfaceColor: bestSurface ?? theme.surfaceColor,
      textColor: bestText ?? theme.textColor,
      accentColor: bestAccent ?? theme.accentColor,
      fontFamily: suggestedFont || theme.fontFamily || 'Cormorant Garamond',
      fontSource: suggestedFont ? 'reference_inferred' : theme.fontSource,
      headingScale: referenceTypography.headingScale,
      headingWeight: referenceTypography.headingWeight,
      letterSpacing: 'tight',
      layoutMood: 'premium',
      textPlacement: theme.textPlacement === 'bottom-left' ? 'bottom-left' : 'caption-strip',
      imageFrameStyle: theme.imageFrameStyle === 'full-bleed' ? 'full-bleed' : 'soft-card',
      overlayStrength: theme.overlayStrength === 'strong' ? 'medium' : 'soft',
      density: 'airy',
      borderWeight: 'hairline',
      ctaStyle: 'label',
      visualWorldId: 'soft_luxury',
      visualWorldConfidence: Math.max(theme.visualWorldConfidence ?? 0, 82),
      visualWorldNotes: 'Soft luxury look with airy spacing, refined type, muted accents, and photo-led beauty layouts.',
      visualWorldTraits: ['airy spacing', 'refined headings', 'muted beauty palette', 'subtle CTA labels'],
      brandArtDirection: {
        visualWorldId: 'soft_luxury',
        worldLabel: 'Soft luxury',
        compositionRules: ['airy card', 'caption strip', 'soft image frame'],
        motifs: ['subtle label', 'hairline border', 'muted accent'],
        imageRules: ['photo-first', 'soft natural crop'],
        textRules: { maxHeadlineChars: 34, maxSubtitleChars: 90, ctaStyle: 'label' },
        confidence: 82,
      },
      referenceInfluence: 'high',
      source: 'style_reference',
    };
  }

  if (clinical) {
    return {
      ...theme,
      baseThemeId: 'studio-minimal',
      backgroundColor: bestBackground ?? '#F8FAF9',
      surfaceColor: bestSurface ?? '#FFFFFF',
      textColor: bestText ?? '#12201B',
      accentColor: bestAccent ?? theme.accentColor,
      fontFamily: suggestedFont || theme.fontFamily || 'DM Sans',
      fontSource: suggestedFont ? 'reference_inferred' : theme.fontSource,
      headingScale: referenceTypography.headingScale,
      headingWeight: referenceTypography.headingWeight,
      letterSpacing: 'normal',
      layoutMood: 'clinical',
      textPlacement: 'split-panel',
      imageFrameStyle: 'thin-border',
      imageCropStyle: 'framed',
      overlayStrength: 'none',
      density: 'balanced',
      borderWeight: 'hairline',
      ctaStyle: 'text-link',
      visualWorldId: 'clinical_minimal',
      visualWorldConfidence: Math.max(theme.visualWorldConfidence ?? 0, 82),
      visualWorldNotes: 'Clinical minimal look with clean service-led cards, restrained colour, and sharp structure.',
      visualWorldTraits: ['clean clinic spacing', 'service-led cards', 'restrained colour', 'thin borders'],
      brandArtDirection: {
        visualWorldId: 'clinical_minimal',
        worldLabel: 'Clinical minimal',
        compositionRules: ['split-panel', 'thin-border cards', 'service-led structure'],
        motifs: ['thin line', 'small labels', 'sharp card'],
        imageRules: ['clean framed images', 'low clutter'],
        textRules: { maxHeadlineChars: 34, maxSubtitleChars: 90, ctaStyle: 'text-link' },
        confidence: 82,
      },
      referenceInfluence: 'high',
      source: 'style_reference',
    };
  }

  return theme;
}

function fallbackTheme(params: {
  primaryColour: string;
  secondaryColour: string;
  fontFamily: string;
  hasReferences: boolean;
  nudge: string;
}): GeneratedThemeCache {
  const morePremium = params.nudge === 'more_premium';
  const bolder = params.nudge === 'bolder';
  const cleaner = params.nudge === 'cleaner';
  const softer = params.nudge === 'softer';
  return {
    baseThemeId: bolder ? 'downtown-muse' : 'studio-minimal',
    backgroundColor: bolder ? '#0A0A0A' : cleaner ? '#F8FAF9' : '#F7F1EA',
    surfaceColor: bolder ? '#111111' : '#FFFFFF',
    textColor: bolder ? '#FFFFFF' : '#211D1A',
    mutedTextColor: bolder ? '#C8C8C8' : '#6B625A',
    accentColor: params.primaryColour,
    borderColor: bolder ? '#2A2A2A' : '#E8DDD3',
    heroOverlay: bolder
      ? 'linear-gradient(to top, rgba(0,0,0,0.65), transparent)'
      : 'linear-gradient(to top, rgba(0,0,0,0.32), transparent)',
    promoVariant: bolder ? 'fullbleed' : 'stacked',
    ctaRadiusClass: cleaner ? 'rounded-sm' : 'rounded-full',
    radiusCard: cleaner ? '16px' : softer || morePremium ? '32px' : '24px',
    innerSpacing: morePremium ? 28 : bolder ? 16 : 24,
    headingStyle: morePremium ? 'serif-elegant' : bolder ? 'bold-uppercase' : 'modern-medium',
    headingScale: bolder ? 'oversized' : cleaner ? 'medium' : 'large',
    headingWeight: bolder ? 'black' : morePremium || softer ? 'light' : 'medium',
    letterSpacing: bolder || morePremium ? 'tight' : 'normal',
    imageBrightness: 1,
    imageContrast: bolder ? 1.08 : 1,
    imageSaturation: softer ? 0.9 : 1,
    textAlign: softer || morePremium ? 'center' : 'left',
    layoutMood: bolder ? 'bold' : cleaner ? 'clinical' : morePremium ? 'premium' : 'minimal',
    textPlacement: bolder ? 'bottom-left' : cleaner ? 'split-panel' : 'caption-strip',
    imageFrameStyle: bolder ? 'full-bleed' : cleaner ? 'thin-border' : 'soft-card',
    imageCropStyle: bolder ? 'detail' : cleaner ? 'framed' : 'natural',
    overlayStrength: bolder ? 'medium' : morePremium || softer ? 'soft' : 'none',
    photoDominance: 'high',
    logoTreatment: bolder ? 'visible' : 'subtle',
    textCase: bolder ? 'uppercase' : 'sentence',
    density: morePremium || softer ? 'airy' : bolder ? 'compact' : 'balanced',
    borderWeight: bolder ? 'bold' : 'hairline',
    brandMarkPosition: bolder ? 'bottom-right' : 'top-right',
    ctaStyle: bolder ? 'button' : cleaner ? 'text-link' : morePremium ? 'label' : 'pill',
    visualWorldId: bolder ? 'bold_editorial' : cleaner ? 'clinical_minimal' : morePremium || softer ? 'soft_luxury' : 'clean_premium',
    visualWorldConfidence: params.hasReferences ? 55 : 38,
    visualWorldNotes: params.hasReferences
      ? 'Fallback visual world because reference analysis did not return a complete profile.'
      : 'Starter visual world based on saved brand details.',
    visualWorldTraits: bolder
      ? ['bold contrast', 'large type', 'direct CTA']
      : cleaner
        ? ['clean cards', 'thin borders', 'service-led structure']
        : ['photo-first beauty layout', 'soft brand colour', 'simple CTA'],
    selectedReferenceDirection: '',
    brandArtDirection: {
      visualWorldId: bolder ? 'bold_editorial' : cleaner ? 'clinical_minimal' : morePremium || softer ? 'soft_luxury' : 'clean_premium',
      worldLabel: bolder ? 'Bold editorial' : cleaner ? 'Clinical minimal' : morePremium || softer ? 'Soft luxury' : 'Clean premium',
      compositionRules: bolder ? ['full-bleed poster', 'large headline'] : cleaner ? ['thin-border cards', 'split-panel'] : ['photo-first card', 'caption strip'],
      motifs: bolder ? ['bold label', 'high contrast'] : cleaner ? ['thin line', 'small label'] : ['soft frame', 'simple CTA'],
      imageRules: ['use real work photos when available', 'avoid covering important results'],
      textRules: { maxHeadlineChars: 34, maxSubtitleChars: 90, ctaStyle: bolder ? 'button' : cleaner ? 'text-link' : 'pill' },
      confidence: params.hasReferences ? 55 : 38,
    },
    referenceInfluence: params.hasReferences ? 'medium' : 'low',
    source: params.hasReferences ? 'style_reference' : 'fallback',
    confidence: params.hasReferences ? 58 : 45,
    referenceSummary: params.hasReferences
      ? 'References were present, but AI analysis failed validation. This is a safe fallback.'
      : 'No usable references were available. This is a safe fallback.',
    referenceConflict: 'none',
    referenceDirections: [],
    styleNotes: 'Safe beauty-business fallback generated when AI output could not be trusted.',
    doNotUse: ['unreadable text', 'random full-colour backgrounds'],
    fontFamily: params.fontFamily || (morePremium ? 'Cormorant Garamond' : bolder ? 'Bebas Neue' : 'DM Sans'),
    fontSource: params.fontFamily ? 'brand_settings' : 'fallback',
    fontConfidence: params.fontFamily ? 80 : 45,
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
  'editorial-luxury': 'editorial-luxury',
};

function tagsForIndex(legacyTags: unknown, tagsV2: unknown, index: number): string[] {
  const out: string[] = [];
  if (Array.isArray(legacyTags) && typeof legacyTags[index] === 'string') {
    out.push((legacyTags[index] as string).trim().toLowerCase());
  }
  if (Array.isArray(tagsV2)) {
    const item = tagsV2[index];
    if (Array.isArray(item)) {
      for (const tag of item) {
        if (typeof tag === 'string') out.push(tag.trim().toLowerCase());
      }
    }
  }
  return out.filter(Boolean);
}

async function buildPhase1BrandCardTokens(params: {
  apiKey: string;
  styleInputs: Array<{ referenceUrl: string; visionUrl: string }>;
}): Promise<Phase1BrandCardTokens | null> {
  if (params.styleInputs.length === 0) return null;

  // Quarantined 2026-06-30: this reference-image extraction path is no longer
  // called by default onboarding. Retained for website assets and a future
  // optional inspiration step.
  // Phase 1 boundary: only brand/style reference images are allowed here.
  // Work-photo uploads contain service/product colours and must never feed
  // deterministic brand palette or font extraction.
  const referenceUrls = params.styleInputs.map((input) => input.referenceUrl);
  const visionUrls = params.styleInputs.map((input) => input.visionUrl);
  try {
    const [palette, typography] = await Promise.all([
      extractBrandPaletteFromImageUrls(visionUrls),
      classifyFontIdsFromReferenceImages({ imageUrls: visionUrls, apiKey: params.apiKey }),
    ]);

    return {
      source: 'brand_style_references',
      sourceReferenceUrls: referenceUrls,
      palette: {
        background: palette.background,
        surface: palette.surface,
        ink: palette.ink,
        accent: palette.accent,
        neutrals: palette.neutrals,
        confidence: palette.confidence,
        reason: palette.reason,
      },
      typography: {
        headingFontId: typography.headingFontId,
        labelFontId: typography.labelFontId,
        bodyFontId: typography.bodyFontId,
        headingConfidence: typography.headingConfidence,
        labelConfidence: typography.labelConfidence,
        bodyConfidence: typography.bodyConfidence,
        fallbackUsed: typography.fallbackUsed,
        reconciliationReasons: typography.reconciliationReasons,
      },
    };
  } catch (error) {
    console.warn('[generate-brand-theme] Phase 1 brand-card token extraction failed:', error);
    return null;
  }
}

function styleCacheEntries(raw: unknown): BrandStyleCacheEntry[] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [];
  const cache = raw as Record<string, unknown>;
  if (cache.schemaVersion !== 2 || !Array.isArray(cache.styles)) return [];
  return cache.styles.filter((entry): entry is BrandStyleCacheEntry => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
    const value = entry as Record<string, unknown>;
    return (
      typeof value.id === 'string' &&
      value.id.length > 0 &&
      typeof value.label === 'string' &&
      value.label.length > 0 &&
      (value.source === 'brand_defaults' || value.source === 'style_reference') &&
      (value.referenceUrl === null || typeof value.referenceUrl === 'string') &&
      (
        value.contributingReferenceUrls === undefined ||
        (Array.isArray(value.contributingReferenceUrls) && value.contributingReferenceUrls.every((url) => typeof url === 'string'))
      ) &&
      Boolean(value.profile && typeof value.profile === 'object' && !Array.isArray(value.profile))
    );
  });
}

function firstHex(values: unknown[], fallback: string, excluded = new Set<string>()): string {
  for (const value of values) {
    const hex = normalizeHex(value);
    if (hex && !excluded.has(hex.toUpperCase())) return hex;
  }
  return fallback;
}

function mostFrequent<T extends string>(values: Array<T | undefined>, fallback: T): T {
  const counts = new Map<T, number>();
  for (const value of values) {
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  let winner = fallback;
  let score = -1;
  for (const [value, count] of counts) {
    if (count > score) {
      winner = value;
      score = count;
    }
  }
  return winner;
}

function sharedReferenceSignal(styles: BrandStyleCacheEntry[]): string {
  return styles.map((style) => {
    const p = style.profile;
    return [
      p.visualWorldId,
      p.visualWorldNotes,
      p.referenceSummary,
      p.styleNotes,
      p.selectedReferenceDirection,
      ...p.visualWorldTraits,
      ...p.referenceDirections,
      ...Object.values(p.brandArtDirection ?? {}).flat().map((value) => String(value)),
    ].join(' ');
  }).join(' ').toLowerCase();
}

function synthesizeCombinedReferenceStyle(styles: BrandStyleCacheEntry[]): BrandStyleCacheEntry | null {
  const referenceStyles = styles.filter((style) => style.source === 'style_reference' && style.referenceUrl);
  if (referenceStyles.length < 2) return null;

  const profiles = referenceStyles.map((style) => style.profile);
  const signal = sharedReferenceSignal(referenceStyles);
  const editorialLuxury =
    /(editorial|luxury|premium|beauty|manicure|gloss|glossy|black|gold|metallic|magazine|fashion|nude|cream|champagne|peach)/i.test(signal) &&
    !/(y2k|webcore|browser|pixel|sticker|acid)/i.test(signal);
  const excludedSavedDefaults = new Set(['#FF6900']);
  const confidence = Math.max(82, Math.round(profiles.reduce((sum, profile) => sum + (profile.confidence || profile.visualWorldConfidence || 75), 0) / profiles.length));
  const referenceUrls = referenceStyles.map((style) => style.referenceUrl).filter((url): url is string => Boolean(url));
  const sourceDirections = Array.from(new Set(
    profiles.flatMap((profile, index) => [
      profile.selectedReferenceDirection,
      ...profile.referenceDirections,
      profile.visualWorldId ? `${profile.visualWorldId} from Reference ${index + 1}` : '',
    ]).filter(Boolean),
  )).slice(0, 3);
  const motifs = Array.from(new Set(
    profiles.flatMap((profile) => [
      ...profile.visualWorldTraits,
      ...stringArray(profile.brandArtDirection?.motifs, 6, 80),
    ]),
  )).slice(0, 8);
  const innerSpacing = Number(mostFrequent(profiles.map((profile) => String(profile.innerSpacing)), String(profiles[0]!.innerSpacing)));
  const chosenWorld = editorialLuxury
    ? 'editorial_luxury'
    : mostFrequent(profiles.map((profile) => profile.visualWorldId), profiles[0]!.visualWorldId);
  const combinedTypography = neutralReferenceTypography({
    headingScale: editorialLuxury ? 'oversized' : mostFrequent(profiles.map((p) => p.headingScale), profiles[0]!.headingScale),
    headingWeight: editorialLuxury ? 'light' : mostFrequent(profiles.map((p) => p.headingWeight), profiles[0]!.headingWeight),
    textCase: editorialLuxury ? 'sentence' : mostFrequent(profiles.map((p) => p.textCase), profiles[0]!.textCase),
  });

  const profile: GeneratedThemeCache = {
    ...profiles[0]!,
    baseThemeId: editorialLuxury ? 'editorial-luxury' : mostFrequent(profiles.map((p) => p.baseThemeId), 'studio-minimal'),
    backgroundColor: editorialLuxury ? '#090806' : firstHex(profiles.map((p) => p.backgroundColor), profiles[0]!.backgroundColor, excludedSavedDefaults),
    surfaceColor: editorialLuxury ? '#F4EFE8' : firstHex(profiles.map((p) => p.surfaceColor), profiles[0]!.surfaceColor, excludedSavedDefaults),
    textColor: editorialLuxury ? '#F8F2EA' : firstHex(profiles.map((p) => p.textColor), profiles[0]!.textColor, excludedSavedDefaults),
    mutedTextColor: editorialLuxury ? '#C8B7A0' : firstHex(profiles.map((p) => p.mutedTextColor), profiles[0]!.mutedTextColor, excludedSavedDefaults),
    accentColor: editorialLuxury ? '#C8A765' : firstHex(profiles.map((p) => p.accentColor), profiles[0]!.accentColor, excludedSavedDefaults),
    secondaryAccentColor: editorialLuxury ? '#E7D2A1' : firstHex(profiles.map((p) => p.secondaryAccentColor ?? p.borderColor), profiles[0]!.borderColor, excludedSavedDefaults),
    borderColor: editorialLuxury ? '#3A3228' : firstHex(profiles.map((p) => p.borderColor), profiles[0]!.borderColor, excludedSavedDefaults),
    heroOverlay: editorialLuxury
      ? 'linear-gradient(to top, rgba(9,8,6,0.72), rgba(9,8,6,0.18), transparent)'
      : profiles[0]!.heroOverlay,
    promoVariant: editorialLuxury ? 'fullbleed' : mostFrequent(profiles.map((p) => p.promoVariant), profiles[0]!.promoVariant),
    ctaRadiusClass: editorialLuxury ? 'rounded-none' : mostFrequent(profiles.map((p) => p.ctaRadiusClass), profiles[0]!.ctaRadiusClass),
    radiusCard: editorialLuxury ? '16px' : mostFrequent(profiles.map((p) => p.radiusCard), profiles[0]!.radiusCard),
    innerSpacing: editorialLuxury ? 28 : innerSpacing,
    headingStyle: editorialLuxury ? 'serif-elegant' : mostFrequent(profiles.map((p) => p.headingStyle), profiles[0]!.headingStyle),
    headingScale: combinedTypography.headingScale,
    headingWeight: combinedTypography.headingWeight,
    letterSpacing: editorialLuxury ? 'tight' : mostFrequent(profiles.map((p) => p.letterSpacing), profiles[0]!.letterSpacing),
    imageBrightness: editorialLuxury ? 1.02 : profiles[0]!.imageBrightness,
    imageContrast: editorialLuxury ? 1.12 : Math.max(...profiles.map((p) => p.imageContrast || 1)),
    imageSaturation: editorialLuxury ? 0.95 : profiles[0]!.imageSaturation,
    textAlign: 'left',
    layoutMood: editorialLuxury ? 'editorial' : mostFrequent(profiles.map((p) => p.layoutMood), profiles[0]!.layoutMood),
    textPlacement: editorialLuxury ? 'caption-strip' : mostFrequent(profiles.map((p) => p.textPlacement), profiles[0]!.textPlacement),
    imageFrameStyle: editorialLuxury ? 'full-bleed' : mostFrequent(profiles.map((p) => p.imageFrameStyle), profiles[0]!.imageFrameStyle),
    imageCropStyle: editorialLuxury ? 'detail' : mostFrequent(profiles.map((p) => p.imageCropStyle), profiles[0]!.imageCropStyle),
    overlayStrength: editorialLuxury ? 'soft' : mostFrequent(profiles.map((p) => p.overlayStrength), profiles[0]!.overlayStrength),
    photoDominance: 'high',
    logoTreatment: 'subtle',
    textCase: combinedTypography.textCase,
    density: editorialLuxury ? 'airy' : mostFrequent(profiles.map((p) => p.density), profiles[0]!.density),
    borderWeight: 'hairline',
    brandMarkPosition: 'top-right',
    ctaStyle: 'label',
    visualWorldId: chosenWorld,
    visualWorldConfidence: confidence,
    visualWorldNotes: editorialLuxury
      ? 'Combined active references into an editorial-luxury beauty system: neutral/black palette, restrained metallic accents, magazine hierarchy, refined support copy, and glossy manicure-led imagery.'
      : 'Combined active style references into one shared visual direction.',
    visualWorldTraits: editorialLuxury
      ? ['neutral black luxury palette', 'restrained metallic accent', 'magazine-style type blocks', 'full-bleed manicure photography', 'strong negative space', ...motifs].slice(0, 8)
      : motifs,
    selectedReferenceDirection: 'Combined references',
    brandArtDirection: {
      visualWorldId: chosenWorld,
      worldLabel: editorialLuxury ? 'Editorial luxury' : 'Combined references',
      paletteRoles: {
        background: editorialLuxury ? '#090806' : profiles[0]!.backgroundColor,
        card: editorialLuxury ? '#F4EFE8' : profiles[0]!.surfaceColor,
        ink: editorialLuxury ? '#F8F2EA' : profiles[0]!.textColor,
        accent: editorialLuxury ? '#C8A765' : profiles[0]!.accentColor,
        highlight: editorialLuxury ? '#E7D2A1' : profiles[0]!.borderColor,
        shadow: '#090806',
      },
      typographyRoles: {
        headlineFont: editorialLuxury ? 'Playfair Display' : profiles[0]!.fontFamily || 'DM Sans',
        labelFont: 'Montserrat',
        bodyFont: editorialLuxury ? 'Montserrat' : profiles[0]!.fontFamily || 'DM Sans',
        headlineScale: editorialLuxury ? 'oversized' : profiles[0]!.headingScale,
        textCase: editorialLuxury ? 'sentence' : profiles[0]!.textCase,
        letterSpacing: 'tight',
      },
      compositionRules: editorialLuxury
        ? ['full-bleed manicure hero photography', 'magazine-style image and type blocks', 'small refined labels', 'strong negative space', 'thin metallic rule accents']
        : ['blend shared reference layout traits'],
      motifs: editorialLuxury
        ? ['thin metallic rules', 'editorial folio labels', 'black/cream contrast blocks', 'glossy beauty crop']
        : motifs,
      imageRules: ['real nail-work photos are hero imagery', 'style references guide treatment only', 'avoid using reference images as post content'],
      textRules: { maxHeadlineChars: 32, maxSubtitleChars: 82, ctaStyle: 'label' },
      referenceConflict: profiles.some((p) => p.referenceConflict === 'major') ? 'minor' : 'none',
      referenceDirections: sourceDirections,
      confidence,
    },
    referenceInfluence: 'high',
    source: 'style_reference',
    confidence,
    referenceSummary: `Combined ${referenceStyles.length} active style references. Shared direction: ${editorialLuxury ? 'editorial luxury, premium beauty, neutral/black palette, restrained metallic accent, glossy manicure imagery' : 'reference-led visual system'}.`,
    referenceConflict: profiles.some((p) => p.referenceConflict === 'major') ? 'minor' : 'none',
    referenceDirections: sourceDirections,
    contributingReferenceUrls: referenceUrls,
    bodyTextTreatment: editorialLuxury ? 'small refined supporting copy with generous line height' : profiles[0]!.bodyTextTreatment,
    contrastLevel: editorialLuxury ? 'high' : profiles[0]!.contrastLevel,
    motifCompositionRules: editorialLuxury
      ? ['thin metallic dividers', 'editorial label rows', 'full-bleed crop plus restrained type block']
      : motifs,
    fontFamily: editorialLuxury ? 'Playfair Display' : profiles[0]!.fontFamily,
    fontSource: editorialLuxury ? 'reference_inferred' : profiles[0]!.fontSource,
    fontConfidence: Math.max(88, ...profiles.map((p) => p.fontConfidence || 0)),
    styleNotes: editorialLuxury
      ? 'Combined reference-led editorial-luxury system for beauty posts. Reference-derived tokens take precedence over unlocked saved defaults; saved orange is excluded unless it appears in references or is explicitly locked.'
      : 'Combined reference-led profile.',
    doNotUse: Array.from(new Set(profiles.flatMap((p) => p.doNotUse))).slice(0, 8),
    generatedAt: new Date().toISOString(),
  };

  return {
    id: 'combined-references',
    label: `Combined references (${referenceStyles.length})`,
    source: 'style_reference',
    referenceUrl: null,
    contributingReferenceUrls: referenceUrls,
    profile,
  };
}

function activeStyleIdFromCache(raw: unknown, nextStyles: BrandStyleCacheEntry[]): string {
  const combinedStyle = nextStyles.find((style) => style.id === 'combined-references');
  if (combinedStyle) return combinedStyle.id;
  const firstReferenceStyle = nextStyles.find((style) => style.source === 'style_reference');
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const activeStyleId = (raw as Record<string, unknown>).activeStyleId;
    if (typeof activeStyleId === 'string') {
      const preservedStyle = nextStyles.find((style) => style.id === activeStyleId);
      if (preservedStyle?.source === 'style_reference') return preservedStyle.id;
      if (firstReferenceStyle) return firstReferenceStyle.id;
      if (preservedStyle) return preservedStyle.id;
    }
  }
  if (firstReferenceStyle) return firstReferenceStyle.id;
  return nextStyles.some((style) => style.id === 'normal') ? 'normal' : nextStyles[0]?.id ?? 'normal';
}

async function buildVisionStyle(params: {
  apiKey: string;
  visionUrl: string;
}): Promise<{ visualStyle: string; visionParsed: unknown }> {
  try {
    const visionContent: Array<{ type: 'text'; text: string } | { type: 'image'; url: string }> = [
      { type: 'text', text: VISION_PROMPT },
      { type: 'image', url: params.visionUrl },
    ];
    const visionRaw = await callAnthropicVision({
      apiKey: params.apiKey,
      userContent: visionContent,
      maxTokens: 900,
      model: 'gpt-4o',
      imageDetail: 'high',
    });
    const visionParsed = extractJsonObject(visionRaw);
    if (visionParsed && typeof visionParsed === 'object') {
      return { visualStyle: JSON.stringify(visionParsed), visionParsed };
    }
  } catch (visionErr) {
    console.warn('[generate-brand-theme] vision call failed:', visionErr instanceof Error ? visionErr.message : visionErr);
  }
  return { visualStyle: '', visionParsed: null };
}

async function generateValidatedTheme(params: {
  apiKey: string;
  primaryColour: string;
  secondaryColour: string;
  fontFamily: string;
  layoutFamily: string;
  brandVibe: string;
  toneOfVoice: string;
  industry: string;
  visualStyle: string;
  hasReferences: boolean;
  nudge: string;
  visionParsed: unknown;
}): Promise<GeneratedThemeCache> {
  const themePrompt = buildThemePrompt({
    primaryColour: params.primaryColour,
    secondaryColour: params.secondaryColour,
    fontFamily: params.fontFamily,
    layoutFamily: params.layoutFamily,
    brandVibe: params.brandVibe,
    toneOfVoice: params.toneOfVoice,
    industry: params.industry,
    visualStyle: params.visualStyle,
    hasReferences: params.hasReferences,
    nudge: params.nudge,
  });

  const themeRaw = await callAnthropic({
    apiKey: params.apiKey,
    userMessage: themePrompt,
    maxTokens: 1200,
    temperature: 0,
    model: 'gpt-4o',
  });

  const parsedJson = extractJsonObject(themeRaw);
  let validated = validateTheme(parsedJson, params.fontFamily || undefined);

  if (!validated) {
    console.error('[generate-brand-theme] validation failed. Raw output:', themeRaw.slice(0, 500));
    validated = fallbackTheme({
      primaryColour: params.primaryColour,
      secondaryColour: params.secondaryColour,
      fontFamily: params.fontFamily,
      hasReferences: params.hasReferences,
      nudge: params.nudge,
    });
  }

  if (params.hasReferences) {
    validated = coerceReferenceTheme(validated, params.visionParsed);
  }

  return validated;
}

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

const VISION_PROMPT = `Analyse the provided brand reference image as a standalone style direction. This image is a STYLE REFERENCE ONLY, not a post photo.
Important: clean whitespace, nude colour, neat manicure photography, or minimal editorial composition does NOT mean "clinical". Use "clinical_minimal" only for clinic/service-led/treatment-menu/medical-beauty layouts. Use "soft_luxury" for glossy nude manicure, premium beauty, airy editorial, serif/refined layouts, peach/cream palettes, and polished salon campaign references. Use "editorial_luxury" for premium beauty references that combine black or neutral palettes, restrained metallic accents, glossy manicure crops, and magazine-style typography. Use "bold_editorial" for high-contrast fashion/editorial references without luxury beauty restraint.
Return ONLY a JSON object (no markdown, no extra text):
{
  "composition": "minimal-whitespace" | "dense-layered" | "balanced",
  "colorMood": "warm" | "cool" | "neutral" | "high-contrast",
  "dominantPalette": ["#xxxxxx", "#xxxxxx", "#xxxxxx"],
  "bestBackgroundColor": "#xxxxxx",
  "bestSurfaceColor": "#xxxxxx",
  "bestTextColor": "#xxxxxx",
  "bestAccentColor": "#xxxxxx",
  "typographyPersonality": "editorial-light" | "bold-uppercase" | "modern-medium" | "serif-elegant" | "heavy-condensed",
  "suggestedFontFamily": "safe Google font name from the allowed list",
  "imageRelationship": "text-overlaid" | "text-beside" | "text-separate",
  "spacing": "airy" | "balanced" | "compact",
  "shapeLanguage": "soft-rounded" | "balanced" | "sharp-editorial",
  "logoEnergy": "hidden" | "subtle" | "visible",
  "textCase": "sentence" | "uppercase" | "lowercase",
  "layoutMood": "editorial" | "minimal" | "premium" | "bold" | "playful" | "clinical",
  "textPlacement": "top-left" | "bottom-left" | "center" | "split-panel" | "caption-strip",
  "imageFrameStyle": "none" | "thin-border" | "soft-card" | "editorial-crop" | "full-bleed" | "drop-shadow" | "double-frame" | "border",
  "imageCropStyle": "natural" | "detail" | "full-bleed" | "framed" | "square" | "circle" | "portrait" | "original",
  "ctaStyle": "none" | "text-link" | "pill" | "button" | "label",
  "tailwindOverrides": {
    "containerClass": "optional safe visual utilities only",
    "headingClass": "optional safe typography or shadow utilities only",
    "cardClass": "optional safe visual utilities only"
  },
  "visualWorldId": "y2k_webcore" | "soft_luxury" | "editorial_luxury" | "bold_editorial" | "clinical_minimal" | "clean_premium",
  "visualWorldTraits": ["browser-window frames", "pixel promo type"],
  "overallEnergy": "calm" | "dynamic" | "luxury" | "playful" | "authoritative",
  "styleSummary": "specific plain-English summary of what makes the references look like this brand",
  "sharedPatterns": ["short shared visual pattern"],
  "outliers": ["reference 2 is more colourful than the others"],
  "conflictLevel": "none" | "minor" | "major",
  "possibleDirections": ["Soft nude editorial", "Bold black and pink"],
  "doNotUse": ["short forbidden design element", "short forbidden design element"]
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
  hasReferences: boolean;
  nudge: string;
}): string {
  const baseThemeId = LAYOUT_TO_BASE_THEME[params.layoutFamily] ?? 'studio-minimal';
  const baseThemeInstruction = params.hasReferences
    ? 'Choose the best baseThemeId from "studio-minimal", "downtown-muse", "night-luxe", or "editorial-luxury" based on the references. Use "editorial-luxury" for premium beauty references with black/neutral palettes, restrained metallic accents, full-bleed manicure photography, and magazine typography; "downtown-muse" for bold/Y2K/high-contrast references; "night-luxe" for dark premium references; and "studio-minimal" for soft/minimal/clinical references.'
    : `baseThemeId MUST be exactly "${baseThemeId}" because no references were provided.`;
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
- Reference images present: ${params.hasReferences ? 'yes — trust references first' : 'no — use brand kit as main signal'}
- Requested nudge: ${params.nudge || 'none'}

DESIGN RULES:
1. ${baseThemeInstruction}
1a. Clean editorial beauty is not clinical. Only use "clinical_minimal" for actual clinic/service-led/treatment-menu/medical-beauty layouts. Nude manicure editorials, glossy peach product references, refined whitespace, and premium beauty campaign references should usually be "soft_luxury". Premium beauty references that share black/neutral luxury, metallic/gold restraint, glossy manicure crops, and magazine-style hierarchy should be "editorial_luxury". Black/gold fashion/editorial references without beauty-luxury restraint should usually be "bold_editorial" unless they include Y2K/browser/pixel cues.
2. headingStyle must be exactly one of these five values:
   "light-editorial"  — thin weight, refined, tight tracking. For editorial, luxury, lifestyle brands with calm presence.
   "bold-uppercase"   — maximum weight, ALL CAPS, tight tracking. For bold fashion, nightlife, high-energy brands.
   "modern-medium"    — medium weight, moderate tracking. For contemporary, accessible, tech-forward brands.
   "serif-elegant"    — light weight, minimal tracking. For heritage, wellness, premium artisan brands. Pairs with serif fonts.
   "heavy-condensed"  — bold, compressed, ALL CAPS. For promotional, streetwear, fitness, direct-response brands.
3. promoVariant: "stacked" for lifestyle/luxury/editorial/wellness. "fullbleed" for bold fashion/nightlife/promo brands.
4. ctaRadiusClass: "rounded-full" for soft/feminine/wellness/friendly. "rounded-sm" for modern/neutral. "rounded-none" for clinical/editorial/minimal/sharp/architectural brands.
5. accentColor should be the best reusable brand accent from the references, logo, primary colour (${params.primaryColour}), or secondary colour (${params.secondaryColour}). Do not default to primary if references clearly use a different accent.
5a. When Visual style from reference images includes bestBackgroundColor, bestSurfaceColor, bestTextColor, bestAccentColor, dominantPalette, suggestedFontFamily, spacing, shapeLanguage, textCase, or styleSummary, use those as the strongest signal. Brand kit colours and saved font are guardrails, not a prison.
5b. If references are bold/Y2K/editorial/high-contrast, do NOT output a clean white/orange salon style unless the references themselves are white/orange. Prefer reference colours such as pink, blue, burgundy, black, chrome/silver, or cream when present.
6. backgroundColor and textColor MUST pass WCAG AA contrast (min 4.5:1 for body text).
7. radiusCard: "16px" for sharp/clinical/architectural, "24px" for balanced/neutral, "32px" for soft/rounded/friendly.
8. innerSpacing: 16 for dense/editorial, 20 for balanced, 24 for airy/luxury, 28 for very spacious/high-whitespace.
9. All colour values must be 6-digit hex codes starting with #.
10. heroOverlay must be a valid CSS linear-gradient string.
11. textAlign: "left" for editorial/luxury/bold/architectural/minimalist/high-fashion brands (copy stays bottom-left). "center" for friendly/wellness/accessible/warm/feminine/nail-tech/beauty brands (copy is centred).
12. photoDominance should usually be "high" for beauty businesses because user work photos must remain the hero.
13. logoTreatment should usually be "subtle"; use "visible" only when the brand mark is strong and clean.
14. textCase should be "sentence" unless the reference style clearly uses uppercase or lowercase.
15. density should match the brand: "airy" for premium/minimal, "compact" for promo/editorial, otherwise "balanced".
16. source should be "style_reference" when reference images were provided, otherwise "website" when brand identity was present, otherwise "fallback".
17. confidence should be 85-100 when references are strong, 60-84 when only brand colours/font are available, under 60 when the brand identity is weak.
18. referenceInfluence must be "high" when reference images drove the look, "medium" when references and brand kit are balanced, "low" when no useful references exist.
19. fontFamily must be one of these safe fonts only: ${Array.from(SAFE_GOOGLE_FONTS).join(', ')}. If references are present and suggest a better matching safe font, use it even when a saved brand font exists. If no references are present, reuse the supplied brand font when available.
20. Apply the requested nudge subtly:
   - softer: warmer palette, rounder shapes, more photo-led, less contrast
   - bolder: stronger contrast, heavier heading, tighter density
   - cleaner: simpler palette, sharper shapes, more white space, lower saturation
   - more_premium: airy density, elegant heading, subtle logo, restrained accent
21. headingScale: "small" for quiet/minimal references, "medium" for clean/service-led, "large" for premium beauty, "oversized" for editorial/bold references.
22. headingWeight: map the reference typography weight exactly: "light", "regular", "medium", "bold", or "black".
23. letterSpacing: "tight" for editorial/modern condensed references, "wide" for spaced luxury labels, otherwise "normal".
24. layoutMood, textPlacement, imageFrameStyle, imageCropStyle, overlayStrength, borderWeight, brandMarkPosition, and ctaStyle must reflect the references, not the old template defaults.
25. visualWorldId must be one of:
   - "y2k_webcore": Y2K, web/browser-window, pixel promo, chrome/metal, punk nail zine, acid accents, oversized compressed typography.
   - "soft_luxury": soft nude, premium, airy, serif/editorial, rounded calm beauty.
   - "editorial_luxury": premium beauty editorial, neutral/black palette, restrained metallic accent, magazine type blocks, glossy manicure crops.
   - "bold_editorial": high-contrast fashion/editorial without obvious browser/pixel/webcore cues.
   - "clinical_minimal": clean clinic, sharp cards, white space, precise service-led design.
   - "clean_premium": polished modern beauty when no strong special world is present.
26. If references include browser windows, pixelated sale cards, oversized condensed type, Y2K graphics, punk nail styling, chrome/metal, black/pink/blue contrast, or sticker-like labels, visualWorldId MUST be "y2k_webcore".
27. If references conflict heavily, set referenceConflict to "major" and fill referenceDirections with 2-3 clear choices. Still output the safest dominant direction so previews render.
28. Map Visual style conflictLevel to referenceConflict and possibleDirections to referenceDirections.
29. tailwindOverrides are optional. Use only non-structural visual utilities from these families: shadow-, rotate-, -rotate-, skew-x-, -skew-x-, skew-y-, -skew-y-, font-, tracking-, ring-, plus exact italic, not-italic, uppercase, lowercase, normal-case, underline, no-underline, line-through, border-dashed, border-double. Never output sizing, position, display, spacing, visibility, overflow, object, aspect, translate, scale, opacity, pointer-events, arbitrary bracket values, CSS variables, URLs, or calc().

Required JSON structure (output this exact structure with no additional keys):
{
  "baseThemeId": "${params.hasReferences ? 'studio-minimal or downtown-muse or night-luxe or editorial-luxury' : baseThemeId}",
  "backgroundColor": "#xxxxxx",
  "textColor": "#xxxxxx",
  "mutedTextColor": "#xxxxxx",
  "accentColor": "#xxxxxx",
  "surfaceColor": "#xxxxxx",
  "borderColor": "#xxxxxx",
  "heroOverlay": "linear-gradient(to top, rgba(R,G,B,0.X), transparent)",
  "promoVariant": "stacked or fullbleed",
  "ctaRadiusClass": "rounded-full or rounded-sm or rounded-none",
  "radiusCard": "16px or 24px or 32px",
  "innerSpacing": 16 or 20 or 24 or 28,
  "headingStyle": "one of five styles above",
  "headingScale": "small or medium or large or oversized",
  "headingWeight": "light or regular or medium or bold or black",
  "letterSpacing": "tight or normal or wide",
  "imageBrightness": 0.85 to 1.05,
  "imageContrast": 0.95 to 1.15,
  "imageSaturation": 0.75 to 1.10,
  "textAlign": "left or center",
  "layoutMood": "editorial or minimal or premium or bold or playful or clinical",
  "textPlacement": "top-left or bottom-left or center or split-panel or caption-strip",
  "imageFrameStyle": "none or thin-border or soft-card or editorial-crop or full-bleed or drop-shadow or double-frame or border",
  "imageCropStyle": "natural or detail or full-bleed or framed or square or circle or portrait or original",
  "overlayStrength": "none or soft or medium or strong",
  "photoDominance": "high or balanced or low",
  "logoTreatment": "hidden or subtle or visible",
  "textCase": "sentence or uppercase or lowercase",
  "density": "airy or balanced or compact",
  "borderWeight": "none or hairline or standard or bold",
  "brandMarkPosition": "none or top-right or bottom-left or bottom-right",
  "ctaStyle": "none or text-link or pill or button or label",
  "tailwindOverrides": {
    "containerClass": "safe visual classes only, or empty string",
    "headingClass": "safe typography/shadow classes only, or empty string",
    "cardClass": "safe visual classes only, or empty string"
  },
  "visualWorldId": "y2k_webcore or soft_luxury or editorial_luxury or bold_editorial or clinical_minimal or clean_premium",
  "visualWorldConfidence": 0 to 100,
  "visualWorldNotes": "plain-English explanation of the chosen visual world",
  "visualWorldTraits": ["specific reference-derived trait"],
  "selectedReferenceDirection": "direction name when references conflict, otherwise empty string",
  "brandArtDirection": {
    "visualWorldId": "same as visualWorldId",
    "worldLabel": "short user-facing style name",
    "paletteRoles": {"background": "#xxxxxx", "card": "#xxxxxx", "ink": "#xxxxxx", "accent": "#xxxxxx", "highlight": "#xxxxxx", "shadow": "#xxxxxx"},
    "typographyRoles": {"headlineFont": "font name", "labelFont": "font name", "bodyFont": "font name", "headlineScale": "oversized", "textCase": "uppercase", "letterSpacing": "tight"},
    "compositionRules": ["controlled layout rule"],
    "motifs": ["browser chrome", "pixel badge"],
    "imageRules": ["work photo dominant", "avoid covering hands or nail results"],
    "textRules": {"maxHeadlineChars": 30, "maxSubtitleChars": 70, "ctaStyle": "label"},
    "referenceConflict": "none or minor or major",
    "referenceDirections": ["direction name"],
    "confidence": 0 to 100
  },
  "referenceInfluence": "low or medium or high",
  "source": "website or style_reference or manual or fallback",
  "confidence": 0 to 100,
  "fontFamily": "safe font from list",
  "fontSource": "brand_settings or reference_inferred or fallback",
  "fontConfidence": 0 to 100,
  "referenceSummary": "specific plain-English summary of the shared reference style",
  "referenceConflict": "none or minor or major",
  "referenceDirections": ["clear style direction name"],
  "styleNotes": "short plain-English visual style summary",
  "doNotUse": ["short forbidden design element", "short forbidden phrase"]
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
    const nudgeRaw = typeof body.nudge === 'string' ? body.nudge.trim() : '';
    const nudge = ['softer', 'bolder', 'cleaner', 'more_premium'].includes(nudgeRaw) ? nudgeRaw : '';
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
      .select('images, image_tags, image_tags_v2, style_reference_active_urls, style_profile_cache')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    const activeRefUrls: string[] = Array.isArray(assets?.style_reference_active_urls)
      ? (assets.style_reference_active_urls as unknown[])
          .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
          .slice(0, 3)
      : [];
    const imageUrls: string[] = Array.isArray(assets?.images)
      ? (assets.images as unknown[]).filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : [];
    const goodWorkRefs = imageUrls.filter((_, index) => {
      const tags = tagsForIndex(assets?.image_tags, assets?.image_tags_v2, index);
      return tags.some((tag) => tag === 'style_reference' || tag === 'good_example');
    });
    const rawRefUrls = [...activeRefUrls, ...goodWorkRefs]
      .filter((url, index, all) => all.indexOf(url) === index)
      .slice(0, 3);

    const styleInputs = await Promise.all(rawRefUrls.map(async (referenceUrl, index) => ({
      id: `ref-${index + 1}`,
      label: `Reference ${index + 1}`,
      referenceUrl,
      visionUrl: await ensureVisionUrl(referenceUrl),
    })));

    const baseThemeParams = {
      apiKey,
      primaryColour,
      secondaryColour,
      fontFamily,
      layoutFamily,
      brandVibe,
      toneOfVoice,
      industry,
      nudge,
    };

    const normalProfile = await generateValidatedTheme({
      ...baseThemeParams,
      visualStyle: '',
      hasReferences: false,
      visionParsed: null,
    });

    const referenceStyles = await Promise.all(styleInputs.map(async (input): Promise<BrandStyleCacheEntry> => {
      const { visualStyle, visionParsed } = await buildVisionStyle({ apiKey, visionUrl: input.visionUrl });
      const profile = await generateValidatedTheme({
        ...baseThemeParams,
        visualStyle,
        hasReferences: true,
        visionParsed,
      });
      return {
        id: input.id,
        label: input.label,
        source: 'style_reference',
        referenceUrl: input.referenceUrl,
        profile,
      };
    }));
    const combinedReferenceStyle = synthesizeCombinedReferenceStyle(referenceStyles);
    const phase1BrandCardTokens = await buildPhase1BrandCardTokens({
      apiKey,
      styleInputs,
    });

    const styles: BrandStyleCacheEntry[] = [
      {
        id: 'normal',
        label: 'Normal brand',
        source: 'brand_defaults',
        referenceUrl: null,
        profile: normalProfile,
      },
      ...(combinedReferenceStyle ? [combinedReferenceStyle] : []),
      ...referenceStyles,
    ];

    const styleCache: BrandStyleProfileCacheV2 = {
      schemaVersion: 2,
      activeStyleId: activeStyleIdFromCache(
        (assets as { style_profile_cache?: unknown } | null)?.style_profile_cache,
        styles,
      ),
      styles,
      generatedAt: new Date().toISOString(),
      phase1BrandCardTokens,
    };

    // ------------------------------------------------------------------
    // Write to style_profile_cache
    // ------------------------------------------------------------------
    const { error: cacheError } = await supabaseAuth
      .from('brand_assets')
      .upsert({
        workspace_id: workspaceId,
        style_profile_cache: styleCache as unknown as Record<string, unknown>,
        style_profile_cache_updated_at: styleCache.generatedAt,
      }, { onConflict: 'workspace_id' });

    if (cacheError) {
      // Log but don't fail the request — caller still gets the theme
      console.error('[generate-brand-theme] cache write failed:', cacheError.message);
    }

    return new Response(
      JSON.stringify({ theme: styleCache }),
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
