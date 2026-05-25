import DOMPurify from "dompurify";

/** DOMPurify options for full-document AI HTML used in iframes (style + document shell). */
export const AI_HTML_SRCDOC_PURIFY_CONFIG: Parameters<typeof DOMPurify.sanitize>[1] = {
  WHOLE_DOCUMENT: true,
  ADD_TAGS: ["style"],
  /** Preserve Controlled V1 marker on `<body>` so preview/export skip brand colour overrides. */
  ADD_ATTR: ["data-controlled-v1"],
};
