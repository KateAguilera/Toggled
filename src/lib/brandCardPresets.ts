import type { BrandCard } from "@/lib/brandCard";

export type BrandCardPresetId =
  | "minimal-luxe"
  | "soft-pink-studio"
  | "bold-glam"
  | "clean-clinic";

type VibePackDefinition = {
  colours: {
    summary: string;
    palette: string[];
  };
  typographyDirection: string;
  spacingDensity: string;
  imageTreatment: string;
  layoutStyle: string;
  toneOfVoice: string;
  avoid: string[];
  nailTechUsageNotes: string[];
};

export type BrandCardPreset = {
  id: BrandCardPresetId;
  name: string;
  description: string;
  previewWords: string[];
  vibe: VibePackDefinition;
  card: Omit<BrandCard, "workspaceId" | "brandName" | "logoUrl" | "timestamps">;
};

export type BrandCardPresetInput = {
  workspaceId: string;
  brandName?: string | null;
  instagramHandle?: string | null;
  logoUrl?: string | null;
  confirmedAt?: string | null;
  now?: string;
};

function cleanText(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizePresetWordmarkHandle(handle: string | null | undefined): string {
  return cleanText(handle).replace(/^@+/, "");
}

export function resolvePresetTextWordmark(input: {
  brandName?: string | null;
  instagramHandle?: string | null;
}): { text: string; source: "business_name" | "instagram_handle" | "empty" } {
  const brandName = cleanText(input.brandName);
  if (brandName) return { text: brandName, source: "business_name" };
  const handle = normalizePresetWordmarkHandle(input.instagramHandle);
  if (handle) return { text: handle, source: "instagram_handle" };
  return { text: "", source: "empty" };
}

const createdAt = "2026-06-30T00:00:00.000Z";

const SOURCE_ROLES = {
  preset: "canonical_brand_card_seed",
  workPhotos: "hero_content",
  website: "not_used",
  styleReferences: "not_used",
} as const;

export const BRAND_CARD_PRESETS: BrandCardPreset[] = [
  {
    id: "minimal-luxe",
    name: "Minimal Luxe",
    description: "Clean, calm, premium, neutral, spacious, editorial, high-end.",
    previewWords: ["neutral", "spacious", "premium"],
    vibe: {
      colours: {
        summary: "Warm off-whites, taupe neutrals, soft stone, and deep espresso ink.",
        palette: ["#F7F3EE", "#E7DDD2", "#191512", "#7B6C62", "#C8B7A7"],
      },
      typographyDirection: "Refined serif headlines with quiet sans labels; elegant, not ornate.",
      spacingDensity: "Airy spacing with generous margins and calm editorial hierarchy.",
      imageTreatment: "Natural nail photos in thin frames or spacious editorial crops.",
      layoutStyle: "editorial-luxury",
      toneOfVoice: "Calm, premium, polished, concise, and reassuring.",
      avoid: ["neon colours", "busy collages", "hard-sell urgency", "cartoon styling"],
      nailTechUsageNotes: [
        "Best for BIAB, nude sets, clean manicures, bridal nails, and premium maintenance posts.",
        "Use short headlines, calm CTAs, and plenty of whitespace around real nail photos.",
      ],
    },
    card: {
      schemaVersion: 1,
      palette: {
        background: "#F7F3EE",
        surface: "#E7DDD2",
        ink: "#191512",
        accent: "#7B6C62",
        neutrals: ["#8A7C72", "#D8CEC4", "#C8B7A7"],
      },
      typography: {
        headingCategory: "humanist-serif",
        headingFontId: "font_cormorant",
        labelCategory: "sentence-sans",
        labelFontId: "font_dm_sans",
        headingCase: "sentence",
        emphasis: "none",
      },
      shape: { corners: "soft", density: "airy" },
      photo: { temperature: "warm", brightness: "bright", contrast: "low" },
      preferredLayoutStyle: "editorial-luxury",
      dna: {
        overallFeel: "premium",
        spacing: "airy",
        alignment: "mixed",
        imageStyle: "framed",
        headlineCase: "sentence",
        ctaStyle: "quiet",
        logoStyle: "quiet",
        corners: "soft",
        avoid: ["neon colours", "busy collages", "hard-sell urgency", "cartoon styling"],
      },
      avoid: ["neon colours", "busy collages", "hard-sell urgency", "cartoon styling"],
      moodTags: ["minimal_luxe", "editorial_luxury", "calm", "premium"],
      confidence: { overall: 94, palette: 94, typography: 92, photo: 84 },
      metadata: {
        source: "style_preset",
        vibePackId: "minimal-luxe",
        presetId: "minimal-luxe",
        presetName: "Minimal Luxe",
        visualWorldId: "editorial_luxury",
        preferredLayoutStyle: "editorial-luxury",
        toneOfVoice: "Calm, premium, polished, concise, and reassuring.",
        typographyDirection: "Refined serif headlines with quiet sans labels; elegant, not ornate.",
        spacingDensity: "airy",
        imageTreatment: "thin frames or spacious editorial crops",
        nailTechUsageNotes: [
          "Best for BIAB, nude sets, clean manicures, bridal nails, and premium maintenance posts.",
          "Use short headlines, calm CTAs, and plenty of whitespace around real nail photos.",
        ],
        visualTokens: {
          backgroundColor: "#F7F3EE",
          surfaceColor: "#E7DDD2",
          textColor: "#191512",
          mutedTextColor: "#8A7C72",
          primaryAccentColor: "#7B6C62",
          secondaryAccentColor: "#C8B7A7",
          borderColor: "#D8CEC4",
          headingFontId: "font_cormorant",
          labelFontId: "font_dm_sans",
          headingScale: "large",
          headingWeight: "light",
          letterSpacing: "normal",
          density: "airy",
          imageFrameStyle: "thin-border",
          imageCropStyle: "natural",
          overlayStrength: "none",
          brandMarkPosition: "top-right",
          logoTreatment: "subtle",
          ctaStyle: "label",
          visualWorldId: "editorial_luxury",
          visualWorldTraits: ["minimal_luxe", "editorial_luxury", "calm", "premium"],
        },
        sourceRoles: SOURCE_ROLES,
      },
    },
  },
  {
    id: "soft-pink-studio",
    name: "Soft Pink Studio",
    description: "Feminine, soft, warm, pretty, beauty-led, gentle pinks, creams, and soft salon energy.",
    previewWords: ["pink", "pretty", "warm"],
    vibe: {
      colours: {
        summary: "Blush pinks, warm cream, rose beige, and soft cocoa text.",
        palette: ["#FFF3F4", "#F3D9DD", "#2A1E20", "#B97786", "#E7C3C9"],
      },
      typographyDirection: "Rounded sans headlines with friendly beauty-studio labels.",
      spacingDensity: "Balanced spacing with soft cards and gentle section rhythm.",
      imageTreatment: "Warm, bright nail photos in rounded cards or soft collage slots.",
      layoutStyle: "cool-girl",
      toneOfVoice: "Warm, feminine, friendly, beauty-led, and gently confident.",
      avoid: ["clinical coldness", "black-heavy layouts", "aggressive urgency", "overly formal copy"],
      nailTechUsageNotes: [
        "Best for pink sets, builder gel, nail art menus, client reminders, and pretty booking prompts.",
        "Use approachable captions and soft CTAs that still make booking clear.",
      ],
    },
    card: {
      schemaVersion: 1,
      palette: {
        background: "#FFF3F4",
        surface: "#F3D9DD",
        ink: "#2A1E20",
        accent: "#B97786",
        neutrals: ["#8F7075", "#EAD2D5", "#E7C3C9"],
      },
      typography: {
        headingCategory: "rounded-sans",
        headingFontId: "font_nunito",
        labelCategory: "sentence-sans",
        labelFontId: "font_dm_sans",
        headingCase: "sentence",
        emphasis: "none",
      },
      shape: { corners: "pill", density: "balanced" },
      photo: { temperature: "warm", brightness: "bright", contrast: "medium" },
      preferredLayoutStyle: "cool-girl",
      dna: {
        overallFeel: "soft",
        spacing: "balanced",
        alignment: "left",
        imageStyle: "rounded_card",
        headlineCase: "sentence",
        ctaStyle: "normal",
        logoStyle: "quiet",
        corners: "rounded",
        avoid: ["clinical coldness", "black-heavy layouts", "aggressive urgency", "overly formal copy"],
      },
      avoid: ["clinical coldness", "black-heavy layouts", "aggressive urgency", "overly formal copy"],
      moodTags: ["soft_pink_studio", "beauty_led", "warm", "feminine"],
      confidence: { overall: 90, palette: 90, typography: 86, photo: 84 },
      metadata: {
        source: "style_preset",
        vibePackId: "soft-pink-studio",
        presetId: "soft-pink-studio",
        presetName: "Soft Pink Studio",
        visualWorldId: "soft_luxury",
        preferredLayoutStyle: "cool-girl",
        toneOfVoice: "Warm, feminine, friendly, beauty-led, and gently confident.",
        typographyDirection: "Rounded sans headlines with friendly beauty-studio labels.",
        spacingDensity: "balanced",
        imageTreatment: "warm bright photos in rounded cards or soft collage slots",
        nailTechUsageNotes: [
          "Best for pink sets, builder gel, nail art menus, client reminders, and pretty booking prompts.",
          "Use approachable captions and soft CTAs that still make booking clear.",
        ],
        visualTokens: {
          backgroundColor: "#FFF3F4",
          surfaceColor: "#F3D9DD",
          textColor: "#2A1E20",
          mutedTextColor: "#8F7075",
          primaryAccentColor: "#B97786",
          secondaryAccentColor: "#E7C3C9",
          borderColor: "#EAD2D5",
          headingFontId: "font_nunito",
          labelFontId: "font_dm_sans",
          headingScale: "large",
          headingWeight: "medium",
          letterSpacing: "normal",
          density: "balanced",
          imageFrameStyle: "soft-card",
          imageCropStyle: "natural",
          overlayStrength: "soft",
          brandMarkPosition: "top-right",
          logoTreatment: "subtle",
          ctaStyle: "pill",
          visualWorldId: "soft_luxury",
          visualWorldTraits: ["soft_pink_studio", "beauty_led", "warm", "feminine"],
        },
        sourceRoles: SOURCE_ROLES,
      },
    },
  },
  {
    id: "bold-glam",
    name: "Bold Glam",
    description: "Confident, high-impact, glossy, dramatic, promotional, strong contrast, bolder booking/posting energy.",
    previewWords: ["glossy", "dramatic", "promo"],
    vibe: {
      colours: {
        summary: "Near-black, ivory, glossy pink, berry, and deep charcoal contrast.",
        palette: ["#111010", "#FFF8F2", "#F2AFC8", "#8D2852", "#2A2224"],
      },
      typographyDirection: "High-contrast serif or bold display headlines with confident labels.",
      spacingDensity: "Dense, high-impact compositions with strong text/image contrast.",
      imageTreatment: "Glossy close crops, dramatic framing, and confident promo layouts.",
      layoutStyle: "bold-promo",
      toneOfVoice: "Confident, direct, glossy, promotional, and booking-focused.",
      avoid: ["washed-out neutrals", "timid CTAs", "overcrowded price lists", "childlike pink styling"],
      nailTechUsageNotes: [
        "Best for statement nails, flash offers, payday booking pushes, launches, and limited slots.",
        "Use punchy headlines and clear CTAs while keeping the real nail photo untouched.",
      ],
    },
    card: {
      schemaVersion: 1,
      palette: {
        background: "#111010",
        surface: "#2A2224",
        ink: "#FFF8F2",
        accent: "#F2AFC8",
        neutrals: ["#BDAFB4", "#3A3334", "#8D2852"],
      },
      typography: {
        headingCategory: "high-contrast-serif",
        headingFontId: "font_playfair",
        labelCategory: "tracked-caps",
        labelFontId: "font_montserrat",
        headingCase: "title",
        emphasis: "weight",
      },
      shape: { corners: "sharp", density: "dense" },
      photo: { temperature: "warm", brightness: "moody", contrast: "high" },
      preferredLayoutStyle: "bold-promo",
      dna: {
        overallFeel: "bold",
        spacing: "dense",
        alignment: "left",
        imageStyle: "framed",
        headlineCase: "title",
        ctaStyle: "bold",
        logoStyle: "prominent",
        corners: "square",
        avoid: ["washed-out neutrals", "timid CTAs", "overcrowded price lists", "childlike pink styling"],
      },
      avoid: ["washed-out neutrals", "timid CTAs", "overcrowded price lists", "childlike pink styling"],
      moodTags: ["bold_glam", "glossy", "high_contrast", "promotional"],
      confidence: { overall: 90, palette: 90, typography: 88, photo: 86 },
      metadata: {
        source: "style_preset",
        vibePackId: "bold-glam",
        presetId: "bold-glam",
        presetName: "Bold Glam",
        visualWorldId: "bold_editorial",
        preferredLayoutStyle: "bold-promo",
        toneOfVoice: "Confident, direct, glossy, promotional, and booking-focused.",
        typographyDirection: "High-contrast serif or bold display headlines with confident labels.",
        spacingDensity: "dense",
        imageTreatment: "glossy close crops, dramatic framing, and confident promo layouts",
        nailTechUsageNotes: [
          "Best for statement nails, flash offers, payday booking pushes, launches, and limited slots.",
          "Use punchy headlines and clear CTAs while keeping the real nail photo untouched.",
        ],
        visualTokens: {
          backgroundColor: "#111010",
          surfaceColor: "#2A2224",
          textColor: "#FFF8F2",
          mutedTextColor: "#BDAFB4",
          primaryAccentColor: "#F2AFC8",
          secondaryAccentColor: "#8D2852",
          borderColor: "#3A3334",
          headingFontId: "font_playfair",
          labelFontId: "font_montserrat",
          headingScale: "large",
          headingWeight: "bold",
          letterSpacing: "normal",
          density: "compact",
          imageFrameStyle: "editorial-crop",
          imageCropStyle: "detail",
          overlayStrength: "medium",
          brandMarkPosition: "top-right",
          logoTreatment: "visible",
          ctaStyle: "button",
          visualWorldId: "bold_editorial",
          visualWorldTraits: ["bold_glam", "glossy", "high_contrast", "promotional"],
        },
        sourceRoles: SOURCE_ROLES,
      },
    },
  },
  {
    id: "clean-clinic",
    name: "Clean Clinic",
    description: "Fresh, structured, minimal, professional, skincare/aesthetic-clinic inspired, clean whites, soft greys, polished and trustworthy.",
    previewWords: ["fresh", "structured", "trusted"],
    vibe: {
      colours: {
        summary: "Clean whites, soft grey-green, mist, sage, and precise dark ink.",
        palette: ["#F8FAF7", "#E5E9E3", "#101513", "#4C6258", "#B9C3BC"],
      },
      typographyDirection: "Precise geometric sans headlines with structured supporting labels.",
      spacingDensity: "Balanced, orderly spacing with clear appointment and service hierarchy.",
      imageTreatment: "Bright neutral nail photos in clean rounded cards or clinic-style grids.",
      layoutStyle: "editorial-minimal",
      toneOfVoice: "Professional, clear, fresh, trustworthy, and polished.",
      avoid: ["messy collage", "overly cute copy", "heavy shadows", "chaotic colour mixing"],
      nailTechUsageNotes: [
        "Best for structured manicures, treatment education, price/service clarity, and trust-building posts.",
        "Use factual headlines, clean service details, and polished booking prompts.",
      ],
    },
    card: {
      schemaVersion: 1,
      palette: {
        background: "#F8FAF7",
        surface: "#E5E9E3",
        ink: "#101513",
        accent: "#4C6258",
        neutrals: ["#69746F", "#D8DDD7", "#B9C3BC"],
      },
      typography: {
        headingCategory: "geometric-sans",
        headingFontId: "font_inter",
        labelCategory: "sentence-sans",
        labelFontId: "font_dm_sans",
        headingCase: "sentence",
        emphasis: "none",
      },
      shape: { corners: "soft", density: "balanced" },
      photo: { temperature: "neutral", brightness: "bright", contrast: "medium" },
      preferredLayoutStyle: "editorial-minimal",
      dna: {
        overallFeel: "clinical",
        spacing: "balanced",
        alignment: "left",
        imageStyle: "rounded_card",
        headlineCase: "sentence",
        ctaStyle: "bold",
        logoStyle: "quiet",
        corners: "soft",
        avoid: ["messy collage", "overly cute copy", "heavy shadows", "chaotic colour mixing"],
      },
      avoid: ["messy collage", "overly cute copy", "heavy shadows", "chaotic colour mixing"],
      moodTags: ["clean_clinic", "clinical_minimal", "clean", "precise"],
      confidence: { overall: 92, palette: 92, typography: 90, photo: 86 },
      metadata: {
        source: "style_preset",
        vibePackId: "clean-clinic",
        presetId: "clean-clinic",
        presetName: "Clean Clinic",
        visualWorldId: "clinical_minimal",
        preferredLayoutStyle: "editorial-minimal",
        toneOfVoice: "Professional, clear, fresh, trustworthy, and polished.",
        typographyDirection: "Precise geometric sans headlines with structured supporting labels.",
        spacingDensity: "balanced",
        imageTreatment: "bright neutral photos in clean rounded cards or clinic-style grids",
        nailTechUsageNotes: [
          "Best for structured manicures, treatment education, price/service clarity, and trust-building posts.",
          "Use factual headlines, clean service details, and polished booking prompts.",
        ],
        visualTokens: {
          backgroundColor: "#F8FAF7",
          surfaceColor: "#E5E9E3",
          textColor: "#101513",
          mutedTextColor: "#69746F",
          primaryAccentColor: "#4C6258",
          secondaryAccentColor: "#B9C3BC",
          borderColor: "#D8DDD7",
          headingFontId: "font_inter",
          labelFontId: "font_dm_sans",
          headingScale: "large",
          headingWeight: "medium",
          letterSpacing: "normal",
          density: "balanced",
          imageFrameStyle: "soft-card",
          imageCropStyle: "natural",
          overlayStrength: "none",
          brandMarkPosition: "top-right",
          logoTreatment: "subtle",
          ctaStyle: "button",
          visualWorldId: "clinical_minimal",
          visualWorldTraits: ["clean_clinic", "clinical_minimal", "clean", "precise"],
        },
        sourceRoles: SOURCE_ROLES,
      },
    },
  },
];

const LEGACY_PRESET_ID_MAP: Record<string, BrandCardPresetId> = {
  "soft-editorial": "minimal-luxe",
  "warm-minimal": "soft-pink-studio",
  "glossy-bold": "bold-glam",
};

export function getBrandCardPreset(id: BrandCardPresetId | string): BrandCardPreset {
  const normalizedId = LEGACY_PRESET_ID_MAP[id] ?? id;
  return BRAND_CARD_PRESETS.find((preset) => preset.id === normalizedId) ?? BRAND_CARD_PRESETS[0]!;
}

export function createBrandCardFromPreset(
  preset: BrandCardPreset,
  input: BrandCardPresetInput,
): BrandCard {
  const now = input.now ?? new Date().toISOString();
  const confirmedAt = input.confirmedAt ?? null;
  const wordmark = resolvePresetTextWordmark(input);
  const brandName = wordmark.text;
  const logoUrl = cleanText(input.logoUrl) || null;

  return {
    ...preset.card,
    workspaceId: input.workspaceId,
    brandName,
    logoUrl,
    timestamps: {
      createdAt,
      updatedAt: now,
      confirmedAt,
    },
    metadata: {
      ...preset.card.metadata,
      brandName,
      confirmed: Boolean(confirmedAt),
      confirmedAt,
      generatedAt: now,
      updatedAt: now,
      source: "style_preset",
      vibePackId: preset.id,
      presetId: preset.id,
      presetName: preset.name,
      vibePack: {
        id: preset.id,
        name: preset.name,
        description: preset.description,
        colours: preset.vibe.colours,
        typographyDirection: preset.vibe.typographyDirection,
        spacingDensity: preset.vibe.spacingDensity,
        imageTreatment: preset.vibe.imageTreatment,
        layoutStyle: preset.vibe.layoutStyle,
        toneOfVoice: preset.vibe.toneOfVoice,
        avoid: preset.vibe.avoid,
        nailTechUsageNotes: preset.vibe.nailTechUsageNotes,
      },
      wordmark: {
        text: brandName,
        source: logoUrl ? "logo" : wordmark.source,
        treatment: "preset_text_mark",
      },
      sourceInputs: {
        presetId: preset.id,
        vibePackId: preset.id,
        websiteUrl: null,
        styleReferenceCount: 0,
        styleReferenceUrls: [],
        styleReferenceKeys: [],
      },
      sourceRoles: SOURCE_ROLES,
    },
  };
}
