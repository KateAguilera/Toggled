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

export function renderEditorialMinimalDuo(input: PostRenderInput): string {
  const { brand, config } = input;
  const headlineColor = resolveV1HeadlineColor(brand, 'editorial-minimal');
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

  const css = `
    .canvas {
      width: 1080px;
      height: 1350px;
      background: #080808;
      overflow: hidden;
      position: relative;
      display: flex;
      flex-direction: column;
    }
    .photos-block {
      position: relative;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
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
      flex: 1;
      min-height: 0;
      position: relative;
      z-index: 2;
    }
    .photo-cell {
      overflow: hidden;
      background: #1a1a1a;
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
    .strip {
      background: #101010;
      padding: 28px ${PAD_X}px 40px;
      flex-shrink: 0;
      text-align: left;
    }
    .headline-rule {
      width: 20px;
      height: 0.5px;
      background: rgba(255,255,255,0.3);
      margin-bottom: 14px;
    }
    [data-field="headline"] {
      font-family: var(--headline-font);
      font-size: 64px;
      font-weight: 400;
      line-height: 1.05;
      letter-spacing: 0.01em;
      color: ${headlineColor};
      text-transform: none;
      margin: 0 0 12px;
    }
    [data-field="subheading"] {
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: ${V1_MIN_SUBHEADING_PX}px;
      font-style: italic;
      font-weight: 300;
      line-height: 1.5;
      color: ${V1_EDITORIAL_SUBHEADING_RGBA};
      margin: 0 0 20px;
      max-width: 720px;
    }
    [data-field="cta"] {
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
        <div class="headline-rule" aria-hidden="true"></div>
        <h1 data-field="headline">${headline}</h1>
        <p data-field="subheading">${supportingCopy}</p>
        <span data-field="cta">${cta}</span>
      </div>
    </div>
  `;

  return renderV1Document({
    brand,
    title: `${businessTitle} — editorial-duo`,
    css,
    body,
  });
}
