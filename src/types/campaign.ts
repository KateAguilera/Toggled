/**
 * Campaign v2 Type Definitions
 * 
 * This file contains all type definitions for the v2 templates system.
 * These types are being introduced incrementally without behavioral changes.
 * 
 * Note: This is a parallel type system to the existing v1 system.
 * The existing templates in creativeTemplates.ts continue to work as-is.
 * 
 * @see src/config/creativeTemplates.ts for v1 template definitions
 */

// ============================================================
// Brand Settings
// ============================================================

export type BrandSettings = {
  primary: string;
  secondary: string;
  accent: string;
  neutral: string;
  brand_name?: string;
  fontFamily?: string;
  toneOfVoice?: string;
};

// ============================================================
// Social Copy
// ============================================================

export type SocialCopy = {
  id: string;
  platform: 'instagram' | 'facebook' | 'linkedin';
  variant: 'short' | 'long' | 'story' | 'carousel';
  text: string;
};

// ============================================================
// Creative Data
// ============================================================

export type CreativeData = {
  heading_1?: string;
  heading_2?: string;
  body?: string;
  description?: string;
  cta?: string;
  image_main?: string;
  icon_main?: string;
  extra?: Record<string, string>;
};

// ============================================================
// Layer Definitions
// ============================================================

export type LayerRole =
  | 'heading_1'
  | 'heading_2'
  | 'body'
  | 'cta'
  | 'image_main'
  | 'icon_main'
  | 'background';

export type BrandColorRole =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'neutral'
  | 'none';

export type LayerType = 'text' | 'svg' | 'image' | 'icon';

export type LayerDefinition = {
  id: string;
  type: LayerType;
  role: LayerRole;
  editable: boolean;
  lockedLayout: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;

  // Text-specific properties
  textBind?: keyof CreativeData;
  defaultText?: string;
  fontFamily?: string;
  fontWeight?: number | string;
  fontSize?: number;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: 'left' | 'center' | 'right';
  maxChars?: number;
  minFontSize?: number;
  maxFontSize?: number;

  // SVG-specific properties
  svgContent?: string;

  // Image-specific properties
  imgBind?: keyof CreativeData;
  defaultImage?: string;

  // Icon-specific properties
  iconBind?: keyof CreativeData;
  defaultIcon?: string;

  // Color properties
  brandColorRole?: BrandColorRole;
  isBrandColour?: boolean;
  defaultColor?: string;

  // Visibility
  industryVisibility?: string[];
};

// ============================================================
// Creative Template (v2)
// ============================================================

export type CreativeTemplate = {
  id: string;
  name: string;
  aspectRatio: string;
  canvasWidth: number;
  canvasHeight: number;
  description: string;
  templateVersion: 'v1' | 'v2';
  layers: LayerDefinition[];
};

// ============================================================
// Creative Instance
// ============================================================

export type CreativeInstance = {
  id: string;
  templateId: string;
  data: CreativeData;
};

// ============================================================
// Industry Configuration
// ============================================================

export type IndustryConfig = {
  id: string;
  name: string;
  iconDefaults?: Partial<Record<'icon_main', string>>;
  imageDefaults?: Partial<Record<'image_main', string>>;
  textDefaults?: Partial<CreativeData>;
  aiProfile?: {
    toneOfVoice: string;
    keywords: string[];
    avoidWords: string[];
    imageSubjects: string[];
    imageStyle: string;
  };
};

// ============================================================
// Campaign (v2)
// ============================================================

export type Campaign = {
  id: string;
  name: string;
  industry: string;
  templatesVersion: 'v1' | 'v2';
  brandSettings: BrandSettings;
  creatives: CreativeInstance[];
  socialCopy: SocialCopy[];
};


