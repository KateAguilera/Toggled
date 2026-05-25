import type { BrandDNA } from './types.ts';
import { escapeAttr, escapeHtml } from './tokens.ts';

/**
 * Single brand identifier in the chrome: logo image, or @instagram_handle, or business name (wordmark).
 * Never renders logo and handle together; never duplicates the mark.
 *
 * @param textFallbackClass — CSS class for the text mark (e.g. `handle`, `brand-name`) to match existing per-template styles.
 */
export function renderBrandMark(brand: BrandDNA, textFallbackClass: string): string {
  const businessNameEscaped = escapeHtml(brand.businessName || 'Brand');
  const logoUrl = typeof brand.logoUrl === 'string' ? brand.logoUrl.trim() : '';
  if (logoUrl) {
    return `<div data-field="logo"><img src="${escapeAttr(logoUrl)}" alt="${businessNameEscaped}" /></div>`;
  }
  const raw = typeof brand.instagramHandle === 'string' ? brand.instagramHandle.trim() : '';
  const inner = raw
    ? escapeHtml(raw.startsWith('@') ? raw : `@${raw}`)
    : businessNameEscaped;
  return `<div class="${textFallbackClass}">${inner}</div>`;
}

/** Optional short top label from `PostConfig.offer` (uppercase styling is CSS). */
export function optionalTopLabelHtml(offerRaw: string | undefined): string {
  const t = typeof offerRaw === 'string' ? offerRaw.trim() : '';
  if (!t) return '';
  return `<div class="eyebrow">${escapeHtml(t)}</div>`;
}
