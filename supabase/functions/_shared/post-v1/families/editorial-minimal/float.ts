import type { PostRenderInput } from '../../types.ts';
import { renderBrandMark } from '../../brand-mark.ts';
import {
  escapeAttr,
  escapeHtml,
  resolveV1HeadlineColor,
  transparentHeroPlaceholder,
  V1_EDITORIAL_CTA_TEXT_RGBA,
  V1_EDITORIAL_SUBHEADING_RGBA,
  V1_MIN_SUBHEADING_PX,
} from '../../tokens.ts';
import { renderV1Document, V1_BRAND_MARK_CHROME_PX, V1_CTA_TEXT_PX } from '../../v1-fonts.ts';

const PAD_X = 56;
const PAD_BOTTOM = 56;

export function renderEditorialMinimalFloat(input: PostRenderInput): string {
  const { brand, config } = input;
  const headlineColor = resolveV1HeadlineColor(brand, 'editorial-minimal');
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
      background: #080808;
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
      max-width: 480px;
    }
    .mark {
      font-family: "DM Sans", system-ui, sans-serif;
      font-size: ${V1_BRAND_MARK_CHROME_PX}px;
      font-weight: 300;
      letter-spacing: 0.16em;
      color: rgba(255,255,255,0.45);
      text-transform: lowercase;
    }
    [data-field="logo"] img {
      height: 28px;
      width: auto;
      display: block;
      filter: brightness(0) invert(1) opacity(0.85);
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
    .headline-rule {
      width: 20px;
      height: 0.5px;
      background: rgba(255,255,255,0.3);
      margin-bottom: 18px;
    }
    [data-field="headline"] {
      font-family: var(--headline-font);
      font-size: 96px;
      font-weight: 400;
      line-height: 1.05;
      letter-spacing: 0.01em;
      color: ${headlineColor};
      text-transform: none;
      margin: 0;
    }
    [data-field="subheading"] {
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: ${V1_MIN_SUBHEADING_PX}px;
      font-style: italic;
      font-weight: 300;
      line-height: 1.5;
      color: ${V1_EDITORIAL_SUBHEADING_RGBA};
      margin: 16px 0 0;
      max-width: 720px;
    }
    [data-field="cta"] {
      margin-top: 0;
      font-family: "DM Sans", system-ui, sans-serif;
      font-size: ${V1_CTA_TEXT_PX}px;
      font-weight: 400;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: ${V1_EDITORIAL_CTA_TEXT_RGBA};
      text-decoration: underline;
      text-underline-offset: 8px;
      text-decoration-thickness: 0.5px;
      background: none;
      border: none;
      padding: 0;
    }
  `;

  const body = `
    <div class="canvas">
      <img data-field="hero" src="${heroSrc}" alt="" />
      <div class="overlay" aria-hidden="true"></div>
      <div class="mark-outer">${brandMark}</div>
      <div class="frame">
        <div class="copy-cluster">
          <div class="headline-rule" aria-hidden="true"></div>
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
    title: `${businessTitle} — editorial-float`,
    css,
    body,
  });
}
