import type {
  BrandBorderWeight,
  BrandCtaStyle,
  BrandHeadingScale,
  BrandHeadingWeight,
  BrandImageCropStyle,
  BrandImageFrameStyle,
  BrandLabelCategory,
  BrandLayoutMood,
  BrandLetterSpacing,
  BrandMarkPosition,
  BrandOverlayStrength,
  BrandTextPlacement,
  BrandVisualWorldId,
} from "@/types/theme";

export type {
  BrandImageCropStyle,
  BrandImageFrameStyle,
} from "@/types/theme";

export type HeadingStyle =
  | "light-editorial"
  | "bold-uppercase"
  | "modern-medium"
  | "serif-elegant"
  | "heavy-condensed";

export type BrandTailwindOverrides = {
  containerClass?: string;
  headingClass?: string;
  cardClass?: string;
};

export type RawGeneratedThemeCache = Partial<Record<string, unknown>>;

export type BrandStyleCacheEntry = {
  id: string;
  label: string;
  source: "brand_defaults" | "style_reference";
  referenceUrl: string | null;
  contributingReferenceUrls?: string[];
  profile: RawGeneratedThemeCache;
};

export type BrandStyleProfileCacheV2 = {
  schemaVersion: 2;
  activeStyleId: string;
  styles: BrandStyleCacheEntry[];
  generatedAt?: string;
};

export type BrandOverrides = {
  primaryColor?: string;
  secondaryColor?: string;
  fontFamily?: string;
  backgroundColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  accentColor?: string;
  surfaceColor?: string;
  borderColor?: string;
  heroOverlay?: string;
  promoVariant?: "stacked" | "fullbleed";
  ctaRadiusClass?: string;
  radiusCard?: string;
  innerSpacing?: number;
  headingStyle?: HeadingStyle;
  imageBrightness?: number;
  imageContrast?: number;
  imageSaturation?: number;
  textAlign?: "left" | "center";
  photoDominance?: "high" | "balanced" | "low";
  logoTreatment?: "hidden" | "subtle" | "visible";
  textCase?: "sentence" | "uppercase" | "lowercase";
  labelCategory?: BrandLabelCategory;
  density?: "airy" | "balanced" | "compact";
  referenceInfluence?: "low" | "medium" | "high";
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
  visualWorldId?: BrandVisualWorldId;
  visualWorldConfidence?: number;
  visualWorldNotes?: string;
  visualWorldTraits?: string[];
  selectedReferenceDirection?: string;
  typographyCategory?: string;
  bodyTextTreatment?: string;
  layoutFamily?: string;
  contentDensity?: string;
  imageTreatment?: string;
  contrastLevel?: string;
  secondaryAccentColor?: string;
  motifCompositionRules?: string[];
  tailwindOverrides?: BrandTailwindOverrides;
  harmonizeImagesEnabled?: boolean;
};

export type GeneratedThemeCache = RawGeneratedThemeCache & {
  baseThemeId?: "studio-minimal" | "downtown-muse" | "night-luxe" | "editorial-luxury";
  generatedAt?: string;
};
