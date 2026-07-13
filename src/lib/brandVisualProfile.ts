import { sanitizeTailwindOverrides } from "@/lib/sanitizeTailwindOverrides";
import type { BrandOverrides, BrandStyleCacheEntry, BrandStyleProfileCacheV2, HeadingStyle } from "@/types/brandTheme";
import type {
  BrandBorderWeight,
  BrandCtaStyle,
  BrandHeadingScale,
  BrandHeadingWeight,
  BrandImageCropStyle,
  BrandImageFrameStyle,
  BrandLayoutMood,
  BrandLetterSpacing,
  BrandMarkPosition,
  BrandOverlayStrength,
  BrandTextPlacement,
  BrandVisualWorldId,
} from "@/types/theme";

export type BrandLookNudge = "softer" | "bolder" | "cleaner" | "more_premium";

export type ProfileToBrandOverridesOptions = {
  fallbackFont?: string;
  harmonizeImagesEnabled?: boolean;
};

export type BrandVisualProfile = {
  baseThemeId: "studio-minimal" | "downtown-muse" | "night-luxe" | "editorial-luxury";
  layoutFamily?: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  accentColor: string;
  borderColor: string;
  fontFamily?: string;
  fontSource?: "brand_settings" | "reference_inferred" | "ai_suggested" | "fallback";
  fontConfidence?: number;
  headingStyle?: HeadingStyle;
  headingScale?: BrandHeadingScale;
  headingWeight?: BrandHeadingWeight;
  letterSpacing?: BrandLetterSpacing;
  layoutMood?: BrandLayoutMood;
  textPlacement?: BrandTextPlacement;
  imageFrameStyle?: BrandImageFrameStyle;
  imageCropStyle?: BrandImageCropStyle;
  overlayStrength?: BrandOverlayStrength;
  photoDominance?: "high" | "balanced" | "low";
  logoTreatment?: "hidden" | "subtle" | "visible";
  textCase?: "sentence" | "uppercase" | "lowercase";
  density?: "airy" | "balanced" | "compact";
  borderWeight?: BrandBorderWeight;
  brandMarkPosition?: BrandMarkPosition;
  ctaStyle?: BrandCtaStyle;
  referenceInfluence?: "low" | "medium" | "high";
  source?: "website" | "style_reference" | "manual" | "fallback";
  radiusCard?: string;
  innerSpacing?: number;
  ctaRadiusClass?: string;
  textAlign?: "left" | "center";
  heroOverlay?: string;
  promoVariant?: "stacked" | "fullbleed";
  imageBrightness?: number;
  imageContrast?: number;
  imageSaturation?: number;
  referenceSummary?: string;
  referenceConflict?: "none" | "minor" | "major";
  referenceDirections?: string[];
  contributingReferenceUrls?: string[];
  bodyTextTreatment?: string;
  contrastLevel?: "low" | "medium" | "high";
  motifCompositionRules?: string[];
  secondaryAccentColor?: string;
  visualWorldId?: BrandVisualWorldId;
  visualWorldConfidence?: number;
  visualWorldNotes?: string;
  visualWorldTraits?: string[];
  selectedReferenceDirection?: string;
  brandArtDirection?: {
    visualWorldId?: BrandVisualWorldId;
    worldLabel?: string;
    paletteRoles?: Record<string, string>;
    typographyRoles?: Record<string, string | number>;
    compositionRules?: string[];
    motifs?: string[];
    imageRules?: string[];
    textRules?: Record<string, string | number>;
    referenceConflict?: "none" | "minor" | "major";
    referenceDirections?: string[];
    confidence?: number;
  };
  styleNotes?: string;
  doNotUse?: string[];
  confidence?: number;
  generatedAt?: string;
};

export type BrandStyleChoice = {
  id: string;
  label: string;
  source: "brand_defaults" | "style_reference";
  referenceUrl: string | null;
  isActive: boolean;
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const SHORT_HEX = /^#[0-9a-fA-F]{3}$/;
export const NORMAL_BRAND_STYLE_ID = "normal";

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function oneOf<T extends readonly string[]>(value: unknown, allowed: T): T[number] | undefined {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? value as T[number] : undefined;
}

function isHex(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}

function normalizeHex(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (HEX.test(trimmed)) return trimmed;
  if (!SHORT_HEX.test(trimmed)) return undefined;
  const [, r, g, b] = trimmed;
  return `#${r}${r}${g}${g}${b}${b}`;
}

function hasDefinedValue(overrides: BrandOverrides): boolean {
  return Object.values(overrides).some((value) => value !== undefined);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function isBrandStyleCacheEntry(value: unknown): value is BrandStyleCacheEntry {
  if (!isRecord(value)) return false;
  const source = value.source;
  return (
    typeof value.id === "string" &&
    value.id.trim().length > 0 &&
    typeof value.label === "string" &&
    value.label.trim().length > 0 &&
    (source === "brand_defaults" || source === "style_reference") &&
      (value.referenceUrl === null || typeof value.referenceUrl === "string") &&
      (
        value.contributingReferenceUrls === undefined ||
        (Array.isArray(value.contributingReferenceUrls) && value.contributingReferenceUrls.every((url) => typeof url === "string"))
      ) &&
      isRecord(value.profile)
  );
}

export function isBrandStyleProfileCacheV2(raw: unknown): raw is BrandStyleProfileCacheV2 {
  if (!isRecord(raw) || raw.schemaVersion !== 2 || !Array.isArray(raw.styles)) return false;
  return raw.styles.some(isBrandStyleCacheEntry);
}

export function getBrandStyleCacheEntries(raw: unknown): BrandStyleCacheEntry[] {
  if (!isBrandStyleProfileCacheV2(raw)) return [];
  return raw.styles.filter(isBrandStyleCacheEntry).slice(0, 8);
}

export function getActiveBrandStyleId(raw: unknown): string | undefined {
  if (!isBrandStyleProfileCacheV2(raw)) return undefined;
  return typeof raw.activeStyleId === "string" && raw.activeStyleId.trim()
    ? raw.activeStyleId.trim()
    : undefined;
}

export function resolveActiveBrandStyleProfile(raw: unknown): unknown {
  const styles = getBrandStyleCacheEntries(raw);
  if (styles.length === 0) return raw;
  const activeStyleId = getActiveBrandStyleId(raw);
  const activeStyle =
    styles.find((style) => style.id === activeStyleId) ??
    styles.find((style) => style.id === NORMAL_BRAND_STYLE_ID) ??
    styles[0];
  return activeStyle?.profile ?? null;
}

export function listBrandStyleChoices(raw: unknown): BrandStyleChoice[] {
  const activeStyleId = getActiveBrandStyleId(raw);
  return getBrandStyleCacheEntries(raw).map((style) => ({
    id: style.id,
    label: style.label,
    source: style.source,
    referenceUrl: style.referenceUrl,
    isActive: style.id === activeStyleId,
  }));
}

export function setActiveBrandStyleInCache(raw: unknown, activeStyleId: string): unknown {
  if (!isBrandStyleProfileCacheV2(raw)) return raw;
  const styles = getBrandStyleCacheEntries(raw);
  if (!styles.some((style) => style.id === activeStyleId)) return raw;
  return {
    ...raw,
    activeStyleId,
    styles,
  };
}

export function updateActiveBrandStyleProfileInCache(raw: unknown, nextProfile: BrandVisualProfile): unknown {
  if (!isBrandStyleProfileCacheV2(raw)) return nextProfile;
  const styles = getBrandStyleCacheEntries(raw);
  const activeStyleId = getActiveBrandStyleId(raw) ?? NORMAL_BRAND_STYLE_ID;
  const target = styles.some((style) => style.id === activeStyleId)
    ? activeStyleId
    : styles.find((style) => style.id === NORMAL_BRAND_STYLE_ID)?.id ?? styles[0]?.id;
  if (!target) return nextProfile;
  return {
    ...raw,
    activeStyleId: target,
    styles: styles.map((style) => style.id === target ? { ...style, profile: nextProfile } : style),
    generatedAt: nextProfile.generatedAt ?? (raw as BrandStyleProfileCacheV2).generatedAt,
  };
}

function luminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrast(a: string, b: string): number {
  const lighter = Math.max(luminance(a), luminance(b));
  const darker = Math.min(luminance(a), luminance(b));
  return (lighter + 0.05) / (darker + 0.05);
}

function bestTextFor(bg: string): string {
  return contrast(bg, "#0A0A0A") >= contrast(bg, "#FFFFFF") ? "#0A0A0A" : "#FFFFFF";
}

export function repairBrandContrast(overrides: BrandOverrides): BrandOverrides {
  const next = { ...overrides };
  const background = isHex(next.backgroundColor) ? next.backgroundColor : undefined;
  const surface = isHex(next.surfaceColor) ? next.surfaceColor : background;

  if (background && (!isHex(next.textColor) || contrast(background, next.textColor) < 4.5)) {
    next.textColor = bestTextFor(background);
  }
  if (background && (!isHex(next.mutedTextColor) || contrast(background, next.mutedTextColor) < 3)) {
    next.mutedTextColor = next.textColor === "#FFFFFF" ? "#D9D9D9" : "#4A4A4A";
  }
  if (surface && next.textColor && contrast(surface, next.textColor) < 4.5) {
    next.textColor = bestTextFor(surface);
  }
  return next;
}

export function profileToBrandOverrides(
  raw: unknown,
  fallbackFontOrOptions?: string | ProfileToBrandOverridesOptions,
): BrandOverrides | null {
  const activeProfile = resolveActiveBrandStyleProfile(raw);
  if (!activeProfile || typeof activeProfile !== "object" || Array.isArray(activeProfile)) return null;
  const c = activeProfile as Record<string, unknown>;
  const options = typeof fallbackFontOrOptions === "string"
    ? { fallbackFont: fallbackFontOrOptions }
    : fallbackFontOrOptions ?? {};
  const accentColor = normalizeHex(c.accentColor);
  const backgroundColor = normalizeHex(c.backgroundColor);
  const textColor = normalizeHex(c.textColor);
  const mutedTextColor = normalizeHex(c.mutedTextColor);
  const surfaceColor = normalizeHex(c.surfaceColor);
  const borderColor = normalizeHex(c.borderColor);
  const primaryColor = normalizeHex(c.primaryColor) ?? accentColor;
  const secondaryColor = normalizeHex(c.secondaryColor);

  const overrides: BrandOverrides = {
    primaryColor,
    secondaryColor,
    fontFamily: asString(c.fontFamily) ?? options.fallbackFont,
    backgroundColor,
    textColor,
    mutedTextColor,
    accentColor,
    surfaceColor,
    borderColor,
    heroOverlay: asString(c.heroOverlay),
    promoVariant: c.promoVariant === "stacked" || c.promoVariant === "fullbleed" ? c.promoVariant : undefined,
    ctaRadiusClass: asString(c.ctaRadiusClass),
    radiusCard: asString(c.radiusCard),
    innerSpacing: asNumber(c.innerSpacing),
    headingStyle: oneOf(c.headingStyle, ["light-editorial", "bold-uppercase", "modern-medium", "serif-elegant", "heavy-condensed"] as const) as HeadingStyle | undefined,
    imageBrightness: asNumber(c.imageBrightness),
    imageContrast: asNumber(c.imageContrast),
    imageSaturation: asNumber(c.imageSaturation),
    textAlign: c.textAlign === "left" || c.textAlign === "center" ? c.textAlign : undefined,
    photoDominance: c.photoDominance === "high" || c.photoDominance === "balanced" || c.photoDominance === "low" ? c.photoDominance : undefined,
    logoTreatment: c.logoTreatment === "hidden" || c.logoTreatment === "subtle" || c.logoTreatment === "visible" ? c.logoTreatment : undefined,
    textCase: c.textCase === "sentence" || c.textCase === "uppercase" || c.textCase === "lowercase" ? c.textCase : undefined,
    density: c.density === "airy" || c.density === "balanced" || c.density === "compact" ? c.density : undefined,
    referenceInfluence: c.referenceInfluence === "low" || c.referenceInfluence === "medium" || c.referenceInfluence === "high" ? c.referenceInfluence : undefined,
    headingScale: oneOf(c.headingScale, ["small", "medium", "large", "oversized"] as const),
    headingWeight: oneOf(c.headingWeight, ["light", "regular", "medium", "bold", "black"] as const),
    letterSpacing: oneOf(c.letterSpacing, ["tight", "normal", "wide"] as const),
    layoutMood: oneOf(c.layoutMood, ["editorial", "minimal", "premium", "bold", "playful", "clinical"] as const),
    textPlacement: oneOf(c.textPlacement, ["top-left", "bottom-left", "center", "split-panel", "caption-strip"] as const),
    imageFrameStyle: oneOf(c.imageFrameStyle, ["none", "thin-border", "soft-card", "editorial-crop", "full-bleed", "drop-shadow", "double-frame", "border"] as const),
    imageCropStyle: oneOf(c.imageCropStyle, ["natural", "detail", "full-bleed", "framed", "square", "circle", "portrait", "original"] as const),
    overlayStrength: oneOf(c.overlayStrength, ["none", "soft", "medium", "strong"] as const),
    borderWeight: oneOf(c.borderWeight, ["none", "hairline", "standard", "bold"] as const),
    brandMarkPosition: oneOf(c.brandMarkPosition, ["none", "top-right", "bottom-left", "bottom-right"] as const),
    ctaStyle: oneOf(c.ctaStyle, ["none", "text-link", "pill", "button", "label"] as const),
    visualWorldId: oneOf(c.visualWorldId, ["y2k_webcore", "soft_luxury", "editorial_luxury", "bold_editorial", "clinical_minimal", "clean_premium"] as const),
    visualWorldConfidence: asNumber(c.visualWorldConfidence),
    visualWorldNotes: asString(c.visualWorldNotes),
    visualWorldTraits: Array.isArray(c.visualWorldTraits)
      ? c.visualWorldTraits.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 8)
      : undefined,
    selectedReferenceDirection: asString(c.selectedReferenceDirection),
    typographyCategory: asString(c.typographyCategory),
    bodyTextTreatment: asString(c.bodyTextTreatment),
    layoutFamily: asString(c.layoutFamily) ?? asString(c.baseThemeId),
    contentDensity: asString(c.contentDensity) ?? asString(c.density),
    imageTreatment: asString(c.imageTreatment),
    contrastLevel: asString(c.contrastLevel),
    secondaryAccentColor: normalizeHex(c.secondaryAccentColor),
    motifCompositionRules: Array.isArray(c.motifCompositionRules)
      ? c.motifCompositionRules.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 8)
      : undefined,
    tailwindOverrides: sanitizeTailwindOverrides(c.tailwindOverrides),
    harmonizeImagesEnabled: typeof options.harmonizeImagesEnabled === "boolean"
      ? options.harmonizeImagesEnabled
      : undefined,
  };

  if (!hasDefinedValue(overrides)) return null;

  return repairBrandContrast(overrides);
}

function stringFromProfile(raw: unknown, key: keyof BrandVisualProfile, fallback: string): string {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fallback;
  const value = (raw as Record<string, unknown>)[key];
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export function buildFallbackBrandProfile(params: {
  primaryColor: string;
  secondaryColor?: string;
  fontFamily?: string;
  referenceCount?: number;
  layoutFamily?: string | null;
}): BrandVisualProfile {
  const accent = isHex(params.primaryColor) ? params.primaryColor : "#D7B8A5";
  const family = params.layoutFamily;
  const familyProfile =
    family === "cool-girl"
      ? {
          baseThemeId: "downtown-muse",
          visualWorldId: "bold_editorial" as const,
          visualWorldNotes: "Bold editorial starter world chosen during no-brand setup.",
          visualWorldTraits: ["bold editorial cards", "high contrast accents", "scroll-stopping crops"],
          layoutMood: "bold" as const,
          headingStyle: "condensed-bold",
          textCase: "uppercase" as const,
          fontFamily: params.fontFamily || "Bebas Neue",
          backgroundColor: "#1E1B24",
          surfaceColor: "#FFF7F4",
          textColor: "#FFFFFF",
          mutedTextColor: "#E7DDE4",
          borderColor: "#F4B6CE",
        }
      : family === "bold-promo"
        ? {
            baseThemeId: "night-luxe",
            visualWorldId: "soft_luxury" as const,
            visualWorldNotes: "Night-luxe starter world chosen during no-brand setup.",
            visualWorldTraits: ["premium evening gloss", "deep contrast cards", "appointment-led promos"],
            layoutMood: "premium" as const,
            headingStyle: "editorial-serif",
            textCase: "title" as const,
            fontFamily: params.fontFamily || "Playfair Display",
            backgroundColor: "#18110F",
            surfaceColor: "#FFF8F2",
            textColor: "#FFF8F2",
            mutedTextColor: "#D8C6B8",
            borderColor: "#8E6A58",
          }
        : {
            baseThemeId: "studio-minimal",
            visualWorldId: "clean_premium" as const,
            visualWorldNotes: "Clean premium starter world based on saved brand details.",
            visualWorldTraits: ["clean service-led cards", "photo-first beauty layout", "soft rounded CTAs"],
            layoutMood: "premium" as const,
            headingStyle: "modern-medium",
            textCase: "sentence" as const,
            fontFamily: params.fontFamily || "DM Sans",
            backgroundColor: "#F7F1EA",
            surfaceColor: "#FFFDFC",
            textColor: "#2A2320",
            mutedTextColor: "#7A6D65",
            borderColor: "#E8DCD3",
          };

  return {
    baseThemeId: familyProfile.baseThemeId,
    backgroundColor: familyProfile.backgroundColor,
    surfaceColor: familyProfile.surfaceColor,
    textColor: familyProfile.textColor,
    mutedTextColor: familyProfile.mutedTextColor,
    accentColor: accent,
    borderColor: familyProfile.borderColor,
    fontFamily: familyProfile.fontFamily,
    fontSource: params.fontFamily ? "brand_settings" : "fallback",
    fontConfidence: params.fontFamily ? 80 : 45,
    photoDominance: "high",
    logoTreatment: "subtle",
    textCase: familyProfile.textCase,
    density: "balanced",
    referenceInfluence: params.referenceCount ? "medium" : "low",
    radiusCard: "24px",
    innerSpacing: 24,
    ctaRadiusClass: "rounded-full",
    headingStyle: familyProfile.headingStyle,
    headingScale: "large",
    headingWeight: "medium",
    letterSpacing: "tight",
    layoutMood: familyProfile.layoutMood,
    textPlacement: "caption-strip",
    imageFrameStyle: "soft-card",
    imageCropStyle: "natural",
    overlayStrength: "none",
    borderWeight: "hairline",
    brandMarkPosition: "top-right",
    ctaStyle: "pill",
    visualWorldId: familyProfile.visualWorldId,
    visualWorldConfidence: params.referenceCount ? 52 : 35,
    visualWorldNotes: familyProfile.visualWorldNotes,
    visualWorldTraits: familyProfile.visualWorldTraits,
    brandArtDirection: {
      visualWorldId: familyProfile.visualWorldId,
      worldLabel:
        familyProfile.visualWorldId === "bold_editorial"
          ? "Bold editorial"
          : familyProfile.baseThemeId === "night-luxe"
            ? "Night luxe"
            : "Clean premium",
      compositionRules: ["photo-first card", "caption strip"],
      motifs: ["soft frame", "simple CTA"],
      imageRules: ["use real work photos when available", "avoid covering important results"],
      textRules: { maxHeadlineChars: 34, maxSubtitleChars: 90, ctaStyle: "pill" },
      confidence: params.referenceCount ? 52 : 35,
    },
    textAlign: "center",
    promoVariant: "stacked",
    imageBrightness: 1,
    imageContrast: 1,
    imageSaturation: 0.96,
    styleNotes: family
      ? "Starter beauty-business look based on no-brand setup choices."
      : "Starter beauty-business look based on saved brand details.",
  };
}

export function applyBrandLookNudge(
  rawProfile: unknown,
  nudge: BrandLookNudge,
  fallback: { primaryColor: string; secondaryColor?: string; fontFamily?: string; referenceCount?: number },
): BrandVisualProfile {
  const base = {
    ...buildFallbackBrandProfile(fallback),
    ...(rawProfile && typeof rawProfile === "object" && !Array.isArray(rawProfile) ? rawProfile as Partial<BrandVisualProfile> : {}),
  };
  const primary = isHex(fallback.primaryColor) ? fallback.primaryColor : stringFromProfile(base, "accentColor", "#D7B8A5");
  const referenceLed = base.referenceInfluence === "high" || base.referenceInfluence === "medium" || Boolean(fallback.referenceCount);
  const keepAccent = referenceLed && isHex(base.accentColor) ? base.accentColor : primary;
  const keepFont = referenceLed && base.fontFamily ? base.fontFamily : undefined;
  const keepWorld = base.visualWorldId;
  const y2kWorld = keepWorld === "y2k_webcore";
  const worldPatch: Partial<BrandVisualProfile> = keepWorld
    ? {
        visualWorldId: keepWorld,
        visualWorldConfidence: Math.max(base.visualWorldConfidence ?? 0, 78),
        visualWorldNotes: base.visualWorldNotes,
        visualWorldTraits: base.visualWorldTraits,
        selectedReferenceDirection: base.selectedReferenceDirection,
        brandArtDirection: base.brandArtDirection,
      }
    : {};

  if (nudge === "more_premium") {
    return {
      ...base,
      ...worldPatch,
      baseThemeId: y2kWorld ? "downtown-muse" : "studio-minimal",
      backgroundColor: y2kWorld ? base.backgroundColor || "#1E2238" : referenceLed ? base.backgroundColor : "#F8F1EA",
      surfaceColor: y2kWorld ? base.surfaceColor || "#ECA2C4" : referenceLed ? base.surfaceColor : "#FFFDFC",
      textColor: y2kWorld ? "#FFFFFF" : referenceLed ? base.textColor : "#241F1C",
      mutedTextColor: y2kWorld ? "#E8E6FF" : referenceLed ? base.mutedTextColor : "#77685F",
      accentColor: referenceLed ? keepAccent : "#C9A896",
      borderColor: y2kWorld ? "#FFFFFF" : referenceLed ? base.borderColor : "#E8DCD3",
      fontFamily: y2kWorld ? keepFont || "Bebas Neue" : keepFont || "Cormorant Garamond",
      fontSource: keepFont ? base.fontSource ?? "reference_inferred" : "reference_inferred",
      fontConfidence: 82,
      photoDominance: "high",
      logoTreatment: "subtle",
      textCase: y2kWorld ? "uppercase" : "sentence",
      density: y2kWorld ? "balanced" : "airy",
      referenceInfluence: fallback.referenceCount ? "high" : base.referenceInfluence ?? "medium",
      radiusCard: y2kWorld ? "24px" : "32px",
      innerSpacing: y2kWorld ? 20 : 28,
      ctaRadiusClass: y2kWorld ? "rounded-none" : "rounded-full",
      headingStyle: y2kWorld ? "heavy-condensed" : "serif-elegant",
      headingScale: y2kWorld ? "oversized" : "large",
      headingWeight: y2kWorld ? "black" : "light",
      letterSpacing: "tight",
      layoutMood: y2kWorld ? "editorial" : "premium",
      textPlacement: y2kWorld ? "bottom-left" : base.textPlacement === "bottom-left" ? "bottom-left" : "caption-strip",
      imageFrameStyle: y2kWorld ? "editorial-crop" : base.imageFrameStyle === "full-bleed" ? "full-bleed" : "soft-card",
      imageCropStyle: y2kWorld ? "detail" : base.imageCropStyle ?? "natural",
      overlayStrength: y2kWorld ? "medium" : base.overlayStrength === "strong" ? "medium" : "soft",
      borderWeight: "hairline",
      brandMarkPosition: "top-right",
      ctaStyle: y2kWorld ? "label" : "label",
      textAlign: "center",
      promoVariant: y2kWorld ? "fullbleed" : "stacked",
      imageBrightness: 1.02,
      imageContrast: y2kWorld ? 1.08 : 0.98,
      imageSaturation: y2kWorld ? 1.02 : 0.88,
      visualWorldNotes: y2kWorld
        ? "Y2K nail-zine look refined with cleaner spacing, subtler branding, and sharper editorial cards."
        : base.visualWorldNotes,
      styleNotes: y2kWorld
        ? "More premium: keeps the Y2K webcore direction but makes the spacing cleaner and branding more restrained."
        : "More premium: airy spacing, softer neutrals, restrained accent, subtle branding.",
      generatedAt: new Date().toISOString(),
    };
  }

  if (nudge === "bolder") {
    return {
      ...base,
      ...worldPatch,
      baseThemeId: "downtown-muse",
      backgroundColor: "#080808",
      surfaceColor: "#121212",
      textColor: "#FFFFFF",
      mutedTextColor: "#C8C8C8",
      accentColor: keepAccent,
      borderColor: "#2A2A2A",
      fontFamily: keepFont || "Bebas Neue",
      fontSource: keepFont ? base.fontSource ?? "reference_inferred" : "reference_inferred",
      fontConfidence: 80,
      photoDominance: "balanced",
      logoTreatment: "visible",
      textCase: "uppercase",
      density: "compact",
      radiusCard: "16px",
      innerSpacing: 16,
      ctaRadiusClass: "rounded-none",
      headingStyle: "bold-uppercase",
      headingScale: "oversized",
      headingWeight: "black",
      letterSpacing: "tight",
      layoutMood: "bold",
      textPlacement: "bottom-left",
      imageFrameStyle: "full-bleed",
      imageCropStyle: "detail",
      overlayStrength: "medium",
      borderWeight: "bold",
      brandMarkPosition: "bottom-right",
      ctaStyle: "button",
      textAlign: "left",
      promoVariant: "fullbleed",
      imageBrightness: 0.96,
      imageContrast: 1.12,
      imageSaturation: 1.08,
      visualWorldNotes: y2kWorld
        ? "Louder Y2K nail-zine look with stronger contrast, heavier compressed type, and sticker-led energy."
        : base.visualWorldNotes,
      styleNotes: y2kWorld ? "Bolder: louder Y2K contrast, heavier compressed type, punchier sticker energy." : "Bolder: stronger contrast, heavier type, tighter spacing.",
      generatedAt: new Date().toISOString(),
    };
  }

  if (nudge === "cleaner") {
    return {
      ...base,
      ...worldPatch,
      baseThemeId: y2kWorld ? "downtown-muse" : "studio-minimal",
      backgroundColor: y2kWorld ? base.backgroundColor || "#202846" : "#F8FAF9",
      surfaceColor: y2kWorld ? base.surfaceColor || "#EA95BE" : "#FFFFFF",
      textColor: y2kWorld ? "#FFFFFF" : "#12201B",
      mutedTextColor: y2kWorld ? "#E7ECFF" : "#586B63",
      accentColor: y2kWorld ? base.accentColor || "#E8FF7A" : isHex(fallback.secondaryColor) ? fallback.secondaryColor : primary,
      borderColor: y2kWorld ? "#FFFFFF" : "#DDE8E3",
      fontFamily: y2kWorld ? keepFont || "Bebas Neue" : keepFont || "DM Sans",
      fontSource: keepFont ? base.fontSource ?? "reference_inferred" : "reference_inferred",
      fontConfidence: 84,
      photoDominance: y2kWorld ? "high" : "low",
      logoTreatment: "subtle",
      textCase: y2kWorld ? "uppercase" : "sentence",
      density: "balanced",
      radiusCard: y2kWorld ? "24px" : "16px",
      innerSpacing: 20,
      ctaRadiusClass: y2kWorld ? "rounded-none" : "rounded-sm",
      headingStyle: y2kWorld ? "heavy-condensed" : "modern-medium",
      headingScale: y2kWorld ? "large" : "medium",
      headingWeight: y2kWorld ? "black" : "medium",
      letterSpacing: y2kWorld ? "tight" : "normal",
      layoutMood: y2kWorld ? "editorial" : "clinical",
      textPlacement: y2kWorld ? "bottom-left" : "split-panel",
      imageFrameStyle: y2kWorld ? "editorial-crop" : "thin-border",
      imageCropStyle: y2kWorld ? "detail" : "framed",
      overlayStrength: "none",
      borderWeight: "hairline",
      brandMarkPosition: "top-right",
      ctaStyle: y2kWorld ? "label" : "text-link",
      textAlign: "left",
      promoVariant: y2kWorld ? "fullbleed" : "stacked",
      imageBrightness: y2kWorld ? 1.02 : 1,
      imageContrast: y2kWorld ? 1.06 : 1,
      imageSaturation: y2kWorld ? 1 : 0.82,
      visualWorldNotes: y2kWorld
        ? "Cleaner Y2K nail-zine look with reduced clutter, sharper browser cards, and clearer hierarchy."
        : base.visualWorldNotes,
      styleNotes: y2kWorld ? "Cleaner: keeps the Y2K world but reduces clutter and sharpens the browser-card layout." : "Cleaner: simpler palette, sharper cards, calmer image treatment.",
      generatedAt: new Date().toISOString(),
    };
  }

  return {
    ...base,
    ...worldPatch,
    baseThemeId: "studio-minimal",
    backgroundColor: "#FBF4F1",
    surfaceColor: "#FFFDFC",
    textColor: "#2A2320",
    mutedTextColor: "#7A6D65",
    accentColor: "#DDB7B7",
    borderColor: "#EBDDD8",
    fontFamily: keepFont || "Cormorant Garamond",
    fontSource: keepFont ? base.fontSource ?? "reference_inferred" : "reference_inferred",
    fontConfidence: 78,
    photoDominance: "high",
    logoTreatment: "subtle",
    textCase: "sentence",
    density: "airy",
    radiusCard: "32px",
    innerSpacing: 28,
    ctaRadiusClass: "rounded-full",
    headingStyle: "light-editorial",
    headingScale: "large",
    headingWeight: "light",
    letterSpacing: "tight",
    layoutMood: "premium",
    textPlacement: base.textPlacement === "bottom-left" ? "bottom-left" : "caption-strip",
    imageFrameStyle: base.imageFrameStyle === "full-bleed" ? "soft-card" : base.imageFrameStyle ?? "soft-card",
    imageCropStyle: base.imageCropStyle ?? "natural",
    overlayStrength: "soft",
    borderWeight: "hairline",
    brandMarkPosition: "top-right",
    ctaStyle: "label",
    textAlign: "center",
    promoVariant: "stacked",
    imageBrightness: 1.03,
    imageContrast: 0.96,
    imageSaturation: 0.86,
    visualWorldNotes: y2kWorld
      ? "Softer Y2K nail-zine look with warmer colour, lighter photo treatment, and gentler sticker styling."
      : base.visualWorldNotes,
    styleNotes: y2kWorld ? "Softer: keeps the Y2K world but warms the palette and softens the image treatment." : "Softer: warmer, rounder, lighter and more photo-led.",
    generatedAt: new Date().toISOString(),
  };
}

export const BRAND_LOOK_LAB_PROFILES: Array<{ id: string; label: string; profile: BrandVisualProfile }> = [
  {
    id: "soft-nude-luxury",
    label: "Soft nude luxury nail tech",
    profile: {
      baseThemeId: "studio-minimal",
      backgroundColor: "#F7F1EA",
      surfaceColor: "#FFFDFC",
      textColor: "#2A2320",
      mutedTextColor: "#7A6D65",
      accentColor: "#D7B8A5",
      borderColor: "#E8DCD3",
      fontFamily: "Cormorant Garamond",
      fontSource: "ai_suggested",
      fontConfidence: 90,
      photoDominance: "high",
      logoTreatment: "subtle",
      textCase: "sentence",
      density: "airy",
      referenceInfluence: "high",
      radiusCard: "32px",
      innerSpacing: 28,
      ctaRadiusClass: "rounded-full",
      headingStyle: "serif-elegant",
      textAlign: "center",
      promoVariant: "stacked",
      imageBrightness: 1.02,
      imageContrast: 0.98,
      imageSaturation: 0.9,
      styleNotes: "Soft neutrals, premium whitespace, delicate type.",
    },
  },
  {
    id: "bold-pink-black",
    label: "Bold pink/black nail artist",
    profile: {
      baseThemeId: "downtown-muse",
      backgroundColor: "#050505",
      surfaceColor: "#111111",
      textColor: "#FFFFFF",
      mutedTextColor: "#B8B8B8",
      accentColor: "#FF3BA7",
      borderColor: "#2A2A2A",
      fontFamily: "Bebas Neue",
      fontSource: "ai_suggested",
      fontConfidence: 88,
      photoDominance: "balanced",
      logoTreatment: "visible",
      textCase: "uppercase",
      density: "compact",
      referenceInfluence: "high",
      radiusCard: "16px",
      innerSpacing: 16,
      ctaRadiusClass: "rounded-none",
      headingStyle: "bold-uppercase",
      textAlign: "left",
      promoVariant: "fullbleed",
      imageBrightness: 0.96,
      imageContrast: 1.12,
      imageSaturation: 1.08,
      styleNotes: "High contrast, punchy pink, dramatic type.",
    },
  },
  {
    id: "clean-clinical",
    label: "Clean clinical beauty studio",
    profile: {
      baseThemeId: "studio-minimal",
      backgroundColor: "#F8FAF9",
      surfaceColor: "#FFFFFF",
      textColor: "#12201B",
      mutedTextColor: "#586B63",
      accentColor: "#7BA99A",
      borderColor: "#DDE8E3",
      fontFamily: "DM Sans",
      fontSource: "ai_suggested",
      fontConfidence: 86,
      photoDominance: "low",
      logoTreatment: "subtle",
      textCase: "sentence",
      density: "balanced",
      referenceInfluence: "medium",
      radiusCard: "16px",
      innerSpacing: 20,
      ctaRadiusClass: "rounded-sm",
      headingStyle: "modern-medium",
      textAlign: "left",
      promoVariant: "stacked",
      imageBrightness: 1,
      imageContrast: 1,
      imageSaturation: 0.82,
      styleNotes: "Clean, calm, professional and service-led.",
    },
  },
];
