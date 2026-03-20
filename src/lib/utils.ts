import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Validates that a string is a safe CSS color value (hex, rgb, rgba, hsl, hsla, or named color).
 * Prevents SVG attribute injection via color parameters.
 */
const SAFE_COLOR_RE =
  /^(#[0-9a-fA-F]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*[\d.]+\s*\)|hsl\(\s*\d{1,3}\s*,\s*[\d.]+%\s*,\s*[\d.]+%\s*\)|hsla\(\s*\d{1,3}\s*,\s*[\d.]+%\s*,\s*[\d.]+%\s*,\s*[\d.]+\s*\)|[a-zA-Z]{1,30})$/;

export function sanitizeColor(value: string, fallback = '#000000'): string {
  const trimmed = value.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

/**
 * Parse hex to R,G,B in 0-255. Returns null if invalid.
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const raw = (hex || '').trim().replace(/^#/, '');
  let r = 0, g = 0, b = 0;
  if (raw.length === 6) {
    r = parseInt(raw.slice(0, 2), 16);
    g = parseInt(raw.slice(2, 4), 16);
    b = parseInt(raw.slice(4, 6), 16);
  } else if (raw.length === 3) {
    r = parseInt(raw[0] + raw[0], 16);
    g = parseInt(raw[1] + raw[1], 16);
    b = parseInt(raw[2] + raw[2], 16);
  } else {
    return null;
  }
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return { r, g, b };
}

/**
 * Luminance using (0.299×R + 0.587×G + 0.114×B) / 255.
 * Returns a text color: black for light backgrounds, white for dark.
 */
export function getReadableTextColor(hexColor: string): string {
  const rgb = hexToRgb(hexColor);
  if (!rgb || !SAFE_COLOR_RE.test((hexColor || '').trim())) {
    return '#000000';
  }
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

/**
 * Text color for a given background type.
 * - image: always white (#ffffff) for legibility over photos.
 * - solid: black or white from getReadableTextColor(hexColor).
 */
export function getTextColorForBackground(hexColor: string, backgroundType: 'image' | 'solid'): string {
  if (backgroundType === 'image') {
    return '#ffffff';
  }
  return getReadableTextColor(sanitizeColor(hexColor, '#101828'));
}

/**
 * Convert hex to rgba string. Returns null if hex is invalid.
 */
export function hexToRgba(hex: string, alpha: number): string | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  return `rgba(${rgb.r},${rgb.g},${rgb.b},${alpha})`;
}
