/**
 * Creative Template Definitions
 * 
 * Templates define the STRUCTURE/LAYOUT of creatives as JSON blueprints.
 * They specify WHERE elements go, HOW they're styled, and WHAT data they bind to.
 * The CreativeRenderer uses these templates to render the final visual output.
 * 
 * =============================================================================
 * STANDARD COLOR BINDINGS FOR TEMPLATES
 * =============================================================================
 * 
 * All templates should use these bindings for brand customization:
 * 
 * BACKGROUNDS:
 * - backgroundColorBind: 'creative.cta_bg_color' → uses brand primary_colour
 * - Fallback: template's original backgroundColor
 * 
 * HEADER TEXT:
 * - textColorBind: 'creative.header_color' → uses brand secondary_colour
 * - Fallback: template's original textColor
 * 
 * CTA/ACCENT ELEMENTS:
 * - backgroundColorBind: 'creative.cta_bg_color' → uses brand primary_colour
 * - textColorBind: 'creative.cta_text_color' → typically white for contrast
 * 
 * GRADIENTS:
 * - Do NOT bind gradients; they should remain as designed
 * 
 * DECORATIVE ELEMENTS:
 * - Static decorative text/shapes should NOT be bound
 * 
 * When creating a new template:
 * 1. Read the standard binding names above
 * 2. Add backgroundColorBind / textColorBind to appropriate layers
 * 3. Set fallback colors in backgroundColor / textColor
 * 4. Edge function automatically applies brand colors - no code changes needed
 * =============================================================================
 */

// Import SVG template constants
import { svgTemplates } from './svgTemplates';

export type TemplateLayerType = 'background' | 'image' | 'text' | 'button' | 'logo' | 'shape' | 'icon' | 'svg';

export interface TemplateLayer {
  id: string;
  type: TemplateLayerType;
  bind?: string; // e.g. "creative.header_text", "creative.background_image_url"
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  zIndex?: number;
  
  // Text-specific
  fontSize?: number;
  fontWeight?: number | string;
  fontFamily?: string;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: 'left' | 'center' | 'right';
  textTransform?: 'uppercase' | 'lowercase' | 'capitalize' | 'none';
  staticText?: string; // For static labels (e.g. "LOADING...")
  maxWidth?: number;
  
  // Styling
  borderRadius?: number;
  paddingX?: number;
  paddingY?: number;
  backgroundColor?: string; // For shapes with fixed colors
  backgroundGradient?: string; // CSS gradient string (e.g. "linear-gradient(180deg, #F9A8D4 0%, #EC4899 100%)")
  boxShadow?: string; // Optional box shadow for cards/shapes
  borderColor?: string; // Static border color (fallback when no bind)
  
  // Alignment helpers
  horizontalAlign?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'center' | 'bottom';
  
  // For shapes/buttons with dynamic colors
  backgroundColorBind?: string; // e.g. "creative.cta_bg_color"
  textColorBind?: string;       // e.g. "creative.cta_text_color"
  textColor?: string;           // Static fallback text color (used if textColorBind resolves to null)
  showIfBind?: string;          // e.g. "creative.show_cta"
  
  // NEW: Visual styling
  opacity?: number;
  rotation?: number; // Rotation in degrees (e.g. -25, 15, etc.)
  borderWidth?: number;
  borderColorBind?: string;
  objectFit?: 'cover' | 'contain' | 'fill';
  staticImageUrl?: string; // For static decorative images (e.g. icons)
  imageUrl?: string;       // Alias used in some specs; treated same as staticImageUrl
  fallbackBackgroundColor?: string;
  
  // NEW: Text handling
  maxLines?: number;
  truncate?: boolean;
  maxChars?: number;
  noTextShadow?: boolean; // Disable text shadow for light backgrounds

  // NEW: Metadata for roles/editability/branding
  role?: 'background' | 'shape' | 'headline' | 'subheadline' | 'body' | 'cta' | 'decorative-text' | 'logo' | 'hero-image' | 'heading_1' | 'heading_2' | 'image_main';
  editable?: boolean; // true if content is user/AI editable
  brandColorRole?: 'primary' | 'secondary' | 'accent' | 'none';
  isBrandColour?: boolean; // shorthand for brand-mapped layer
  imageReplaceable?: boolean; // true if image can be swapped
  imageStyleTag?: string; // e.g. "photo", "flat-graphic", "3d-render"
  lockedLayout?: boolean; // true if position/size is locked
  
  // V2 Template fields
  svgContent?: string; // SVG content for svg layers
  textBind?: string; // V2 text binding (e.g. 'heading_1', 'body', 'cta')
  defaultText?: string; // Default text content for V2 templates
  defaultColor?: string; // Default color for V2 templates
  minFontSize?: number; // Minimum font size for responsive text
  maxFontSize?: number; // Maximum font size for responsive text
  imgBind?: string; // V2 image binding (e.g. 'image_main')
  defaultImage?: string; // Default image URL for V2 templates
  textShadow?: string; // CSS text shadow
  fontStyle?: 'normal' | 'italic' | 'oblique'; // Font style
}

export interface CreativeTemplate {
  id: string;
  name: string;
  aspectRatio: '1080x1350';
  description: string;
  occasion?: string; // Theme/occasion context for AI generation
  canvasWidth: number;
  canvasHeight: number;
  templateVersion?: 'v1' | 'v2'; // Template version flag (defaults to v1 for backwards compatibility)
  layers: TemplateLayer[];
}

/**
 * Template Registry
 * Maps template IDs to their definitions
 */
export const creativeTemplates: Record<string, CreativeTemplate> = {

  // ============================================================
  // TEMPLATE 0: Love Mode Card – Toggle Switch Style (Figma Export)
  // ============================================================
  'valentines_lovemode_card': {
    id: 'valentines_lovemode_card',
    name: "Valentine's Love Mode Card",
    aspectRatio: '1080x1350',
    description: 'Love mode toggle card with white floating card on bold pink background.',
    occasion: "Valentine's Day - Perfect for romantic promotions, love-themed offers, and couple-focused campaigns.",
    canvasWidth: 1080,
    canvasHeight: 1350,
    templateVersion: 'v1',
    layers: [
      // 1) Full pink background - Brand customizable
      {
        id: 'bg',
        type: 'shape',
        role: 'background',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'primary',
        isBrandColour: true,
        x: 0,
        y: 0,
        width: 1080,
        height: 1350,
        zIndex: 0,
        backgroundColorBind: 'creative.cta_bg_color', // Brand primary_colour
        backgroundColor: '#EC4899', // Fallback: Figma pink
      },

      // 2) White card in the centre (always white, not brand customizable)
      {
        id: 'card',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 300,
        y: 640,
        width: 480,
        height: 159,
        zIndex: 10,
        backgroundColor: '#FFFFFF',
        borderRadius: 0,
        boxShadow: '0px 10px 60px rgba(0, 0, 0, 0.3), 0px 1px 6px rgba(0, 0, 0, 0.2)',
      },

      // 3) Heart icon above the card
      // Positioned 200px from left edge of card, 30px above card top
      {
        id: 'heart',
        type: 'image',
        staticImageUrl: '/assets/valentines-heart.svg',
        role: 'hero-image',
        imageReplaceable: false,
        imageStyleTag: 'flat-graphic',
        lockedLayout: true,
        editable: false,
        x: 500,  // 300 (card left) + 200
        y: 610,  // 640 (card top) - 30
        width: 80,
        height: 80,
        zIndex: 20,
        objectFit: 'contain',
        opacity: 1,
      },

      // 4) "Love mode:" text (binds to header_text)
      // Fixed dark text color (#101828) as per Figma, not brand customizable
      {
        id: 'header-text',
        type: 'text',
        bind: 'creative.header_text',
        role: 'headline',
        editable: true,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 364,  // 300 (card) + 64 (padding)
        y: 688,  // 640 (card) + 48 (top padding) - 0.5
        width: 207,
        height: 63,
        zIndex: 30,
        fontFamily: 'Tinos',
        fontSize: 42,
        fontWeight: 400,
        lineHeight: 63,
        letterSpacing: 0.5,
        textAlign: 'left',
        textColor: '#101828', // Fixed dark text per Figma
        noTextShadow: true,
      },

      // 5) Toggle pill background - Brand customizable
      {
        id: 'toggle-pill',
        type: 'shape',
        role: 'shape',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'primary',
        isBrandColour: true,
        width: 90,
        height: 60,
        x: 612,  // 300 (card) + 64 (padding) + 248 (offset)
        y: 690,  // 640 (card) + 48 (padding) + 2
        zIndex: 30,
        backgroundColorBind: 'creative.cta_bg_color', // Brand primary_colour
        backgroundColor: '#EC4899', // Fallback: Figma pink
        borderRadius: 9999,
        borderWidth: 2,
        opacity: 1,
      },

      // 6) Toggle text ("on")
      // Fixed white text color as per Figma, not brand customizable
      {
        id: 'toggle-text',
        type: 'text',
        bind: 'creative.cta_text',
        role: 'cta',
        editable: true,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 630,  // 612 (pill left) + 18
        y: 696,  // 690 (pill top) + 6
        width: 33,
        height: 48,
        zIndex: 40,
        fontFamily: 'Tinos',
        fontSize: 32,
        fontWeight: 400,
        lineHeight: 48,
        letterSpacing: 0.5,
        textAlign: 'left',
        textColor: '#FFFFFF', // Fixed white text per Figma
        noTextShadow: true,
      },

      // 7) Toggle knob (white circle, always white)
      {
        id: 'toggle-knob',
        type: 'shape',
        role: 'shape',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        width: 28,
        height: 28,
        x: 664,  // 612 (pill left) + 52
        y: 706,  // 690 (pill top) + 16
        zIndex: 50,
        backgroundColor: '#FFFFFF',
        borderRadius: 9999,
        boxShadow: '0px 4px 6px -1px rgba(0,0,0,0.1), 0px 2px 4px -2px rgba(0,0,0,0.1)',
        opacity: 1,
      },

      // 8) Brand Logo (bottom-right default)
      {
        id: 'logo',
        type: 'logo',
        bind: 'brand.logo_url',
        role: 'logo',
        editable: false,
        lockedLayout: false,
        x: 880,  // Bottom-right corner
        y: 1200,
        width: 160,
        height: 120,
        zIndex: 100,
        opacity: 0.9,
        showIfBind: 'creative.show_logo',
      },
    ],
  },
  
  // ============================================================
  // TEMPLATE 1: Treat Yourself – Hero Teaser (Pinterest Spec)
  // ============================================================
  'valentines_teaser_treat_yourself': {
    id: 'valentines_teaser_treat_yourself',
    name: 'Valentine\'s Teaser - Treat Yourself',
    aspectRatio: '1080x1350',
    description: 'Hero teaser with ultra-large centered headline and dark overlay.',
    occasion: "Valentine's Day - Ideal for self-love campaigns, treat yourself promotions, and empowering Valentine's messaging.",
    canvasWidth: 1080,
    canvasHeight: 1350,
    templateVersion: 'v1',
    layers: [
      // Background
      {
        id: 'bg',
        type: 'background',
        bind: 'creative.background_image_url',
        x: 0,
        y: 0,
        width: 1080,
        height: 1350,
        fallbackBackgroundColor: '#111111',
        zIndex: 0,
      },
      // Overlay
      {
        id: 'overlay',
        type: 'shape',
        x: 0,
        y: 0,
        width: 1080,
        height: 1350,
        backgroundColor: 'rgba(0,0,0,0.20)',
        zIndex: 5,
      },
      // Header text
      {
        id: 'header',
        type: 'text',
        bind: 'creative.header_text',
        x: 90,
        y: 480,
        width: 900,
        height: 300,
        fontSize: 140,
        fontWeight: 800,
        lineHeight: 1.0,
        textAlign: 'center',
        textColorBind: 'creative.header_color',
        zIndex: 10,
        maxLines: 3,
        showIfBind: 'creative.show_header',
      },
      // Logo
      {
        id: 'logo',
        type: 'logo',
        bind: 'brand.logo_url',
        x: 900,
        y: 1170,
        width: 160,
        height: 160,
        opacity: 0.8,
        zIndex: 15,
        showIfBind: 'creative.show_logo',
      },
    ],
  },
  
  // ============================================================
  // TEMPLATE 2: Sale Promo – Gradient with Loading Bar (Figma Export)
  // ============================================================
  'valentines_offer_special_grid': {
    id: 'valentines_offer_special_grid',
    name: 'Valentine\'s Sale Promo',
    aspectRatio: '1080x1350',
    description: 'Bold gradient background with loading bar, big sale headline, and CTA.',
    occasion: "Valentine's Day - Great for flash sales, special Valentine's offers, discount promotions, and limited-time deals.",
    canvasWidth: 1080,
    canvasHeight: 1350,
    templateVersion: 'v1',
    layers: [
      // A) Gradient background - Brand customizable (solid color overrides gradient)
      {
        id: 'gradient-bg',
        type: 'shape',
        role: 'background',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'primary',
        isBrandColour: true,
        x: 0,
        y: 0,
        width: 1080,
        height: 1350,
        backgroundColorBind: 'creative.cta_bg_color', // Brand color overrides gradient
        backgroundGradient: 'linear-gradient(180deg, #F9A8D4 0%, #F472B6 50%, #EC4899 100%)', // Fallback
        zIndex: 0,
      },
      // B) Loading label "LOADING..."
      {
        id: 'loading-label',
        type: 'text',
        staticText: 'LOADING...',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 340,
        y: 80,
        width: 400,
        height: 40,
        fontSize: 36,
        fontFamily: 'Cousine, monospace',
        fontWeight: 400,
        lineHeight: 1,
        letterSpacing: 4.8,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColor: '#FFFFFF',
        zIndex: 5,
      },
      // C) Loading bar outer (pill shape)
      {
        id: 'loading-bar-outer',
        type: 'shape',
        role: 'shape',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 205,
        y: 130,
        width: 670,
        height: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        borderWidth: 2,
        borderRadius: 11,
        zIndex: 3,
      },
      // D) Loading bar inner (filled portion ~80%)
      {
        id: 'loading-bar-inner',
        type: 'shape',
        role: 'shape',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 207,
        y: 132,
        width: 536,
        height: 18,
        backgroundColor: 'rgba(255, 255, 255, 0.6)',
        borderRadius: 9,
        zIndex: 4,
      },
      // E) Main sale headline - bound to creative.header_text
      {
        id: 'sale-headline',
        type: 'text',
        bind: 'creative.header_text',
        role: 'headline',
        editable: true,
        lockedLayout: true,
        brandColorRole: 'secondary',
        isBrandColour: true,
        x: 90,
        y: 380,
        width: 900,
        height: 600,
        fontSize: 140,
        fontFamily: 'Arimo, sans-serif',
        fontWeight: 400,
        lineHeight: 1.0,
        letterSpacing: -2,
        textAlign: 'center',
        horizontalAlign: 'center',
        textTransform: 'uppercase',
        textColorBind: 'creative.header_color',
        textColor: '#F5A7CF',
        zIndex: 10,
        showIfBind: 'creative.show_header',
      },
      // F) Secondary line "+ FREE SHIPPING" - bound to creative.content_text
      {
        id: 'secondary-line',
        type: 'text',
        bind: 'creative.content_text',
        role: 'body',
        editable: true,
        lockedLayout: true,
        brandColorRole: 'secondary',
        isBrandColour: true,
        x: 140,
        y: 1058,
        width: 800,
        height: 60,
        fontSize: 40,
        fontFamily: 'Arimo, sans-serif',
        fontWeight: 400,
        lineHeight: 1.5,
        letterSpacing: 6,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColorBind: 'creative.description_color',
        textColor: '#FFFFFF',
        zIndex: 10,
      },
      // G) CTA "Shop Now" - bound to creative.cta_text
      {
        id: 'cta-text',
        type: 'text',
        bind: 'creative.cta_text',
        role: 'cta',
        editable: true,
        lockedLayout: true,
        brandColorRole: 'accent',
        isBrandColour: true,
        x: 340,
        y: 1150,
        width: 400,
        height: 72,
        fontSize: 48,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 500,
        lineHeight: 1.5,
        letterSpacing: 0.35,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColorBind: 'creative.cta_text_color',
        textColor: '#7C2D4B',
        zIndex: 10,
        showIfBind: 'creative.show_cta',
      },
      // H) CTA underline - Brand customizable
      {
        id: 'cta-underline',
        type: 'shape',
        role: 'shape',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'accent',
        isBrandColour: true,
        x: 432,
        y: 1218,
        width: 216,
        height: 4,
        backgroundColorBind: 'creative.cta_text_color', // Matches CTA text color
        backgroundColor: '#7C2D4B', // Fallback: original dark pink
        zIndex: 9,
      },
      // I) Brand Logo
      {
        id: 'logo',
        type: 'logo',
        bind: 'brand.logo_url',
        role: 'logo',
        editable: false,
        lockedLayout: true,
        imageReplaceable: false,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 880,
        y: 1210,
        width: 160,
        height: 80,
        opacity: 0.8,
        zIndex: 60,
        showIfBind: 'creative.show_logo',
      },
    ],
  },
  
  // ============================================================
  // TEMPLATE 3: Secret Valentine's Offer (Pinterest Spec)
  // ============================================================
  'valentines_lastcall_minimal': {
    id: 'valentines_lastcall_minimal',
    name: 'Valentine\'s Last Call - Minimal',
    aspectRatio: '1080x1350',
    description: 'Left-aligned header with rounded image card and ribbon accent.',
    occasion: "Valentine's Day - Perfect for last-minute Valentine's reminders, urgency-driven campaigns, and final call promotions.",
    canvasWidth: 1080,
    canvasHeight: 1350,
    templateVersion: 'v1',
    layers: [
      // Background
      {
        id: 'bg',
        type: 'shape',
        role: 'background',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 0,
        y: 0,
        width: 1080,
        height: 1350,
        backgroundColor: '#FCE5E9',
        zIndex: 0,
      },
      // Header
      {
        id: 'header',
        type: 'text',
        bind: 'creative.header_text',
        role: 'headline',
        editable: true,
        lockedLayout: true,
        brandColorRole: 'secondary',
        isBrandColour: true,
        x: 80,
        y: 170,
        width: 920,
        height: 220,
        fontSize: 78,
        fontWeight: 600,
        lineHeight: 1.1,
        textAlign: 'left',
        textColorBind: 'creative.header_color',
        zIndex: 5,
        maxLines: 3,
        showIfBind: 'creative.show_header',
      },
      // Image
      {
        id: 'image',
        type: 'image',
        bind: 'creative.background_image_url',
        role: 'hero-image',
        editable: true,
        imageReplaceable: true,
        imageStyleTag: 'photo',
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 80,
        y: 460,
        width: 920,
        height: 560,
        borderRadius: 20,
        objectFit: 'cover',
        zIndex: 4,
      },
      // Ribbon (decorative, fixed asset)
      {
        id: 'ribbon',
        type: 'image',
        staticImageUrl: '/assets/placeholder.svg',
        role: 'shape',
        editable: false,
        imageReplaceable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 40,
        y: 900,
        width: 260,
        height: 260,
        zIndex: 10,
      },
      // Logo
      {
        id: 'logo',
        type: 'logo',
        bind: 'brand.logo_url',
        role: 'logo',
        editable: false,
        lockedLayout: true,
        imageReplaceable: false,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 860,
        y: 1210,
        width: 200,
        height: 80,
        opacity: 0.8,
        zIndex: 9,
        showIfBind: 'creative.show_logo',
      },
    ],
  },

  // ============================================================
  // TEMPLATE 4: Scattered SALE Background (Figma Export)
  // ============================================================
  'valentines_scattered_sale': {
    id: 'valentines_scattered_sale',
    name: "Valentine's Scattered Sale",
    aspectRatio: '1080x1350',
    description: 'Bold sale promotion with scattered SALE text and central discount headline.',
    occasion: "Valentine's Day - Ideal for big Valentine's sales, percentage-off promotions, and attention-grabbing discount campaigns.",
    canvasWidth: 1080,
    canvasHeight: 1350,
    templateVersion: 'v1',
    layers: [
      // 1) Background gradient (pink tones) - Brand customizable (solid color overrides gradient)
      {
        id: 'bg',
        type: 'shape',
        x: 0,
        y: 0,
        width: 1080,
        height: 1350,
        zIndex: 0,
        backgroundColorBind: 'creative.cta_bg_color', // Brand color overrides gradient
        backgroundGradient: 'linear-gradient(180deg, rgba(236, 72, 153, 0.59) 0%, rgba(236, 72, 153, 0.33) 50%, #FCCEE8 100%)', // Fallback
      },

      // 2) Scattered SALE labels (decorative background noise)
      // Top-left area
      {
        id: 'sale-1',
        type: 'text',
        staticText: 'SALE',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: -60,
        y: 80,
        width: 400,
        height: 150,
        zIndex: 1,
        fontFamily: 'Inter',
        fontWeight: 900,
        fontSize: 120,
        letterSpacing: 6,
        textColor: '#EC4899',
        rotation: -15,
        opacity: 0.7,
        noTextShadow: true,
      },
      {
        id: 'sale-2',
        type: 'text',
        staticText: 'SALE',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 200,
        y: -20,
        width: 400,
        height: 150,
        zIndex: 1,
        fontFamily: 'Inter',
        fontWeight: 900,
        fontSize: 100,
        letterSpacing: 6,
        textColor: 'rgba(251, 100, 182, 0.66)',
        rotation: 12,
        opacity: 0.6,
        noTextShadow: true,
      },
      // Top-right area
      {
        id: 'sale-3',
        type: 'text',
        staticText: 'SALE',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 700,
        y: 50,
        width: 400,
        height: 150,
        zIndex: 1,
        fontFamily: 'Inter',
        fontWeight: 900,
        fontSize: 110,
        letterSpacing: 6,
        textColor: 'rgba(255, 51, 102, 0.49)',
        rotation: 20,
        opacity: 0.5,
        noTextShadow: true,
      },
      {
        id: 'sale-4',
        type: 'text',
        staticText: 'SALE',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 850,
        y: 200,
        width: 400,
        height: 150,
        zIndex: 1,
        fontFamily: 'Inter',
        fontWeight: 900,
        fontSize: 90,
        letterSpacing: 6,
        textColor: '#EC4899',
        rotation: -25,
        opacity: 0.4,
        noTextShadow: true,
      },
      // Left side mid
      {
        id: 'sale-5',
        type: 'text',
        staticText: 'SALE',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: -80,
        y: 450,
        width: 400,
        height: 150,
        zIndex: 1,
        fontFamily: 'Inter',
        fontWeight: 900,
        fontSize: 100,
        letterSpacing: 6,
        textColor: 'rgba(251, 100, 182, 0.66)',
        rotation: 18,
        opacity: 0.5,
        noTextShadow: true,
      },
      // Right side mid
      {
        id: 'sale-6',
        type: 'text',
        staticText: 'SALE',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 800,
        y: 550,
        width: 400,
        height: 150,
        zIndex: 1,
        fontFamily: 'Inter',
        fontWeight: 900,
        fontSize: 95,
        letterSpacing: 6,
        textColor: '#EC4899',
        rotation: -12,
        opacity: 0.55,
        noTextShadow: true,
      },
      // Bottom-left area
      {
        id: 'sale-7',
        type: 'text',
        staticText: 'SALE',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: -40,
        y: 1100,
        width: 400,
        height: 150,
        zIndex: 1,
        fontFamily: 'Inter',
        fontWeight: 900,
        fontSize: 115,
        letterSpacing: 6,
        textColor: 'rgba(255, 51, 102, 0.49)',
        rotation: 22,
        opacity: 0.45,
        noTextShadow: true,
      },
      {
        id: 'sale-8',
        type: 'text',
        staticText: 'SALE',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 150,
        y: 1200,
        width: 400,
        height: 150,
        zIndex: 1,
        fontFamily: 'Inter',
        fontWeight: 900,
        fontSize: 100,
        letterSpacing: 6,
        textColor: '#EC4899',
        rotation: -8,
        opacity: 0.6,
        noTextShadow: true,
      },
      // Bottom-right area
      {
        id: 'sale-9',
        type: 'text',
        staticText: 'SALE',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 700,
        y: 1050,
        width: 400,
        height: 150,
        zIndex: 1,
        fontFamily: 'Inter',
        fontWeight: 900,
        fontSize: 105,
        letterSpacing: 6,
        textColor: 'rgba(251, 100, 182, 0.66)',
        rotation: -20,
        opacity: 0.5,
        noTextShadow: true,
      },
      {
        id: 'sale-10',
        type: 'text',
        staticText: 'SALE',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        brandColorRole: 'none',
        isBrandColour: false,
        x: 820,
        y: 1180,
        width: 400,
        height: 150,
        zIndex: 1,
        fontFamily: 'Inter',
        fontWeight: 900,
        fontSize: 90,
        letterSpacing: 6,
        textColor: '#EC4899',
        rotation: 15,
        opacity: 0.4,
        noTextShadow: true,
      },

      // 3) Main header ("20% OFF") - centered
      {
        id: 'header',
        type: 'text',
        bind: 'creative.header_text',
        role: 'headline',
        editable: true,
        lockedLayout: true,
        brandColorRole: 'secondary',
        isBrandColour: true,
        x: 90,
        y: 580,
        width: 900,
        height: 200,
        zIndex: 10,
        fontFamily: 'Inter',
        fontWeight: 900,
        fontSize: 108,
        letterSpacing: 10.8,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColorBind: 'creative.header_color',
        textColor: '#000000',
        noTextShadow: true,
        showIfBind: 'creative.show_header',
      },

      // 4) Optional CTA text below header
      {
        id: 'cta',
        type: 'text',
        bind: 'creative.cta_text',
        role: 'cta',
        editable: true,
        lockedLayout: true,
        brandColorRole: 'accent',
        isBrandColour: true,
        x: 90,
        y: 720,
        width: 900,
        height: 60,
        zIndex: 10,
        fontFamily: 'Inter',
        fontWeight: 600,
        fontSize: 32,
        letterSpacing: 2,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColorBind: 'creative.cta_text_color',
        textColor: '#000000',
        noTextShadow: true,
        showIfBind: 'creative.show_cta',
      },

      // 5) Brand Logo (bottom-right default)
      {
        id: 'logo',
        type: 'logo',
        bind: 'brand.logo_url',
        role: 'logo',
        editable: false,
        lockedLayout: false,
        x: 880,
        y: 1200,
        width: 160,
        height: 120,
        zIndex: 100,
        opacity: 0.9,
        showIfBind: 'creative.show_logo',
      },
    ],
  },

  // ============================================================
  // MONTHLY RESET CAMPAIGN TEMPLATES
  // ============================================================

  // Template 1: "Take What You Need"
  'monthly_reset_take_what_you_need': {
    id: 'monthly_reset_take_what_you_need',
    name: 'Monthly Reset - Take What You Need',
    aspectRatio: '1080x1350',
    description: 'Paper flyer with tear-off service strips at the bottom.',
    occasion: 'Monthly Reset - Perfect for service offerings, resource promotions, and modular service showcases.',
    canvasWidth: 1080,
    canvasHeight: 1350,
    templateVersion: 'v1',
    layers: [
      // Background - Brand customizable
      {
        id: 'bg',
        type: 'shape',
        role: 'background',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'primary',
        isBrandColour: true,
        x: 0,
        y: 0,
        width: 1080,
        height: 1350,
        zIndex: 0,
        backgroundColorBind: 'creative.cta_bg_color',
        backgroundColor: '#EA2B45', // Fallback red
      },
      // Paper flyer background
      {
        id: 'paper-bg',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'secondary',
        isBrandColour: true,
        x: 77,
        y: 145,
        width: 900,
        height: 570,
        zIndex: 1,
        backgroundColorBind: 'creative.header_color',
        backgroundColor: '#FFEEF2', // Fallback light pink
        borderRadius: 20,
      },
      // Main headline line 1
      {
        id: 'headline-1',
        type: 'text',
        bind: 'creative.header_text',
        role: 'headline',
        editable: true,
        lockedLayout: true,
        brandColorRole: 'secondary',
        isBrandColour: true,
        x: 90,
        y: 350,
        width: 870,
        height: 100,
        zIndex: 10,
        fontFamily: 'DM Serif Display, serif',
        fontSize: 90,
        fontWeight: 400,
        lineHeight: 1.0,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColorBind: 'creative.cta_text_color',
        textColor: '#D9384E',
        noTextShadow: true,
        showIfBind: 'creative.show_header',
      },
      // Service strips container (bottom 8 strips)
      // Strip 1
      {
        id: 'strip-1',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        x: 77,
        y: 715,
        width: 112,
        height: 400,
        zIndex: 5,
        backgroundColorBind: 'creative.header_color',
        backgroundColor: '#FFEEF2',
      },
      {
        id: 'strip-1-text',
        type: 'text',
        staticText: 'DESIGN',
        role: 'body',
        editable: false,
        lockedLayout: true,
        x: 142,
        y: 915,
        width: 400,
        height: 30,
        zIndex: 6,
        fontFamily: 'Inter, sans-serif',
        fontSize: 24,
        fontWeight: 700,
        textAlign: 'center',
        textColorBind: 'creative.cta_text_color',
        textColor: '#D9384E',
        rotation: -90,
        noTextShadow: true,
      },
      // Strip 2
      {
        id: 'strip-2',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        x: 191,
        y: 715,
        width: 112,
        height: 400,
        zIndex: 5,
        backgroundColorBind: 'creative.header_color',
        backgroundColor: '#FFEEF2',
      },
      {
        id: 'strip-2-text',
        type: 'text',
        staticText: 'COPY',
        role: 'body',
        editable: false,
        lockedLayout: true,
        x: 256,
        y: 915,
        width: 400,
        height: 30,
        zIndex: 6,
        fontFamily: 'Inter, sans-serif',
        fontSize: 24,
        fontWeight: 700,
        textAlign: 'center',
        textColorBind: 'creative.cta_text_color',
        textColor: '#D9384E',
        rotation: -90,
        noTextShadow: true,
      },
      // Strip 3 (torn effect - slightly offset)
      {
        id: 'strip-3',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        x: 305,
        y: 765,
        width: 112,
        height: 380,
        zIndex: 5,
        backgroundColorBind: 'creative.header_color',
        backgroundColor: '#FFEEF2',
      },
      {
        id: 'strip-3-text',
        type: 'text',
        staticText: 'BRANDING',
        role: 'body',
        editable: false,
        lockedLayout: true,
        x: 370,
        y: 955,
        width: 400,
        height: 30,
        zIndex: 6,
        fontFamily: 'Inter, sans-serif',
        fontSize: 24,
        fontWeight: 700,
        textAlign: 'center',
        textColorBind: 'creative.cta_text_color',
        textColor: '#D9384E',
        rotation: -90,
        noTextShadow: true,
      },
      // Strips 4-8 (similar pattern)
      {
        id: 'strip-4',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        x: 419,
        y: 715,
        width: 112,
        height: 400,
        zIndex: 5,
        backgroundColorBind: 'creative.header_color',
        backgroundColor: '#FFEEF2',
      },
      {
        id: 'strip-4-text',
        type: 'text',
        staticText: 'WEB',
        role: 'body',
        editable: false,
        lockedLayout: true,
        x: 484,
        y: 915,
        width: 400,
        height: 30,
        zIndex: 6,
        fontFamily: 'Inter, sans-serif',
        fontSize: 24,
        fontWeight: 700,
        textAlign: 'center',
        textColorBind: 'creative.cta_text_color',
        textColor: '#D9384E',
        rotation: -90,
        noTextShadow: true,
      },
      // Logo
      {
        id: 'logo',
        type: 'logo',
        bind: 'brand.logo_url',
        role: 'logo',
        editable: false,
        lockedLayout: false,
        x: 880,
        y: 1200,
        width: 160,
        height: 120,
        zIndex: 100,
        opacity: 0.9,
        showIfBind: 'creative.show_logo',
      },
    ],
  },

  // Template 2: "Running On Fumes" (V2)
  'monthly_reset_running_on_fumes': {
    id: 'monthly_reset_running_on_fumes',
    name: 'Monthly Reset - Running On Fumes',
    aspectRatio: '1080x1350',
    description: 'Coffee cup graphic with burnout messaging.',
    occasion: 'Monthly Reset - Ideal for wellness, self-care, and rest-focused promotions.',
    canvasWidth: 1080,
    canvasHeight: 1350,
    templateVersion: 'v2',
    layers: [
      // Background - Converted to SVG with background + decorative shapes
      {
        id: 'bg',
        type: 'svg',
        role: 'background',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'primary',
        isBrandColour: true,
        x: 0,
        y: 0,
        width: 1080,
        height: 1350,
        zIndex: 0,
        defaultColor: '#EA2B45',
        svgContent: `<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
          <!-- Main background -->
          <rect width="1080" height="1350" fill="#EA2B45"/>
          <!-- Decorative blob shape (secondary brand color) -->
          <rect x="150" y="700" width="780" height="400" rx="200" fill="#FFEEF2" opacity="0.6"/>
          <!-- CTA strip at bottom (secondary brand color) -->
          <rect x="0" y="1150" width="1080" height="200" fill="#FFEEF2"/>
        </svg>`,
      },
      // Static intro text "YOU'VE BEEN"
      {
        id: 'intro',
        type: 'text',
        role: 'heading_2',
        editable: false,
        lockedLayout: true,
        x: 90,
        y: 150,
        width: 900,
        height: 50,
        zIndex: 10,
        textBind: undefined,
        defaultText: "YOU'VE BEEN",
        fontFamily: 'Inter',
        fontSize: 32,
        fontWeight: 700,
        lineHeight: 1.5,
        letterSpacing: 4,
        textAlign: 'center',
        maxChars: 20,
        minFontSize: 24,
        maxFontSize: 36,
        brandColorRole: 'none',
        isBrandColour: false,
        defaultColor: '#FFFFFF',
      },
      // Main headline - "RUNNING ON FUMES?"
      {
        id: 'headline-1',
        type: 'text',
        role: 'heading_1',
        editable: true,
        lockedLayout: true,
        x: 90,
        y: 270,
        width: 900,
        height: 180,
        zIndex: 10,
        textBind: 'heading_1',
        defaultText: 'RUNNING ON\nFUMES?',
        fontFamily: 'DM Serif Display',
        fontSize: 120,
        fontWeight: 400,
        lineHeight: 1.1,
        letterSpacing: 0,
        textAlign: 'center',
        maxChars: 50,
        minFontSize: 80,
        maxFontSize: 140,
        brandColorRole: 'none',
        isBrandColour: false,
        defaultColor: '#FFFFFF',
      },
      // CTA text at bottom
      {
        id: 'cta-text',
        type: 'text',
        role: 'cta',
        editable: true,
        lockedLayout: true,
        x: 90,
        y: 1220,
        width: 900,
        height: 70,
        zIndex: 10,
        textBind: 'cta',
        defaultText: "IT'S TIME FOR A RESET.",
        fontFamily: 'Inter',
        fontSize: 40,
        fontWeight: 700,
        lineHeight: 1.5,
        letterSpacing: 0.5,
        textAlign: 'center',
        maxChars: 40,
        minFontSize: 28,
        maxFontSize: 48,
        brandColorRole: 'accent',
        isBrandColour: true,
        defaultColor: '#D9384E',
      },
    ],
  },

  // Template 3: "Pick Your Vibe"
  'monthly_reset_pick_your_vibe': {
    id: 'monthly_reset_pick_your_vibe',
    name: 'Monthly Reset - Pick Your Vibe',
    aspectRatio: '1080x1350',
    description: 'Split design with A/B image voting.',
    occasion: 'Monthly Reset - Great for engagement posts, polls, and community interaction.',
    canvasWidth: 1080,
    canvasHeight: 1350,
    templateVersion: 'v1',
    layers: [
      // Background - split design
      {
        id: 'bg-left',
        type: 'shape',
        role: 'background',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'primary',
        isBrandColour: true,
        x: 0,
        y: 0,
        width: 560,
        height: 1350,
        zIndex: 0,
        backgroundColorBind: 'creative.cta_bg_color',
        backgroundColor: '#EA2B45',
      },
      {
        id: 'bg-right',
        type: 'shape',
        role: 'background',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'secondary',
        isBrandColour: true,
        x: 520,
        y: 0,
        width: 560,
        height: 1350,
        zIndex: 0,
        backgroundColorBind: 'creative.header_color',
        backgroundColor: '#FFEEF2',
      },
      // Headline
      {
        id: 'headline',
        type: 'text',
        bind: 'creative.header_text',
        role: 'headline',
        editable: true,
        lockedLayout: true,
        x: 90,
        y: 100,
        width: 900,
        height: 120,
        zIndex: 10,
        fontFamily: 'DM Serif Display, serif',
        fontSize: 90,
        fontWeight: 400,
        lineHeight: 1.1,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColor: '#FFFFFF',
        textShadow: '0 4px 12px rgba(0,0,0,0.5)',
        showIfBind: 'creative.show_header',
      },
      // Image A (left)
      {
        id: 'image-a',
        type: 'image',
        bind: 'creative.background_image_url',
        role: 'hero-image',
        editable: true,
        imageReplaceable: true,
        imageStyleTag: 'photo',
        lockedLayout: true,
        x: 100,
        y: 400,
        width: 340,
        height: 500,
        borderRadius: 20,
        objectFit: 'cover',
        zIndex: 4,
      },
      // Circle A label
      {
        id: 'circle-a',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'secondary',
        isBrandColour: true,
        x: 240,
        y: 920,
        width: 80,
        height: 80,
        zIndex: 5,
        backgroundColorBind: 'creative.header_color',
        backgroundColor: '#FFEEF2',
        borderRadius: 40,
      },
      {
        id: 'label-a',
        type: 'text',
        staticText: 'A',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        x: 240,
        y: 930,
        width: 80,
        height: 60,
        zIndex: 6,
        fontFamily: 'DM Serif Display, serif',
        fontSize: 50,
        fontWeight: 400,
        textAlign: 'center',
        horizontalAlign: 'center',
        verticalAlign: 'center',
        textColorBind: 'creative.cta_text_color',
        textColor: '#D9384E',
        noTextShadow: true,
      },
      // Image B (right) - uses secondary image slot via content_text JSON
      {
        id: 'image-b',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        x: 620,
        y: 400,
        width: 340,
        height: 500,
        borderRadius: 20,
        zIndex: 4,
        backgroundColor: '#f0f0f0', // Placeholder
      },
      // Circle B label
      {
        id: 'circle-b',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'primary',
        isBrandColour: true,
        x: 760,
        y: 920,
        width: 80,
        height: 80,
        zIndex: 5,
        backgroundColorBind: 'creative.cta_bg_color',
        backgroundColor: '#EA2B45',
        borderRadius: 40,
      },
      {
        id: 'label-b',
        type: 'text',
        staticText: 'B',
        role: 'decorative-text',
        editable: false,
        lockedLayout: true,
        x: 760,
        y: 930,
        width: 80,
        height: 60,
        zIndex: 6,
        fontFamily: 'DM Serif Display, serif',
        fontSize: 50,
        fontWeight: 400,
        textAlign: 'center',
        horizontalAlign: 'center',
        verticalAlign: 'center',
        textColor: '#FFFFFF',
        noTextShadow: true,
      },
      // CTA text
      {
        id: 'cta',
        type: 'text',
        bind: 'creative.cta_text',
        role: 'cta',
        editable: true,
        lockedLayout: true,
        x: 90,
        y: 1180,
        width: 900,
        height: 60,
        zIndex: 10,
        fontFamily: 'Inter, sans-serif',
        fontSize: 24,
        fontWeight: 700,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColorBind: 'creative.cta_text_color',
        textColor: '#D9384E',
        noTextShadow: true,
        showIfBind: 'creative.show_cta',
      },
    ],
  },

  // Template 4: "Fresh Feeling"
  'monthly_reset_fresh_feeling': {
    id: 'monthly_reset_fresh_feeling',
    name: 'Monthly Reset - Fresh Feeling',
    aspectRatio: '1080x1350',
    description: 'Polaroid-style rotated image with headline.',
    occasion: 'Monthly Reset - Perfect for testimonials, before/after, client showcases.',
    canvasWidth: 1080,
    canvasHeight: 1350,
    templateVersion: 'v1',
    layers: [
      // Background
      {
        id: 'bg',
        type: 'shape',
        role: 'background',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'primary',
        isBrandColour: true,
        x: 0,
        y: 0,
        width: 1080,
        height: 1350,
        zIndex: 0,
        backgroundColorBind: 'creative.cta_bg_color',
        backgroundColor: '#EA2B45',
      },
      // Polaroid white frame (rotated)
      {
        id: 'polaroid-frame',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        x: 190,
        y: 280,
        width: 700,
        height: 850,
        zIndex: 5,
        backgroundColor: '#FFFFFF',
        rotation: -6,
        boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
      },
      // Image inside polaroid
      {
        id: 'polaroid-image',
        type: 'image',
        bind: 'creative.background_image_url',
        role: 'hero-image',
        editable: true,
        imageReplaceable: true,
        imageStyleTag: 'photo',
        lockedLayout: true,
        x: 240,
        y: 330,
        width: 600,
        height: 650,
        objectFit: 'cover',
        zIndex: 6,
        rotation: -6,
      },
      // Polaroid caption
      {
        id: 'polaroid-caption',
        type: 'text',
        bind: 'creative.content_text',
        role: 'body',
        editable: true,
        lockedLayout: true,
        x: 240,
        y: 1050,
        width: 600,
        height: 60,
        zIndex: 7,
        fontFamily: 'Inter, sans-serif',
        fontSize: 32,
        fontWeight: 700,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColorBind: 'creative.cta_text_color',
        textColor: '#D9384E',
        rotation: -6,
        noTextShadow: true,
      },
      // Top headline
      {
        id: 'headline-top',
        type: 'text',
        bind: 'creative.header_text',
        role: 'headline',
        editable: true,
        lockedLayout: true,
        x: 90,
        y: 150,
        width: 900,
        height: 120,
        zIndex: 10,
        fontFamily: 'DM Serif Display, serif',
        fontSize: 90,
        fontWeight: 400,
        lineHeight: 1.1,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColor: '#FFFFFF',
        showIfBind: 'creative.show_header',
      },
      // Bottom headline
      {
        id: 'headline-bottom',
        type: 'text',
        staticText: 'FEELING',
        role: 'headline',
        editable: false,
        lockedLayout: true,
        x: 90,
        y: 1200,
        width: 900,
        height: 150,
        zIndex: 10,
        fontFamily: 'DM Serif Display, serif',
        fontSize: 120,
        fontWeight: 400,
        lineHeight: 1.0,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColor: '#FFFFFF',
      },
      // Logo
      {
        id: 'logo',
        type: 'logo',
        bind: 'brand.logo_url',
        role: 'logo',
        editable: false,
        lockedLayout: false,
        x: 50,
        y: 50,
        width: 160,
        height: 120,
        zIndex: 100,
        opacity: 0.9,
        showIfBind: 'creative.show_logo',
      },
    ],
  },

  // Template 5: "Time Is Ticking"
  'monthly_reset_time_is_ticking': {
    id: 'monthly_reset_time_is_ticking',
    name: 'Monthly Reset - Time Is Ticking',
    aspectRatio: '1080x1350',
    description: 'Clock graphic with urgency messaging.',
    occasion: 'Monthly Reset - Ideal for deadline reminders, limited-time offers, urgency-driven campaigns.',
    canvasWidth: 1080,
    canvasHeight: 1350,
    templateVersion: 'v1',
    layers: [
      // Background
      {
        id: 'bg',
        type: 'shape',
        role: 'background',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'primary',
        isBrandColour: true,
        x: 0,
        y: 0,
        width: 1080,
        height: 1350,
        zIndex: 0,
        backgroundColorBind: 'creative.cta_bg_color',
        backgroundColor: '#EA2B45',
      },
      // Clock outer circle
      {
        id: 'clock-outer',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'secondary',
        isBrandColour: true,
        x: 320,
        y: 630,
        width: 440,
        height: 440,
        zIndex: 5,
        backgroundColorBind: 'creative.header_color',
        backgroundColor: '#FFEEF2',
        borderRadius: 220,
      },
      // Clock inner circle
      {
        id: 'clock-inner',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'primary',
        isBrandColour: true,
        x: 360,
        y: 670,
        width: 360,
        height: 360,
        zIndex: 6,
        backgroundColorBind: 'creative.cta_bg_color',
        backgroundColor: '#EA2B45',
        borderRadius: 180,
      },
      // Headline line 1
      {
        id: 'headline-1',
        type: 'text',
        bind: 'creative.header_text',
        role: 'headline',
        editable: true,
        lockedLayout: true,
        x: 90,
        y: 180,
        width: 900,
        height: 180,
        zIndex: 10,
        fontFamily: 'DM Serif Display, serif',
        fontSize: 140,
        fontWeight: 400,
        lineHeight: 1.1,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColor: '#FFFFFF',
        showIfBind: 'creative.show_header',
      },
      // Headline line 2
      {
        id: 'headline-2',
        type: 'text',
        staticText: 'TICKING',
        role: 'headline',
        editable: false,
        lockedLayout: true,
        x: 90,
        y: 350,
        width: 900,
        height: 220,
        zIndex: 10,
        fontFamily: 'DM Serif Display, serif',
        fontSize: 180,
        fontWeight: 400,
        fontStyle: 'italic',
        lineHeight: 1.0,
        textAlign: 'center',
        horizontalAlign: 'center',
        textColor: '#FFFFFF',
      },
      // CTA button background
      {
        id: 'cta-button',
        type: 'shape',
        role: 'shape',
        lockedLayout: true,
        editable: false,
        brandColorRole: 'secondary',
        isBrandColour: true,
        x: 340,
        y: 1160,
        width: 400,
        height: 80,
        zIndex: 8,
        backgroundColorBind: 'creative.header_color',
        backgroundColor: '#FFEEF2',
        borderRadius: 40,
      },
      {
        id: 'cta-text',
        type: 'text',
        bind: 'creative.cta_text',
        role: 'cta',
        editable: true,
        lockedLayout: true,
        x: 340,
        y: 1175,
        width: 400,
        height: 50,
        zIndex: 9,
        fontFamily: 'Inter, sans-serif',
        fontSize: 30,
        fontWeight: 700,
        textAlign: 'center',
        horizontalAlign: 'center',
        verticalAlign: 'center',
        textColorBind: 'creative.cta_text_color',
        textColor: '#D9384E',
        noTextShadow: true,
        showIfBind: 'creative.show_cta',
      },
      // Logo
      {
        id: 'logo',
        type: 'logo',
        bind: 'brand.logo_url',
        role: 'logo',
        editable: false,
        lockedLayout: false,
        x: 50,
        y: 50,
        width: 160,
        height: 120,
        zIndex: 100,
        opacity: 0.9,
        showIfBind: 'creative.show_logo',
      },
    ],
  },

  // ============================================================
  // TEMPLATE: Last Call Availability Card (V2)
  // ============================================================
  'last_call_availability_card': {
    id: 'last_call_availability_card',
    name: 'Last Call Availability Card',
    description: 'Availability "last call" card with schedule and profile image.',
    aspectRatio: '1080x1350',
    canvasWidth: 1080,
    canvasHeight: 1350,
    templateVersion: 'v2',
    layers: [
      {
        id: 'bg_main',
        type: 'svg',
        role: 'background',
        editable: false,
        lockedLayout: true,
        x: 0,
        y: 0,
        width: 1080,
        height: 1350,
        zIndex: 0,
        svgContent: svgTemplates['last_call_availability_card'].svg,
        isBrandColour: true,
        brandColorRole: 'primary',
      },
      {
        id: 'heading_main',
        type: 'text',
        role: 'heading_1',
        editable: true,
        lockedLayout: true,
        x: 180,
        y: 290,
        width: 720,
        height: 180,
        zIndex: 10,
        textBind: 'heading_1',
        defaultText: 'LAST CALL\nFor This Month',
        fontFamily: 'DM Serif Display',
        fontWeight: 400,
        fontSize: 72,
        minFontSize: 48,
        maxFontSize: 90,
        lineHeight: 1.1,
        letterSpacing: 0,
        textAlign: 'center',
        maxChars: 60,
        isBrandColour: false,
        brandColorRole: 'none',
        defaultColor: '#FFEEF2',
      },
      {
        id: 'body_schedule',
        type: 'text',
        role: 'body',
        editable: true,
        lockedLayout: true,
        x: 260,
        y: 580,
        width: 520,
        height: 260,
        zIndex: 10,
        textBind: 'body',
        defaultText: 'THURSDAY – 2 SPOTS LEFT\nFRIDAY – BOOKED\nSATURDAY – 3 SPOTS LEFT',
        fontFamily: 'Inter',
        fontWeight: 500,
        fontSize: 28,
        minFontSize: 22,
        maxFontSize: 32,
        lineHeight: 1.3,
        letterSpacing: 0,
        textAlign: 'left',
        maxChars: 200,
        isBrandColour: false,
        brandColorRole: 'none',
        defaultColor: '#FFEEF2',
      },
      {
        id: 'cta_text',
        type: 'text',
        role: 'cta',
        editable: true,
        lockedLayout: true,
        x: 320,
        y: 1120,
        width: 400,
        height: 80,
        zIndex: 10,
        textBind: 'cta',
        defaultText: "Don't Wait!",
        fontFamily: 'Inter',
        fontWeight: 700,
        fontSize: 36,
        minFontSize: 28,
        maxFontSize: 44,
        lineHeight: 1.1,
        letterSpacing: 0,
        textAlign: 'center',
        maxChars: 40,
        isBrandColour: true,
        brandColorRole: 'accent',
        defaultColor: '#EA2B45',
      },
      {
        id: 'image_main',
        type: 'image',
        role: 'image_main',
        editable: true,
        lockedLayout: false,
        x: 800,
        y: 1050,
        width: 200,
        height: 200,
        zIndex: 10,
        imgBind: 'image_main',
        defaultImage: '',
        isBrandColour: false,
        brandColorRole: 'none',
      },
    ],
  },
};

/**
 * Get template by ID
 */
export function getTemplateById(templateId: string): CreativeTemplate | null {
  return creativeTemplates[templateId] || null;
}

/**
 * Get all available templates
 */
export function getAllTemplates(): CreativeTemplate[] {
  return Object.values(creativeTemplates);
}

/**
 * Get templates by aspect ratio
 */
export function getTemplatesByAspectRatio(aspectRatio: string): CreativeTemplate[] {
  return Object.values(creativeTemplates).filter(t => t.aspectRatio === aspectRatio);
}

