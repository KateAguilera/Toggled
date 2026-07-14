export type BrandSource = 'legacy' | 'brand_card';

export type BrandCardDNA = {
  overallFeel: 'premium' | 'playful' | 'clinical' | 'bold' | 'soft' | 'editorial';
  spacing: 'airy' | 'balanced' | 'dense';
  alignment: 'centre' | 'left' | 'mixed';
  imageStyle: 'full_bleed' | 'framed' | 'unboxed' | 'rounded_card';
  headlineCase: 'title' | 'sentence' | 'upper';
  ctaStyle: 'quiet' | 'normal' | 'bold';
  logoStyle: 'quiet' | 'normal' | 'prominent';
  corners: 'square' | 'soft' | 'rounded';
  avoid: string[];
};

export type BrandCard = {
  schemaVersion?: number;
  workspaceId?: string;
  brandName?: string;
  palette: {
    background: string;
    surface: string;
    ink: string;
    accent: string;
    neutrals: string[];
  };
  typography: {
    headingCategory:
      | 'high-contrast-serif'
      | 'humanist-serif'
      | 'geometric-sans'
      | 'grotesque-sans'
      | 'rounded-sans'
      | 'script';
    headingFontId: string;
    labelCategory: 'tracked-caps' | 'small-caps' | 'sentence-sans';
    labelFontId: string;
    headingCase: 'title' | 'sentence' | 'upper';
    emphasis: 'italic' | 'weight' | 'none';
  };
  shape: {
    corners: 'sharp' | 'soft' | 'pill';
    density: 'airy' | 'balanced' | 'dense';
  };
  photo: {
    temperature: 'warm' | 'neutral' | 'cool';
    brightness: 'bright' | 'natural' | 'moody';
    contrast: 'low' | 'medium' | 'high';
  };
  logoUrl?: string | null;
  preferredLayoutStyle?: string;
  dna?: BrandCardDNA;
  avoid?: string[];
  timestamps?: {
    createdAt?: string;
    updatedAt?: string;
    confirmedAt?: string | null;
  };
  moodTags: string[];
  confidence?: Record<string, number>;
  metadata?: Record<string, unknown>;
};

type SupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: { message: string } | null }>;
      };
    };
  };
};

type LegacyProfileToOverrides = (
  cache: unknown,
  options?: { harmonizeImagesEnabled?: boolean },
) => Record<string, unknown> | null;

export type ResolvedBrandIdentity = {
  brandSource: BrandSource;
  brandOverrides: Record<string, unknown>;
  brandCard: BrandCard | null;
  settings: Record<string, unknown> | null;
  assets: Record<string, unknown> | null;
  fallbackReasons: string[];
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const OVERALL_FEELS = ['premium', 'playful', 'clinical', 'bold', 'soft', 'editorial'] as const;
const DNA_SPACING = ['airy', 'balanced', 'dense'] as const;
const DNA_ALIGNMENT = ['centre', 'left', 'mixed'] as const;
const DNA_IMAGE_STYLES = ['full_bleed', 'framed', 'unboxed', 'rounded_card'] as const;
const DNA_HEADLINE_CASES = ['title', 'sentence', 'upper'] as const;
const DNA_CTA_STYLES = ['quiet', 'normal', 'bold'] as const;
const DNA_LOGO_STYLES = ['quiet', 'normal', 'prominent'] as const;
const DNA_CORNERS = ['square', 'soft', 'rounded'] as const;
const VISUAL_WORLD_IDS = [
  'y2k_webcore',
  'soft_luxury',
  'editorial_luxury',
  'bold_editorial',
  'clinical_minimal',
  'clean_premium',
] as const;
export const FONT_FAMILIES = {
  font_inter: 'Inter',
  font_dm_sans: 'DM Sans',
  font_playfair: 'Playfair Display',
  font_bebas: 'Bebas Neue',
  font_poppins: 'Poppins',
  font_nunito: 'Nunito',
  font_cormorant: 'Cormorant Garamond',
  font_montserrat: 'Montserrat',
  font_oswald: 'Oswald',
} as const;

export type BrandCardFontId = keyof typeof FONT_FAMILIES;

export function isBrandCardFontId(value: unknown): value is BrandCardFontId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(FONT_FAMILIES, value);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value != null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isHex(value: unknown): value is string {
  return typeof value === 'string' && HEX.test(value.trim());
}

function isFontId(value: string): boolean {
  return isBrandCardFontId(value);
}

function oneOf<T extends readonly string[]>(value: unknown, allowed: T): T[number] | null {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? value as T[number]
    : null;
}

function metadataRecord(card: BrandCard, key: string): Record<string, unknown> {
  const value = card.metadata?.[key];
  return value != null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function tokenString(card: BrandCard, key: string): string | undefined {
  const visualTokens = metadataRecord(card, 'visualTokens');
  const value = visualTokens[key] ?? card.metadata?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function tokenHex(card: BrandCard, key: string): string | undefined {
  const value = tokenString(card, key);
  return isHex(value) ? value.trim().toUpperCase() : undefined;
}

function tokenArray(card: BrandCard, key: string, limit = 8): string[] | undefined {
  const visualTokens = metadataRecord(card, 'visualTokens');
  const value = visualTokens[key] ?? card.metadata?.[key];
  const strings = stringArray(value, limit);
  return strings.length ? strings : undefined;
}

function metadataTokenString(metadata: Record<string, unknown>, key: string): string | undefined {
  const visualTokens = asRecord(metadata.visualTokens) ?? {};
  const value = visualTokens[key] ?? metadata[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function overallFeelFromSignal(value: unknown): BrandCardDNA['overallFeel'] | null {
  const signal = typeof value === 'string' ? value.toLowerCase() : '';
  if (!signal) return null;
  if (signal.includes('playful') || signal.includes('y2k') || signal.includes('webcore')) return 'playful';
  if (signal.includes('clinical') || signal.includes('clinic')) return 'clinical';
  if (signal.includes('bold')) return 'bold';
  if (signal.includes('editorial')) return 'editorial';
  if (signal.includes('premium') || signal.includes('luxury') || signal.includes('luxe')) return 'premium';
  if (signal.includes('soft')) return 'soft';
  return null;
}

function deriveOverallFeel(metadata: Record<string, unknown>, moodTags: string[]): BrandCardDNA['overallFeel'] {
  return (
    overallFeelFromSignal(metadataTokenString(metadata, 'layoutMood')) ??
    overallFeelFromSignal(metadataTokenString(metadata, 'visualWorldId')) ??
    overallFeelFromSignal(moodTags.join(' ')) ??
    'premium'
  );
}

function deriveAlignment(metadata: Record<string, unknown>): BrandCardDNA['alignment'] {
  const placement = metadataTokenString(metadata, 'textPlacement');
  if (placement === 'center') return 'centre';
  if (placement === 'caption-strip' || placement === 'split-panel') return 'mixed';
  return 'left';
}

function deriveImageStyle(metadata: Record<string, unknown>, corners: BrandCard['shape']['corners']): BrandCardDNA['imageStyle'] {
  const frame = metadataTokenString(metadata, 'imageFrameStyle');
  if (frame === 'full-bleed') return 'full_bleed';
  if (frame === 'none') return 'unboxed';
  if (frame === 'soft-card') return 'rounded_card';
  if (frame === 'thin-border' || frame === 'editorial-crop' || frame === 'drop-shadow' || frame === 'double-frame' || frame === 'border') return 'framed';
  if (corners === 'pill' || corners === 'soft') return 'rounded_card';
  return 'framed';
}

function deriveCtaStyle(metadata: Record<string, unknown>): BrandCardDNA['ctaStyle'] {
  const cta = metadataTokenString(metadata, 'ctaStyle');
  if (cta === 'button') return 'bold';
  if (cta === 'pill') return 'normal';
  if (cta === 'label' || cta === 'text-link' || cta === 'none') return 'quiet';
  return 'normal';
}

function deriveLogoStyle(metadata: Record<string, unknown>): BrandCardDNA['logoStyle'] {
  const logo = metadataTokenString(metadata, 'logoTreatment');
  if (logo === 'visible') return 'prominent';
  if (logo === 'hidden' || logo === 'subtle') return 'quiet';
  return 'normal';
}

function deriveDnaCorners(corners: BrandCard['shape']['corners']): BrandCardDNA['corners'] {
  if (corners === 'sharp') return 'square';
  if (corners === 'pill') return 'rounded';
  return 'soft';
}

function deriveBrandCardDnaFromParts(params: {
  metadata: Record<string, unknown>;
  moodTags: string[];
  avoid: string[];
  shape: BrandCard['shape'];
  typography: BrandCard['typography'];
}): BrandCardDNA {
  return {
    overallFeel: deriveOverallFeel(params.metadata, params.moodTags),
    spacing: params.shape.density,
    alignment: deriveAlignment(params.metadata),
    imageStyle: deriveImageStyle(params.metadata, params.shape.corners),
    headlineCase: params.typography.headingCase,
    ctaStyle: deriveCtaStyle(params.metadata),
    logoStyle: deriveLogoStyle(params.metadata),
    corners: deriveDnaCorners(params.shape.corners),
    avoid: params.avoid,
  };
}

function parseBrandCardDna(raw: unknown, fallback: BrandCardDNA): BrandCardDNA {
  const root = asRecord(raw);
  if (!root) return fallback;
  const overallFeel = oneOf(root.overallFeel, OVERALL_FEELS);
  const spacing = oneOf(root.spacing, DNA_SPACING);
  const alignment = oneOf(root.alignment, DNA_ALIGNMENT);
  const imageStyle = oneOf(root.imageStyle, DNA_IMAGE_STYLES);
  const headlineCase = oneOf(root.headlineCase, DNA_HEADLINE_CASES);
  const ctaStyle = oneOf(root.ctaStyle, DNA_CTA_STYLES);
  const logoStyle = oneOf(root.logoStyle, DNA_LOGO_STYLES);
  const corners = oneOf(root.corners, DNA_CORNERS);
  if (!overallFeel || !spacing || !alignment || !imageStyle || !headlineCase || !ctaStyle || !logoStyle || !corners) {
    return fallback;
  }
  return {
    overallFeel,
    spacing,
    alignment,
    imageStyle,
    headlineCase,
    ctaStyle,
    logoStyle,
    corners,
    avoid: stringArray(root.avoid, 12).length ? stringArray(root.avoid, 12) : fallback.avoid,
  };
}

function dnaDensity(dna: BrandCardDNA): 'airy' | 'balanced' | 'compact' {
  return dna.spacing === 'dense' ? 'compact' : dna.spacing;
}

function dnaTextCase(dna: BrandCardDNA): string | undefined {
  if (dna.headlineCase === 'upper') return 'uppercase';
  if (dna.headlineCase === 'sentence') return 'sentence';
  return undefined;
}

function dnaImageFrameStyle(dna: BrandCardDNA): string {
  if (dna.imageStyle === 'full_bleed') return 'full-bleed';
  if (dna.imageStyle === 'unboxed') return 'none';
  if (dna.imageStyle === 'rounded_card') return 'soft-card';
  return 'thin-border';
}

function dnaImageCropStyle(dna: BrandCardDNA): string {
  if (dna.imageStyle === 'full_bleed') return 'full-bleed';
  if (dna.imageStyle === 'framed') return 'framed';
  return 'natural';
}

function dnaCtaStyle(dna: BrandCardDNA): string {
  if (dna.ctaStyle === 'bold') return 'button';
  if (dna.ctaStyle === 'normal') return 'pill';
  return 'label';
}

function dnaLogoTreatment(dna: BrandCardDNA): string {
  return dna.logoStyle === 'prominent' ? 'visible' : 'subtle';
}

function dnaRadiusCard(dna: BrandCardDNA): string {
  if (dna.corners === 'square') return '16px';
  if (dna.corners === 'rounded') return '32px';
  return '24px';
}

function dnaCtaRadiusClass(dna: BrandCardDNA): string {
  if (dna.corners === 'square') return 'rounded-none';
  if (dna.corners === 'rounded') return 'rounded-full';
  return 'rounded-sm';
}

function dnaTextPlacement(dna: BrandCardDNA, existing: string | undefined): string | undefined {
  if (dna.alignment === 'centre') return 'center';
  if (dna.alignment === 'mixed') return existing ?? 'caption-strip';
  return existing;
}

function stringArray(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, limit);
}

export async function getBrandSource(supabase: SupabaseLike): Promise<BrandSource> {
  const { data, error } = await supabase
    .from('runtime_config')
    .select('value')
    .eq('key', 'brand_source')
    .maybeSingle();

  if (error) {
    console.warn('[brand-card] brand_source read failed; defaulting to legacy:', error.message);
    return 'legacy';
  }

  return data?.value === 'brand_card' ? 'brand_card' : 'legacy';
}

export function parseBrandCard(raw: unknown): BrandCard | null {
  const root = asRecord(raw);
  if (!root) return null;
  const palette = asRecord(root.palette);
  const typography = asRecord(root.typography);
  const shape = asRecord(root.shape);
  const photo = asRecord(root.photo);
  const metadata = asRecord(root.metadata) ?? {};
  const timestamps = asRecord(root.timestamps) ?? {};
  if (!palette || !typography || !shape || !photo) return null;

  const neutrals = stringArray(palette.neutrals, 3).filter(isHex);
  const headingCategory = oneOf(typography.headingCategory, [
    'high-contrast-serif',
    'humanist-serif',
    'geometric-sans',
    'grotesque-sans',
    'rounded-sans',
    'script',
  ] as const);
  const labelCategory = oneOf(typography.labelCategory, [
    'tracked-caps',
    'small-caps',
    'sentence-sans',
  ] as const);
  const headingCase = oneOf(typography.headingCase, ['title', 'sentence', 'upper'] as const);
  const emphasis = oneOf(typography.emphasis, ['italic', 'weight', 'none'] as const);
  const corners = oneOf(shape.corners, ['sharp', 'soft', 'pill'] as const);
  const density = oneOf(shape.density, ['airy', 'balanced', 'dense'] as const);
  const temperature = oneOf(photo.temperature, ['warm', 'neutral', 'cool'] as const);
  const brightness = oneOf(photo.brightness, ['bright', 'natural', 'moody'] as const);
  const contrast = oneOf(photo.contrast, ['low', 'medium', 'high'] as const);
  const headingFontId = asString(typography.headingFontId);
  const labelFontId = asString(typography.labelFontId);
  const avoid = stringArray(root.avoid, 12).length
    ? stringArray(root.avoid, 12)
    : stringArray(metadata.avoid, 12);

  if (
    !isHex(palette.background) ||
    !isHex(palette.surface) ||
    !isHex(palette.ink) ||
    !isHex(palette.accent) ||
    !headingCategory ||
    !isFontId(headingFontId) ||
    !labelCategory ||
    !isFontId(labelFontId) ||
    !headingCase ||
    !emphasis ||
    !corners ||
    !density ||
    !temperature ||
    !brightness ||
    !contrast
  ) {
    return null;
  }

  const parsedTypography = {
    headingCategory,
    headingFontId,
    labelCategory,
    labelFontId,
    headingCase,
    emphasis,
  };
  const parsedShape = { corners, density };
  const moodTagList = stringArray(root.moodTags, 5);
  const fallbackDna = deriveBrandCardDnaFromParts({
    metadata,
    moodTags: moodTagList,
    avoid,
    shape: parsedShape,
    typography: parsedTypography,
  });

  return {
    schemaVersion: typeof root.schemaVersion === 'number' ? root.schemaVersion : undefined,
    workspaceId: asString(root.workspaceId) || undefined,
    palette: {
      background: palette.background.trim().toUpperCase(),
      surface: palette.surface.trim().toUpperCase(),
      ink: palette.ink.trim().toUpperCase(),
      accent: palette.accent.trim().toUpperCase(),
      neutrals: neutrals.map((value) => value.trim().toUpperCase()),
    },
    typography: parsedTypography,
    shape: parsedShape,
    photo: { temperature, brightness, contrast },
    logoUrl: typeof root.logoUrl === 'string' ? root.logoUrl : null,
    brandName: asString(root.brandName) || asString(metadata.brandName) || 'Your brand',
    preferredLayoutStyle:
      asString(root.preferredLayoutStyle) ||
      asString(metadata.preferredLayoutStyle) ||
      asString(metadata.layoutFamily) ||
      'editorial-minimal',
    dna: parseBrandCardDna(root.dna, fallbackDna),
    avoid,
    timestamps: {
      createdAt: asString(timestamps.createdAt) || asString(metadata.generatedAt),
      updatedAt: asString(timestamps.updatedAt) || asString(metadata.updatedAt) || asString(metadata.generatedAt),
      confirmedAt: asString(timestamps.confirmedAt) || asString(metadata.confirmedAt) || null,
    },
    moodTags: moodTagList,
    confidence: asRecord(root.confidence) as Record<string, number> | undefined,
    metadata,
  };
}

function headingStyleFor(card: BrandCard): string {
  if (card.typography.headingCase === 'upper') return 'bold-uppercase';
  if (card.typography.headingCategory === 'high-contrast-serif' || card.typography.headingCategory === 'humanist-serif') {
    return 'serif-elegant';
  }
  if (card.typography.headingCategory === 'geometric-sans') return 'modern-medium';
  if (card.typography.headingCategory === 'rounded-sans') return 'modern-medium';
  return 'bold-uppercase';
}

function visualWorldFor(card: BrandCard): string {
  const metadataVisualWorld = oneOf(card.metadata?.visualWorldId, VISUAL_WORLD_IDS);
  if (metadataVisualWorld) return metadataVisualWorld;

  const lower = card.moodTags.map((tag) => tag.toLowerCase()).join(' ');
  if (lower.includes('y2k') || lower.includes('webcore') || lower.includes('playful') || lower.includes('fun')) return 'y2k_webcore';
  if (lower.includes('editorial_luxury')) return 'editorial_luxury';
  if (lower.includes('soft') || lower.includes('luxe') || lower.includes('luxury')) return 'soft_luxury';
  if (lower.includes('editorial') || lower.includes('bold')) return 'bold_editorial';
  if (lower.includes('clinical') || lower.includes('minimal')) return 'clinical_minimal';
  return 'clean_premium';
}

function layoutMoodFor(visualWorldId: string): string {
  if (visualWorldId === 'y2k_webcore') return 'playful';
  if (visualWorldId === 'editorial_luxury') return 'editorial';
  if (visualWorldId === 'clinical_minimal') return 'clinical';
  if (visualWorldId === 'bold_editorial') return 'bold';
  if (visualWorldId === 'soft_luxury') return 'premium';
  return 'minimal';
}

export function brandCardToBrandOverrides(
  card: BrandCard,
  options?: { harmonizeImagesEnabled?: boolean },
): Record<string, unknown> {
  const density = card.shape.density === 'dense' ? 'compact' : card.shape.density;
  const imageBrightness = card.photo.brightness === 'bright' ? 1.05 : card.photo.brightness === 'moody' ? 0.9 : 1;
  const imageContrast = card.photo.contrast === 'high' ? 1.12 : card.photo.contrast === 'low' ? 0.94 : 1;
  const imageSaturation = card.photo.temperature === 'warm' ? 1.04 : card.photo.temperature === 'cool' ? 0.94 : 1;
  const tokenWorld = oneOf(tokenString(card, 'visualWorldId'), VISUAL_WORLD_IDS);
  const visualWorldId = tokenWorld ?? visualWorldFor(card);
  const mutedColor = tokenHex(card, 'mutedTextColor') ?? card.palette.neutrals[0] ?? card.palette.ink;
  const borderColor = tokenHex(card, 'borderColor') ?? card.palette.neutrals[1] ?? card.palette.surface;
  const secondaryColor = tokenHex(card, 'secondaryAccentColor') ?? card.palette.neutrals[2] ?? card.palette.surface;
  const headingScaleToken = oneOf(tokenString(card, 'headingScale'), ['small', 'medium', 'large', 'oversized'] as const);
  const headingWeightToken = oneOf(tokenString(card, 'headingWeight'), ['light', 'regular', 'medium', 'bold', 'black'] as const);
  const letterSpacingToken = oneOf(tokenString(card, 'letterSpacing'), ['tight', 'normal', 'wide'] as const);
  const layoutMoodToken = oneOf(tokenString(card, 'layoutMood'), ['editorial', 'minimal', 'premium', 'bold', 'playful', 'clinical'] as const);
  const textPlacementToken = oneOf(tokenString(card, 'textPlacement'), ['top-left', 'bottom-left', 'center', 'split-panel', 'caption-strip'] as const);
  const overlayToken = oneOf(tokenString(card, 'overlayStrength'), ['none', 'soft', 'medium', 'strong'] as const);
  const borderWeightToken = oneOf(tokenString(card, 'borderWeight'), ['none', 'hairline', 'standard', 'bold'] as const);
  const brandMarkPositionToken = oneOf(tokenString(card, 'brandMarkPosition'), ['none', 'top-right', 'bottom-left', 'bottom-right'] as const);
  const photoDominanceToken = oneOf(tokenString(card, 'photoDominance'), ['high', 'balanced', 'low'] as const);
  const dna = card.dna ?? deriveBrandCardDnaFromParts({
    metadata: card.metadata ?? {},
    moodTags: card.moodTags,
    avoid: card.avoid ?? [],
    shape: card.shape,
    typography: card.typography,
  });
  const fallbackTextPlacement = card.shape.density === 'airy' ? 'caption-strip' : 'bottom-left';

  return {
    backgroundColor: tokenHex(card, 'backgroundColor') ?? card.palette.background,
    surfaceColor: tokenHex(card, 'surfaceColor') ?? card.palette.surface,
    textColor: tokenHex(card, 'textColor') ?? card.palette.ink,
    mutedTextColor: mutedColor,
    accentColor: tokenHex(card, 'primaryAccentColor') ?? card.palette.accent,
    primaryColor: tokenHex(card, 'primaryAccentColor') ?? card.palette.accent,
    secondaryColor,
    borderColor,
    fontFamily: FONT_FAMILIES[card.typography.headingFontId] ?? 'Inter',
    headingStyle: headingStyleFor(card),
    headingScale: headingScaleToken ?? (density === 'airy' ? 'large' : density === 'compact' ? 'oversized' : 'large'),
    headingWeight: headingWeightToken ?? (card.typography.emphasis === 'weight' || card.typography.headingCase === 'upper' ? 'black' : 'medium'),
    letterSpacing: letterSpacingToken ?? (card.typography.labelCategory === 'tracked-caps' ? 'wide' : 'normal'),
    radiusCard: dnaRadiusCard(dna),
    ctaRadiusClass: dnaCtaRadiusClass(dna),
    textAlign: dna.alignment === 'centre' ? 'center' : 'left',
    density: dnaDensity(dna),
    textCase: dnaTextCase(dna),
    imageFrameStyle: dnaImageFrameStyle(dna),
    imageCropStyle: dnaImageCropStyle(dna),
    imageBrightness,
    imageContrast,
    imageSaturation,
    layoutMood: layoutMoodToken ?? layoutMoodFor(visualWorldId),
    textPlacement: dnaTextPlacement(dna, textPlacementToken) ?? fallbackTextPlacement,
    overlayStrength: overlayToken,
    borderWeight: borderWeightToken,
    brandMarkPosition: brandMarkPositionToken,
    ctaStyle: dnaCtaStyle(dna),
    visualWorldId,
    visualWorldConfidence: typeof card.confidence?.overall === 'number' ? card.confidence.overall : undefined,
    visualWorldNotes: asString(card.metadata?.visualWorldNotes) || undefined,
    visualWorldTraits: tokenArray(card, 'visualWorldTraits') ?? card.moodTags,
    referenceInfluence: 'medium',
    photoDominance: photoDominanceToken ?? 'high',
    logoTreatment: dnaLogoTreatment(dna),
    selectedReferenceDirection: tokenString(card, 'selectedReferenceDirection'),
    typographyCategory: card.typography.headingCategory,
    bodyTextTreatment: tokenString(card, 'bodyTextTreatment'),
    layoutFamily: card.preferredLayoutStyle,
    contentDensity: tokenString(card, 'contentDensity') ?? tokenString(card, 'density') ?? card.shape.density,
    imageTreatment: tokenString(card, 'imageTreatment'),
    contrastLevel: tokenString(card, 'contrastLevel') ?? card.photo.contrast,
    secondaryAccentColor: secondaryColor,
    motifCompositionRules: tokenArray(card, 'motifCompositionRules'),
    harmonizeImagesEnabled: options?.harmonizeImagesEnabled,
  };
}

function fallbackBrandOverrides(settings: Record<string, unknown> | null, harmonizeImagesEnabled: boolean): Record<string, unknown> {
  return {
    primaryColor: asString(settings?.primary_colour) || undefined,
    secondaryColor: asString(settings?.secondary_colour) || undefined,
    fontFamily: asString(settings?.font_family) || undefined,
    harmonizeImagesEnabled,
  };
}

export async function resolveBrandOverridesForWorkspace(params: {
  supabase: SupabaseLike;
  workspaceId: string;
  legacyProfileToOverrides: LegacyProfileToOverrides;
  brandSettings?: Record<string, unknown> | null;
  brandAssets?: Record<string, unknown> | null;
}): Promise<ResolvedBrandIdentity> {
  const [settingsResult, assetsResult] = await Promise.all([
    params.brandSettings
      ? Promise.resolve({ data: params.brandSettings, error: null })
      : params.supabase
        .from('brand_settings')
        .select('primary_colour, secondary_colour, font_family, instagram_handle, business_name, brand_name, harmonize_images_enabled')
        .eq('workspace_id', params.workspaceId)
        .maybeSingle(),
    params.brandAssets
      ? Promise.resolve({ data: params.brandAssets, error: null })
      : params.supabase
        .from('brand_assets')
        .select('brand_card')
        .eq('workspace_id', params.workspaceId)
        .maybeSingle(),
  ]);

  if (settingsResult.error) {
    console.warn('[brand-card] brand_settings read failed:', settingsResult.error.message);
  }
  if (assetsResult.error) {
    console.warn('[brand-card] brand_assets read failed:', assetsResult.error.message);
  }

  const settings = settingsResult.data ?? null;
  const assets = assetsResult.data ?? null;
  const harmonizeImagesEnabled = settings?.harmonize_images_enabled === true;
  const brandCard = parseBrandCard(assets?.brand_card);

  if (brandCard) {
    // A valid BrandCard is canonical identity, regardless of the runtime
    // brand_source flag. Legacy style_profile_cache is only consulted when no
    // valid card exists.
    return {
      brandSource: 'brand_card',
      brandOverrides: brandCardToBrandOverrides(brandCard, { harmonizeImagesEnabled }),
      brandCard,
      settings,
      assets,
      fallbackReasons: [],
    };
  }

  const brandSource = await getBrandSource(params.supabase);

  if (brandSource === 'brand_card') {
    return {
      brandSource,
      // In brand_card mode, missing or invalid cards must not silently rebuild a
      // visual identity from brand_settings or legacy style_profile_cache.
      brandOverrides: {},
      brandCard: null,
      settings,
      assets,
      fallbackReasons: ['missing_or_invalid_brand_card_no_legacy_fallback'],
    };
  }

  const legacyAssets =
    Object.prototype.hasOwnProperty.call(assets ?? {}, 'style_profile_cache')
      ? assets
      : (await params.supabase
        .from('brand_assets')
        .select('style_profile_cache, brand_card')
        .eq('workspace_id', params.workspaceId)
        .maybeSingle()).data ?? assets;
  const legacyOverrides = params.legacyProfileToOverrides(
    legacyAssets?.style_profile_cache,
    { harmonizeImagesEnabled },
  );

  return {
    brandSource,
    brandOverrides: legacyOverrides ?? fallbackBrandOverrides(settings, harmonizeImagesEnabled),
    brandCard: null,
    settings,
    assets: legacyAssets,
    fallbackReasons: legacyOverrides ? [] : ['legacy_profile_missing_using_settings_fallback'],
  };
}

export async function resolveRenderBrandIdentityForWorkspace(params: {
  supabase: SupabaseLike;
  workspaceId: string;
  legacyProfileToOverrides: LegacyProfileToOverrides;
}): Promise<ResolvedBrandIdentity> {
  const [settingsResult, assetsResult] = await Promise.all([
    params.supabase
      .from('brand_settings')
      .select('primary_colour, secondary_colour, font_family, instagram_handle, business_name, brand_name, harmonize_images_enabled')
      .eq('workspace_id', params.workspaceId)
      .maybeSingle(),
    params.supabase
      .from('brand_assets')
      .select('brand_card, brand_card_confirmed_at')
      .eq('workspace_id', params.workspaceId)
      .maybeSingle(),
  ]);

  if (settingsResult.error) {
    console.warn('[brand-card] render brand_settings read failed:', settingsResult.error.message);
  }
  if (assetsResult.error) {
    console.warn('[brand-card] render brand_assets read failed:', assetsResult.error.message);
  }

  const settings = settingsResult.data ?? null;
  const assets = assetsResult.data ?? null;
  const renderBrandCard = parseBrandCard(assets?.brand_card);
  const harmonizeImagesEnabled = settings?.harmonize_images_enabled === true;

  if (renderBrandCard) {
    // Render/export refreshes happen after generation. If a valid BrandCard
    // exists, the finished creative must keep rendering from that canonical
    // identity even when brand_card_confirmed_at is null; unconfirmed only
    // means the confirmation screen has not run yet.
    return {
      brandSource: 'brand_card',
      brandOverrides: brandCardToBrandOverrides(renderBrandCard, { harmonizeImagesEnabled }),
      brandCard: renderBrandCard,
      settings,
      assets,
      fallbackReasons: [],
    };
  }

  return resolveBrandOverridesForWorkspace({
    supabase: params.supabase,
    workspaceId: params.workspaceId,
    legacyProfileToOverrides: params.legacyProfileToOverrides,
    brandSettings: settings,
    brandAssets: assets,
  });
}
