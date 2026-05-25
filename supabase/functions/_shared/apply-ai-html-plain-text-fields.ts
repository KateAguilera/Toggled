/**
 * Matches CreativeEditor's post-load iframe behaviour: set textContent on data-field
 * nodes so nested AI markup (extra spans, dual headlines) is replaced with the
 * saved plain strings from the creatives row — same visual as the editor preview.
 */
import { DOMParser } from 'https://deno.land/x/deno_dom@v0.1.38/deno-dom-wasm.ts';
import {
  parseToggledLayoutIdFromHtml,
  toggledDataFieldTextMap,
  type CreativeRowPlain,
} from './toggled-deno-helpers.ts';

export type CreativePlainTextFields = CreativeRowPlain;

export function applyAiHtmlDataFieldPlainText(html: string, fields: CreativePlainTextFields): string {
  if (!html) return html;
  const doctypeMatch = html.match(/^<!DOCTYPE[^>]*>\s*/i);
  const doctypePrefix = doctypeMatch ? doctypeMatch[0] : '';

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  if (!doc?.documentElement) return html;

  const toggledLayout = parseToggledLayoutIdFromHtml(html);
  if (toggledLayout) {
    const map = toggledDataFieldTextMap(toggledLayout, fields);
    for (const [key, value] of Object.entries(map)) {
      const n = doc.querySelector(`[data-field="${key}"]`);
      if (n) n.textContent = value;
    }
  } else {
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
  }

  const root = doc.documentElement as unknown as { outerHTML?: string };
  const serialized = typeof root.outerHTML === 'string' ? root.outerHTML : html;
  return doctypePrefix + serialized;
}
