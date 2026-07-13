import type { CSSProperties } from "react";

/** Optional inline overrides layered on top of typography.eyebrow. */
export type EyebrowStyle = {
  className?: string;
  style?: CSSProperties;
};

export type ThemeSpacing = {
  outer: number;
  inner: number;
};

export type ThemeImageTreatment = {
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
};

export type ThemeTypography = {
  display: string;
  heading: string;
  body: string;
  eyebrow: string;
};

export type ThemeCta = {
  enabled: boolean;
  className: string;
};

export type BrandHeadingScale = "small" | "medium" | "large" | "oversized";
export type BrandHeadingWeight = "light" | "regular" | "medium" | "bold" | "black";
export type BrandLetterSpacing = "tight" | "normal" | "wide";
export type BrandLabelCategory = "tracked-caps" | "small-caps" | "sentence-sans";
export type BrandLayoutMood = "editorial" | "minimal" | "premium" | "bold" | "playful" | "clinical";
export type BrandTextPlacement = "top-left" | "bottom-left" | "center" | "split-panel" | "caption-strip";
export type BrandImageFrameStyle =
  | "none"
  | "thin-border"
  | "soft-card"
  | "editorial-crop"
  | "full-bleed"
  | "drop-shadow"
  | "double-frame"
  | "border";
export type BrandImageCropStyle =
  | "natural"
  | "detail"
  | "full-bleed"
  | "framed"
  | "square"
  | "circle"
  | "portrait"
  | "original";
export type BrandOverlayStrength = "none" | "soft" | "medium" | "strong";
export type BrandBorderWeight = "none" | "hairline" | "standard" | "bold";
export type BrandMarkPosition = "none" | "top-right" | "bottom-left" | "bottom-right";
export type BrandCtaStyle = "none" | "text-link" | "pill" | "button" | "label";
export type BrandVisualWorldId =
  | "y2k_webcore"
  | "soft_luxury"
  | "editorial_luxury"
  | "bold_editorial"
  | "clinical_minimal"
  | "clean_premium";

/**
 * Visual vibe pack for Toggled IG templates (4:5).
 * Templates must not branch on `name` / `id` — add tokens here instead.
 */
export type Theme = {
  id: "studio-minimal" | "downtown-muse" | "night-luxe" | "editorial-luxury";
  name: string;
  /** Page / card chrome */
  background: string;
  text: string;
  mutedText: string;
  accent: string;
  surface: string;
  border: string;
  /** Gradient or rgba over full-bleed hero */
  heroOverlay: string;
  /** Overlay on quote / full-bleed quote */
  quoteOverlay: string;
  /** Outer card radius (CSS length) */
  radiusCard: string;
  radiusInner: string;
  /** CSS box-shadow */
  cardShadow: string;
  /** Tailwind border width class e.g. border */
  borderWidthClass: string;
  /** Padding (px) — applied on TemplateFrame; use `inner` in templates where needed */
  spacing: ThemeSpacing;
  /** Global photo treatment for all `<img>` inside template canvas (see `.toggled-template-canvas`) */
  image: ThemeImageTreatment;
  /** Brand-selected font applied at the template frame level. */
  fontFamily?: string;
  typography: ThemeTypography;
  /**
   * @deprecated Prefer `typography.*` — kept so a single theme file tweak (accent/overlay/image/typography)
   * still reads clearly; mirrors `typography` for tooling that expected these keys.
   */
  headingClass?: string;
  bodyClass?: string;
  eyebrowClass?: string;
  quoteClass?: string;
  /** Split pane behind text (CSS background, can be gradient) */
  splitTextPanelBg: string;
  /** Moodboard 4th cell label area */
  moodboardLabelBg: string;
  moodboardLabelText: string;
  /** Promo full-bleed bg image opacity 0–1 */
  promoImageOpacity: number;
  /** Promo structure: stacked image on light card vs full-bleed image */
  promoVariant: "stacked" | "fullbleed";
  ctaBackground: string;
  ctaText: string;
  /** Tailwind rounded class for CTA pill */
  ctaRadiusClass: string;
  /** CTA presentation (only PromoCard reads this; other templates ignore) */
  cta?: ThemeCta;
  eyebrowStyle: EyebrowStyle;
  /** Optional pill on hero (theme-driven, not layout logic) */
  heroBadge?: { label: string; className?: string; style?: CSSProperties } | null;
  /** Optional vertical accent stripe (e.g. Downtown typography post) */
  typographyStripe?: string | null;
  /** Full promo card background */
  promoCardBackground: string;
  /** Headline colour on promo (often accent for Downtown) */
  promoTitleColor: string;
  /** Grid cell image rounding (CSS) */
  moodboardImageRadius: string;
  /** Small accent dot on promo header row */
  promoHeaderAccentDot: boolean;
  /** Optional “Exclusive”-style chip on promo (Night Luxe) */
  promoMetaChip: { border: string; background: string; text: string } | null;
  /** Body line under promo headline (full-bleed) */
  promoSubtitleForeground: string;
  /** Top row label colour on full-bleed promo */
  promoHeaderForeground: string;
  /** Quote text colour on top of image */
  quoteForeground: string;
  /** Small caption under quote */
  quoteSubtitleForeground: string;
  cornerImageBorder: string;
  /**
   * When present, templates use these resolved Tailwind heading properties
   * instead of branching on theme.id. Set by applyBrandOverrides when
   * a generated theme specifies a headingStyle token.
   */
  headingProps?: {
    weight: string;
    tracking: string;
    transform: string;
    leading: string;
  };
  /**
   * Composition token — driven by the generated brand theme.
   * 'left'   → editorial, bottom-left anchored copy (default for all base themes).
   * 'center' → campaigns/promo centred copy (friendly, warm, accessible brands).
   */
  textAlign?: "left" | "center";
  /** How strongly image-led layouts should prioritise user photography. */
  photoDominance?: "high" | "balanced" | "low";
  /** How visible logo/handle chrome should be in rendered exports. */
  logoTreatment?: "hidden" | "subtle" | "visible";
  /** Heading case preference inferred from references. */
  textCase?: "sentence" | "uppercase" | "lowercase";
  /** Label / eyebrow typography inferred from references. */
  labelCategory?: BrandLabelCategory;
  /** Overall whitespace density inferred from references. */
  density?: "airy" | "balanced" | "compact";
  /** Whether references drove the look more than raw brand kit tokens. */
  referenceInfluence?: "low" | "medium" | "high";
  /** Fine-grained reference-derived style controls. */
  headingScale?: BrandHeadingScale;
  headingWeight?: BrandHeadingWeight;
  letterSpacing?: BrandLetterSpacing;
  layoutMood?: BrandLayoutMood;
  textPlacement?: BrandTextPlacement;
  imageFrameStyle?: BrandImageFrameStyle;
  imageCropStyle?: BrandImageCropStyle;
  overlayStrength?: BrandOverlayStrength;
  borderWeight?: BrandBorderWeight;
  brandMarkPosition?: BrandMarkPosition;
  ctaStyle?: BrandCtaStyle;
  /** Controlled style world inferred from references. Templates may render different skins for each world. */
  visualWorldId?: BrandVisualWorldId;
  visualWorldConfidence?: number;
  visualWorldNotes?: string;
  visualWorldTraits?: string[];
  selectedReferenceDirection?: string;
  tailwindOverrides?: {
    containerClass?: string;
    headingClass?: string;
    cardClass?: string;
  };
};

export type TemplateContentProps = {
  theme: Theme;
  title?: string;
  subtitle?: string;
  image?: string;
  images?: string[];
  eyebrow?: string;
  cta?: string;
  /** Locked art-directed recipe, e.g. y2k_magazine_cover_photo. */
  visualRecipeId?: string;
  /** Secondary label (e.g. Night Luxe “Exclusive” pill) */
  meta?: string;
};

/** CSS `filter` string for all images in the toggled template canvas */
export function themeImageFilter(theme: Theme): string {
  const { brightness, contrast, saturation, blur } = theme.image;
  const blurPx = blur === 0 ? "0px" : `${blur}px`;
  return `brightness(${brightness}) contrast(${contrast}) saturate(${saturation}) blur(${blurPx})`;
}
