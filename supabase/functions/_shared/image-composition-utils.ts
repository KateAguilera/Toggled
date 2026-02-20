/**
 * Image Composition Utilities
 * 
 * Utilities for composing final images with programmatically overlaid text
 * to ensure pixel-perfect text rendering (bypassing DALL-E 3's text limitations)
 */

import { createCanvas, loadImage } from 'https://deno.land/x/canvas@v1.4.1/mod.ts';

/**
 * Text positioning configuration
 */
export interface TextPosition {
  x: number;           // X coordinate (pixels)
  y: number;           // Y coordinate (pixels)
  align: 'left' | 'center' | 'right';
  baseline: 'top' | 'middle' | 'bottom' | 'alphabetic';
  maxWidth?: number;   // Maximum width for text wrapping
}

/**
 * Layout positions for text elements
 */
export interface LayoutPositions {
  headline?: TextPosition;
  body?: TextPosition;
  cta?: TextPosition;
}

/**
 * Text styling configuration
 */
export interface TextStyle {
  fontFamily?: string;
  fontSize: number;
  fontWeight?: string;
  color: string;
  backgroundColor?: string;  // For CTA buttons
  padding?: number;          // For CTA buttons
  borderRadius?: number;     // For CTA buttons
}

/**
 * Overlay text on a generated image with pixel-perfect rendering
 * 
 * This function downloads a DALL-E generated image (without text or with placeholder text)
 * and overlays the actual text content using Canvas API for perfect spelling and typography.
 * 
 * @param options.imageUrl - URL of the base image (from DALL-E)
 * @param options.headline - Headline text to overlay
 * @param options.body - Body text to overlay
 * @param options.cta - CTA button text to overlay
 * @param options.layoutPositions - Where to position each text element
 * @param options.brandColors - Brand colors for text styling
 * @param options.headlineStyle - Styling for headline
 * @param options.bodyStyle - Styling for body text
 * @param options.ctaStyle - Styling for CTA button
 * @returns Image buffer (PNG) with text overlaid
 */
export async function overlayTextOnImage(options: {
  imageUrl: string;
  headline?: string;
  body?: string;
  cta?: string;
  layoutPositions: LayoutPositions;
  brandColors: string[];
  headlineStyle?: Partial<TextStyle>;
  bodyStyle?: Partial<TextStyle>;
  ctaStyle?: Partial<TextStyle>;
}): Promise<Uint8Array> {
  const {
    imageUrl,
    headline,
    body,
    cta,
    layoutPositions,
    brandColors,
    headlineStyle,
    bodyStyle,
    ctaStyle
  } = options;

  try {
    // Load the base image
    const image = await loadImage(imageUrl);
    const canvas = createCanvas(image.width(), image.height());
    const ctx = canvas.getContext('2d');

    // Draw the base image
    ctx.drawImage(image, 0, 0);

    // Default text colors from brand
    const primaryColor = brandColors[0] || '#000000';
    const secondaryColor = brandColors[1] || '#FFFFFF';

    // Overlay headline
    if (headline && layoutPositions.headline) {
      const style: TextStyle = {
        fontFamily: 'Arial, sans-serif',
        fontSize: 48,
        fontWeight: 'bold',
        color: primaryColor,
        ...headlineStyle
      };

      renderText(ctx, headline, layoutPositions.headline, style);
    }

    // Overlay body text
    if (body && layoutPositions.body) {
      const style: TextStyle = {
        fontFamily: 'Arial, sans-serif',
        fontSize: 24,
        fontWeight: 'normal',
        color: primaryColor,
        ...bodyStyle
      };

      renderText(ctx, body, layoutPositions.body, style);
    }

    // Overlay CTA button
    if (cta && layoutPositions.cta) {
      const style: TextStyle = {
        fontFamily: 'Arial, sans-serif',
        fontSize: 28,
        fontWeight: 'bold',
        color: secondaryColor,
        backgroundColor: primaryColor,
        padding: 16,
        borderRadius: 8,
        ...ctaStyle
      };

      renderButton(ctx, cta, layoutPositions.cta, style);
    }

    // Convert canvas to PNG buffer
    const buffer = canvas.toBuffer('image/png');
    return new Uint8Array(buffer);
  } catch (error) {
    console.error('[overlayTextOnImage] Error:', error);
    throw error;
  }
}

/**
 * Render text on canvas with specified style and position
 */
function renderText(
  ctx: any,
  text: string,
  position: TextPosition,
  style: TextStyle
): void {
  const { x, y, align, baseline, maxWidth } = position;
  const { fontFamily, fontSize, fontWeight, color } = style;

  // Set text style
  ctx.font = `${fontWeight || 'normal'} ${fontSize}px ${fontFamily || 'Arial'}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;

  // Add text shadow for better visibility
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;

  // Render text
  if (maxWidth) {
    ctx.fillText(text, x, y, maxWidth);
  } else {
    ctx.fillText(text, x, y);
  }

  // Reset shadow
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

/**
 * Render a button with text on canvas
 */
function renderButton(
  ctx: any,
  text: string,
  position: TextPosition,
  style: TextStyle
): void {
  const { x, y, align } = position;
  const { fontFamily, fontSize, fontWeight, color, backgroundColor, padding, borderRadius } = style;

  // Set font to measure text
  ctx.font = `${fontWeight || 'bold'} ${fontSize}px ${fontFamily || 'Arial'}`;
  const textMetrics = ctx.measureText(text);
  const textWidth = textMetrics.width;
  const textHeight = fontSize;

  // Calculate button dimensions
  const buttonPadding = padding || 16;
  const buttonWidth = textWidth + (buttonPadding * 2);
  const buttonHeight = textHeight + (buttonPadding * 1.5);

  // Calculate button position based on text alignment
  let buttonX = x;
  if (align === 'center') {
    buttonX = x - (buttonWidth / 2);
  } else if (align === 'right') {
    buttonX = x - buttonWidth;
  }
  const buttonY = y - (buttonHeight / 2);

  // Draw button background
  ctx.fillStyle = backgroundColor || '#000000';
  
  if (borderRadius && borderRadius > 0) {
    // Rounded rectangle
    ctx.beginPath();
    ctx.roundRect(buttonX, buttonY, buttonWidth, buttonHeight, borderRadius);
    ctx.fill();
  } else {
    // Regular rectangle
    ctx.fillRect(buttonX, buttonY, buttonWidth, buttonHeight);
  }

  // Draw button text
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

/**
 * Infer layout positions from a layout structure description
 * 
 * This is a helper function that tries to intelligently place text elements
 * based on common layout patterns when exact positions aren't provided.
 * 
 * @param layoutStructure - Layout structure from extractDetailedLayout
 * @param imageWidth - Width of the image
 * @param imageHeight - Height of the image
 * @returns Inferred layout positions for text elements
 */
export function inferLayoutPositions(
  layoutStructure: string,
  imageWidth: number = 1080,
  imageHeight: number = 1080
): LayoutPositions {
  const centerX = imageWidth / 2;
  const centerY = imageHeight / 2;

  // Default positions based on common layouts
  const positions: LayoutPositions = {
    headline: {
      x: centerX,
      y: centerY,
      align: 'center',
      baseline: 'middle',
      maxWidth: imageWidth * 0.8
    },
    body: {
      x: centerX,
      y: centerY + 80,
      align: 'center',
      baseline: 'top',
      maxWidth: imageWidth * 0.7
    },
    cta: {
      x: centerX,
      y: imageHeight - 120,
      align: 'center',
      baseline: 'middle'
    }
  };

  // Try to infer better positions based on layout description
  const lower = layoutStructure.toLowerCase();

  // Check for top-positioned elements
  if (lower.includes('top') && lower.includes('headline')) {
    positions.headline!.y = imageHeight * 0.2;
  }

  // Check for bottom-positioned elements
  if (lower.includes('bottom') && (lower.includes('headline') || lower.includes('text'))) {
    positions.headline!.y = imageHeight * 0.75;
  }

  // Check for CTA positioning
  if (lower.includes('bottom') && lower.includes('cta')) {
    positions.cta!.y = imageHeight - 80;
  }

  return positions;
}




