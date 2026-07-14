import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { DOMParser } from 'https://deno.land/x/deno_dom@v0.1.38/deno-dom-wasm.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { validateUUID, AuthError, validateExternalUrl } from '../_shared/auth-utils.ts';
import { callAnthropic } from '../_shared/anthropic-utils.ts';
import { pickLogo } from '../_shared/logo-detection.ts';
import { extractBrandPaletteFromImageUrls } from '../_shared/palette-extractor.ts';
import { classifyFontIdsFromReferenceImages } from '../_shared/font-classifier.ts';

const corsHeaders = getCorsHeaders();

const PRIORITY_PATHS = ['/gallery', '/portfolio', '/work', '/about', '/services', '/menu', '/shop'];
const CRAWL_MAX_PAGES = 5;
const FETCH_TIMEOUT_MS = 12000;
const IMAGE_FETCH_TIMEOUT_MS = 10000;
const MAX_CONTENT_IMAGES = 12;
const MAX_LOGO_UPLOADS = 3;

interface ScrapedData {
  title: string;
  description: string;
  images: string[];
  logoUrl: string | null;
  logoUrls: string[];
  textContent: string;
  colors: string[];
  fonts: string[];
  instagramHandle: string | null;
}

type WebsitePhase1BrandCardTokens = {
  source: 'website_assets';
  sourceReferenceUrls: string[];
  palette?: {
    background: string;
    surface: string;
    ink: string;
    accent: string;
    neutrals: string[];
    confidence: 'high' | 'medium' | 'low';
    reason: string;
  };
  typography?: {
    headingFontId: string;
    labelFontId: string;
    bodyFontId: string;
    headingConfidence: number;
    labelConfidence: number;
    bodyConfidence: number;
    fallbackUsed: boolean;
    reconciliationReasons?: Record<string, string>;
  };
  diagnostics: {
    logoAssetCount: number;
    paletteStatus: 'ok' | 'failed' | 'missing';
    fontStatus: 'ok' | 'failed' | 'missing';
    paletteReason?: string;
    fontReason?: string;
  };
};

// Helper function to convert RGB to hex
function rgbToHex(rgb: string): string {
  const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return '';
  const r = parseInt(match[1]);
  const g = parseInt(match[2]);
  const b = parseInt(match[3]);
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}

// Helper to check if hex is near-white or near-black (exclude from brand palette)
function isNearWhiteOrBlack(hex: string): boolean {
  let h = hex.toUpperCase();
  if (h.match(/^#[0-9A-F]{3}$/)) {
    h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
  }
  const nearWhite = ['#FFFFFF', '#FAFAFA', '#F5F5F5', '#EEEEEE', '#E0E0E0', '#F0F0F0'];
  const nearBlack = ['#000000', '#111111', '#222222', '#333333'];
  return nearWhite.includes(h) || nearBlack.includes(h);
}

// Skip URLs containing these keywords (content images only; logos use pickLogo with separate rules)
function shouldSkipImageUrl(src: string): boolean {
  const srcLower = src.toLowerCase();
  return ['icon', 'flag', 'sprite', 'avatar', 'placeholder', 'blank', 'pixel', 'tracking', 'badge', 'star', 'rating', 'favicon'].some((kw) => srcLower.includes(kw));
}

// Canonical key for image deduplication: strip query params and CDN size variants
function getImageCanonicalKey(url: string): string {
  try {
    const u = new URL(url);
    let path = u.pathname;
    path = path.replace(/[-_.]\d+x\d+(?=[-_.]|\.\w+$|$)/gi, '');
    path = path.replace(/[-_.]w\d+h\d+(?=[-_.]|\.\w+$|$)/gi, '');
    return u.origin + path;
  } catch {
    return url;
  }
}

// Extract internal links (same domain only)
function extractInternalLinks(doc: Document, baseUrl: string): string[] {
  const base = new URL(baseUrl);
  const seen = new Set<string>();
  const links = doc.querySelectorAll('a[href]');
  links.forEach((a) => {
    const href = (a as any).getAttribute?.('href')?.trim();
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.origin !== base.origin) return;
      const path = resolved.pathname.replace(/\/$/, '') || '/';
      const url = resolved.origin + path;
      if (!seen.has(url)) seen.add(url);
    } catch {
      // Invalid URL
    }
  });
  return Array.from(seen);
}

// Prioritise URLs by path (gallery, portfolio, work, about, services, menu, shop first)
function prioritiseUrls(urls: string[], baseUrl: string): string[] {
  const base = new URL(baseUrl);
  const home = base.origin + (base.pathname.replace(/\/$/, '') || '/');
  const withScore = urls.map((u) => {
    const path = new URL(u).pathname.toLowerCase().replace(/\/$/, '') || '/';
    const idx = PRIORITY_PATHS.findIndex((p) => path === p || path.startsWith(p + '/'));
    return { url: u, score: idx >= 0 ? idx : 999 };
  });
  withScore.sort((a, b) => a.score - b.score || a.url.localeCompare(b.url));
  return withScore.map((x) => x.url);
}

// Fetch with timeout
async function fetchWithTimeout(url: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    validateExternalUrl(url);
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BrandDNA/1.0)' },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } catch (e) {
    clearTimeout(timeout);
    throw e;
  }
}

// Deduplicate similar hex values (channel diff ≤ 15)
function deduplicateSimilarHex(hexes: string[]): string[] {
  const toRgb = (h: string): [number, number, number] => {
    const m = h.replace('#', '').match(/.{2}/g);
    if (!m) return [0, 0, 0];
    return m.map((x) => parseInt(x, 16)) as [number, number, number];
  };
  const result: string[] = [];
  for (const hex of hexes) {
    const [r, g, b] = toRgb(hex);
    const similar = result.some((existing) => {
      const [er, eg, eb] = toRgb(existing);
      return Math.abs(r - er) <= 15 && Math.abs(g - eg) <= 15 && Math.abs(b - eb) <= 15;
    });
    if (!similar) result.push(hex);
  }
  return result;
}

interface ImageData {
  url: string;
  width?: number;
  height?: number;
  src: string;
  alt: string;
  className: string;
  id?: string;
  parentClassOrId?: string;
}

interface PageExtract {
  images: ImageData[];
  rawColors: string[];
  fonts: string[];
  textParts: string[];
  ogImageUrl: string | null;
  twitterImageUrl: string | null;
  appleTouchIconUrl: string | null;
  faviconUrl: string | null;
  homeLinkLogoUrl: string | null;
  instagramHandle: string | null;
  title: string;
  description: string;
}

function extractFromPage(doc: Document, baseUrl: string): PageExtract {
  const styleTags = doc.querySelectorAll('style');
  const allImages: ImageData[] = [];

  // og:image and twitter:image (include even without dimensions)
  let ogImageUrl: string | null = null;
  let twitterImageUrl: string | null = null;
  const ogImage = doc.querySelector('meta[property="og:image"], meta[name="og:image"]');
  const twitterImage = doc.querySelector('meta[property="twitter:image"], meta[name="twitter:image"]');
  if (ogImage) {
    const content = (ogImage as any).getAttribute?.('content');
    if (content) {
      try {
        const resolved = new URL(content, baseUrl).href;
        ogImageUrl = resolved;
        if (!shouldSkipImageUrl(content)) {
          allImages.push({ url: resolved, src: content, alt: '', className: '' });
        }
      } catch {
        // Invalid URL
      }
    }
  }
  if (twitterImage) {
    const content = (twitterImage as any).getAttribute?.('content');
    if (content) {
      try {
        const resolved = new URL(content, baseUrl).href;
        twitterImageUrl = resolved;
        if (!shouldSkipImageUrl(content)) {
          allImages.push({ url: resolved, src: content, alt: '', className: '' });
        }
      } catch {
        // Invalid URL
      }
    }
  }

  // img tags: src, data-src (lazy), srcset
  doc.querySelectorAll('img').forEach((img) => {
    const src = (img as any).getAttribute?.('data-src') || (img as any).getAttribute?.('src');
    const srcset = (img as any).getAttribute?.('srcset');
    const alt = (img as any).getAttribute?.('alt') || '';
    const className = (img as any).getAttribute?.('class') || '';
    const id = (img as any).getAttribute?.('id') || '';
    const width = parseInt((img as any).getAttribute?.('width') || '0');
    const height = parseInt((img as any).getAttribute?.('height') || '0');
    const parts: string[] = [className, id].filter(Boolean);
    let ancestor: Element | null = (img as any).parentElement;
    for (let i = 0; i < 5 && ancestor; i++) {
      const ac = ancestor.getAttribute?.('class') || '';
      const aid = ancestor.getAttribute?.('id') || '';
      if (ac) parts.push(ac);
      if (aid) parts.push(aid);
      ancestor = ancestor.parentElement;
    }
    const parentClassOrId = parts.join(' ');
    const imgMeta = { width: width || undefined, height: height || undefined, src, alt, className, id, parentClassOrId };
    if (src && !shouldSkipImageUrl(src)) {
      try {
        allImages.push({ url: new URL(src, baseUrl).href, ...imgMeta });
      } catch {
        // Invalid URL
      }
    }
    if (srcset) {
      srcset.split(',').map((s: string) => s.trim().split(' ')[0]).filter(Boolean).forEach((s: string) => {
        if (!shouldSkipImageUrl(s)) {
          try {
            allImages.push({ url: new URL(s, baseUrl).href, ...imgMeta });
          } catch {
            // Invalid URL
          }
        }
      });
    }
  });

  doc.querySelectorAll('picture source, source').forEach((source) => {
    const srcset = (source as any).getAttribute?.('srcset');
    if (srcset) {
      srcset.split(',').map((s: string) => s.trim().split(' ')[0]).filter(Boolean).forEach((src: string) => {
        if (!shouldSkipImageUrl(src)) {
          try {
            allImages.push({ url: new URL(src, baseUrl).href, src, alt: '', className: '' });
          } catch {
            // Invalid URL
          }
        }
      });
    }
  });

  doc.querySelectorAll('[style*="background"]').forEach((el) => {
    const style = (el as any).getAttribute('style') || '';
    for (const match of style.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
      if (!shouldSkipImageUrl(match[1])) {
        try {
          allImages.push({ url: new URL(match[1], baseUrl).href, src: match[1], alt: '', className: (el as any).getAttribute?.('class') || '' });
        } catch {
          // Invalid URL
        }
      }
    }
  });

  styleTags.forEach((styleTag) => {
    const cssText = styleTag.textContent || '';
    for (const match of cssText.matchAll(/background(?:-image)?:\s*url\(['"]?([^'")]+)['"]?\)/g)) {
      if (!shouldSkipImageUrl(match[1])) {
        try {
          allImages.push({ url: new URL(match[1], baseUrl).href, src: match[1], alt: '', className: '' });
        } catch {
          // Invalid URL
        }
      }
    }
  });

  const rawColors: string[] = [];
  const themeColorEl = doc.querySelector('meta[name="theme-color"]');
  const themeColor = themeColorEl ? (themeColorEl as any).getAttribute('content') : null;
  if (themeColor) rawColors.push(themeColor);

  styleTags.forEach((styleTag) => {
    const cssText = styleTag.textContent || '';
    for (const m of cssText.matchAll(/--(?:color|brand|primary|secondary|accent|theme)[^:]*:\s*([^;]+);/gi)) {
      const v = m[1].trim();
      if (v.startsWith('#') || v.startsWith('rgb') || v.startsWith('hsl')) rawColors.push(v);
    }
    for (const m of cssText.matchAll(/--[^:]*:\s*([^;]+);/gi)) {
      const v = m[1].trim();
      if (v.startsWith('#') || v.startsWith('rgb') || v.startsWith('hsl')) rawColors.push(v);
    }
    for (const m of cssText.matchAll(/(background-color|color|border-color|fill|stroke):\s*([^;{}]+)/gi)) {
      const v = m[2].trim();
      if (v.startsWith('#') || v.startsWith('rgb') || v.startsWith('hsl')) rawColors.push(v);
    }
  });

  const keySelectors = 'header, nav, button, [role="button"], h1, h2, h3, h4, h5, h6, footer, [class*="btn"], [class*="button"]';
  doc.querySelectorAll(keySelectors).forEach((el) => {
    const style = (el as any).getAttribute('style') || '';
    const matches = style.match(/#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3}|rgb\([^)]+\)|rgba\([^)]+\)|hsl\([^)]+\)/gi);
    if (matches) rawColors.push(...matches);
  });

  let ec = 0;
  doc.querySelectorAll('*').forEach((el) => {
    if (ec++ > 500) return;
    const style = (el as any).getAttribute('style') || '';
    const matches = style.match(/#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3}|rgb\([^)]+\)|rgba\([^)]+\)|hsl\([^)]+\)/gi);
    if (matches) rawColors.push(...matches);
  });

  const extractedFonts = new Set<string>();
  doc.querySelectorAll('link[href*="fonts.googleapis.com"]').forEach((link) => {
    const href = (link as any).getAttribute('href') || '';
    for (const m of href.matchAll(/family=([^:&]+)/g)) {
      extractedFonts.add(decodeURIComponent(m[1]).replace(/\+/g, ' '));
    }
  });
  styleTags.forEach((styleTag) => {
    const cssText = styleTag.textContent || '';
    for (const m of cssText.matchAll(/font-family:\s*([^;{}]+)/g)) {
      m[1].split(',').forEach((f: string) => {
        const cleaned = f.trim().replace(/['"]/g, '');
        if (cleaned && !cleaned.match(/sans-serif|serif|monospace|system-ui|inherit|initial/i)) extractedFonts.add(cleaned);
      });
    }
  });
  doc.querySelectorAll('body, h1, h2, h3, h4, h5, h6, p, nav, button, [style*="font"]').forEach((el) => {
    const style = (el as any).getAttribute('style') || '';
    const fm = style.match(/font-family:\s*([^;]+)/);
    if (fm) {
      fm[1].split(',').forEach((f: string) => {
        const cleaned = f.trim().replace(/['"]/g, '');
        if (cleaned && !cleaned.match(/sans-serif|serif|monospace|system-ui|inherit|initial/i)) extractedFonts.add(cleaned);
      });
    }
  });

  const textParts: string[] = [];
  const bodyEl = doc.querySelector('body');
  const mainEl = doc.querySelector('main');
  if (mainEl?.textContent) textParts.push(mainEl.textContent.trim());
  if (bodyEl?.textContent) textParts.push(bodyEl.textContent.trim());
  ['[class*="about" i]', '[id*="about" i]', '[class*="story" i]', '[class*="bio" i]', '[class*="mission" i]', 'section', 'article', '[role="main"]'].forEach((sel) => {
    try {
      doc.querySelectorAll(sel).forEach((el) => {
        const t = (el as any).textContent?.trim();
        if (t && t.length > 50) textParts.push(t);
      });
    } catch {
      // Invalid selector
    }
  });
  const footer = doc.querySelector('footer');
  if (footer?.textContent) textParts.push(footer.textContent.trim());

  const appleTouchIcon = doc.querySelector('link[rel="apple-touch-icon"]');
  const appleTouchIconHref = appleTouchIcon ? (appleTouchIcon as any).getAttribute?.('href') : null;
  const appleTouchIconUrl = appleTouchIconHref ? (() => { try { return new URL(appleTouchIconHref, baseUrl).href; } catch { return null; } })() : null;
  const favicon = doc.querySelector('link[rel="icon"], link[rel="shortcut icon"]');
  const faviconHref = favicon ? (favicon as any).getAttribute?.('href') : null;
  const faviconUrl = faviconHref ? (() => { try { return new URL(faviconHref, baseUrl).href; } catch { return null; } })() : null;

  // Home link logo: img inside header/nav link to homepage
  let homeLinkLogoUrl: string | null = null;
  const isHomeLink = (href: string): boolean => {
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.origin !== new URL(baseUrl).origin) return false;
      const path = resolved.pathname.replace(/\/$/, '') || '/';
      return path === '/' || path === '/index' || path === '/index.html';
    } catch {
      return false;
    }
  };
  const anchors = doc.querySelectorAll('header a[href], nav a[href]');
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    const href = (a as any).getAttribute?.('href');
    if (!href || !isHomeLink(href)) continue;
    const imgs = a.querySelectorAll?.('img') ?? [];
    if (imgs.length !== 1) continue;
    const img = imgs[0];
    const src = (img as any).getAttribute?.('data-src') || (img as any).getAttribute?.('src');
    if (!src || src.startsWith('data:')) continue;
    try {
      homeLinkLogoUrl = new URL(src, baseUrl).href;
      break;
    } catch {
      // Invalid URL
    }
  }

  const instagramCandidates = new Set<string>();
  doc.querySelectorAll('a[href*="instagram.com"]').forEach((a) => {
    const href = (a as any).getAttribute?.('href') || '';
    try {
      const path = new URL(href).pathname.replace(/^\//, '').split('/')[0];
      if (path && !path.match(/^(p|reel|reels|stories|explore|accounts|about|legal)/i)) {
        instagramCandidates.add(path.startsWith('@') ? path : `@${path}`);
      }
    } catch {
      // Invalid URL
    }
  });
  doc.querySelectorAll('meta[content*="instagram"], meta[property*="instagram"], link[href*="instagram"]').forEach((el) => {
    const content = (el as any).getAttribute?.('content') || (el as any).getAttribute?.('href') || '';
    const m = content.match(/instagram\.com\/([a-zA-Z0-9_.]+)/);
    if (m && !m[1].match(/^(p|reel|reels|stories|explore|accounts|about|legal)/i)) {
      instagramCandidates.add(m[1].startsWith('@') ? m[1] : `@${m[1]}`);
    }
  });
  const bodyText = doc.body?.textContent || '';
  for (const m of bodyText.matchAll(/@([a-zA-Z0-9_.]{1,30})\b/g)) {
    if (m[1].length >= 2 && !m[1].match(/^(p|reel|reels|stories|explore|accounts|about|legal)/i)) {
      instagramCandidates.add(`@${m[1]}`);
    }
  }

  return {
    images: allImages,
    rawColors,
    fonts: Array.from(extractedFonts),
    textParts,
    ogImageUrl,
    twitterImageUrl,
    appleTouchIconUrl,
    faviconUrl,
    homeLinkLogoUrl,
    instagramHandle: instagramCandidates.size > 0 ? Array.from(instagramCandidates)[0] : null,
    title: doc.querySelector('title')?.textContent || '',
    description: (doc.querySelector('meta[name="description"]') as any)?.getAttribute?.('content') || '',
  };
}

async function scrapeWebsite(url: string): Promise<ScrapedData> {
  console.log('=== MULTI-PAGE WEBSITE CRAWL STARTED ===');
  if (!url.startsWith('http://') && !url.startsWith('https://')) url = 'https://' + url;
  validateExternalUrl(url);

  const homepageHtml = await fetchWithTimeout(url);
  const homeDoc = new DOMParser().parseFromString(homepageHtml, 'text/html');
  if (!homeDoc) throw new Error('Failed to parse homepage');

  const homeHref = new URL(url).href.replace(/\/$/, '') || new URL(url).href;
  const internalLinks = extractInternalLinks(homeDoc, url);
  const prioritised = prioritiseUrls(internalLinks.filter((u) => new URL(u).href.replace(/\/$/, '') !== homeHref), url);
  const additionalUrls = prioritised.slice(0, CRAWL_MAX_PAGES - 1);
  console.log(`Crawling ${1 + additionalUrls.length} pages (homepage + ${additionalUrls.length} internal)`);

  const additionalResults = await Promise.allSettled(additionalUrls.map((u) => fetchWithTimeout(u)));
  const htmlByUrl: { url: string; html: string }[] = [{ url, html: homepageHtml }];
  additionalUrls.forEach((u, i) => {
    if (additionalResults[i].status === 'fulfilled') {
      htmlByUrl.push({ url: u, html: (additionalResults[i] as PromiseFulfilledResult<string>).value });
    }
  });

  const allImagesMap = new Map<string, ImageData>();
  const allRawColors: string[] = [];
  const allFonts = new Set<string>();
  const textSeen = new Set<string>();
  const allTextParts: string[] = [];
  let ogImageUrl: string | null = null;
  let twitterImageUrl: string | null = null;
  let appleTouchIconUrl: string | null = null;
  let faviconUrl: string | null = null;
  let homeLinkLogoUrl: string | null = null;
  let instagramHandle: string | null = null;
  let title = '';
  let description = '';

  for (const { url: pageUrl, html } of htmlByUrl) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    if (!doc) continue;
    const ext = extractFromPage(doc, pageUrl);
    ext.images.forEach((img) => allImagesMap.set(img.url, img));
    allRawColors.push(...ext.rawColors);
    ext.fonts.forEach((f) => allFonts.add(f));
    ext.textParts.forEach((p) => {
      const key = p.slice(0, 200);
      if (!textSeen.has(key)) {
        textSeen.add(key);
        allTextParts.push(p);
      }
    });
    if (ext.ogImageUrl) ogImageUrl = ext.ogImageUrl;
    if (ext.twitterImageUrl) twitterImageUrl = ext.twitterImageUrl;
    if (ext.appleTouchIconUrl) appleTouchIconUrl = ext.appleTouchIconUrl;
    if (ext.faviconUrl) faviconUrl = ext.faviconUrl;
    if (ext.homeLinkLogoUrl) homeLinkLogoUrl = ext.homeLinkLogoUrl;
    if (ext.instagramHandle) instagramHandle = ext.instagramHandle;
    if (ext.title) title = ext.title;
    if (ext.description) description = ext.description;
  }

  const uniqueImages = Array.from(allImagesMap.values());
  console.log(`Total unique images across pages (before dedup): ${uniqueImages.length}`);

  // Deduplicate by canonical key (strip query params, CDN size variants like -300x200)
  const dedupedByCanonical = new Map<string, ImageData>();
  for (const img of uniqueImages) {
    const key = getImageCanonicalKey(img.url);
    const existing = dedupedByCanonical.get(key);
    const keepNew =
      !existing ||
      (img.width != null && img.height != null && existing.width != null && existing.height != null &&
        img.width * (img.height || 0) > (existing.width || 0) * (existing.height || 0));
    if (keepNew) dedupedByCanonical.set(key, img);
  }
  const dedupedImages = Array.from(dedupedByCanonical.values());
  console.log(`Unique images after canonical dedup: ${dedupedImages.length}`);

  const logoUrl = pickLogo({ homeLinkLogoUrl, appleTouchIconUrl, faviconUrl });
  const logoUrls = logoUrl ? [logoUrl] : [];
  console.log('Logo (priority order):', logoUrl || 'none');

  const logoUrlSet = new Set(logoUrls);
  const logoCanonicalSet = new Set(logoUrls.map(getImageCanonicalKey));
  let contentImages = dedupedImages.filter((img) => {
    if (logoUrlSet.has(img.url)) return false;
    if (logoCanonicalSet.has(getImageCanonicalKey(img.url))) return false;
    if (img.width != null && img.height != null && (img.width < 300 || img.height < 300)) return false;
    return true;
  });

  contentImages.sort((a, b) => {
    const wa = a.width || 0, wb = b.width || 0;
    if (wa >= 300 && wb < 300) return -1;
    if (wa < 300 && wb >= 300) return 1;
    return (wb * (b.height || 0)) - (wa * (a.height || 0));
  });
  const finalContentImages = contentImages.slice(0, MAX_CONTENT_IMAGES).map((img) => img.url);
  console.log(`Content images selected: ${finalContentImages.length}`);

  const hexColors = new Set<string>();
  allRawColors.forEach((color) => {
    let hex = color.startsWith('rgb') ? rgbToHex(color) : color;
    if (hex.match(/^#[0-9A-Fa-f]{6}$/)) hexColors.add(hex.toUpperCase());
    else if (hex.match(/^#[0-9A-Fa-f]{3}$/)) hexColors.add(('#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3]).toUpperCase());
  });
  const filteredHex = Array.from(hexColors).filter((c) => !isNearWhiteOrBlack(c));
  const extractedColors = deduplicateSimilarHex(filteredHex).slice(0, 8);
  console.log('Color palette:', extractedColors);

  const textContent = allTextParts.join('\n\n').slice(0, 8000);
  const finalFonts = Array.from(allFonts).slice(0, 3);

  console.log('=== EXTRACTION COMPLETE ===');
  return {
    title,
    description,
    images: finalContentImages,
    logoUrl,
    logoUrls,
    textContent,
    colors: extractedColors,
    fonts: finalFonts,
    instagramHandle,
  };
}

async function uploadImageToStorage(supabase: any, imageUrl: string, workspace_id: string, user_id: string, filename: string): Promise<string | null> {
  try {
    // SECURITY: Validate image URL to prevent SSRF via attacker-controlled scraped HTML
    const { validateExternalUrl } = await import('../_shared/auth-utils.ts');
    validateExternalUrl(imageUrl);
    console.log('Downloading image:', imageUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT_MS);
    let imageResponse: Response;
    try {
      imageResponse = await fetch(imageUrl, { signal: controller.signal });
    } finally {
      clearTimeout(timeout);
    }
    if (!imageResponse.ok) return null;

    const blob = await imageResponse.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // SECURITY: Use user_id as the top-level folder to match storage RLS policies
    // Storage policies check auth.uid()::text = (storage.foldername(name))[1]
    // Since we use the service role here (bypasses RLS), we still align the path
    // with the policy so that the user can later access these files via the client.
    const path = `${user_id}/${workspace_id}/${filename}`;
    
    console.log('Uploading to storage:', path);
    const { data, error } = await supabase.storage
      .from('brand-assets')
      .upload(path, uint8Array, {
        contentType: blob.type,
        upsert: true,
      });

    if (error) {
      console.error('Upload error:', error);
      return null;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('brand-assets')
      .getPublicUrl(path);

    // Add cache-busting timestamp to prevent browser caching old images
    const cacheBustedUrl = `${publicUrl}?t=${Date.now()}`;
    
    return cacheBustedUrl;
  } catch (error) {
    console.error('Error uploading image:', error);
    return null;
  }
}

async function buildWebsitePhase1BrandCardTokens(params: {
  apiKey: string;
  logoUrls: string[];
}): Promise<WebsitePhase1BrandCardTokens | null> {
  const logoUrls = params.logoUrls
    .filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
    .slice(0, MAX_LOGO_UPLOADS);
  if (logoUrls.length === 0) return null;

  const diagnostics: WebsitePhase1BrandCardTokens['diagnostics'] = {
    logoAssetCount: logoUrls.length,
    paletteStatus: 'missing',
    fontStatus: 'missing',
  };
  const tokens: WebsitePhase1BrandCardTokens = {
    source: 'website_assets',
    sourceReferenceUrls: logoUrls,
    diagnostics,
  };

  try {
    const palette = await extractBrandPaletteFromImageUrls(logoUrls);
    tokens.palette = {
      background: palette.background,
      surface: palette.surface,
      ink: palette.ink,
      accent: palette.accent,
      neutrals: palette.neutrals,
      confidence: palette.diagnostics.accentConfidence,
      reason: `website_logo:${palette.diagnostics.accentReason};${palette.diagnostics.backgroundLightnessReason}`,
    };
    diagnostics.paletteStatus = 'ok';
    diagnostics.paletteReason = tokens.palette.reason;
  } catch (error) {
    diagnostics.paletteStatus = 'failed';
    diagnostics.paletteReason = error instanceof Error ? error.message : 'palette_extraction_failed';
    console.warn('[generate-brand-dna] website palette extraction failed:', diagnostics.paletteReason);
  }

  try {
    const typography = await classifyFontIdsFromReferenceImages({
      imageUrls: logoUrls,
      apiKey: params.apiKey,
    });
    tokens.typography = {
      headingFontId: typography.headingFontId,
      labelFontId: typography.labelFontId,
      bodyFontId: typography.bodyFontId,
      headingConfidence: typography.headingConfidence,
      labelConfidence: typography.labelConfidence,
      bodyConfidence: typography.bodyConfidence,
      fallbackUsed: typography.fallbackUsed,
      reconciliationReasons: typography.reconciliationReasons,
    };
    diagnostics.fontStatus = typography.fallbackUsed ? 'failed' : 'ok';
    diagnostics.fontReason = typography.fallbackUsed
      ? `fallback:${typography.repairedFields.join(',') || 'unknown'}`
      : typography.reconciliationReasons?.headingFontId || 'classified';
  } catch (error) {
    diagnostics.fontStatus = 'failed';
    diagnostics.fontReason = error instanceof Error ? error.message : 'font_classification_failed';
    console.warn('[generate-brand-dna] website font classification failed:', diagnostics.fontReason);
  }

  return tokens;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const body = await req.json();
    const workspace_id = body?.workspace_id;
    let website_url: string | null =
      typeof body?.website_url === 'string' && body.website_url.trim().length > 0
        ? body.website_url.trim()
        : null;
    if (website_url && !/^https?:\/\//i.test(website_url)) {
      website_url = `https://${website_url}`;
    }
    const brand_description: string | null =
      typeof body?.brand_description === 'string' && body.brand_description.trim().length > 0
        ? body.brand_description.trim()
        : null;

    // Verify auth
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Not authenticated' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('=== Brand DNA Generation Started ===');
    console.log('Workspace ID:', workspace_id);
    console.log('Website URL:', website_url);
    console.log('Brand Description:', brand_description);

    if (!workspace_id) {
      console.error('Missing workspace_id');
      throw new Error('workspace_id is required');
    }
    validateUUID(workspace_id, 'workspace_id');

    // Verify user owns this workspace
    const { data: workspace, error: wsError } = await supabaseAuth
      .from('workspaces')
      .select('id, owner_id, name')
      .eq('id', workspace_id)
      .eq('owner_id', user.id)
      .maybeSingle();

    if (wsError || !workspace) {
      return new Response(
        JSON.stringify({ error: 'Workspace not found or access denied' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiApiKey) {
      console.error('OPENAI_API_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'AI generation service is not configured. Set the OPENAI_API_KEY secret on your Supabase project.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // === STEP 1: RESET BRAND DATA (upsert avoids duplicate-key failures) ===
    console.log('=== STEP 1: Resetting existing Brand DNA data ===');

    const { error: resetAssetsError } = await supabase
      .from('brand_assets')
      .upsert({
        workspace_id,
        logo_url: null,
        images: [],
        image_tags: [],
        image_tags_v2: [],
        colours: [],
        fonts: [],
        style_reference_active_urls: [],
        style_profile_cache: null,
        style_profile_cache_updated_at: null,
      }, { onConflict: 'workspace_id' });

    if (resetAssetsError) {
      console.error('Error resetting brand_assets:', resetAssetsError);
      throw new Error('Failed to initialize brand assets');
    }
    console.log('✓ Reset brand_assets');

    const { error: resetVoiceError } = await supabase
      .from('brand_voice')
      .upsert({
        workspace_id,
        tone: null,
        keywords: [],
        bio: null,
        audience: null,
        competitors: null,
      }, { onConflict: 'workspace_id' });

    if (resetVoiceError) {
      console.error('Error resetting brand_voice:', resetVoiceError);
      throw new Error('Failed to initialize brand voice');
    }
    console.log('✓ Reset brand_voice');

    console.log('API Key found, preparing prompt...');

    // === STEP 3: SCRAPE WEBSITE (FRESH DATA ONLY) ===
    console.log('=== STEP 3: Starting fresh website scraping ===');
    let scrapedData: ScrapedData | null = null;
    let uploadedLogoUrls: string[] = [];
    let uploadedImageUrls: string[] = [];
    let uploadedImageTags: string[] = [];
    let uploadedImageTagsV2: string[][] = [];
    let phase1BrandCardTokens: WebsitePhase1BrandCardTokens | null = null;

    // Scrape website if URL provided
    if (website_url) {
      try {
        console.log('Scraping website:', website_url);
        scrapedData = await scrapeWebsite(website_url);
        
        console.log('=== Website Scraping Complete ===');
        console.log('Data extracted:', {
          title: scrapedData.title,
          descriptionLength: scrapedData.description?.length || 0,
          contentLength: scrapedData.textContent?.length || 0,
          imagesFound: scrapedData.images.length,
          logosFound: scrapedData.logoUrls.length,
          colorsFound: scrapedData.colors.length,
          fontsFound: scrapedData.fonts.length
        });
        console.log('Colors:', scrapedData.colors.slice(0, 10));
        console.log('Fonts:', scrapedData.fonts);
        
        // Parallel logo uploads (max 3)
        const logoResults = await Promise.allSettled(
          scrapedData.logoUrls.slice(0, MAX_LOGO_UPLOADS).map((logoUrl, i) =>
            uploadImageToStorage(supabase, logoUrl, workspace_id, user.id, `logo-${i + 1}.png`)
          ),
        );
        uploadedLogoUrls = logoResults
          .filter((r): r is PromiseFulfilledResult<string | null> => r.status === 'fulfilled')
          .map((r) => r.value)
          .filter((u): u is string => !!u);

        // Parallel content image uploads (classification deferred to client)
        const imageResults = await Promise.allSettled(
          scrapedData.images.slice(0, MAX_CONTENT_IMAGES).map((sourceUrl, i) =>
            uploadImageToStorage(
              supabase,
              sourceUrl,
              workspace_id,
              user.id,
              `image-${i + 1}.png`,
            ),
          ),
        );
        for (const r of imageResults) {
          if (r.status === 'fulfilled' && r.value) {
            uploadedImageUrls.push(r.value);
            uploadedImageTags.push('hand_lifestyle');
            uploadedImageTagsV2.push(['hand_lifestyle', 'minimal']);
          }
        }

        console.log('Assets uploaded:', { logoCount: uploadedLogoUrls.length, imageCount: uploadedImageUrls.length });
        phase1BrandCardTokens = await buildWebsitePhase1BrandCardTokens({
          apiKey: openaiApiKey,
          logoUrls: uploadedLogoUrls,
        });
      } catch (scrapeError) {
        console.error('Error scraping website:', scrapeError);
        // Continue with AI analysis even if scraping fails
      }
    }

    // Create prompt based on what user provided
    let prompt = '';
    const systemPrompt = `You are a brand strategist and creative director. Analyse this website content and return ONLY a raw JSON object. No markdown, no code fences, no explanation.

Return this exact JSON shape:
{
  "business_name": "exact trading name",
  "instagram_handle": "@handle or null",
  "primary_colour": "most dominant brand hex",
  "secondary_colour": "second most used hex",
  "font_family": "single most used font name only",
  "brand_vibe": "exactly one of: clean_minimal, bold_striking, soft_feminine, fun_playful, premium_luxury",
  "industry": "exactly one of: nail_tech, lash_tech, brow_artist, hair_stylist, aesthetician, pmu_artist, other",
  "brand_bio": "2 sentences max. Punchy, specific, in their tone of voice. Not generic.",
  "tone_of_voice": "3 words only e.g. bold, warm, direct",
  "keywords": ["5 brand keywords max"],
  "target_audience": "one sentence, specific"
}`;

    if (website_url && scrapedData) {
      prompt = `Website: ${website_url}
Title: ${scrapedData.title}
Meta description: ${scrapedData.description}
${scrapedData.instagramHandle ? `DETECTED INSTAGRAM HANDLE: ${scrapedData.instagramHandle}` : ''}

WEBSITE CONTENT (from crawled pages):
${scrapedData.textContent}

${scrapedData.colors.length > 0 ? `DETECTED COLOURS (use as reference): ${scrapedData.colors.join(', ')}` : ''}
${scrapedData.fonts.length > 0 ? `DETECTED FONTS (pick the single most dominant): ${scrapedData.fonts.filter((f: string) => f !== 'unset').join(', ')}` : ''}

Analyse the above and return the JSON object with exactly the fields specified. Be specific to THIS brand — no generic filler. Use the detected Instagram handle if provided.`;
    } else if (website_url) {
      // Scraping failed, was blocked, or returned nothing — still allow onboarding to continue from URL alone
      prompt = `The user's business website is: ${website_url}

Automated scraping could not retrieve reliable page content (common when sites block bots, require JavaScript, or are temporarily unavailable).

Return the JSON object with exactly the fields specified. Infer what you can from the URL, domain name, and any public knowledge of the brand if the name is recognizable; use null for fields you truly cannot infer (especially instagram_handle). Stay specific to this URL — avoid generic filler.`;
    } else if (brand_description) {
      prompt = `Brand description: "${brand_description}"

Based on this, return the JSON object with exactly the fields specified. Infer what you can; use null for instagram_handle if unknown.`;
    } else {
      console.error('Missing both website_url and brand_description');
      throw new Error('Either website_url or brand_description is required');
    }

    console.log('Calling Anthropic API...');

    let aiResponse: string;
    try {
      aiResponse = await callAnthropic({
        system: systemPrompt,
        userMessage: prompt,
      });
    } catch (aiError) {
      console.error('AI generation failed:', aiError);
      throw new Error('AI generation failed. Please try again.');
    }

    console.log('AI API response received');
    
    console.log('AI Response received, length:', aiResponse?.length);
    console.log('AI Response preview:', aiResponse?.substring(0, 200));

    // Validate AI response exists
    if (!aiResponse || typeof aiResponse !== 'string') {
      console.error('Invalid AI response');
      throw new Error('AI did not return a valid response. Please try again.');
    }

    // Parse the JSON response
    let brandData;
    try {
      // Remove markdown code blocks if present
      let jsonStr = aiResponse.trim();
      
      // Remove ```json and ``` markers
      jsonStr = jsonStr.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/\s*```$/, '');
      
      console.log('Cleaned JSON string preview:', jsonStr.substring(0, 200));
      
      brandData = JSON.parse(jsonStr);
      
      // Validate that brandData is not null and has required structure
      if (!brandData || typeof brandData !== 'object') {
        throw new Error('AI response parsed to null or invalid type');
      }
      
      // Ensure required fields exist (even if empty) - map new prompt format to our schema
      const validBrandVibes = ['clean_minimal', 'bold_striking', 'soft_feminine', 'fun_playful', 'premium_luxury'];
      const validIndustries = ['nail_tech', 'lash_tech', 'brow_artist', 'hair_stylist', 'aesthetician', 'pmu_artist', 'other'];
      const primaryColour = brandData.primary_colour || (Array.isArray(brandData.colours) && brandData.colours[0]) || null;
      const secondaryColour = brandData.secondary_colour || (Array.isArray(brandData.colours) && brandData.colours[1]) || null;
      const fontFamily = brandData.font_family || (Array.isArray(brandData.fonts) && brandData.fonts[0]) || null;
      const instagramHandle = brandData.instagram_handle || scrapedData?.instagramHandle || null;
      let coloursArray = primaryColour && secondaryColour ? [primaryColour, secondaryColour] : (brandData.colours || []);
      if (scrapedData?.colors?.length) {
        const seen = new Set(coloursArray.map((c: string) => c?.toUpperCase?.()));
        for (const c of scrapedData.colors) {
          if (seen.size >= 8) break;
          const norm = (c || '').toUpperCase();
          if (norm && !seen.has(norm)) {
            seen.add(norm);
            coloursArray.push(c);
          }
        }
        coloursArray = coloursArray.slice(0, 8);
      }
      brandData = {
        colours: coloursArray,
        fonts: fontFamily ? [fontFamily] : (brandData.fonts || []),
        tone: brandData.tone_of_voice || brandData.tone || null,
        bio: brandData.brand_bio || brandData.bio || null,
        keywords: brandData.keywords || [],
        audience: brandData.target_audience || brandData.audience || null,
        values: brandData.values || null,
        instagram_handle: instagramHandle,
        mission: brandData.mission || null,
        brand_vibe: validBrandVibes.includes(brandData.brand_vibe) ? brandData.brand_vibe : null,
        industry: validIndustries.includes(brandData.industry) ? brandData.industry : null,
        business_name: brandData.business_name || null,
        primary_colour: primaryColour,
        secondary_colour: secondaryColour,
        font_family: fontFamily,
      };
      
      console.log('Successfully parsed and validated brand data:', JSON.stringify(brandData));
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      console.error('Original AI response:', aiResponse);
      throw new Error('Failed to parse AI response');
    }

    // === STEP 4: UPDATE BLANK ROWS WITH FRESH DATA ===
    console.log('=== STEP 4: Updating database with fresh scraped data ===');

    // Update brand_assets with fresh data
    console.log('Updating brand_assets...');
    const { error: assetsError } = await supabase
      .from('brand_assets')
      .update({
        colours: brandData.colours || [],
        fonts: brandData.fonts || [],
        logo_url: uploadedLogoUrls[0] || null,
        images: uploadedImageUrls,
        image_tags: uploadedImageTags,
        image_tags_v2: uploadedImageTagsV2,
      })
      .eq('workspace_id', workspace_id);

    if (assetsError) {
      console.error('Error updating brand_assets:', assetsError);
      throw new Error('Database error updating brand assets');
    }
    console.log('✓ Updated brand_assets with fresh data');

    // === STEP 5: UPDATE BRAND VOICE WITH AI-GENERATED DATA ===
    console.log('=== STEP 5: Updating brand_voice with AI-generated data ===');
    const { error: voiceError } = await supabase
      .from('brand_voice')
      .update({
        tone: brandData.tone || null,
        bio: brandData.bio || null,
        keywords: brandData.keywords || [],
        audience: brandData.audience || null,
        competitors: null,
      })
      .eq('workspace_id', workspace_id);

    if (voiceError) {
      console.error('Error updating brand_voice:', voiceError);
      throw new Error('Database error updating brand voice');
    }
    console.log('✓ Updated brand_voice with fresh data');

    // === STEP 6: UPSERT BRAND_SETTINGS WITH AI-GENERATED DATA ===
    console.log('=== STEP 6: Upserting brand_settings ===');
    const primaryColour = brandData.primary_colour || (Array.isArray(brandData.colours) && brandData.colours[0]) || null;
    const secondaryColour = brandData.secondary_colour || (Array.isArray(brandData.colours) && brandData.colours[1]) || null;
    const fontFamily = brandData.font_family || (Array.isArray(brandData.fonts) && brandData.fonts[0]) || null;
    const brandName = brandData.business_name || scrapedData?.title || workspace?.name || 'Brand';

    const { error: settingsError } = await supabase
      .from('brand_settings')
      .upsert({
        workspace_id,
        brand_name: brandName,
        primary_colour: primaryColour,
        secondary_colour: secondaryColour,
        font_family: fontFamily,
        brand_vibe: brandData.brand_vibe || null,
        industry: brandData.industry || null,
        business_name: brandData.business_name || null,
        instagram_handle: brandData.instagram_handle || null,
        location: null,
        logo_url: uploadedLogoUrls[0] || null,
        tone_of_voice: brandData.tone || null,
        audience: brandData.audience || null,
      }, { onConflict: 'workspace_id' });

    if (settingsError) {
      console.error('Error upserting brand_settings:', settingsError);
      // Non-fatal - continue
    } else {
      console.log('✓ Updated brand_settings with fresh data');
    }

    console.log('=== Brand DNA Generation Completed Successfully ===');
    console.log('Final Summary:', {
      logosUploaded: uploadedLogoUrls.length,
      imagesUploaded: uploadedImageUrls.length,
      colorsSet: brandData.colours?.length || 0,
      fontsSet: brandData.fonts?.length || 0,
      voiceDataSet: !!(brandData.tone && brandData.bio && brandData.audience)
    });

    return new Response(
      JSON.stringify({
        ...brandData,
        logo_url: uploadedLogoUrls[0] || null,
        logo_urls: uploadedLogoUrls,
        images: uploadedImageUrls,
        phase1_brand_card_tokens: phase1BrandCardTokens,
        website_extraction_diagnostics: phase1BrandCardTokens?.diagnostics ?? {
          logoAssetCount: uploadedLogoUrls.length,
          paletteStatus: uploadedLogoUrls.length > 0 ? 'missing' : 'missing',
          fontStatus: uploadedLogoUrls.length > 0 ? 'missing' : 'missing',
          paletteReason: uploadedLogoUrls.length > 0 ? 'not_run' : 'no_logo_assets',
          fontReason: uploadedLogoUrls.length > 0 ? 'not_run' : 'no_logo_assets',
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('=== Error in generate-brand-dna ===');
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error:', message);

    // AuthError carries a safe user-facing message and explicit HTTP status (e.g. 400 for bad UUID)
    if (error instanceof AuthError) {
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: error.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Known messages that are safe to surface to the client
    const safeMessages = new Set([
      'workspace_id is required',
      'Either website_url or brand_description is required',
      'AI generation failed. Please try again.',
      'AI did not return a valid response. Please try again.',
      'Failed to parse AI response',
      'Failed to initialize brand assets',
      'Failed to initialize brand voice',
    ]);

    const clientMessage = safeMessages.has(message) ? message : 'An error occurred. Please try again.';
    const status = (message === 'workspace_id is required' || message === 'Either website_url or brand_description is required') ? 400 : 500;

    return new Response(
      JSON.stringify({ error: clientMessage }),
      { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
