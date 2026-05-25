/**
 * Merge a hero image URL into AI-generated creative HTML (browser).
 * Mirrors supabase/functions/_shared/apply-hero-to-ai-html.ts.
 */
export function applyHeroImageToAiHtml(html: string, imageUrl: string | null | undefined): string {
  const trimmed = typeof imageUrl === 'string' ? imageUrl.trim() : '';
  if (!trimmed || !html) return html;

  const doctypeMatch = html.match(/^<!DOCTYPE[^>]*>\s*/i);
  const doctypePrefix = doctypeMatch ? doctypeMatch[0] : '';

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  if (!doc?.documentElement) return html;

  let hero = doc.querySelector('[data-field="hero"]');
  if (!hero && doc.body) {
    for (const img of doc.body.querySelectorAll('img')) {
      if (!img.closest('[data-field="logo"]')) {
        hero = img;
        break;
      }
    }
  }
  if (!hero) return html;

  const tag = hero.tagName.toLowerCase();
  if (tag === 'img') {
    hero.setAttribute('src', trimmed);
    hero.removeAttribute('srcset');
  } else {
    const style = hero.getAttribute('style') || '';
    if (/background-image\s*:/i.test(style)) {
      const escaped = trimmed.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const next = style.replace(
        /background-image\s*:\s*url\(\s*(['"]?)([\s\S]*?)\1\s*\)/i,
        `background-image: url('${escaped}')`
      );
      hero.setAttribute('style', next);
    } else {
      const innerImg = hero.querySelector('img');
      if (innerImg) {
        innerImg.setAttribute('src', trimmed);
        innerImg.removeAttribute('srcset');
      } else {
        return html;
      }
    }
  }

  const serialized = doc.documentElement.outerHTML;
  return doctypePrefix + serialized;
}
