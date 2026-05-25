import type { PostRenderInput } from '../../types.ts';
import {
  ensureReadableColor,
  V1_DARK_BRAND_TEXT_SURFACE_HEX,
} from '../../color-utils.ts';
import { optionalTopLabelHtml, renderBrandMark } from '../../brand-mark.ts';
import {
  escapeAttr,
  escapeHtml,
  rgbaFromHex,
  resolveV1HeadlineColor,
  safeCssHexColor,
  transparentHeroPlaceholder,
  V1_COOL_GIRL_EYEBROW_FALLBACK_HEX,
  V1_COOL_GIRL_LIGHT_HEX,
  V1_MIN_SUBHEADING_PX,
} from '../../tokens.ts';
import { renderV1Document, V1_BRAND_MARK_CHROME_PX, V1_CHROME_LABEL_PX, V1_CTA_TEXT_PX } from '../../v1-fonts.ts';

const PAD_X = 56;

export function renderCoolGirlDuo(input: PostRenderInput): string {
  const { brand, config } = input;
  const primary = safeCssHexColor(brand.primary, '#ec4899');
  const subColor = ensureReadableColor(
    safeCssHexColor(brand.accent, '#C4768A'),
    V1_DARK_BRAND_TEXT_SURFACE_HEX,
    '#C4768A',
  );
  const eyebrowColor = ensureReadableColor(
    safeCssHexColor(brand.accent, V1_COOL_GIRL_EYEBROW_FALLBACK_HEX),
    V1_DARK_BRAND_TEXT_SURFACE_HEX,
    V1_COOL_GIRL_EYEBROW_FALLBACK_HEX,
  );
  const headlineColor = resolveV1HeadlineColor(brand, 'cool-girl');
  const ctaBorderRgba = rgbaFromHex(primary, 0.4, 'rgba(236,72,153,0.4)');
  const businessTitle = brand.businessName || 'Brand';
  const headline = escapeHtml(config.headline || businessTitle || 'New availability');
  const supportingCopy = escapeHtml(config.supportingCopy || '');
  const cta = escapeHtml(config.cta || 'book now');

  const hero1 = input.heroUrl?.trim()
    ? escapeAttr(input.heroUrl.trim())
    : escapeAttr(transparentHeroPlaceholder());
  const secondRaw =
    (input.heroUrl2 && input.heroUrl2.trim()) || (input.heroUrl && input.heroUrl.trim()) || '';
  const hero2 = secondRaw
    ? escapeAttr(secondRaw)
    : escapeAttr(transparentHeroPlaceholder());

  const brandMark = renderBrandMark(brand, 'mark');
  const topLabel = optionalTopLabelHtml(config.offer);

  const css = `
    .canvas {
      width: 1080px;
      height: 1350px;
      background: #1c0a10;
      overflow: hidden;
      position: relative;
      display: flex;
      flex-direction: column;
    }
    .photos-block {
      position: relative;
      flex: 1;
      min-height: 0;
    }
    .photo-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(0,0,0,0.72) 30%, rgba(0,0,0,0.08) 100%);
      pointer-events: none;
      z-index: 1;
    }
    .photos {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px;
      height: 100%;
      position: relative;
      z-index: 2;
    }
    .photo-cell {
      overflow: hidden;
      background: #2a0f1a;
    }
    .photo-cell img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .mark-outer {
      position: absolute;
      top: ${PAD_X}px;
      left: ${PAD_X}px;
      z-index: 5;
      text-align: left;
    }
    .mark {
      font-family: "DM Sans", system-ui, sans-serif;
      font-size: ${V1_BRAND_MARK_CHROME_PX}px;
      font-weight: 400;
      letter-spacing: 0.1em;
      color: rgba(245,237,228,0.65);
      text-transform: lowercase;
    }
    [data-field="logo"] img {
      height: 28px;
      width: auto;
      display: block;
    }
    .strip {
      background: #241018;
      padding: 20px ${PAD_X}px 32px;
      flex-shrink: 0;
      text-align: left;
    }
    .eyebrow {
      font-family: "DM Sans", system-ui, sans-serif;
      font-size: ${V1_CHROME_LABEL_PX}px;
      font-weight: 500;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: ${eyebrowColor};
      opacity: 0.85;
      margin-bottom: 8px;
    }
    [data-field="headline"] {
      font-family: var(--headline-font);
      font-size: 62px;
      font-weight: 700;
      line-height: 1.1;
      letter-spacing: -0.02em;
      color: ${headlineColor};
      text-transform: none;
      margin: 0 0 8px;
    }
    [data-field="subheading"] {
      font-family: "Playfair Display", Georgia, serif;
      font-size: ${V1_MIN_SUBHEADING_PX}px;
      font-style: italic;
      font-weight: 400;
      line-height: 1.45;
      color: ${subColor};
      margin: 0 0 16px;
      max-width: 100%;
    }
    [data-field="cta"] {
      font-family: "DM Sans", system-ui, sans-serif;
      font-size: ${V1_CTA_TEXT_PX}px;
      font-weight: 500;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: ${V1_COOL_GIRL_LIGHT_HEX};
      background: ${primary};
      border: 0.5px solid ${ctaBorderRgba};
      border-radius: 100px;
      padding: 16px 30px;
      display: inline-block;
    }
  `;

  const body = `
    <div class="canvas">
      <div class="photos-block">
        <div class="photo-overlay" aria-hidden="true"></div>
        <div class="photos">
          <div class="photo-cell">
            <img data-field="hero" src="${hero1}" alt="" />
          </div>
          <div class="photo-cell">
            <img src="${hero2}" alt="" />
          </div>
        </div>
      </div>
      <div class="mark-outer">${brandMark}</div>
      <div class="strip">
        ${topLabel}
        <h1 data-field="headline">${headline}</h1>
        <p data-field="subheading">${supportingCopy}</p>
        <span data-field="cta">${cta}</span>
      </div>
    </div>
  `;

  return renderV1Document({
    brand,
    title: `${businessTitle} — coolgirl-duo`,
    css,
    body,
  });
}
