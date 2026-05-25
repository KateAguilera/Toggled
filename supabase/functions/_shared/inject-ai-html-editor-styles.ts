/**
 * Mirrors client AI HTML injection in CreativeEditor (visibility + readability type scale).
 * Used by export-creative-ai-png. Omit logoScalePct or use 100 to skip logo scaling.
 */

import { sanitizeColor } from './sanitize-color.ts';

function aiHtmlIsControlledV1Shell(html: string): boolean {
  return /<body\b[^>]*\bdata-controlled-v1\s*=\s*["']?true/i.test(html);
}

function aiHtmlIsToggledShell(html: string): boolean {
  return /\bdata-toggled-layout\s*=/i.test(html);
}

function aiHtmlIsToggledSsrShell(html: string): boolean {
  return /\bdata-toggled-ssr\s*=/i.test(html);
}

/** When Controlled V1 HTML should receive creative row text colour injection (user opted in). */
export function creativeUsesInjectedAiHtmlTextColors(creative: {
  ai_html?: string | null;
  layer_style_overrides?: unknown;
}): boolean {
  const html = creative.ai_html;
  if (!html || typeof html !== 'string') return true;
  if (!aiHtmlIsControlledV1Shell(html)) return true;
  const o = creative.layer_style_overrides;
  if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
  const ai = (o as Record<string, unknown>).aiHtml;
  if (!ai || typeof ai !== 'object' || Array.isArray(ai)) return false;
  return (ai as Record<string, unknown>).userTextColors === true;
}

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

function buildStyleInner(
  aiHtml: string,
  prefs: AiHtmlEditorStylePrefs,
  textColors?: AiHtmlTextColors,
  applyTextColorInjects = true,
): string {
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
  if (aiHtmlIsToggledShell(aiHtml)) {
    if (!prefs.showHeadline) {
      lines.push('[data-field="moodboardTitle"] { display: none !important; }');
    }
    if (!prefs.showSubheading) {
      lines.push('[data-field="eyebrow"] { display: none !important; }');
      lines.push('[data-field="body"] { display: none !important; }');
      lines.push('[data-field="caption"] { display: none !important; }');
      lines.push('[data-field="moodboardEyebrow"] { display: none !important; }');
    }
  }
  const scale = prefs.logoScalePct;
  if (typeof scale === 'number' && scale !== 100) {
    const f = scale / 100;
    lines.push(
      `[data-field="logo"] { transform: scale(${f}); transform-origin: top left; }`,
    );
  }
  const controlledShell = aiHtmlIsControlledV1Shell(aiHtml);
  const toggledSsrShell = aiHtmlIsToggledSsrShell(aiHtml);
  if (toggledSsrShell) {
    lines.push(
      '[data-field="logo"] { bottom: auto !important; left: auto !important; top: 1.5rem !important; right: 1.5rem !important; }',
    );
  }
  if (!controlledShell && !toggledSsrShell) {
    lines.push(`[data-field="subheading"] {
      font-size: 36px !important;
      line-height: 1.35 !important;
    }`);
    lines.push(`[data-field="cta"] {
      font-size: 34px !important;
      line-height: 1.25 !important;
    }`);
  }
  if (applyTextColorInjects && textColors?.headline && String(textColors.headline).trim()) {
    const c = sanitizeColor(String(textColors.headline).trim(), '#111111');
    lines.push(`[data-field="headline"] { color: ${c} !important; }`);
  }
  if (applyTextColorInjects && textColors?.subheading && String(textColors.subheading).trim()) {
    const c = sanitizeColor(String(textColors.subheading).trim(), '#111111');
    lines.push(`[data-field="subheading"] { color: ${c} !important; }`);
  }
  if (applyTextColorInjects && textColors?.cta && String(textColors.cta).trim()) {
    const c = sanitizeColor(String(textColors.cta).trim(), '#111111');
    lines.push(`[data-field="cta"] { color: ${c} !important; }`);
  }
  return lines.join('\n    ');
}

export function injectAiHtmlEditorStyles(
  aiHtml: string,
  prefs: AiHtmlEditorStylePrefs,
  textColors?: AiHtmlTextColors,
  injectOptions?: { applyTextColorInjects?: boolean },
): string {
  const applyTextColorInjects = injectOptions?.applyTextColorInjects ?? true;
  const visibilityCSS = `
  <style>
    ${buildStyleInner(aiHtml, prefs, textColors, applyTextColorInjects)}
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
