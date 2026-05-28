import DOMPurify from "dompurify";

/** DOMPurify options for inline SVG rendered via dangerouslySetInnerHTML. */
export const SVG_INNER_HTML_PURIFY_CONFIG: Parameters<typeof DOMPurify.sanitize>[1] = {
  USE_PROFILES: { svg: true, svgFilters: true },
  ADD_TAGS: ["style"],
};

export function sanitizeSvgHtml(svg: string): string {
  if (!svg) return "";
  return DOMPurify.sanitize(svg, SVG_INNER_HTML_PURIFY_CONFIG);
}
