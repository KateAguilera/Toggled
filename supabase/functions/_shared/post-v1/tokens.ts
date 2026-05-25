const TRANSPARENT_PNG_1X1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7bGv8AAAAASUVORK5CYII=';

/** Minimum px for subheading / supporting body copy at 1080×1350 (IG feed, phone-readable). */
export const V1_MIN_SUBHEADING_PX = 52;
/** Minimum px for eyebrow / label / pill / handle / small CTA chrome (not headline). */
export const V1_MIN_EYEBROW_PX = 22;
/** Minimum px for detail row labels. */
export const V1_MIN_DETAIL_LABEL_PX = 20;
/** Minimum px for detail row values. */
export const V1_MIN_DETAIL_VALUE_PX = 28;

/** Bold-promo locked headline (white); overridden when `brand.text_color` is set. */
export const V1_BOLD_PROMO_HEADLINE_HEX = '#ffffff';
/** Legacy alias — same as {@link V1_BOLD_PROMO_HEADLINE_HEX}. */
export const V1_HEADLINE_TEXT_HEX = V1_BOLD_PROMO_HEADLINE_HEX;

/** Editorial-minimal locked headline; overridden when `brand.text_color` is set. */
export const V1_EDITORIAL_HEADLINE_HEX = '#f0ede8';
/** Editorial-minimal CTA link colour (underline style). */
export const V1_EDITORIAL_CTA_TEXT_RGBA = 'rgba(240,237,232,0.6)';
/** Editorial-minimal subheading — fixed warm neutral; never brand colour. */
export const V1_EDITORIAL_SUBHEADING_RGBA = 'rgba(240,237,232,0.55)';

/** Cool-girl locked headline & CTA label on filled button; overridden when `brand.text_color` is set (headline only). */
export const V1_COOL_GIRL_LIGHT_HEX = '#F5EDE4';
/** Cool-girl eyebrow when brand accent is unset (distinct from subheading dusty rose). */
export const V1_COOL_GIRL_EYEBROW_FALLBACK_HEX = '#E8C4C4';

/** Bold-promo subheading — fixed white tint; never brand colour. */
export const V1_BOLD_PROMO_SUBHEADING_RGBA = 'rgba(255,255,255,0.65)';

/**
 * Resolved headline colour for Controlled V1: family defaults unless `brand.text_color` is a valid hex.
 */
export function resolveV1HeadlineColor(
  brand: { text_color?: string | null },
  family: 'editorial-minimal' | 'cool-girl' | 'bold-promo',
): string {
  const raw = typeof brand.text_color === 'string' ? brand.text_color.trim() : '';
  if (raw.length > 0) {
    const n = normalizeHex(raw);
    if (n) return n;
  }
  if (family === 'editorial-minimal') return V1_EDITORIAL_HEADLINE_HEX;
  if (family === 'cool-girl') return V1_COOL_GIRL_LIGHT_HEX;
  return V1_BOLD_PROMO_HEADLINE_HEX;
}

export function transparentHeroPlaceholder(): string {
  return TRANSPARENT_PNG_1X1;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function escapeAttr(value: string): string {
  // Good enough for `src=""` and simple inline attr use.
  return escapeHtml(value).replace(/`/g, '&#096;');
}

/** Returns normalized `#rrggbb` or null if not a safe hex color. */
export function normalizeHex(hex: string): string | null {
  const raw = hex.trim();
  const m = raw.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!m) return null;
  const body = m[1]!.toLowerCase();
  if (body.length === 3) {
    const r = body[0]!;
    const g = body[1]!;
    const b = body[2]!;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return `#${body}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const n = normalizeHex(hex);
  if (!n) return null;
  const r = parseInt(n.slice(1, 3), 16);
  const g = parseInt(n.slice(3, 5), 16);
  const b = parseInt(n.slice(5, 7), 16);
  return { r, g, b };
}

export function safeCssHexColor(value: string | undefined | null, fallback: string): string {
  return normalizeHex(value?.trim() ?? '') ?? fallback;
}

export function rgbaFromHex(hex: string, alpha: number, fallback: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return fallback;
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a})`;
}

function relativeLuminance({ r, g, b }: { r: number; g: number; b: number }): number {
  const srgb = [r, g, b].map((v) => v / 255);
  const lin = srgb.map((c) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
}

export function pickReadableTextColor(backgroundHex: string, fallback: string): string {
  const rgb = hexToRgb(backgroundHex);
  if (!rgb) return fallback;
  const lum = relativeLuminance(rgb);
  // Split around ~0.45 for comfortable readability on typical IG backgrounds.
  return lum > 0.45 ? '#111111' : '#ffffff';
}

export function buildGoogleFontHref(fontFamily: string): string {
  const family = fontFamily.trim().replace(/\s+/g, ' ');
  const encoded = encodeURIComponent(family).replace(/%20/g, '+');
  return `https://fonts.googleapis.com/css2?family=${encoded}:wght@300;400;500;600;700;800&display=swap`;
}

/** `family` query fragment after `family=` (e.g. `Bebas+Neue` or `Playfair+Display:ital,wght@0,400;1,400`). */
export function buildGoogleFontCss2Href(familyQueryValue: string): string {
  const q = familyQueryValue.trim();
  return `https://fonts.googleapis.com/css2?family=${q}&display=swap`;
}

export function cssFontFamilyValue(fontFamily: string): string {
  const family = fontFamily.trim().replace(/\s+/g, ' ');
  const quoted = family.includes(' ') ? `"${family}"` : family;
  return `${quoted}, system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;
}

export function renderHtmlDocument(options: {
  title: string;
  fontFamily: string;
  css: string;
  body: string;
  /** Additional Google Fonts CSS2 `family=` specs (see `buildGoogleFontCss2Href`). */
  extraFonts?: string[];
  /** When true, marks the shell so editor/export injectors skip headline/subheading/CTA colour and min-type overrides. */
  controlledV1Shell?: boolean;
  /** Raw extra attributes on `<body>` (leading space), e.g. toggled layout markers. */
  extraBodyAttrs?: string;
}): string {
  const { title, fontFamily, css, body, extraFonts, controlledV1Shell, extraBodyAttrs } = options;
  const safeTitle = escapeHtml(title);
  const href = buildGoogleFontHref(fontFamily);
  const fontValue = cssFontFamilyValue(fontFamily);
  const extraLinks =
    Array.isArray(extraFonts) && extraFonts.length > 0
      ? extraFonts
          .map((spec) => spec.trim())
          .filter(Boolean)
          .map((spec) => `<link rel="stylesheet" href="${escapeAttr(buildGoogleFontCss2Href(spec))}" />`)
          .join('\n    ')
      : '';

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=1080, height=1350, initial-scale=1" />
    <title>${safeTitle}</title>
    <link rel="stylesheet" href="${escapeAttr(href)}" />
    ${extraLinks}
    <style>
      :root {
        --font: ${fontValue};
      }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; }
      body { font-family: var(--font); }
      ${css}
    </style>
  </head>
  <body${controlledV1Shell ? ' data-controlled-v1="true"' : ''}${extraBodyAttrs ?? ''}>
    ${body}
  </body>
</html>`;
}

