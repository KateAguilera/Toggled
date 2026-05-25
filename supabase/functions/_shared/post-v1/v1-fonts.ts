import type { BrandDNA } from './types.ts';
import { cssFontFamilyValue, renderHtmlDocument } from './tokens.ts';

/** Canvas px: brand mark chrome (handle / wordmark line). */
export const V1_BRAND_MARK_CHROME_PX = 24;
/** Canvas px: eyebrow (cool-girl) and small chrome labels (not CTA body). */
export const V1_CHROME_LABEL_PX = 28;
/** Canvas px: CTA label on buttons / pills (larger than eyebrow for phone legibility). */
export const V1_CTA_TEXT_PX = 36;

/**
 * Google Fonts CSS2 `family=` fragments (after `family=` in css2 URL).
 * Loaded on every V1 document so families can mix families without per-template drift.
 */
export const V1_GOOGLE_FONT_SPECS: string[] = [
  'DM+Sans:ital,wght@0,300;0,400;0,500;0,700;0,900',
  'Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400',
  'Playfair+Display:ital,wght@1,400;1,500',
  'Syne:wght@700',
  'Bebas+Neue',
  'Montserrat:wght@400;700',
  'Outfit:wght@400;700',
  'Plus+Jakarta+Sans:wght@400;700',
  'Josefin+Sans:wght@300;400',
  'Inter:wght@400;500;700',
];

function encodeFamilyForGoogleCss2(name: string): string {
  return name.trim().replace(/\s+/g, '+');
}

/** Extra CSS2 link for headline brand font when it is not DM Sans (broad weights for 300–900 headlines). */
function brandHeadlineFontSpec(brand: BrandDNA): string | null {
  const raw = (brand.fontFamily || 'DM Sans').trim();
  if (raw.toLowerCase() === 'dm sans') return null;
  const enc = encodeFamilyForGoogleCss2(raw);
  return `${enc}:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,500`;
}

export function v1ExtraFontLinks(brand: BrandDNA): string[] {
  const out = [...V1_GOOGLE_FONT_SPECS];
  const extra = brandHeadlineFontSpec(brand);
  if (extra) out.push(extra);
  return out;
}

export function v1HeadlineFontCss(brand: BrandDNA): string {
  return cssFontFamilyValue(brand.fontFamily?.trim() || 'DM Sans');
}

/**
 * V1 HTML shell: body defaults to DM Sans; `--headline-font` is the user brand font for headlines.
 */
export function renderV1Document(options: {
  brand: BrandDNA;
  title: string;
  css: string;
  body: string;
}): string {
  const headline = v1HeadlineFontCss(options.brand);
  const root = `:root { --headline-font: ${headline}; }\n`;
  return renderHtmlDocument({
    title: options.title,
    fontFamily: 'DM Sans',
    css: root + options.css,
    body: options.body,
    extraFonts: v1ExtraFontLinks(options.brand),
    controlledV1Shell: true,
  });
}
