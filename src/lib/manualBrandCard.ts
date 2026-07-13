import type { BrandCard } from "@/lib/brandCard";
import { normalizePresetWordmarkHandle } from "@/lib/brandCardPresets";

export type ManualBrandFontId =
  | "font_inter"
  | "font_dm_sans"
  | "font_playfair"
  | "font_bebas"
  | "font_poppins"
  | "font_nunito"
  | "font_cormorant"
  | "font_montserrat"
  | "font_oswald";

export const MANUAL_FONT_OPTIONS: Array<{ id: ManualBrandFontId; label: string; category: string }> = [
  { id: "font_inter", label: "Inter", category: "geometric-sans" },
  { id: "font_dm_sans", label: "DM Sans", category: "geometric-sans" },
  { id: "font_playfair", label: "Playfair Display", category: "high-contrast-serif" },
  { id: "font_cormorant", label: "Cormorant Garamond", category: "humanist-serif" },
  { id: "font_poppins", label: "Poppins", category: "geometric-sans" },
  { id: "font_nunito", label: "Nunito", category: "rounded-sans" },
  { id: "font_montserrat", label: "Montserrat", category: "geometric-sans" },
  { id: "font_bebas", label: "Bebas Neue", category: "grotesque-sans" },
  { id: "font_oswald", label: "Oswald", category: "grotesque-sans" },
];

const HEX = /^#[0-9a-fA-F]{6}$/;

function cleanText(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeHex(value: string, fallback: string): string {
  const trimmed = cleanText(value);
  return HEX.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const channel = (value: number) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0").toUpperCase();
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

function mixHex(a: string, b: string, amount: number): string {
  const ar = hexToRgb(a);
  const br = hexToRgb(b);
  return rgbToHex(
    ar.r + (br.r - ar.r) * amount,
    ar.g + (br.g - ar.g) * amount,
    ar.b + (br.b - ar.b) * amount,
  );
}

function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const linear = (channel: number) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function textFor(background: string): string {
  return luminance(background) > 0.48 ? "#111111" : "#FFFFFF";
}

function fontOption(fontId: string): { id: ManualBrandFontId; label: string; category: string } {
  return MANUAL_FONT_OPTIONS.find((option) => option.id === fontId) ?? MANUAL_FONT_OPTIONS[1]!;
}

function resolveTextWordmark(brandName?: string | null, instagramHandle?: string | null): {
  text: string;
  source: "business_name" | "instagram_handle" | "empty";
} {
  const name = cleanText(brandName);
  if (name) return { text: name, source: "business_name" };
  const handle = normalizePresetWordmarkHandle(instagramHandle);
  if (handle) return { text: handle, source: "instagram_handle" };
  return { text: "", source: "empty" };
}

export function createManualBrandCard(params: {
  workspaceId: string;
  brandName?: string | null;
  instagramHandle?: string | null;
  logoUrl?: string | null;
  backgroundColor: string;
  accentColor: string;
  headingFontId: ManualBrandFontId;
  confirmedAt?: string | null;
  now?: string;
}): BrandCard {
  const now = params.now ?? new Date().toISOString();
  const confirmedAt = params.confirmedAt ?? null;
  const background = normalizeHex(params.backgroundColor, "#F7F1EA");
  const accent = normalizeHex(params.accentColor, "#2A2320");
  const ink = textFor(background);
  const surface = luminance(background) > 0.48 ? mixHex(background, "#000000", 0.08) : mixHex(background, "#FFFFFF", 0.12);
  const muted = mixHex(ink, background, 0.45);
  const border = mixHex(background, ink, 0.16);
  const font = fontOption(params.headingFontId);
  const wordmark = resolveTextWordmark(params.brandName, params.instagramHandle);
  const logoUrl = cleanText(params.logoUrl) || null;

  return {
    schemaVersion: 1,
    workspaceId: params.workspaceId,
    brandName: wordmark.text,
    palette: {
      background,
      surface,
      ink,
      accent,
      neutrals: [muted, border, mixHex(accent, background, 0.45)],
    },
    typography: {
      headingCategory: font.category as BrandCard["typography"]["headingCategory"],
      headingFontId: font.id,
      labelCategory: "sentence-sans",
      labelFontId: "font_dm_sans",
      headingCase: "sentence",
      emphasis: "none",
    },
    shape: { corners: "soft", density: "balanced" },
    photo: { temperature: "neutral", brightness: "natural", contrast: "medium" },
    logoUrl,
    preferredLayoutStyle: "editorial-minimal",
    dna: {
      overallFeel: "premium",
      spacing: "balanced",
      alignment: "left",
      imageStyle: "rounded_card",
      headlineCase: "sentence",
      ctaStyle: "normal",
      logoStyle: "normal",
      corners: "soft",
      avoid: [],
    },
    avoid: [],
    timestamps: {
      createdAt: now,
      updatedAt: now,
      confirmedAt,
    },
    moodTags: ["manual", "brand_control"],
    confidence: { overall: 100, palette: 100, typography: 100, photo: 70 },
    metadata: {
      source: "manual",
      brandName: wordmark.text,
      confirmed: Boolean(confirmedAt),
      confirmedAt,
      generatedAt: now,
      updatedAt: now,
      preferredLayoutStyle: "editorial-minimal",
      visualWorldId: "clean_premium",
      visualTokens: {
        backgroundColor: background,
        surfaceColor: surface,
        textColor: ink,
        mutedTextColor: muted,
        primaryAccentColor: accent,
        secondaryAccentColor: mixHex(accent, background, 0.45),
        borderColor: border,
        headingFontId: font.id,
        labelFontId: "font_dm_sans",
        headingScale: "large",
        headingWeight: "medium",
        letterSpacing: "normal",
        density: "balanced",
        imageFrameStyle: "thin-border",
        imageCropStyle: "natural",
        overlayStrength: "none",
        brandMarkPosition: "top-right",
        logoTreatment: logoUrl ? "visible" : "subtle",
        ctaStyle: "label",
        visualWorldId: "clean_premium",
        visualWorldTraits: ["manual", "brand_control"],
      },
      wordmark: {
        text: wordmark.text,
        source: logoUrl ? "logo" : wordmark.source,
        treatment: "manual_text_mark",
      },
      sourceInputs: {
        manual: true,
        websiteUrl: null,
        styleReferenceCount: 0,
        styleReferenceUrls: [],
        styleReferenceKeys: [],
      },
      sourceRoles: {
        manual: "canonical_brand_source",
        website: "not_used",
        styleReferences: "not_used",
        workPhotos: "hero_content",
      },
    },
  };
}
