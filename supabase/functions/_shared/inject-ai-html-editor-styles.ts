/**
 * Mirrors client AI HTML injection in CreativeEditor (visibility + readability type scale).
 * Used by export-creative-ai-png. Omit logoScalePct or use 100 to skip logo scaling.
 */

import { sanitizeColor } from './sanitize-color.ts';

export interface AiHtmlEditorStylePrefs {
  showHeadline: boolean;
  showSubheading: boolean;
  showCta: boolean;
  showLogo: boolean;
  showInstagram: boolean;
  /** Client preview only; omit for export. */
  logoScalePct?: number;
}

export type AiHtmlTextColors = {
  headline?: string | null;
  subheading?: string | null;
  cta?: string | null;
};

function buildStyleInner(prefs: AiHtmlEditorStylePrefs, textColors?: AiHtmlTextColors): string {
  const lines: string[] = [];
  if (!prefs.showHeadline) {
    lines.push('[data-field="headline"] { display: none !important; }');
  }
  if (!prefs.showSubheading) {
    lines.push('[data-field="subheading"] { display: none !important; }');
  }
  if (!prefs.showCta) {
    lines.push('[data-field="cta"] { display: none !important; }');
  }
  if (!prefs.showLogo) {
    lines.push('[data-field="logo"] { display: none !important; }');
  }
  if (!prefs.showInstagram) {
    lines.push('[data-field="instagram"] { display: none !important; }');
  }
  const scale = prefs.logoScalePct;
  if (typeof scale === 'number' && scale !== 100) {
    const f = scale / 100;
    lines.push(
      `[data-field="logo"] { transform: scale(${f}); transform-origin: top left; }`,
    );
  }
  lines.push(`[data-field="subheading"] {
      font-size: 30px !important;
      line-height: 1.35 !important;
    }`);
  lines.push(`[data-field="cta"] {
      font-size: 24px !important;
      line-height: 1.25 !important;
    }`);
  if (textColors?.headline && String(textColors.headline).trim()) {
    const c = sanitizeColor(String(textColors.headline).trim(), '#111111');
    lines.push(`[data-field="headline"] { color: ${c} !important; }`);
  }
  if (textColors?.subheading && String(textColors.subheading).trim()) {
    const c = sanitizeColor(String(textColors.subheading).trim(), '#111111');
    lines.push(`[data-field="subheading"] { color: ${c} !important; }`);
  }
  if (textColors?.cta && String(textColors.cta).trim()) {
    const c = sanitizeColor(String(textColors.cta).trim(), '#111111');
    lines.push(`[data-field="cta"] { color: ${c} !important; }`);
  }
  return lines.join('\n    ');
}

export function injectAiHtmlEditorStyles(
  aiHtml: string,
  prefs: AiHtmlEditorStylePrefs,
  textColors?: AiHtmlTextColors,
): string {
  const visibilityCSS = `
  <style>
    ${buildStyleInner(prefs, textColors)}
  </style>
`;
  const lower = aiHtml.toLowerCase();
  const headCloseIdx = lower.indexOf('</head>');
  if (headCloseIdx !== -1) {
    return aiHtml.slice(0, headCloseIdx) + visibilityCSS + aiHtml.slice(headCloseIdx);
  }
  const bodyOpen = lower.indexOf('<body');
  if (bodyOpen !== -1) {
    const gt = aiHtml.indexOf('>', bodyOpen);
    if (gt !== -1) {
      return aiHtml.slice(0, gt + 1) + visibilityCSS + aiHtml.slice(gt + 1);
    }
  }
  const htmlTag = lower.indexOf('<html');
  if (htmlTag !== -1) {
    const gt = aiHtml.indexOf('>', htmlTag);
    if (gt !== -1) {
      return aiHtml.slice(0, gt + 1) + `<head>${visibilityCSS}</head>` + aiHtml.slice(gt + 1);
    }
  }
  return visibilityCSS + aiHtml;
}

/** Map a creatives row (or subset) to injection prefs; null booleans default to visible. */
export function creativeRowToAiHtmlStylePrefs(row: {
  show_header?: boolean | null;
  show_description?: boolean | null;
  show_cta?: boolean | null;
  show_logo?: boolean | null;
  show_instagram_handle?: boolean | null;
}): AiHtmlEditorStylePrefs {
  return {
    showHeadline: row.show_header ?? true,
    showSubheading: row.show_description ?? true,
    showCta: row.show_cta ?? true,
    showLogo: row.show_logo ?? true,
    showInstagram: row.show_instagram_handle ?? true,
  };
}
