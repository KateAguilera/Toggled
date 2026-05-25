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
const PAD_BOTTOM = 56;

export function renderCoolGirlFloat(input: PostRenderInput): string {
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

  const heroSrc = input.heroUrl?.trim()
    ? escapeAttr(input.heroUrl.trim())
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
    }
    [data-field="hero"] {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(0,0,0,0.2) 30%, rgba(0,0,0,0.04) 100%);
      pointer-events: none;
      z-index: 1;
    }
    .mark-outer {
      position: absolute;
      top: ${PAD_X}px;
      left: ${PAD_X}px;
      z-index: 4;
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
    .frame {
      position: absolute;
      inset: 0;
      padding: 0 ${PAD_X}px ${PAD_BOTTOM}px;
      display: flex;
      flex-direction: column;
      z-index: 2;
      pointer-events: none;
    }
    .copy-cluster {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: flex-start;
      text-align: left;
      max-width: 920px;
      pointer-events: auto;
    }
    .cta-row {
      flex: 0 0 auto;
      align-self: flex-start;
      pointer-events: auto;
      margin-top: 28px;
    }
    .eyebrow {
      font-family: "DM Sans", system-ui, sans-serif;
      font-size: ${V1_CHROME_LABEL_PX}px;
      font-weight: 500;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: ${eyebrowColor};
      opacity: 0.85;
      margin-bottom: 12px;
    }
    [data-field="headline"] {
      font-family: var(--headline-font);
      font-size: 88px;
      font-weight: 700;
      line-height: 1.1;
      letter-spacing: -0.02em;
      color: ${headlineColor};
      text-transform: none;
      margin: 0;
    }
    [data-field="subheading"] {
      font-family: "Playfair Display", Georgia, serif;
      font-size: ${V1_MIN_SUBHEADING_PX}px;
      font-style: italic;
      font-weight: 400;
      line-height: 1.45;
      color: ${subColor};
      margin: 14px 0 0;
      max-width: 680px;
    }
    [data-field="cta"] {
      margin-top: 0;
      font-family: "DM Sans", system-ui, sans-serif;
      font-size: ${V1_CTA_TEXT_PX}px;
      font-weight: 500;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: ${V1_COOL_GIRL_LIGHT_HEX};
      background: ${primary};
      border: 0.5px solid ${ctaBorderRgba};
      border-radius: 100px;
      padding: 16px 32px;
      display: inline-block;
    }
  `;

  const body = `
    <div class="canvas">
      <img data-field="hero" src="${heroSrc}" alt="" />
      <div class="overlay" aria-hidden="true"></div>
      <div class="mark-outer">${brandMark}</div>
      <div class="frame">
        <div class="copy-cluster">
          ${topLabel}
          <h1 data-field="headline">${headline}</h1>
          <p data-field="subheading">${supportingCopy}</p>
        </div>
        <div class="cta-row">
          <span data-field="cta">${cta}</span>
        </div>
      </div>
    </div>
  `;

  return renderV1Document({
    brand,
    title: `${businessTitle} — coolgirl-float`,
    css,
    body,
  });
}
