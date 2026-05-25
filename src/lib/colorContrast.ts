import { hexToRgb, sanitizeColor, getReadableTextColor } from '@/lib/utils';

/** Expand #rgb to #rrggbb for comparison and luminance. */
export function normalizeHexColor(input: string): string | null {
  const raw = (input || '').trim();
  if (!raw) return null;
  const h = raw.startsWith('#') ? raw.slice(1) : raw;
  if (h.length === 3) {
    return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`.toLowerCase();
  }
  if (h.length === 6 && /^[0-9a-fA-F]{6}$/.test(h)) {
    return `#${h.toLowerCase()}`;
  }
  return null;
}

export function hexColorsEqual(a: string, b: string): boolean {
  const na = normalizeHexColor(a);
  const nb = normalizeHexColor(b);
  if (!na || !nb) return false;
  return na === nb;
}

function channelToLinear(c: number): number {
  const x = c / 255;
  return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
}

/** WCAG 2.1 relative luminance for sRGB hex. */
export function relativeLuminance(hex: string): number | null {
  const rgb = hexToRgb(sanitizeColor(hex, '#000000'));
  if (!rgb) return null;
  const r = channelToLinear(rgb.r);
  const g = channelToLinear(rgb.g);
  const b = channelToLinear(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio (1–21). Returns null if either colour is invalid. */
export function contrastRatio(foregroundHex: string, backgroundHex: string): number | null {
  const L1 = relativeLuminance(foregroundHex);
  const L2 = relativeLuminance(backgroundHex);
  if (L1 === null || L2 === null) return null;
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Returns a foreground colour that meets at least `minRatio` contrast against `backgroundHex`.
 * Tries the requested foreground first, then black/white against the background.
 */
export function ensureContrastRatio(
  foregroundHex: string,
  backgroundHex: string,
  minRatio = 4.5,
): string {
  const bg = sanitizeColor(backgroundHex, '#101828');
  const fg = sanitizeColor(foregroundHex, '#101828');
  const tryFg = (c: string) => {
    const r = contrastRatio(c, bg);
    return r !== null && r >= minRatio;
  };
  if (tryFg(fg)) return fg;

  const black = '#000000';
  const white = '#ffffff';
  if (tryFg(black)) return black;
  if (tryFg(white)) return white;

  const readable = getReadableTextColor(bg);
  if (tryFg(readable)) return readable;

  const rb = contrastRatio(black, bg) ?? 0;
  const rw = contrastRatio(white, bg) ?? 0;
  return rb >= rw ? black : white;
}

/** CTA label colour that stays readable on the given button fill. */
export function ctaTextColorForBackground(buttonFillHex: string, preferredLabelHex?: string | null): string {
  const bg = sanitizeColor(buttonFillHex, '#101828');
  if (preferredLabelHex && typeof preferredLabelHex === 'string' && preferredLabelHex.trim()) {
    return ensureContrastRatio(preferredLabelHex.trim(), bg, 4.5);
  }
  return ensureContrastRatio(getReadableTextColor(bg), bg, 4.5);
}
