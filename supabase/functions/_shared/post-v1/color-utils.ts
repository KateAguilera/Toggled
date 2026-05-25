/**
 * Controlled V1: contrast safety for brand-derived text colours (WCAG-style contrast ratio).
 */

import { normalizeHex } from './tokens.ts';

/** Approximate dark canvas behind overlay copy (cool-girl hero / moody backgrounds). */
export const V1_DARK_BRAND_TEXT_SURFACE_HEX = '#1a1a1a';

const MIN_CONTRAST_RATIO = 3.5;
const LIGHTEN_STEPS = 5;

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const n = normalizeHex(hex);
  if (!n) return null;
  return {
    r: parseInt(n.slice(1, 3), 16),
    g: parseInt(n.slice(3, 5), 16),
    b: parseInt(n.slice(5, 7), 16),
  };
}

function channelToLinear(c: number): number {
  const x = c / 255;
  return x <= 0.03945 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const r = channelToLinear(rgb.r);
  const g = channelToLinear(rgb.g);
  const b = channelToLinear(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(foregroundHex: string, backgroundHex: string): number | null {
  const L1 = relativeLuminance(foregroundHex);
  const L2 = relativeLuminance(backgroundHex);
  if (L1 === null || L2 === null) return null;
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Mix sRGB colour toward #ffffff (0 = unchanged, 1 = white). */
function mixTowardWhite(hex: string, blend: number): string | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const t = Math.max(0, Math.min(1, blend));
  const mix = (c: number) => Math.round(c + (255 - c) * t);
  const r = mix(rgb.r);
  const g = mix(rgb.g);
  const b = mix(rgb.b);
  const toHex = (v: number) => v.toString(16).padStart(2, '0');
  return normalizeHex(`#${toHex(r)}${toHex(g)}${toHex(b)}`);
}

/**
 * Ensures foreground has at least 3.5:1 contrast vs background.
 * If not, lightens the foreground toward white in up to 5 steps; otherwise returns fallback.
 */
export function ensureReadableColor(hexColor: string, backgroundHex: string, fallback: string): string {
  const fb = normalizeHex(fallback.trim()) ?? fallback;
  const bg = normalizeHex(backgroundHex.trim());
  const fg = normalizeHex(hexColor.trim());

  if (!bg) return fb;
  if (!fg) return fb;

  const ok = (candidate: string): boolean => {
    const r = contrastRatio(candidate, bg);
    return r !== null && r >= MIN_CONTRAST_RATIO;
  };

  if (ok(fg)) return fg;

  for (let step = 1; step <= LIGHTEN_STEPS; step++) {
    const blend = step / LIGHTEN_STEPS;
    const lighter = mixTowardWhite(fg, blend);
    if (lighter && ok(lighter)) return lighter;
  }

  return fb;
}
