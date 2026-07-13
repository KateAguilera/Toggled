import type { BrandVisualProfile } from "@/lib/brandVisualProfile";
import type { BrandOverrides } from "@/types/brandTheme";
import { canonicalBrandAssetKeys } from "../../supabase/functions/_shared/brand-asset-rules.ts";

export type BrandCardDNA = {
  overallFeel: "premium" | "playful" | "clinical" | "bold" | "soft" | "editorial";
  spacing: "airy" | "balanced" | "dense";
  alignment: "centre" | "left" | "mixed";
  imageStyle: "full_bleed" | "framed" | "unboxed" | "rounded_card";
  headlineCase: "title" | "sentence" | "upper";
  ctaStyle: "quiet" | "normal" | "bold";
  logoStyle: "quiet" | "normal" | "prominent";
  corners: "square" | "soft" | "rounded";
  avoid: string[];
};

export type BrandCard = {
  schemaVersion: number;
  workspaceId: string;
  brandName: string;
  palette: {
    background: string;
    surface: string;
    ink: string;
    accent: string;
    neutrals: string[];
  };
  typography: {
    headingCategory:
      | "high-contrast-serif"
      | "humanist-serif"
      | "geometric-sans"
      | "grotesque-sans"
      | "rounded-sans"
      | "script";
    headingFontId: string;
    labelCategory: "tracked-caps" | "small-caps" | "sentence-sans";
    labelFontId: string;
    headingCase: "title" | "sentence" | "upper";
    emphasis: "italic" | "weight" | "none";
  };
  shape: {
    corners: "sharp" | "soft" | "pill";
    density: "airy" | "balanced" | "dense";
  };
  photo: {
    temperature: "warm" | "neutral" | "cool";
    brightness: "bright" | "natural" | "moody";
    contrast: "low" | "medium" | "high";
  };
  logoUrl?: string | null;
  preferredLayoutStyle: string;
  dna?: BrandCardDNA;
  avoid: string[];
  timestamps: {
    createdAt: string;
    updatedAt: string;
    confirmedAt: string | null;
  };
  moodTags: string[];
  confidence: Record<string, number>;
  metadata: Record<string, unknown>;
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const OVERALL_FEELS = ["premium", "playful", "clinical", "bold", "soft", "editorial"] as const;
const DNA_SPACING = ["airy", "balanced", "dense"] as const;
const DNA_ALIGNMENT = ["centre", "left", "mixed"] as const;
const DNA_IMAGE_STYLES = ["full_bleed", "framed", "unboxed", "rounded_card"] as const;
const DNA_HEADLINE_CASES = ["title", "sentence", "upper"] as const;
const DNA_CTA_STYLES = ["quiet", "normal", "bold"] as const;
const DNA_LOGO_STYLES = ["quiet", "normal", "prominent"] as const;
const DNA_CORNERS = ["square", "soft", "rounded"] as const;
const VISUAL_WORLD_IDS = [
  "y2k_webcore",
  "soft_luxury",
  "editorial_luxury",
  "bold_editorial",
  "clinical_minimal",
  "clean_premium",
] as const;

const FONT_FAMILIES: Record<string, string> = {
  font_inter: "Inter",
  font_dm_sans: "DM Sans",
  font_playfair: "Playfair Display",
  font_bebas: "Bebas Neue",
  font_poppins: "Poppins",
  font_nunito: "Nunito",
  font_cormorant: "Cormorant Garamond",
  font_montserrat: "Montserrat",
  font_oswald: "Oswald",
};

export type Phase1BrandCardTokens = {
  source?: string;
  sourceReferenceUrls?: string[];
  palette?: {
    background?: string;
    surface?: string;
    ink?: string;
    accent?: string;
    neutrals?: string[];
    confidence?: "high" | "medium" | "low";
    reason?: string;
  };
  typography?: {
    headingFontId?: string;
    labelFontId?: string;
    bodyFontId?: string;
    headingConfidence?: number;
    labelConfidence?: number;
    bodyConfidence?: number;
    fallbackUsed?: boolean;
    reconciliationReasons?: Record<string, string>;
  };
};

function normalizeHex(value: unknown, fallback: string): string {
  return typeof value === "string" && HEX.test(value.trim())
    ? value.trim().toUpperCase()
    : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function isHex(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value.trim());
}

function isFontId(value: string): boolean {
  return Object.prototype.hasOwnProperty.call(FONT_FAMILIES, value);
}

function fontIdOrUndefined(value: unknown): string | undefined {
  return typeof value === "string" && isFontId(value.trim()) ? value.trim() : undefined;
}

function stringArray(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, limit);
}

function oneOf<T extends readonly string[]>(value: unknown, allowed: T): T[number] | null {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? value as T[number]
    : null;
}

function metadataRecord(card: BrandCard, key: string): Record<string, unknown> {
  const value = card.metadata[key];
  return isRecord(value) ? value : {};
}

function tokenString(card: BrandCard, key: string): string | undefined {
  const visualTokens = metadataRecord(card, "visualTokens");
  const value = visualTokens[key] ?? card.metadata[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function tokenHex(card: BrandCard, key: string): string | undefined {
  const value = tokenString(card, key);
  return isHex(value) ? value.trim().toUpperCase() : undefined;
}

function tokenArray(card: BrandCard, key: string, limit = 8): string[] | undefined {
  const visualTokens = metadataRecord(card, "visualTokens");
  const value = visualTokens[key] ?? card.metadata[key];
  const strings = stringArray(value, limit);
  return strings.length ? strings : undefined;
}

function metadataTokenString(metadata: Record<string, unknown>, key: string): string | undefined {
  const visualTokens = isRecord(metadata.visualTokens) ? metadata.visualTokens : {};
  const value = visualTokens[key] ?? metadata[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function overallFeelFromSignal(value: unknown): BrandCardDNA["overallFeel"] | null {
  const signal = typeof value === "string" ? value.toLowerCase() : "";
  if (!signal) return null;
  if (signal.includes("playful") || signal.includes("y2k") || signal.includes("webcore")) return "playful";
  if (signal.includes("clinical") || signal.includes("clinic")) return "clinical";
  if (signal.includes("bold")) return "bold";
  if (signal.includes("editorial")) return "editorial";
  if (signal.includes("premium") || signal.includes("luxury") || signal.includes("luxe")) return "premium";
  if (signal.includes("soft")) return "soft";
  return null;
}

function deriveOverallFeel(metadata: Record<string, unknown>, moodTags: string[]): BrandCardDNA["overallFeel"] {
  return (
    overallFeelFromSignal(metadataTokenString(metadata, "layoutMood")) ??
    overallFeelFromSignal(metadataTokenString(metadata, "visualWorldId")) ??
    overallFeelFromSignal(moodTags.join(" ")) ??
    "premium"
  );
}

function deriveAlignment(metadata: Record<string, unknown>): BrandCardDNA["alignment"] {
  const placement = metadataTokenString(metadata, "textPlacement");
  if (placement === "center") return "centre";
  if (placement === "caption-strip" || placement === "split-panel") return "mixed";
  return "left";
}

function deriveImageStyle(metadata: Record<string, unknown>, corners: BrandCard["shape"]["corners"]): BrandCardDNA["imageStyle"] {
  const frame = metadataTokenString(metadata, "imageFrameStyle");
  if (frame === "full-bleed") return "full_bleed";
  if (frame === "none") return "unboxed";
  if (frame === "soft-card") return "rounded_card";
  if (frame === "thin-border" || frame === "editorial-crop" || frame === "drop-shadow" || frame === "double-frame" || frame === "border") return "framed";
  if (corners === "pill" || corners === "soft") return "rounded_card";
  return "framed";
}

function deriveCtaStyle(metadata: Record<string, unknown>): BrandCardDNA["ctaStyle"] {
  const cta = metadataTokenString(metadata, "ctaStyle");
  if (cta === "button") return "bold";
  if (cta === "pill") return "normal";
  if (cta === "label" || cta === "text-link" || cta === "none") return "quiet";
  return "normal";
}

function deriveLogoStyle(metadata: Record<string, unknown>): BrandCardDNA["logoStyle"] {
  const logo = metadataTokenString(metadata, "logoTreatment");
  if (logo === "visible") return "prominent";
  if (logo === "hidden" || logo === "subtle") return "quiet";
  return "normal";
}

function deriveDnaCorners(corners: BrandCard["shape"]["corners"]): BrandCardDNA["corners"] {
  if (corners === "sharp") return "square";
  if (corners === "pill") return "rounded";
  return "soft";
}

function deriveBrandCardDnaFromParts(params: {
  metadata: Record<string, unknown>;
  moodTags: string[];
  avoid: string[];
  shape: BrandCard["shape"];
  typography: BrandCard["typography"];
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
  if (!isRecord(raw)) return fallback;
  const overallFeel = oneOf(raw.overallFeel, OVERALL_FEELS);
  const spacing = oneOf(raw.spacing, DNA_SPACING);
  const alignment = oneOf(raw.alignment, DNA_ALIGNMENT);
  const imageStyle = oneOf(raw.imageStyle, DNA_IMAGE_STYLES);
  const headlineCase = oneOf(raw.headlineCase, DNA_HEADLINE_CASES);
  const ctaStyle = oneOf(raw.ctaStyle, DNA_CTA_STYLES);
  const logoStyle = oneOf(raw.logoStyle, DNA_LOGO_STYLES);
  const corners = oneOf(raw.corners, DNA_CORNERS);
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
    avoid: stringArray(raw.avoid, 12).length ? stringArray(raw.avoid, 12) : fallback.avoid,
  };
}

function dnaDensity(dna: BrandCardDNA): BrandOverrides["density"] {
  return dna.spacing === "dense" ? "compact" : dna.spacing;
}

function dnaTextCase(dna: BrandCardDNA): BrandOverrides["textCase"] | undefined {
  if (dna.headlineCase === "upper") return "uppercase";
  if (dna.headlineCase === "sentence") return "sentence";
  return undefined;
}

function dnaImageFrameStyle(dna: BrandCardDNA): BrandOverrides["imageFrameStyle"] {
  if (dna.imageStyle === "full_bleed") return "full-bleed";
  if (dna.imageStyle === "unboxed") return "none";
  if (dna.imageStyle === "rounded_card") return "soft-card";
  return "thin-border";
}

function dnaImageCropStyle(dna: BrandCardDNA): BrandOverrides["imageCropStyle"] {
  if (dna.imageStyle === "full_bleed") return "full-bleed";
  if (dna.imageStyle === "framed") return "framed";
  return "natural";
}

function dnaCtaStyle(dna: BrandCardDNA): BrandOverrides["ctaStyle"] {
  if (dna.ctaStyle === "bold") return "button";
  if (dna.ctaStyle === "normal") return "pill";
  return "label";
}

function dnaLogoTreatment(dna: BrandCardDNA): BrandOverrides["logoTreatment"] {
  return dna.logoStyle === "prominent" ? "visible" : "subtle";
}

function dnaRadiusCard(dna: BrandCardDNA): string {
  if (dna.corners === "square") return "16px";
  if (dna.corners === "rounded") return "32px";
  return "24px";
}

function dnaCtaRadiusClass(dna: BrandCardDNA): string {
  if (dna.corners === "square") return "rounded-none";
  if (dna.corners === "rounded") return "rounded-full";
  return "rounded-sm";
}

function dnaTextPlacement(
  dna: BrandCardDNA,
  existing: BrandOverrides["textPlacement"] | undefined,
): BrandOverrides["textPlacement"] | undefined {
  if (dna.alignment === "centre") return "center";
  if (dna.alignment === "mixed") return existing ?? "caption-strip";
  return existing;
}

export function phase1BrandCardTokensFromThemeCache(raw: unknown): Phase1BrandCardTokens | undefined {
  if (!isRecord(raw)) return undefined;
  const tokens = raw.phase1BrandCardTokens;
  return isRecord(tokens) ? tokens as Phase1BrandCardTokens : undefined;
}

function fontId(raw: unknown): string {
  const font = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (font.includes("playfair")) return "font_playfair";
  if (font.includes("bebas")) return "font_bebas";
  if (font.includes("oswald")) return "font_oswald";
  if (font.includes("poppins")) return "font_poppins";
  if (font.includes("nunito")) return "font_nunito";
  if (font.includes("cormorant")) return "font_cormorant";
  if (font.includes("montserrat")) return "font_montserrat";
  if (font.includes("inter")) return "font_inter";
  return "font_dm_sans";
}

function headingCategory(profile: Partial<BrandVisualProfile>): BrandCard["typography"]["headingCategory"] {
  const font = String(profile.fontFamily ?? "").toLowerCase();
  const heading = String(profile.headingStyle ?? "").toLowerCase();
  if (font.includes("playfair") || font.includes("bodoni") || font.includes("serif")) return "high-contrast-serif";
  if (font.includes("cormorant") || font.includes("lora") || font.includes("garamond")) return "humanist-serif";
  if (font.includes("nunito")) return "rounded-sans";
  if (heading.includes("condensed") || font.includes("bebas") || font.includes("oswald") || font.includes("anton")) return "grotesque-sans";
  return "geometric-sans";
}

function headingCase(profile: Partial<BrandVisualProfile>): BrandCard["typography"]["headingCase"] {
  if (profile.textCase === "uppercase") return "upper";
  if (profile.textCase === "sentence") return "sentence";
  return "title";
}

function referenceTypographyProfile(profile: Partial<BrandVisualProfile>, referenceLedProfile: boolean): Partial<BrandVisualProfile> {
  if (!referenceLedProfile) return profile;
  const visualWorldId = String(profile.visualWorldId ?? "");
  const presetLedTypography = visualWorldId === "bold_editorial" || visualWorldId === "y2k_webcore" || visualWorldId === "editorial_luxury";
  if (!presetLedTypography) return profile;

  // Visual worlds are still useful layout/vibe signals, but they must not stamp
  // legacy preset typography onto the brand card after Phase 1 font extraction.
  return {
    ...profile,
    textCase: "sentence",
    headingWeight: profile.headingWeight === "black" || profile.headingWeight === "bold" ? "medium" : profile.headingWeight,
    headingScale: profile.headingScale === "oversized" ? "large" : profile.headingScale,
  };
}

function density(profile: Partial<BrandVisualProfile>): BrandCard["shape"]["density"] {
  if (profile.density === "compact") return "dense";
  if (profile.density === "airy") return "airy";
  return "balanced";
}

function corners(profile: Partial<BrandVisualProfile>): BrandCard["shape"]["corners"] {
  const raw = `${profile.radiusCard ?? ""} ${profile.ctaRadiusClass ?? ""} ${profile.imageFrameStyle ?? ""}`.toLowerCase();
  if (raw.includes("sharp") || raw.includes("editorial-crop") || raw.includes("none")) return "sharp";
  if (raw.includes("full") || raw.includes("pill")) return "pill";
  return "soft";
}

function photoTemperature(profile: Partial<BrandVisualProfile>): BrandCard["photo"]["temperature"] {
  const world = String(profile.visualWorldId ?? "");
  if (world.includes("soft_luxury")) return "warm";
  if (world.includes("y2k") || world.includes("clinical")) return "cool";
  return "neutral";
}

function photoBrightness(profile: Partial<BrandVisualProfile>): BrandCard["photo"]["brightness"] {
  const brightness = typeof profile.imageBrightness === "number" ? profile.imageBrightness : 1;
  if (brightness > 1.05) return "bright";
  if (brightness < 0.92) return "moody";
  return "natural";
}

function photoContrast(profile: Partial<BrandVisualProfile>): BrandCard["photo"]["contrast"] {
  const contrast = typeof profile.imageContrast === "number" ? profile.imageContrast : 1;
  if (contrast >= 1.08) return "high";
  if (contrast <= 0.94) return "low";
  return "medium";
}

function moodTags(profile: Partial<BrandVisualProfile>): string[] {
  const values = [
    profile.visualWorldId,
    profile.layoutMood,
    profile.headingStyle,
    ...(Array.isArray(profile.visualWorldTraits) ? profile.visualWorldTraits : []),
  ];
  return Array.from(
    new Set(
      values
        .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
        .map((value) => value.trim().toLowerCase().replace(/\s+/g, "_")),
    ),
  ).slice(0, 8);
}

function visualWorldForBrandCard(card: BrandCard): BrandOverrides["visualWorldId"] {
  const metadataVisualWorld = oneOf(card.metadata.visualWorldId, VISUAL_WORLD_IDS);
  if (metadataVisualWorld) return metadataVisualWorld;

  const tags = card.moodTags.map((tag) => tag.toLowerCase()).join(" ");
  if (tags.includes("y2k") || tags.includes("webcore") || tags.includes("playful") || tags.includes("fun")) return "y2k_webcore";
  if (tags.includes("editorial_luxury")) return "editorial_luxury";
  if (tags.includes("soft") || tags.includes("luxe") || tags.includes("luxury")) return "soft_luxury";
  if (tags.includes("editorial") || tags.includes("bold")) return "bold_editorial";
  if (tags.includes("clinical") || tags.includes("minimal")) return "clinical_minimal";
  return "clean_premium";
}

function layoutMoodForVisualWorld(visualWorldId: BrandOverrides["visualWorldId"]): BrandOverrides["layoutMood"] {
  if (visualWorldId === "y2k_webcore") return "playful";
  if (visualWorldId === "editorial_luxury") return "editorial";
  if (visualWorldId === "clinical_minimal") return "clinical";
  if (visualWorldId === "bold_editorial") return "bold";
  if (visualWorldId === "soft_luxury") return "premium";
  return "minimal";
}

export function parseBrandCard(raw: unknown): BrandCard | null {
  if (!isRecord(raw)) return null;
  const palette = isRecord(raw.palette) ? raw.palette : null;
  const typography = isRecord(raw.typography) ? raw.typography : null;
  const shape = isRecord(raw.shape) ? raw.shape : null;
  const photo = isRecord(raw.photo) ? raw.photo : null;
  const metadata = isRecord(raw.metadata) ? raw.metadata : {};
  const timestamps = isRecord(raw.timestamps) ? raw.timestamps : {};
  if (!palette || !typography || !shape || !photo) return null;

  const headingCategory = oneOf(typography.headingCategory, [
    "high-contrast-serif",
    "humanist-serif",
    "geometric-sans",
    "grotesque-sans",
    "rounded-sans",
    "script",
  ] as const);
  const labelCategory = oneOf(typography.labelCategory, ["tracked-caps", "small-caps", "sentence-sans"] as const);
  const headingCase = oneOf(typography.headingCase, ["title", "sentence", "upper"] as const);
  const emphasis = oneOf(typography.emphasis, ["italic", "weight", "none"] as const);
  const corners = oneOf(shape.corners, ["sharp", "soft", "pill"] as const);
  const cardDensity = oneOf(shape.density, ["airy", "balanced", "dense"] as const);
  const temperature = oneOf(photo.temperature, ["warm", "neutral", "cool"] as const);
  const brightness = oneOf(photo.brightness, ["bright", "natural", "moody"] as const);
  const contrast = oneOf(photo.contrast, ["low", "medium", "high"] as const);
  const headingFontId = typeof typography.headingFontId === "string" ? typography.headingFontId.trim() : "";
  const labelFontId = typeof typography.labelFontId === "string" ? typography.labelFontId.trim() : "";
  const avoid = stringArray(raw.avoid, 12).length
    ? stringArray(raw.avoid, 12)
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
    !cardDensity ||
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
  const parsedShape = { corners, density: cardDensity };
  const moodTagList = stringArray(raw.moodTags, 8);
  const fallbackDna = deriveBrandCardDnaFromParts({
    metadata,
    moodTags: moodTagList,
    avoid,
    shape: parsedShape,
    typography: parsedTypography,
  });

  return {
    schemaVersion: typeof raw.schemaVersion === "number" ? raw.schemaVersion : 1,
    workspaceId: typeof raw.workspaceId === "string" ? raw.workspaceId : "",
    palette: {
      background: palette.background.trim().toUpperCase(),
      surface: palette.surface.trim().toUpperCase(),
      ink: palette.ink.trim().toUpperCase(),
      accent: palette.accent.trim().toUpperCase(),
      neutrals: stringArray(palette.neutrals, 3).filter(isHex).map((value) => value.toUpperCase()),
    },
    typography: {
      headingCategory,
      headingFontId,
      labelCategory,
      labelFontId,
      headingCase,
      emphasis,
    },
    shape: parsedShape,
    photo: { temperature, brightness, contrast },
    logoUrl: typeof raw.logoUrl === "string" ? raw.logoUrl : null,
    brandName:
      typeof raw.brandName === "string" && raw.brandName.trim()
        ? raw.brandName.trim()
        : typeof metadata.brandName === "string" && metadata.brandName.trim()
          ? metadata.brandName.trim()
          : "Your brand",
    preferredLayoutStyle:
      typeof raw.preferredLayoutStyle === "string" && raw.preferredLayoutStyle.trim()
        ? raw.preferredLayoutStyle.trim()
        : typeof metadata.preferredLayoutStyle === "string" && metadata.preferredLayoutStyle.trim()
          ? metadata.preferredLayoutStyle.trim()
          : typeof metadata.layoutFamily === "string" && metadata.layoutFamily.trim()
            ? metadata.layoutFamily.trim()
            : "editorial-minimal",
    dna: parseBrandCardDna(raw.dna, fallbackDna),
    avoid,
    timestamps: {
      createdAt:
        typeof timestamps.createdAt === "string" && timestamps.createdAt.trim()
          ? timestamps.createdAt
          : typeof metadata.generatedAt === "string" && metadata.generatedAt.trim()
            ? metadata.generatedAt
            : "",
      updatedAt:
        typeof timestamps.updatedAt === "string" && timestamps.updatedAt.trim()
          ? timestamps.updatedAt
          : typeof metadata.updatedAt === "string" && metadata.updatedAt.trim()
            ? metadata.updatedAt
            : typeof metadata.generatedAt === "string" && metadata.generatedAt.trim()
              ? metadata.generatedAt
              : "",
      confirmedAt:
        typeof timestamps.confirmedAt === "string" && timestamps.confirmedAt.trim()
          ? timestamps.confirmedAt
          : typeof metadata.confirmedAt === "string" && metadata.confirmedAt.trim()
            ? metadata.confirmedAt
            : null,
    },
    moodTags: moodTagList,
    confidence: isRecord(raw.confidence) ? raw.confidence as Record<string, number> : {},
    metadata,
  };
}

export function brandCardToBrandOverrides(card: BrandCard, options?: { harmonizeImagesEnabled?: boolean }): BrandOverrides {
  const fontFamily = FONT_FAMILIES[card.typography.headingFontId] ?? FONT_FAMILIES[card.typography.labelFontId] ?? "DM Sans";
  const headingStyle: BrandOverrides["headingStyle"] =
    card.typography.headingCategory === "high-contrast-serif" || card.typography.headingCategory === "humanist-serif"
      ? "serif-elegant"
      : card.typography.headingCategory === "grotesque-sans"
        ? "heavy-condensed"
        : card.typography.headingCase === "upper"
          ? "bold-uppercase"
          : "modern-medium";
  const headingWeight: BrandOverrides["headingWeight"] =
    card.typography.emphasis === "weight" ? "bold" : "medium";
  const tokenWorld = oneOf(tokenString(card, "visualWorldId"), VISUAL_WORLD_IDS);
  const visualWorldId = tokenWorld ?? visualWorldForBrandCard(card);
  const mutedColor = tokenHex(card, "mutedTextColor") ?? card.palette.neutrals[0] ?? card.palette.ink;
  const borderColor = tokenHex(card, "borderColor") ?? card.palette.neutrals[1] ?? card.palette.surface;
  const secondaryColor = tokenHex(card, "secondaryAccentColor") ?? card.palette.neutrals[2] ?? card.palette.surface;
  const headingScaleToken = oneOf(tokenString(card, "headingScale"), ["small", "medium", "large", "oversized"] as const);
  const headingWeightToken = oneOf(tokenString(card, "headingWeight"), ["light", "regular", "medium", "bold", "black"] as const);
  const letterSpacingToken = oneOf(tokenString(card, "letterSpacing"), ["tight", "normal", "wide"] as const);
  const layoutMoodToken = oneOf(tokenString(card, "layoutMood"), ["editorial", "minimal", "premium", "bold", "playful", "clinical"] as const);
  const textPlacementToken = oneOf(tokenString(card, "textPlacement"), ["top-left", "bottom-left", "center", "split-panel", "caption-strip"] as const);
  const overlayToken = oneOf(tokenString(card, "overlayStrength"), ["none", "soft", "medium", "strong"] as const);
  const borderWeightToken = oneOf(tokenString(card, "borderWeight"), ["none", "hairline", "standard", "bold"] as const);
  const brandMarkPositionToken = oneOf(tokenString(card, "brandMarkPosition"), ["none", "top-right", "bottom-left", "bottom-right"] as const);
  const photoDominanceToken = oneOf(tokenString(card, "photoDominance"), ["high", "balanced", "low"] as const);
  const dna = card.dna ?? deriveBrandCardDnaFromParts({
    metadata: card.metadata,
    moodTags: card.moodTags,
    avoid: card.avoid,
    shape: card.shape,
    typography: card.typography,
  });
  const fallbackTextPlacement = card.shape.density === "airy" ? "caption-strip" : "bottom-left";

  return {
    primaryColor: tokenHex(card, "primaryAccentColor") ?? card.palette.accent,
    secondaryColor,
    backgroundColor: tokenHex(card, "backgroundColor") ?? card.palette.background,
    surfaceColor: tokenHex(card, "surfaceColor") ?? card.palette.surface,
    textColor: tokenHex(card, "textColor") ?? card.palette.ink,
    mutedTextColor: mutedColor,
    borderColor,
    accentColor: tokenHex(card, "primaryAccentColor") ?? card.palette.accent,
    fontFamily,
    headingStyle,
    headingWeight: headingWeightToken ?? headingWeight,
    headingScale: headingScaleToken ?? (card.shape.density === "airy" ? "large" : "medium"),
    letterSpacing: letterSpacingToken ?? (card.typography.labelCategory === "tracked-caps" ? "wide" : "normal"),
    textAlign: dna.alignment === "centre" ? "center" : "left",
    textCase: dnaTextCase(dna),
    labelCategory: card.typography.labelCategory,
    density: dnaDensity(dna),
    radiusCard: dnaRadiusCard(dna),
    ctaRadiusClass: dnaCtaRadiusClass(dna),
    imageFrameStyle: dnaImageFrameStyle(dna),
    imageCropStyle: dnaImageCropStyle(dna),
    imageBrightness: card.photo.brightness === "bright" ? 1.08 : card.photo.brightness === "moody" ? 0.88 : 1,
    imageContrast: card.photo.contrast === "high" ? 1.12 : card.photo.contrast === "low" ? 0.92 : 1,
    imageSaturation: card.photo.temperature === "warm" ? 1.05 : card.photo.temperature === "cool" ? 0.95 : 1,
    layoutMood: layoutMoodToken ?? layoutMoodForVisualWorld(visualWorldId),
    textPlacement: dnaTextPlacement(dna, textPlacementToken) ?? fallbackTextPlacement,
    overlayStrength: overlayToken,
    borderWeight: borderWeightToken,
    brandMarkPosition: brandMarkPositionToken,
    logoTreatment: dnaLogoTreatment(dna),
    photoDominance: photoDominanceToken,
    ctaStyle: dnaCtaStyle(dna),
    visualWorldId,
    visualWorldConfidence: typeof card.confidence.overall === "number" ? card.confidence.overall : undefined,
    visualWorldNotes: typeof card.metadata.visualWorldNotes === "string" ? card.metadata.visualWorldNotes : undefined,
    visualWorldTraits: tokenArray(card, "visualWorldTraits") ?? card.moodTags,
    selectedReferenceDirection: tokenString(card, "selectedReferenceDirection"),
    typographyCategory: card.typography.headingCategory,
    bodyTextTreatment: tokenString(card, "bodyTextTreatment"),
    layoutFamily: card.preferredLayoutStyle,
    contentDensity: tokenString(card, "contentDensity") ?? tokenString(card, "density") ?? card.shape.density,
    imageTreatment: tokenString(card, "imageTreatment"),
    contrastLevel: tokenString(card, "contrastLevel") ?? card.photo.contrast,
    secondaryAccentColor: secondaryColor,
    motifCompositionRules: tokenArray(card, "motifCompositionRules"),
    harmonizeImagesEnabled: options?.harmonizeImagesEnabled,
  };
}

export function buildBrandCardFromVisualProfile(params: {
  workspaceId: string;
  profile: Record<string, unknown>;
  brandName: string;
  logoUrl?: string | null;
  primaryColor: string;
  secondaryColor?: string;
  fontFamily?: string;
  referenceCount: number;
  workPhotoCount?: number;
  logoAssetCount?: number;
  styleReferenceUrls?: string[];
  styleReferenceKeys?: string[];
  confirmedAt?: string | null;
  preferredLayoutStyle?: string | null;
  avoid?: string[];
  now?: string;
  phase1BrandCardTokens?: Phase1BrandCardTokens | null;
}): BrandCard {
  const profile = params.profile as Partial<BrandVisualProfile>;
  const resolvedFont = profile.fontFamily || params.fontFamily || "DM Sans";
  const now = params.now ?? new Date().toISOString();
  const profileLayout = typeof profile.baseThemeId === "string" && profile.baseThemeId.trim()
    ? profile.baseThemeId.trim()
    : typeof (profile as { layoutFamily?: unknown }).layoutFamily === "string" && (profile as { layoutFamily?: string }).layoutFamily?.trim()
      ? (profile as { layoutFamily: string }).layoutFamily.trim()
      : "";
  const referenceLedProfile =
    params.referenceCount > 0 &&
    (
      profile.source === "style_reference" ||
      profile.referenceInfluence === "high" ||
      (typeof profile.visualWorldConfidence === "number" && profile.visualWorldConfidence >= 80)
    );
  const preferredLayoutStyle =
    referenceLedProfile && profileLayout
      ? profileLayout
      : params.preferredLayoutStyle ||
        profileLayout ||
        "editorial-minimal";
  const avoid = params.avoid?.length
    ? params.avoid
    : Array.isArray(profile.doNotUse)
      ? profile.doNotUse.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      : [];
  const confidence = typeof profile.confidence === "number"
    ? Math.round(profile.confidence)
    : typeof profile.visualWorldConfidence === "number"
      ? Math.round(profile.visualWorldConfidence)
      : params.referenceCount > 0 ? 65 : 45;
  const referenceAccent = normalizeHex(profile.accentColor, "");
  const primaryAccent = referenceLedProfile && referenceAccent
    ? referenceAccent
    : normalizeHex(params.primaryColor, "#D7B8A5");
  const explicitSecondaryAccent = normalizeHex(profile.secondaryAccentColor ?? params.secondaryColor, "");
  const secondaryAccent = explicitSecondaryAccent || "#F5C88A";
  const phase1 = params.phase1BrandCardTokens ?? null;
  const phase1Palette = phase1?.palette;
  const phase1Typography = phase1?.typography;
  const paletteBackground = normalizeHex(phase1Palette?.background, normalizeHex(profile.backgroundColor, "#F7F1EA"));
  const paletteSurface = normalizeHex(phase1Palette?.surface, normalizeHex(profile.surfaceColor, "#FFFDFC"));
  const paletteInk = normalizeHex(phase1Palette?.ink, normalizeHex(profile.textColor, "#2A2320"));
  const paletteAccent = normalizeHex(phase1Palette?.accent, primaryAccent);
  const phase1Neutrals = Array.isArray(phase1Palette?.neutrals)
    ? phase1Palette.neutrals.filter((value): value is string => isHex(value)).map((value) => value.trim().toUpperCase())
    : [];
  const paletteNeutrals = [
    phase1Neutrals[0] ?? normalizeHex(profile.mutedTextColor, "#7A6D65"),
    phase1Neutrals[1] ?? normalizeHex(profile.borderColor, "#E8DCD3"),
    phase1Neutrals[2] ?? secondaryAccent,
  ];
  const headingFontId = fontIdOrUndefined(phase1Typography?.headingFontId) ?? fontId(resolvedFont);
  const labelFontId = fontIdOrUndefined(phase1Typography?.labelFontId) ?? fontId(resolvedFont);
  const typographyProfile = referenceTypographyProfile(profile, referenceLedProfile);
  const compositionRules = Array.isArray(profile.brandArtDirection?.compositionRules)
    ? profile.brandArtDirection.compositionRules
    : profile.motifCompositionRules;
  const motifRules = Array.isArray(profile.brandArtDirection?.motifs)
    ? profile.brandArtDirection.motifs
    : profile.visualWorldTraits;

  const cardWithoutDna: Omit<BrandCard, "dna"> = {
    schemaVersion: 1,
    workspaceId: params.workspaceId,
    brandName: params.brandName,
    palette: {
      background: paletteBackground,
      surface: paletteSurface,
      ink: paletteInk,
      accent: paletteAccent,
      neutrals: paletteNeutrals,
    },
    typography: {
      headingCategory: headingCategory(typographyProfile),
      headingFontId,
      labelCategory: typographyProfile.letterSpacing === "wide" || typographyProfile.textCase === "uppercase" ? "tracked-caps" : "sentence-sans",
      labelFontId,
      headingCase: headingCase(typographyProfile),
      emphasis: String(typographyProfile.headingStyle ?? "").includes("italic") ? "italic" : typographyProfile.headingWeight === "bold" || typographyProfile.headingWeight === "black" ? "weight" : "none",
    },
    shape: {
      corners: corners(profile),
      density: density(profile),
    },
    photo: {
      temperature: photoTemperature(profile),
      brightness: photoBrightness(profile),
      contrast: photoContrast(profile),
    },
    logoUrl: params.logoUrl ?? null,
    preferredLayoutStyle,
    avoid,
    timestamps: {
      createdAt: String(profile.generatedAt ?? now),
      updatedAt: now,
      confirmedAt: params.confirmedAt ?? null,
    },
    moodTags: moodTags(profile),
    confidence: {
      overall: confidence,
      palette: confidence,
      typography: typeof profile.fontConfidence === "number" ? Math.round(profile.fontConfidence) : confidence,
      photo: typeof profile.visualWorldConfidence === "number" ? Math.round(profile.visualWorldConfidence) : confidence,
    },
    metadata: {
      brandName: params.brandName,
      source: params.referenceCount > 0 ? "style_reference" : "brand_defaults",
      confirmed: Boolean(params.confirmedAt),
      confirmedAt: params.confirmedAt ?? null,
      generatedAt: profile.generatedAt ?? now,
      updatedAt: now,
      preferredLayoutStyle,
      tokenPrecedence: [
        "explicitly user-locked token",
        "approved reference-derived token",
        "existing brand token",
        "Toggled fallback",
      ],
      visualWorldId: profile.visualWorldId ?? null,
      visualWorldNotes: profile.visualWorldNotes ?? profile.styleNotes ?? null,
      visualTokens: {
        backgroundColor: paletteBackground,
        surfaceColor: paletteSurface,
        textColor: paletteInk,
        primaryAccentColor: paletteAccent,
        secondaryAccentColor: explicitSecondaryAccent || null,
        typographyCategory: headingCategory(typographyProfile),
        headingFontId,
        labelFontId,
        bodyFontId: fontIdOrUndefined(phase1Typography?.bodyFontId) ?? null,
        headingStyle: typographyProfile.headingStyle ?? null,
        headingWeight: typographyProfile.headingWeight ?? null,
        headingScale: typographyProfile.headingScale ?? null,
        letterSpacing: typographyProfile.letterSpacing ?? null,
        bodyTextTreatment: profile.bodyTextTreatment ?? "refined supporting copy",
        layoutFamily: preferredLayoutStyle,
        layoutMood: profile.layoutMood ?? null,
        textPlacement: profile.textPlacement ?? null,
        contentDensity: profile.density ?? null,
        density: profile.density ?? null,
        imageCropStyle: profile.imageCropStyle ?? null,
        imageTreatment: [
          profile.imageBrightness ? `brightness:${profile.imageBrightness}` : "",
          profile.imageContrast ? `contrast:${profile.imageContrast}` : "",
          profile.imageSaturation ? `saturation:${profile.imageSaturation}` : "",
        ].filter(Boolean).join(" / ") || null,
        imageFrameStyle: profile.imageFrameStyle ?? null,
        contrastLevel: profile.contrastLevel ?? photoContrast(profile),
        logoTreatment: profile.logoTreatment ?? null,
        motifCompositionRules: stringArray(compositionRules, 8),
        visualWorldId: profile.visualWorldId ?? null,
        visualWorldTraits: stringArray(profile.visualWorldTraits, 8),
        selectedReferenceDirection: profile.selectedReferenceDirection ?? null,
        photoDominance: profile.photoDominance ?? null,
        overlayStrength: profile.overlayStrength ?? null,
        borderWeight: profile.borderWeight ?? null,
        brandMarkPosition: profile.brandMarkPosition ?? null,
        ctaStyle: profile.ctaStyle ?? null,
      },
      phase1BrandCardTokens: phase1 ?? null,
      brandArtDirection: profile.brandArtDirection ?? null,
      motifCompositionRules: stringArray(compositionRules, 8),
      graphicMotifs: stringArray(motifRules, 8),
      sourceInputs: {
        workPhotoCount: Math.max(0, Math.round(params.workPhotoCount ?? 0)),
        styleReferenceCount: Math.max(0, Math.round(params.referenceCount)),
        styleReferenceUrls: stringArray(params.styleReferenceUrls, 8),
        styleReferenceKeys: stringArray(params.styleReferenceKeys, 8).length
          ? stringArray(params.styleReferenceKeys, 8)
          : canonicalBrandAssetKeys(params.styleReferenceUrls).slice(0, 8),
        logoAssetCount: Math.max(0, Math.round(params.logoAssetCount ?? (params.logoUrl ? 1 : 0))),
      },
      sourceRoles: {
        workPhotos: "hero_content",
        styleReferences: "visual_direction_only",
        logoAssets: "brand_elements_only",
      },
      avoid,
    },
  };
  return {
    ...cardWithoutDna,
    dna: deriveBrandCardDnaFromParts({
      metadata: cardWithoutDna.metadata,
      moodTags: cardWithoutDna.moodTags,
      avoid: cardWithoutDna.avoid,
      shape: cardWithoutDna.shape,
      typography: cardWithoutDna.typography,
    }),
  };
}
