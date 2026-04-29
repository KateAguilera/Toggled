import DOMPurify from "dompurify";
import { applyHeroImageToAiHtml } from "@/lib/applyHeroImageToAiHtml";
import { AI_HTML_SRCDOC_PURIFY_CONFIG } from "@/lib/ai-html-purify-config";
import { sanitizeColor } from "@/lib/utils";

export const DEFAULT_AI_HTML_LOGO_SCALE_PCT = 100 as const;

/**
 * Injects editor CSS (text visibility, Instagram handle, logo visibility/scale, readability type) into AI HTML before sanitize.
 * Visibility flags mirror persisted `show_*` columns on the creative where applicable.
 */
export function injectAiHtmlEditorStyles(
  aiHtml: string,
  textPrefs: {
    showHeadline: boolean;
    showSubheading: boolean;
    showCta: boolean;
    showInstagram: boolean;
  },
  logo: { show: boolean; scalePct: number },
  textColors?: {
    headline?: string | null;
    subheading?: string | null;
    cta?: string | null;
  },
): string {
  const { showHeadline, showSubheading, showCta, showInstagram } = textPrefs;
  const textRules = [
    !showHeadline ? '[data-field="headline"] { display: none !important; }' : '',
    !showSubheading ? '[data-field="subheading"] { display: none !important; }' : '',
    !showCta ? '[data-field="cta"] { display: none !important; }' : '',
    !showInstagram ? '[data-field="instagram"] { display: none !important; }' : '',
  ].filter(Boolean);
  const logoRules: string[] = [];
  if (!logo.show) {
    logoRules.push('[data-field="logo"] { display: none !important; }');
  }
  if (logo.scalePct !== 100) {
    const f = logo.scalePct / 100;
    logoRules.push(
      `[data-field="logo"] { transform: scale(${f}); transform-origin: top left; }`
    );
  }
  const typographyRules = `
    [data-field="subheading"] {
      font-size: 30px !important;
      line-height: 1.35 !important;
    }
    [data-field="cta"] {
      font-size: 24px !important;
      line-height: 1.25 !important;
    }`;

  const colorRules: string[] = [];
  if (textColors?.headline && String(textColors.headline).trim()) {
    const c = sanitizeColor(String(textColors.headline).trim(), '#111111');
    colorRules.push(`[data-field="headline"] { color: ${c} !important; }`);
  }
  if (textColors?.subheading && String(textColors.subheading).trim()) {
    const c = sanitizeColor(String(textColors.subheading).trim(), '#111111');
    colorRules.push(`[data-field="subheading"] { color: ${c} !important; }`);
  }
  if (textColors?.cta && String(textColors.cta).trim()) {
    const c = sanitizeColor(String(textColors.cta).trim(), '#111111');
    colorRules.push(`[data-field="cta"] { color: ${c} !important; }`);
  }

  const visibilityCSS = `
  <style>
    ${textRules.join("\n    ")}
    ${logoRules.join("\n    ")}
    ${typographyRules}
    ${colorRules.join("\n    ")}
  </style>
`;
  const lower = aiHtml.toLowerCase();
  const headCloseIdx = lower.indexOf("</head>");
  if (headCloseIdx !== -1) {
    return aiHtml.slice(0, headCloseIdx) + visibilityCSS + aiHtml.slice(headCloseIdx);
  }
  const bodyOpen = lower.indexOf("<body");
  if (bodyOpen !== -1) {
    const gt = aiHtml.indexOf(">", bodyOpen);
    if (gt !== -1) {
      return aiHtml.slice(0, gt + 1) + visibilityCSS + aiHtml.slice(gt + 1);
    }
  }
  const htmlTag = lower.indexOf("<html");
  if (htmlTag !== -1) {
    const gt = aiHtml.indexOf(">", htmlTag);
    if (gt !== -1) {
      return aiHtml.slice(0, gt + 1) + `<head>${visibilityCSS}</head>` + aiHtml.slice(gt + 1);
    }
  }
  return visibilityCSS + aiHtml;
}

export type AiHtmlPlainTextFields = {
  headline: string;
  subheading: string;
  cta: string;
};

/**
 * Same behaviour as CreativeEditor's iframe useEffect: replace rich inner HTML inside
 * data-field nodes with plain text so export and thumbnails match the main preview.
 */
export function applyAiHtmlDataFieldPlainText(
  html: string,
  fields: AiHtmlPlainTextFields,
): string {
  if (!html || typeof window === "undefined") return html;
  const doctypeMatch = html.match(/^<!DOCTYPE[^>]*>\s*/i);
  const doctypePrefix = doctypeMatch ? doctypeMatch[0] : "";
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  if (!doc?.documentElement) return html;

  const headline = doc.querySelector('[data-field="headline"]');
  if (headline) headline.textContent = fields.headline;
  const subheading = doc.querySelector('[data-field="subheading"]');
  if (subheading) subheading.textContent = fields.subheading;
  const cta = doc.querySelector('[data-field="cta"]');
  if (cta) cta.textContent = fields.cta;

  const root = doc.documentElement as unknown as { outerHTML?: string };
  const serialized = typeof root.outerHTML === "string" ? root.outerHTML : html;
  return doctypePrefix + serialized;
}

export type BuildAiHtmlSrcDocInput = {
  rawHtml: string;
  heroUrl: string | null | undefined;
  showHeadline: boolean;
  showSubheading: boolean;
  showCta: boolean;
  showInstagram: boolean;
  showLogo: boolean;
  logoScalePct: number;
  textColors?: {
    headline?: string | null;
    subheading?: string | null;
    cta?: string | null;
  };
  /** When set, flattens data-field nodes to plain text (e.g. footer thumbnails). Omit on the main editor iframe to avoid reloading on every keystroke. */
  plainTextFields?: AiHtmlPlainTextFields;
};

/** Same pipeline as the Creative Editor main AI HTML iframe: hero merge → editor styles → DOMPurify. */
export function buildAiHtmlSrcDoc(input: BuildAiHtmlSrcDocInput): string {
  const mergedHero = applyHeroImageToAiHtml(input.rawHtml, input.heroUrl);
  const withEditorStyles = injectAiHtmlEditorStyles(mergedHero, {
    showHeadline: input.showHeadline,
    showSubheading: input.showSubheading,
    showCta: input.showCta,
    showInstagram: input.showInstagram,
  }, { show: input.showLogo, scalePct: input.logoScalePct }, input.textColors);
  const withPlain =
    input.plainTextFields != null
      ? applyAiHtmlDataFieldPlainText(withEditorStyles, input.plainTextFields)
      : withEditorStyles;
  return DOMPurify.sanitize(withPlain, AI_HTML_SRCDOC_PURIFY_CONFIG);
}

/** Sandbox string for AI HTML iframes (main canvas and thumbnails must match). */
export const AI_HTML_IFRAME_SANDBOX = "allow-same-origin allow-scripts" as const;
