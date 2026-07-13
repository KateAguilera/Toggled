import {
  buildBrandCardFromVisualProfile,
  parseBrandCard,
  type BrandCard,
  type Phase1BrandCardTokens,
} from "@/lib/brandCard";

const HEX = /^#[0-9a-fA-F]{6}$/;

type WebsiteExtractionData = Record<string, unknown>;

export type WebsiteBrandCardBuildResult =
  | { ok: true; card: BrandCard; reasons: string[] }
  | { ok: false; reasons: string[] };

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim())
    : [];
}

function isHex(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value.trim());
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function phase1Tokens(raw: unknown): Phase1BrandCardTokens | null {
  if (!isRecord(raw)) return null;
  return raw as Phase1BrandCardTokens;
}

function brandVibeToProfile(vibe: string): {
  visualWorldId: string;
  layoutMood: string;
  headingStyle: string;
  headingWeight: string;
  headingScale: string;
  density: string;
} {
  switch (vibe) {
    case "premium_luxury":
      return {
        visualWorldId: "soft_luxury",
        layoutMood: "premium",
        headingStyle: "serif-elegant",
        headingWeight: "regular",
        headingScale: "large",
        density: "airy",
      };
    case "bold_striking":
      return {
        visualWorldId: "bold_editorial",
        layoutMood: "bold",
        headingStyle: "modern-medium",
        headingWeight: "bold",
        headingScale: "large",
        density: "balanced",
      };
    case "fun_playful":
      return {
        visualWorldId: "y2k_webcore",
        layoutMood: "playful",
        headingStyle: "modern-medium",
        headingWeight: "medium",
        headingScale: "large",
        density: "balanced",
      };
    case "clean_minimal":
      return {
        visualWorldId: "clinical_minimal",
        layoutMood: "minimal",
        headingStyle: "modern-medium",
        headingWeight: "medium",
        headingScale: "medium",
        density: "airy",
      };
    case "soft_feminine":
    default:
      return {
        visualWorldId: "soft_luxury",
        layoutMood: "premium",
        headingStyle: "light-editorial",
        headingWeight: "regular",
        headingScale: "large",
        density: "airy",
      };
  }
}

function bestWebsiteFont(data: WebsiteExtractionData, phase1: Phase1BrandCardTokens | null): string {
  const explicit = asString(data.font_family);
  if (explicit) return explicit;
  const fonts = stringArray(data.fonts);
  if (fonts[0]) return fonts[0];
  if (phase1?.typography?.headingFontId) return phase1.typography.headingFontId;
  return "";
}

export function buildWebsiteBrandCard(params: {
  workspaceId: string;
  data: WebsiteExtractionData;
  brandName?: string | null;
  logoUrl?: string | null;
  confirmedAt?: string | null;
  now?: string;
}): WebsiteBrandCardBuildResult {
  const reasons: string[] = [];
  const phase1 = phase1Tokens(params.data.phase1_brand_card_tokens);
  const logoUrl = asString(params.logoUrl) || asString(params.data.logo_url);
  const colours = stringArray(params.data.colours);
  const primaryColor = isHex(params.data.primary_colour)
    ? asString(params.data.primary_colour)
    : colours.find(isHex) || "";
  const secondaryColor = isHex(params.data.secondary_colour)
    ? asString(params.data.secondary_colour)
    : colours.filter(isHex).find((color) => color.toUpperCase() !== primaryColor.toUpperCase()) || "";
  const fontFamily = bestWebsiteFont(params.data, phase1);
  const phase1PaletteConfidence = phase1?.palette?.confidence;
  const phase1Typography = phase1?.typography;
  const typographyUsable =
    Boolean(fontFamily) ||
    Boolean(phase1Typography?.headingFontId && (phase1Typography.headingConfidence ?? 0) >= 40 && !phase1Typography.fallbackUsed);

  if (!logoUrl) reasons.push("no_usable_logo");
  if (!primaryColor) reasons.push("no_usable_colour");
  if (phase1PaletteConfidence === "low") reasons.push("low_palette_confidence");
  if (!typographyUsable) reasons.push("no_usable_font");

  if (reasons.length > 0) {
    return { ok: false, reasons };
  }

  const vibe = asString(params.data.brand_vibe);
  const profileTokens = brandVibeToProfile(vibe);
  const brandName =
    asString(params.brandName) ||
    asString(params.data.business_name) ||
    asString(params.data.brand_name) ||
    "Brand";
  const now = params.now ?? new Date().toISOString();
  const profile = {
    baseThemeId: vibe === "bold_striking" || vibe === "fun_playful" ? "downtown-muse" : "studio-minimal",
    backgroundColor: phase1?.palette?.background || "#F7F1EA",
    surfaceColor: phase1?.palette?.surface || "#FFFDFC",
    textColor: phase1?.palette?.ink || "#2A2320",
    mutedTextColor: phase1?.palette?.neutrals?.[0] || "#7A6D65",
    accentColor: phase1?.palette?.accent || primaryColor,
    secondaryAccentColor: secondaryColor || phase1?.palette?.neutrals?.[2] || "#F5C88A",
    borderColor: phase1?.palette?.neutrals?.[1] || "#E8DCD3",
    fontFamily,
    fontSource: phase1Typography?.headingFontId ? "reference_inferred" : "brand_settings",
    fontConfidence: phase1Typography?.headingConfidence ?? 70,
    source: "website",
    referenceInfluence: "low",
    textCase: "sentence",
    letterSpacing: "normal",
    imageBrightness: 1,
    imageContrast: 1,
    imageSaturation: 1,
    imageFrameStyle: "thin-border",
    imageCropStyle: "natural",
    overlayStrength: "none",
    photoDominance: "balanced",
    logoTreatment: "visible",
    borderWeight: "hairline",
    brandMarkPosition: "top-right",
    ctaStyle: "label",
    visualWorldConfidence: 78,
    visualWorldTraits: [vibe || "website", "website_assets"].filter(Boolean),
    generatedAt: now,
    confidence: 78,
    ...profileTokens,
  };

  const card = buildBrandCardFromVisualProfile({
    workspaceId: params.workspaceId,
    profile,
    brandName,
    logoUrl,
    primaryColor,
    secondaryColor,
    fontFamily,
    referenceCount: 0,
    logoAssetCount: logoUrl ? 1 : 0,
    styleReferenceUrls: [],
    styleReferenceKeys: [],
    confirmedAt: params.confirmedAt ?? null,
    preferredLayoutStyle: "editorial-minimal",
    now,
    phase1BrandCardTokens: phase1,
  });

  const nextCard: BrandCard = {
    ...card,
    metadata: {
      ...card.metadata,
      source: "website",
      websiteUrl: asString(params.data.website_url),
      brandName,
      sourceInputs: {
        ...(isRecord(card.metadata.sourceInputs) ? card.metadata.sourceInputs : {}),
        websiteUrl: asString(params.data.website_url),
        websiteAssetCount: stringArray(params.data.logo_urls).length,
      },
      sourceRoles: {
        website: "canonical_brand_source",
        logoAssets: "brand_elements_only",
        workPhotos: "hero_content",
        styleReferences: "not_used",
      },
    },
  };

  return parseBrandCard(nextCard) ? { ok: true, card: nextCard, reasons } : { ok: false, reasons: ["invalid_brand_card"] };
}
