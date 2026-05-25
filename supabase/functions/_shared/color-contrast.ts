/**
 * WCAG contrast helpers for Deno edge functions (no dependency on src/).
 */

const SAFE_HEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function sanitizeHex(value: string, fallback: string): string {
  const t = (value || '').trim();
  return SAFE_HEX.test(t) ? t : fallback;
}

function parseRgb(hex: string): { r: number; g: number; b: number } | null {
  const raw = hex.replace(/^#/, '');
  if (raw.length === 3) {
    return {
      r: parseInt(raw[0] + raw[0], 16),
      g: parseInt(raw[1] + raw[1], 16),
      b: parseInt(raw[2] + raw[2], 16),
    };
  }
  if (raw.length === 6) {
    return {
      r: parseInt(raw.slice(0, 2), 16),
      g: parseInt(raw.slice(2, 4), 16),
      b: parseInt(raw.slice(4, 6), 16),
    };
  }
  return null;
}

function channelToLinear(c: number): number {
  const x = c / 255;
  return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number | null {
  const rgb = parseRgb(hex);
  if (!rgb || [rgb.r, rgb.g, rgb.b].some((n) => Number.isNaN(n))) return null;
  const r = channelToLinear(rgb.r);
  const g = channelToLinear(rgb.g);
  const b = channelToLinear(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number | null {
  const L1 = relativeLuminance(fg);
  const L2 = relativeLuminance(bg);
  if (L1 === null || L2 === null) return null;
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

function getReadableTextColor(hexColor: string): string {
  const rgb = parseRgb(hexColor);
  if (!rgb) return '#000000';
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

export function ensureContrastRatio(
  foregroundHex: string,
  backgroundHex: string,
  minRatio = 4.5,
): string {
  const bg = sanitizeHex(backgroundHex, '#101828');
  const fg = sanitizeHex(foregroundHex, '#101828');
  const ok = (c: string) => {
    const r = contrastRatio(c, bg);
    return r !== null && r >= minRatio;
  };
  if (ok(fg)) return fg;
  const black = '#000000';
  const white = '#ffffff';
  if (ok(black)) return black;
  if (ok(white)) return white;
  const readable = getReadableTextColor(bg);
  if (ok(readable)) return readable;
  const rb = contrastRatio(black, bg) ?? 0;
  const rw = contrastRatio(white, bg) ?? 0;
  return rb >= rw ? black : white;
}

export function ctaTextColorForBackground(buttonFillHex: string, preferredLabelHex?: string | null): string {
  const bg = sanitizeHex(buttonFillHex, '#101828');
  if (preferredLabelHex && typeof preferredLabelHex === 'string' && preferredLabelHex.trim()) {
    const p = preferredLabelHex.trim();
    if (SAFE_HEX.test(p)) {
      return ensureContrastRatio(p, bg, 4.5);
    }
  }
  return ensureContrastRatio(getReadableTextColor(bg), bg, 4.5);
}
