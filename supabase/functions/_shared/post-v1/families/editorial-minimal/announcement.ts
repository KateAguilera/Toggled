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

export function renderEditorialMinimalAnnouncement(input: PostRenderInput): string {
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
      background: linear-gradient(to top, rgba(0,0,0,0.72) 30%, rgba(0,0,0,0.08) 100%);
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
    .spacer {
      flex: 0 0 40%;
      min-height: 40%;
    }
    .stack {
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: flex-start;
      text-align: left;
      max-width: 920px;
      pointer-events: auto;
    }
    .headline-rule {
      width: 20px;
      height: 0.5px;
      background: rgba(255,255,255,0.3);
      margin-bottom: 18px;
    }
    [data-field="headline"] {
      font-family: var(--headline-font);
      font-size: 92px;
      font-weight: 400;
      line-height: 1.05;
      letter-spacing: 0.01em;
      color: ${headlineColor};
      text-transform: none;
      margin: 0;
    }
    .subheading-zone {
      display: flex;
      flex-direction: column;
      min-height: 120px;
      width: 100%;
      max-width: 720px;
    }
    .subheading-line {
      flex: 0 0 0.5px;
      width: 100%;
      background: rgba(255,255,255,0.22);
    }
    [data-field="subheading"] {
      flex: 1;
      display: flex;
      align-items: flex-start;
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: ${V1_MIN_SUBHEADING_PX}px;
      font-style: italic;
      font-weight: 300;
      line-height: 1.5;
      color: ${V1_EDITORIAL_SUBHEADING_RGBA};
      margin: 0;
      padding: 20px 0;
    }
    [data-field="cta"] {
      margin-top: 24px;
      font-family: "DM Sans", system-ui, sans-serif;
      font-size: ${V1_CTA_TEXT_PX}px;
      font-weight: 400;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: ${V1_EDITORIAL_CTA_TEXT_RGBA};
      text-decoration: underline;
      text-underline-offset: 8px;
      text-decoration-thickness: 0.5px;
    }
  `;

  const body = `
    <div class="canvas">
      <img data-field="hero" src="${heroSrc}" alt="" />
      <div class="overlay" aria-hidden="true"></div>
      <div class="mark-outer">${brandMark}</div>
      <div class="frame">
        <div class="spacer" aria-hidden="true"></div>
        <div class="stack">
          <div class="headline-rule" aria-hidden="true"></div>
          <h1 data-field="headline">${headline}</h1>
          <div class="subheading-zone">
            <div class="subheading-line" aria-hidden="true"></div>
            <p data-field="subheading">${supportingCopy}</p>
            <div class="subheading-line" aria-hidden="true"></div>
          </div>
          <span data-field="cta">${cta}</span>
        </div>
      </div>
    </div>
  `;

  return renderV1Document({
    brand,
    title: `${businessTitle} — editorial-announcement`,
    css,
    body,
  });
}
