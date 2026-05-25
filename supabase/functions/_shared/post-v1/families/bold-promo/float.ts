import type { PostRenderInput } from '../../types.ts';
import { ensureReadableColor } from '../../color-utils.ts';
import { renderBrandMark } from '../../brand-mark.ts';
import {
  escapeAttr,
  escapeHtml,
  pickReadableTextColor,
  resolveV1HeadlineColor,
  safeCssHexColor,
  transparentHeroPlaceholder,
  V1_BOLD_PROMO_SUBHEADING_RGBA,
  V1_MIN_SUBHEADING_PX,
} from '../../tokens.ts';
import { renderV1Document, V1_BRAND_MARK_CHROME_PX, V1_CTA_TEXT_PX } from '../../v1-fonts.ts';

const PAD_X = 56;
const PAD_BOTTOM = 56;
const HEADLINE_FLOAT = 168;

export function renderBoldPromoFloat(input: PostRenderInput): string {
  const { brand, config } = input;
  const primary = safeCssHexColor(brand.primary, '#ec4899');
  /** pickReadableTextColor chooses black vs white; ensureReadableColor enforces ≥3.5:1 vs primary fill. */
  const ctaTextColor = ensureReadableColor(pickReadableTextColor(primary, '#ffffff'), primary, '#ffffff');
  const headlineColor = resolveV1HeadlineColor(brand, 'bold-promo');
  const businessTitle = brand.businessName || 'Brand';
  const headline = escapeHtml(config.headline || businessTitle || 'New availability');
  const supportingCopy = escapeHtml(config.supportingCopy || '');
  const cta = escapeHtml(config.cta || 'book now');

  const heroSrc = input.heroUrl?.trim()
    ? escapeAttr(input.heroUrl.trim())
    : escapeAttr(transparentHeroPlaceholder());

  const brandMark = renderBrandMark(brand, 'mark');

  const css = `
    .canvas {
      width: 1080px;
      height: 1350px;
      background: #050505;
      overflow: hidden;
      position: relative;
    }
    .accent-bar {
      position: absolute;
      left: 0;
      top: 0;
      width: 3px;
      height: 100%;
      background: ${primary};
      z-index: 6;
      pointer-events: none;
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
      font-weight: 500;
      letter-spacing: 0.1em;
      color: rgba(255,255,255,0.5);
      text-transform: lowercase;
    }
    [data-field="logo"] img {
      height: 28px;
      width: auto;
      display: block;
      filter: brightness(0) invert(1) opacity(0.9);
    }
    .frame {
      position: absolute;
      inset: 0;
      padding: 0 ${PAD_X}px ${PAD_BOTTOM}px;
      padding-left: ${PAD_X + 8}px;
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
      max-width: 960px;
      pointer-events: auto;
    }
    .cta-row {
      flex: 0 0 auto;
      align-self: flex-start;
      pointer-events: auto;
      margin-top: 28px;
    }
    [data-field="headline"] {
      font-family: var(--headline-font);
      font-size: ${HEADLINE_FLOAT}px;
      font-weight: 900;
      line-height: 0.95;
      letter-spacing: -0.03em;
      color: ${headlineColor};
      text-transform: uppercase;
      margin: 0;
    }
    [data-field="subheading"] {
      font-family: var(--headline-font);
      font-size: ${V1_MIN_SUBHEADING_PX}px;
      font-weight: 400;
      line-height: 1.4;
      color: ${V1_BOLD_PROMO_SUBHEADING_RGBA};
      margin: 18px 0 0;
      max-width: 720px;
    }
    [data-field="cta"] {
      margin-top: 0;
      font-family: "DM Sans", system-ui, sans-serif;
      font-size: ${V1_CTA_TEXT_PX}px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: ${ctaTextColor};
      background: ${primary};
      border-radius: 2px;
      padding: 18px 38px;
      display: inline-block;
      border: none;
    }
  `;

  const body = `
    <div class="canvas">
      <div class="accent-bar" aria-hidden="true"></div>
      <img data-field="hero" src="${heroSrc}" alt="" />
      <div class="overlay" aria-hidden="true"></div>
      <div class="mark-outer">${brandMark}</div>
      <div class="frame">
        <div class="copy-cluster">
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
    title: `${businessTitle} — bold-float`,
    css,
    body,
  });
}
