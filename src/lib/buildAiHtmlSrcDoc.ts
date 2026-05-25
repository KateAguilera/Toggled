import DOMPurify from "dompurify";
import { applyHeroImageToAiHtml } from "@/lib/applyHeroImageToAiHtml";
import { AI_HTML_SRCDOC_PURIFY_CONFIG } from "@/lib/ai-html-purify-config";
import { sanitizeColor } from "@/lib/utils";
import {
  aiHtmlIsToggledShell,
  parseToggledLayoutIdFromHtml,
  toggledDataFieldTextMap,
  type ToggledLayoutId,
} from "@/lib/toggledLayoutRegistry";
import { toggledFormatAdaptationCss } from "@/lib/toggledFormatAdaptation";

export const DEFAULT_AI_HTML_LOGO_SCALE_PCT = 100 as const;

/** Body marker from `renderV1Document` — editor injectors must not override template text colours or template type scale. */
export function aiHtmlIsControlledV1Shell(html: string): boolean {
  return /<body\b[^>]*\bdata-controlled-v1\s*=\s*["']?true/i.test(html);
}

export function aiHtmlIsToggledSsrShell(html: string): boolean {
  return /\bdata-toggled-ssr\s*=/i.test(html);
}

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
  injectOptions?: { applyTextColorInjects?: boolean },
): string {
  const applyTextColorInjects = injectOptions?.applyTextColorInjects ?? true;
  const { showHeadline, showSubheading, showCta, showInstagram } = textPrefs;
  const controlledV1Shell = aiHtmlIsControlledV1Shell(aiHtml);
  const toggledSsrShell = aiHtmlIsToggledSsrShell(aiHtml);
  const toggledShell = aiHtmlIsToggledShell(aiHtml) || toggledSsrShell;
  const textRules = [
    !showHeadline ? '[data-field="headline"] { display: none !important; }' : '',
    !showSubheading ? '[data-field="subheading"] { display: none !important; }' : '',
    !showCta ? '[data-field="cta"] { display: none !important; }' : '',
    !showInstagram ? '[data-field="instagram"] { display: none !important; }' : '',
  ].filter(Boolean);
  if (aiHtmlIsToggledShell(aiHtml)) {
    if (!showHeadline) {
      textRules.push('[data-field="moodboardTitle"] { display: none !important; }');
    }
    if (!showSubheading) {
      textRules.push('[data-field="subheading"] { display: none !important; }');
      textRules.push('[data-field="body"] { display: none !important; }');
      textRules.push('[data-field="caption"] { display: none !important; }');
      textRules.push('[data-field="moodboardEyebrow"] { display: none !important; }');
      // Eyebrow / badge are driven by Intro — not the Description toggle.
      if (!toggledSsrShell) {
        textRules.push('[data-field="eyebrow"] { display: none !important; }');
      }
    }
  }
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
  if (toggledSsrShell) {
    logoRules.push(
      '[data-field="logo"] { bottom: auto !important; left: auto !important; top: 1.5rem !important; right: 1.5rem !important; }'
    );
  }
  const typographyRules = controlledV1Shell || toggledSsrShell
    ? ""
    : `
    [data-field="subheading"] {
      font-size: 36px !important;
      line-height: 1.35 !important;
    }
    [data-field="cta"] {
      font-size: 34px !important;
      line-height: 1.25 !important;
    }`;

  const colorRules: string[] = [];
  if (applyTextColorInjects && textColors?.headline && String(textColors.headline).trim()) {
    const c = sanitizeColor(String(textColors.headline).trim(), '#111111');
    colorRules.push(`[data-field="headline"] { color: ${c} !important; }`);
    if (toggledShell) {
      colorRules.push(`[data-field="moodboardTitle"] { color: ${c} !important; }`);
    }
  }
  if (applyTextColorInjects && textColors?.subheading && String(textColors.subheading).trim()) {
    const c = sanitizeColor(String(textColors.subheading).trim(), '#111111');
    colorRules.push(`[data-field="subheading"] { color: ${c} !important; }`);
    if (toggledShell) {
      colorRules.push(
        `[data-field="body"] { color: ${c} !important; }`,
        `[data-field="caption"] { color: ${c} !important; }`,
        `[data-field="moodboardEyebrow"] { color: ${c} !important; }`,
        `[data-field="eyebrow"] { color: ${c} !important; }`,
      );
    }
  }
  if (applyTextColorInjects && textColors?.cta && String(textColors.cta).trim()) {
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
  /** Toggled layouts: optional row fields mirrored in thumbnails / export */
  intro_text?: string;
  content_text?: string;
  label_text?: string;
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

  const toggledLayout = parseToggledLayoutIdFromHtml(html);
  if (toggledLayout) {
    const map = toggledDataFieldTextMap(toggledLayout, {
      header_text: fields.headline,
      description_text: fields.subheading,
      cta_text: fields.cta,
      intro_text: fields.intro_text,
      content_text: fields.content_text,
      label_text: fields.label_text,
    });
    for (const [key, value] of Object.entries(map)) {
      const n = doc.querySelector(`[data-field="${key}"]`);
      if (n) n.textContent = value;
    }
  } else {
    const headline = doc.querySelector('[data-field="headline"]');
    if (headline) headline.textContent = fields.headline;
    const subheading = doc.querySelector('[data-field="subheading"]');
    if (subheading) subheading.textContent = fields.subheading;
    const cta = doc.querySelector('[data-field="cta"]');
    if (cta) cta.textContent = fields.cta;
  }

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
  /**
   * Controlled V1: when false, template CSS text colours are used. When true, `textColours` are injected with `!important`.
   * Omit to auto-detect: false for Controlled V1 shell, true otherwise.
   */
  applySavedTextColors?: boolean;
  /** When set, flattens data-field nodes to plain text (e.g. footer thumbnails). Omit on the main editor iframe to avoid reloading on every keystroke. */
  plainTextFields?: AiHtmlPlainTextFields;
  /** Creative Editor shell colour — matches `--cep-c3` so iframe body gaps do not show white in dark mode. */
  editorShellBackground?: string;
  /** Artboard dimensions for Toggled SSR preview (format switcher). */
  artboardSize?: { width: number; height: number };
  toggledLayoutId?: ToggledLayoutId | null;
};

function injectHtmlSnippet(aiHtml: string, snippet: string): string {
  const lower = aiHtml.toLowerCase();
  const headCloseIdx = lower.indexOf("</head>");
  if (headCloseIdx !== -1) {
    return aiHtml.slice(0, headCloseIdx) + snippet + aiHtml.slice(headCloseIdx);
  }
  const bodyOpen = lower.indexOf("<body");
  if (bodyOpen !== -1) {
    const gt = aiHtml.indexOf(">", bodyOpen);
    if (gt !== -1) {
      return aiHtml.slice(0, gt + 1) + snippet + aiHtml.slice(gt + 1);
    }
  }
  const htmlTag = lower.indexOf("<html");
  if (htmlTag !== -1) {
    const gt = aiHtml.indexOf(">", htmlTag);
    if (gt !== -1) {
      return aiHtml.slice(0, gt + 1) + `<head>${snippet}</head>` + aiHtml.slice(gt + 1);
    }
  }
  return snippet + aiHtml;
}

/** Match editor canvas chrome: flat frame + shell-coloured document background. */
export function injectEditorShellStyles(
  aiHtml: string,
  shellBackground: string,
  artboardSize?: { width: number; height: number },
): string {
  const bg = sanitizeColor(shellBackground.trim(), "#dddcdd");
  const sizeRules =
    artboardSize != null
      ? `
    html, body {
      width: ${artboardSize.width}px !important;
      height: ${artboardSize.height}px !important;
      overflow: hidden !important;
    }
    [data-export-root] {
      width: ${artboardSize.width}px !important;
      height: ${artboardSize.height}px !important;
    }`
      : "";
  const shellCSS = `
  <style data-cep-editor-shell>
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: ${bg} !important;
    }
    [data-export-root] {
      border-radius: 0 !important;
      box-shadow: none !important;
      border-width: 0 !important;
    }${sizeRules}
  </style>
`;
  return injectHtmlSnippet(aiHtml, shellCSS);
}

function injectToggledFormatAdaptationStyles(
  aiHtml: string,
  layoutId: ToggledLayoutId,
  artboardSize: { width: number; height: number },
): string {
  const css = toggledFormatAdaptationCss(artboardSize.width, artboardSize.height, layoutId);
  if (!css.trim()) return aiHtml;
  const snippet = `
  <style data-cep-format-adaptation>
    ${css}
  </style>
`;
  return injectHtmlSnippet(aiHtml, snippet);
}

/** Same pipeline as the Creative Editor main AI HTML iframe: hero merge → editor styles → DOMPurify. */
export function buildAiHtmlSrcDoc(input: BuildAiHtmlSrcDocInput): string {
  const mergedHero = applyHeroImageToAiHtml(input.rawHtml, input.heroUrl);
  const controlledShell = aiHtmlIsControlledV1Shell(mergedHero);
  const toggledSsrShell = aiHtmlIsToggledSsrShell(mergedHero);
  const applyTextColorInjects =
    typeof input.applySavedTextColors === "boolean"
      ? input.applySavedTextColors
      : !controlledShell && !toggledSsrShell;
  const withEditorStyles = injectAiHtmlEditorStyles(
    mergedHero,
    {
      showHeadline: input.showHeadline,
      showSubheading: input.showSubheading,
      showCta: input.showCta,
      showInstagram: input.showInstagram,
    },
    { show: input.showLogo, scalePct: input.logoScalePct },
    input.textColors,
    { applyTextColorInjects },
  );
  const withPlain =
    input.plainTextFields != null
      ? applyAiHtmlDataFieldPlainText(withEditorStyles, input.plainTextFields)
      : withEditorStyles;
  const toggledLayout =
    input.toggledLayoutId ?? parseToggledLayoutIdFromHtml(withPlain);
  const withFormat =
    toggledSsrShell && input.artboardSize && toggledLayout
      ? injectToggledFormatAdaptationStyles(withPlain, toggledLayout, input.artboardSize)
      : withPlain;
  const withShell =
    input.editorShellBackground != null && input.editorShellBackground.trim() !== ""
      ? injectEditorShellStyles(withFormat, input.editorShellBackground, input.artboardSize)
      : withFormat;
  return DOMPurify.sanitize(withShell, AI_HTML_SRCDOC_PURIFY_CONFIG);
}

/** Sandbox string for AI HTML iframes (main canvas and thumbnails must match). */
export const AI_HTML_IFRAME_SANDBOX = "allow-same-origin allow-scripts" as const;
