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
const HEADLINE_DUO = 124;

export function renderBoldPromoDuo(input: PostRenderInput): string {
  const { brand, config } = input;
  const primary = safeCssHexColor(brand.primary, '#ec4899');
  /** pickReadableTextColor chooses black vs white; ensureReadableColor enforces ≥3.5:1 vs primary fill. */
  const ctaTextColor = ensureReadableColor(pickReadableTextColor(primary, '#ffffff'), primary, '#ffffff');
  const headlineColor = resolveV1HeadlineColor(brand, 'bold-promo');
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
      background: #050505;
      overflow: hidden;
      position: relative;
      display: flex;
      flex-direction: column;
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
    .strip {
      background: #0a0a0a;
      padding: 24px ${PAD_X}px 36px;
      padding-left: ${PAD_X + 8}px;
      flex-shrink: 0;
      text-align: left;
    }
    [data-field="headline"] {
      font-family: var(--headline-font);
      font-size: ${HEADLINE_DUO}px;
      font-weight: 900;
      line-height: 0.95;
      letter-spacing: -0.03em;
      color: ${headlineColor};
      text-transform: uppercase;
      margin: 0 0 10px;
    }
    [data-field="subheading"] {
      font-family: var(--headline-font);
      font-size: ${V1_MIN_SUBHEADING_PX}px;
      font-weight: 400;
      line-height: 1.4;
      color: ${V1_BOLD_PROMO_SUBHEADING_RGBA};
      margin: 0 0 18px;
      max-width: 100%;
    }
    [data-field="cta"] {
      font-family: "DM Sans", system-ui, sans-serif;
      font-size: ${V1_CTA_TEXT_PX}px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: ${ctaTextColor};
      background: ${primary};
      border-radius: 2px;
      padding: 18px 36px;
      display: inline-block;
    }
  `;

  const body = `
    <div class="canvas">
      <div class="accent-bar" aria-hidden="true"></div>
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
        <h1 data-field="headline">${headline}</h1>
        <p data-field="subheading">${supportingCopy}</p>
        <span data-field="cta">${cta}</span>
      </div>
    </div>
  `;

  return renderV1Document({
    brand,
    title: `${businessTitle} — bold-duo`,
    css,
    body,
  });
}
