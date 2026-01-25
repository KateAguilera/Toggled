/**
 * Layout Templates System
 * 
 * Provides predefined layout templates for different types of social media posts.
 * Each template defines canvas dimensions, element positions, and styling.
 */

export interface LayoutElement {
  id: string;
  type: 'image' | 'text' | 'shape';
  position: { x: number; y: number };
  size?: { width: number; height: number };
  content?: string;
  style?: {
    fontSize?: number;
    fontWeight?: string;
    fontFamily?: string;
    color?: string;
    textAlign?: 'left' | 'center' | 'right';
  };
}

export interface LayoutTemplate {
  layout_type: string;
  canvas: { width: number; height: number };
  elements: LayoutElement[];
}

/**
 * Get canvas dimensions based on aspect ratio
 */
function getCanvasDimensions(aspectRatio: string): { width: number; height: number } {
  const ratios: Record<string, { width: number; height: number }> = {
    '1:1': { width: 1080, height: 1080 },
    '4:5': { width: 1080, height: 1350 },
    '16:9': { width: 1920, height: 1080 },
    '9:16': { width: 1080, height: 1920 }
  };
  return ratios[aspectRatio] || ratios['4:5'];
}

/**
 * Create default social media layout
 */
function createDefaultLayout(dimensions: { width: number; height: number }, brandSettings: any): LayoutTemplate {
  return {
    layout_type: 'social_promo_default',
    canvas: dimensions,
    elements: [
      {
        id: 'bg_image',
        type: 'image',
        position: { x: 0, y: 0 },
        size: dimensions
      },
      {
        id: 'headline',
        type: 'text',
        position: { x: 120, y: Math.floor(dimensions.height * 0.16) },
        content: '',
        style: {
          fontSize: 72,
          fontWeight: 'bold',
          color: brandSettings?.primary_colour || '#FFFFFF',
          fontFamily: brandSettings?.font_family || 'Inter',
          textAlign: 'left'
        }
      },
      {
        id: 'subheadline',
        type: 'text',
        position: { x: 120, y: Math.floor(dimensions.height * 0.24) },
        content: '',
        style: {
          fontSize: 40,
          fontWeight: 'normal',
          color: brandSettings?.secondary_colour || '#FFFFFF',
          fontFamily: brandSettings?.font_family || 'Inter',
          textAlign: 'left'
        }
      },
      {
        id: 'logo',
        type: 'image',
        position: { x: dimensions.width - 270, y: dimensions.height - 270 },
        size: { width: 150, height: 150 }
      }
    ]
  };
}

/**
 * Create sale/promotion layout
 */
function createSaleLayout(dimensions: { width: number; height: number }, brandSettings: any): LayoutTemplate {
  const primaryColor = brandSettings?.primary_colour || '#FF0000';
  const secondaryColor = brandSettings?.secondary_colour || '#FFFFFF';
  
  return {
    layout_type: 'sale_promo',
    canvas: dimensions,
    elements: [
      {
        id: 'bg_image',
        type: 'image',
        position: { x: 0, y: 0 },
        size: dimensions
      },
      {
        id: 'headline',
        type: 'text',
        position: { x: dimensions.width / 2, y: Math.floor(dimensions.height * 0.35) },
        content: '',
        style: {
          fontSize: 96,
          fontWeight: 'bold',
          color: primaryColor,
          fontFamily: brandSettings?.font_family || 'Inter',
          textAlign: 'center'
        }
      },
      {
        id: 'subheadline',
        type: 'text',
        position: { x: dimensions.width / 2, y: Math.floor(dimensions.height * 0.48) },
        content: '',
        style: {
          fontSize: 48,
          fontWeight: 'bold',
          color: secondaryColor,
          fontFamily: brandSettings?.font_family || 'Inter',
          textAlign: 'center'
        }
      },
      {
        id: 'cta',
        type: 'text',
        position: { x: dimensions.width / 2, y: Math.floor(dimensions.height * 0.75) },
        content: '',
        style: {
          fontSize: 36,
          fontWeight: 'bold',
          color: '#FFFFFF',
          fontFamily: brandSettings?.font_family || 'Inter',
          textAlign: 'center'
        }
      },
      {
        id: 'logo',
        type: 'image',
        position: { x: dimensions.width - 220, y: dimensions.height - 220 },
        size: { width: 120, height: 120 }
      }
    ]
  };
}

/**
 * Create announcement layout
 */
function createAnnouncementLayout(dimensions: { width: number; height: number }, brandSettings: any): LayoutTemplate {
  return {
    layout_type: 'announcement',
    canvas: dimensions,
    elements: [
      {
        id: 'bg_image',
        type: 'image',
        position: { x: 0, y: 0 },
        size: dimensions
      },
      {
        id: 'headline',
        type: 'text',
        position: { x: 120, y: Math.floor(dimensions.height * 0.3) },
        content: '',
        style: {
          fontSize: 64,
          fontWeight: 'bold',
          color: brandSettings?.primary_colour || '#000000',
          fontFamily: brandSettings?.font_family || 'Inter',
          textAlign: 'left'
        }
      },
      {
        id: 'subheadline',
        type: 'text',
        position: { x: 120, y: Math.floor(dimensions.height * 0.42) },
        content: '',
        style: {
          fontSize: 36,
          fontWeight: 'normal',
          color: brandSettings?.secondary_colour || '#333333',
          fontFamily: brandSettings?.font_family || 'Inter',
          textAlign: 'left'
        }
      },
      {
        id: 'body',
        type: 'text',
        position: { x: 120, y: Math.floor(dimensions.height * 0.55) },
        content: '',
        style: {
          fontSize: 28,
          fontWeight: 'normal',
          color: '#666666',
          fontFamily: brandSettings?.font_family || 'Inter',
          textAlign: 'left'
        }
      },
      {
        id: 'logo',
        type: 'image',
        position: { x: dimensions.width - 270, y: dimensions.height - 270 },
        size: { width: 150, height: 150 }
      }
    ]
  };
}

/**
 * Create quote layout
 */
function createQuoteLayout(dimensions: { width: number; height: number }, brandSettings: any): LayoutTemplate {
  return {
    layout_type: 'quote',
    canvas: dimensions,
    elements: [
      {
        id: 'bg_image',
        type: 'image',
        position: { x: 0, y: 0 },
        size: dimensions
      },
      {
        id: 'quote_mark',
        type: 'text',
        position: { x: dimensions.width / 2, y: Math.floor(dimensions.height * 0.2) },
        content: '"',
        style: {
          fontSize: 120,
          fontWeight: 'bold',
          color: brandSettings?.primary_colour || '#FFFFFF',
          fontFamily: 'Georgia',
          textAlign: 'center'
        }
      },
      {
        id: 'headline',
        type: 'text',
        position: { x: dimensions.width / 2, y: Math.floor(dimensions.height * 0.4) },
        content: '',
        style: {
          fontSize: 56,
          fontWeight: 'normal',
          color: '#FFFFFF',
          fontFamily: brandSettings?.font_family || 'Inter',
          textAlign: 'center'
        }
      },
      {
        id: 'subheadline',
        type: 'text',
        position: { x: dimensions.width / 2, y: Math.floor(dimensions.height * 0.65) },
        content: '',
        style: {
          fontSize: 32,
          fontWeight: 'normal',
          color: '#EEEEEE',
          fontFamily: brandSettings?.font_family || 'Inter',
          textAlign: 'center'
        }
      },
      {
        id: 'logo',
        type: 'image',
        position: { x: dimensions.width / 2 - 60, y: dimensions.height - 220 },
        size: { width: 120, height: 120 }
      }
    ]
  };
}

/**
 * Get layout template based on post type and aspect ratio
 */
export function getLayoutTemplate(
  postType: string,
  aspectRatio: string,
  brandSettings: any
): LayoutTemplate {
  const dimensions = getCanvasDimensions(aspectRatio);
  
  console.log('[layout-templates] Generating layout:', { postType, aspectRatio, dimensions });
  
  switch (postType?.toLowerCase()) {
    case 'sale':
    case 'promotion':
      return createSaleLayout(dimensions, brandSettings);
    case 'announcement':
    case 'news':
      return createAnnouncementLayout(dimensions, brandSettings);
    case 'quote':
    case 'testimonial':
      return createQuoteLayout(dimensions, brandSettings);
    case 'default':
    default:
      return createDefaultLayout(dimensions, brandSettings);
  }
}




