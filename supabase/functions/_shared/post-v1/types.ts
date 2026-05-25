export type LayoutFamily = 'editorial-minimal' | 'bold-promo' | 'cool-girl';

export type LayoutTemplate = 'float' | 'bottom-strip' | 'announcement' | 'duo';

export type BrandDNA = {
  businessName: string;
  primary: string;
  secondary: string;
  accent: string;
  text: string;
  fontFamily: string;
  vibeKeywords: string[];
  instagramHandle?: string | null;
  logoUrl?: string | null;
  /** When set to a valid hex, overrides family headline colour on all V1 templates. */
  text_color?: string | null;
};

export type PostConfig = {
  family: LayoutFamily;
  template: LayoutTemplate;
  headline: string;
  supportingCopy: string;
  offer: string;
  cta: string;
  alignment: 'left' | 'center' | 'left-heavy' | 'split';
  emphasisStyle: 'none' | 'underline' | 'label' | 'block';
  offerStyle: 'inline' | 'badge' | 'slab';
};

export type PostRenderInput = {
  brand: BrandDNA;
  config: PostConfig;
  heroUrl?: string | null;
  /** Second hero slot for `duo` templates */
  heroUrl2?: string | null;
};

