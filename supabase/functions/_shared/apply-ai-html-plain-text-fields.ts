/**
 * Matches CreativeEditor's post-load iframe behaviour: set textContent on data-field
 * nodes so nested AI markup (extra spans, dual headlines) is replaced with the
 * saved plain strings from the creatives row — same visual as the editor preview.
 */
import { DOMParser } from 'https://deno.land/x/deno_dom@v0.1.38/deno-dom-wasm.ts';

export type CreativePlainTextFields = {
  header_text?: string | null;
  description_text?: string | null;
  cta_text?: string | null;
};

export function applyAiHtmlDataFieldPlainText(html: string, fields: CreativePlainTextFields): string {
  if (!html) return html;
  const doctypeMatch = html.match(/^<!DOCTYPE[^>]*>\s*/i);
  const doctypePrefix = doctypeMatch ? doctypeMatch[0] : '';

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  if (!doc?.documentElement) return html;

  const headline = doc.querySelector('[data-field="headline"]');
  if (headline) {
    headline.textContent = fields.header_text != null ? String(fields.header_text) : '';
  }
  const subheading = doc.querySelector('[data-field="subheading"]');
  if (subheading) {
    subheading.textContent = fields.description_text != null ? String(fields.description_text) : '';
  }
  const cta = doc.querySelector('[data-field="cta"]');
  if (cta) {
    cta.textContent = fields.cta_text != null ? String(fields.cta_text) : '';
  }

  const root = doc.documentElement as unknown as { outerHTML?: string };
  const serialized = typeof root.outerHTML === 'string' ? root.outerHTML : html;
  return doctypePrefix + serialized;
}
