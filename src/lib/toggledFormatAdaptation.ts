import { CREATIVE_FORMAT_BASE_HEIGHT } from "@/lib/creativeFormat";
import type { ToggledLayoutId } from "@/lib/toggledLayoutRegistry";

const BASE_H = CREATIVE_FORMAT_BASE_HEIGHT;

/** 9:16 story is ~1.42× baseline height (1920 / 1350). */
const STORY_RATIO_MIN = 1.35;

function storyTypographyScale(r: number): number {
  return Math.min(1.38, Math.max(1.14, 0.78 + r * 0.28));
}

function scaledPx(base: number, scale: number): number {
  return Math.round(base * scale);
}

/**
 * Injected CSS so Toggled templates reflow when the artboard is not 4:5 baseline (1080×1350).
 */
export function toggledFormatAdaptationCss(
  width: number,
  height: number,
  layout: ToggledLayoutId,
): string {
  const r = height / BASE_H;
  const root = "[data-export-root]";
  const canvas = ".toggled-template-canvas";

  const lines: string[] = [];

  if (layout === "hero") {
    lines.push(
      `${root} [data-field="badge"] {
        font-size: 22px !important;
        padding: 10px 20px !important;
        letter-spacing: 0.18em !important;
        line-height: 1.2 !important;
      }`,
    );
  }

  if (Math.abs(r - 1) < 0.02) {
    lines.push(`[data-toggled-theme="night-luxe"] [data-field="badge"] { display: none !important; }`);
    return lines.join("\n");
  }

  if (r < 1) {
    const pad = Math.round(64 * Math.max(0.72, r));
    const scale = Math.max(0.82, Math.min(0.92, 0.78 + r * 0.14));
    lines.push(
      `${root} [class*="p-[64px]"]:not([data-field="badge"]) { padding: ${pad}px !important; }`,
      `${root} [data-field="badge"] { top: ${pad}px !important; left: ${pad}px !important; }`,
      `${canvas} [data-field="headline"] { font-size: calc(1em * ${scale}) !important; }`,
      `${canvas} h1[data-field="headline"], ${canvas} h2[data-field="headline"], ${canvas} div[data-field="headline"] { line-height: 0.88 !important; }`,
    );

    if (layout === "hero" || layout === "promo" || layout === "quote") {
      lines.push(
        `${canvas} [data-field="headline"] { font-size: calc(1em * ${Math.max(0.8, scale - 0.02)}) !important; }`,
      );
    }
    if (layout === "split" || layout === "type") {
      lines.push(`${canvas} [data-field="eyebrow"] { font-size: calc(1em * ${scale}) !important; }`);
    }
    lines.push(`[data-toggled-theme="night-luxe"] [data-field="badge"] { display: none !important; }`);
    return lines.join("\n");
  }

  const isStory = r >= STORY_RATIO_MIN;
  const extraPad = Math.round(24 * (r - 1));
  const bottomPad = 64 + extraPad;

  if (layout === "hero" || layout === "quote") {
    lines.push(
      `${canvas} .flex.flex-col.justify-end[class*="p-[64px]"] { padding-bottom: ${bottomPad}px !important; }`,
    );
  }
  if (layout === "promo") {
    lines.push(
      `${canvas} .relative[class*="p-[64px]"].flex.flex-1.flex-col { padding-bottom: ${bottomPad}px !important; }`,
      `${canvas} .relative.z-10.flex.min-h-0.flex-1.flex-col.justify-center { justify-content: flex-end !important; }`,
    );
  }

  if (isStory) {
    const scale = storyTypographyScale(r);
    lines.push(
      `${canvas} [class*="text-[150px]"] { font-size: ${scaledPx(150, scale)}px !important; }`,
      `${canvas} [class*="text-[140px]"] { font-size: ${scaledPx(140, scale)}px !important; }`,
      `${canvas} [class*="text-[130px]"] { font-size: ${scaledPx(130, scale)}px !important; }`,
      `${canvas} [class*="text-[120px]"] { font-size: ${scaledPx(120, scale)}px !important; }`,
      `${canvas} [class*="text-[110px]"] { font-size: ${scaledPx(110, scale)}px !important; }`,
      `${canvas} [class*="text-[80px]"] { font-size: ${scaledPx(80, scale)}px !important; }`,
      `${canvas} [class*="text-[36px]"] { font-size: ${scaledPx(36, scale)}px !important; }`,
      `${canvas} [class*="text-[26px]"] { font-size: ${scaledPx(26, scale)}px !important; }`,
      `${canvas} [class*="text-[22px]"] { font-size: ${scaledPx(22, scale)}px !important; }`,
      `${canvas} [class*="text-[18px]"] { font-size: ${scaledPx(18, scale)}px !important; }`,
      `${canvas} [data-field="eyebrow"] { font-size: ${scaledPx(26, scale)}px !important; }`,
      `${canvas} [data-field="subheading"] { font-size: ${scaledPx(36, scale)}px !important; }`,
      `${canvas} [data-field="cta"] { font-size: ${scaledPx(18, scale)}px !important; }`,
    );

    if (layout === "hero") {
      lines.push(
        `${root} [data-field="badge"] {
          position: absolute !important;
          top: 64px !important;
          left: 64px !important;
          right: auto !important;
          bottom: auto !important;
          z-index: 20 !important;
          width: max-content !important;
          max-width: calc(100% - 128px) !important;
          white-space: nowrap !important;
          transform: none !important;
          box-sizing: border-box !important;
          display: inline-block !important;
          flex: none !important;
          font-size: ${scaledPx(22, scale)}px !important;
        }`,
      );
    }
  } else if (layout === "promo" || layout === "quote") {
    lines.push(`${canvas} [data-field="headline"] { font-size: calc(1em * 1.05) !important; }`);
  }

  lines.push(`[data-toggled-theme="night-luxe"] [data-field="badge"] { display: none !important; }`);
  return lines.join("\n");
}
