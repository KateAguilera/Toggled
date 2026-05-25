/// <reference path="../global.d.ts" />
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { load } from 'npm:cheerio@1.0.0-rc.12';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { callAnthropic } from '../_shared/anthropic-utils.ts';
import { pickLogo } from '../_shared/logo-detection.ts';

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
  serve: (
    handler: (request: Request) => Response | Promise<Response>,
    options?: Record<string, unknown>
  ) => void;
};

const corsHeaders = getCorsHeaders();

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';
const MAX_HIGHLIGHT_TEXT = 2000;
const MAX_STYLESHEETS = 2;

interface ScrapeResult {
  brand_name: string | null;
  logo_url: string | null;
  summary: string | null;
  textSample: string | null;
  palette: string[];
  primary_colour: string | null;
  secondary_colour: string | null;
  fonts: string[];
  images: { src: string; alt: string }[];
  potentialLogos: string[];
}

interface AiBrandInsights {
  brand_name?: string | null;
  tone_of_voice?: string | null;
  audience?: string | null;
  summary?: string | null;
  values?: string[];
  colours?: string[];
  primary_colour?: string | null;
  secondary_colour?: string | null;
  logo_url?: string | null;
}

const cleanText = (value?: string | null) => (value || '').replace(/\s+/g, ' ').trim();

function normalizeUrl(url: string) {
  let normalized = url.trim();
  if (!/^https?:\/\//i.test(normalized)) normalized = `https://${normalized}`;
  try {
    const parsedUrl = new URL(normalized);

    // SSRF protection: Only allow http/https protocols
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error('URLs pointing to internal networks are not allowed');
    }

    const hostname = parsedUrl.hostname.toLowerCase();
    const blocked = /^(localhost|127\.|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|169\.254\.|0\.|metadata\.google)/i;
    // Also block IPv6 private/loopback addresses (hostname is without brackets after URL parsing)
    const blockedIPv6 = /^(::1|fc|fd|fe80)/i;
    if (blocked.test(hostname) || blockedIPv6.test(hostname) || hostname === '[::1]') {
      throw new Error('URLs pointing to internal networks are not allowed');
    }

    return parsedUrl.href;
  } catch (e) {
    if (e instanceof Error && e.message.includes('internal networks')) throw e;
    throw new Error('Invalid website URL');
  }
}

const normalizeHex = (value?: string | null) => {
  if (!value) return null;
  let hex = value.trim().toUpperCase();
  if (!hex.startsWith('#')) return null;
  if (hex.length === 4) {
    hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
  }
  return /^#[0-9A-F]{6}$/.test(hex) ? hex : null;
};

const hexFromRgb = (value: string) => {
  const match = value.match(/rgba?\((\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3})/i);
  if (!match) return null;
  const [r, g, b] = match.slice(1).map((channel) =>
    Math.max(0, Math.min(255, Number(channel))).toString(16).padStart(2, '0'),
  );
  return normalizeHex(`#${r}${g}${b}`);
};

function collectPalette(source: string, target: Set<string>) {
  const hexMatches = source.match(/#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/g) || [];
  hexMatches.forEach((hex) => {
    const normalized = normalizeHex(hex);
    if (normalized) target.add(normalized);
  });

  const rgbMatches = source.match(/rgba?\((.*?)\)/g) || [];
  rgbMatches.forEach((match) => {
    const converted = hexFromRgb(match);
    if (converted) target.add(converted);
  });
}

const GENERIC_FONT_FAMILIES = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy',
  'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded',
  'inherit', 'initial', 'unset', 'revert', 'normal', 'none',
  'apple-system', '-apple-system', 'blinkmacsystemfont', 'segoe ui',
]);

function collectFontsFromCSS(source: string, target: Set<string>) {
  // Match font-family declarations
  const fontFamilyRegex = /font-family\s*:\s*([^;}]+)/gi;
  let match;
  while ((match = fontFamilyRegex.exec(source)) !== null) {
    const families = match[1].split(',').map(f => f.trim().replace(/^['"]|['"]$/g, ''));
    for (const family of families) {
      const clean = family.trim();
      if (!clean || GENERIC_FONT_FAMILIES.has(clean.toLowerCase())) continue;
      target.add(clean);
    }
  }

  // Match @font-face declarations
  const fontFaceRegex = /@font-face\s*\{[^}]*font-family\s*:\s*['"]?([^'";}\n]+)['"]?/gi;
  while ((match = fontFaceRegex.exec(source)) !== null) {
    const clean = match[1].trim().replace(/^['"]|['"]$/g, '');
    if (clean && !GENERIC_FONT_FAMILIES.has(clean.toLowerCase())) {
      target.add(clean);
    }
  }
}

function extractGoogleFonts($: ReturnType<typeof load>): string[] {
  const fonts: string[] = [];
  $('link[href*="fonts.googleapis.com"]').each((_, el) => {
    const href = $(el).attr('href') || '';
    const familyMatches = href.matchAll(/family=([^&:]+)/g);
    for (const m of familyMatches) {
      const fontName = decodeURIComponent(m[1]).replace(/\+/g, ' ').trim();
      if (fontName) fonts.push(fontName);
    }
  });
  return fonts;
}

async function fetchStylesheet(href: string) {
  try {
    // SECURITY: Validate stylesheet URL to prevent SSRF via attacker-controlled HTML
    const { validateExternalUrl } = await import('../_shared/auth-utils.ts');
    validateExternalUrl(href);
    const res = await fetch(href, { headers: { 'User-Agent': USER_AGENT, Accept: 'text/css,*/*;q=0.1' } });
    if (!res.ok) return '';
    return await res.text();
  } catch (error) {
    console.warn('Failed to fetch stylesheet', href);
    return '';
  }
}

function extractSummary($: ReturnType<typeof load>) {
  const metaDescription = cleanText($('meta[name="description"]').attr('content'));
  const heroHeading = cleanText($('h1').first().text()) || cleanText($('h2').first().text());
  const heroSection =
    cleanText($('.hero, [data-hero], [class*="Hero"]').first().text()) ||
    cleanText($('section').first().text());

  const summarySegments = [metaDescription, heroHeading, heroSection].filter(Boolean);
  const summary = summarySegments.join(' — ').slice(0, 300) || null;

  const bodyText = cleanText($('body').text()).slice(0, MAX_HIGHLIGHT_TEXT);
  const aiContext = [metaDescription, heroHeading, bodyText].filter(Boolean).join('\n\n');

  return { summary, aiContext: aiContext || bodyText };
}

async function scrapeBrandFromUrl(url: string): Promise<ScrapeResult> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch website (${response.status})`);
  }

  const html = await response.text();
  if (!html) throw new Error('Website returned empty content');

  const $ = load(html);
  const baseUrl = new URL(url);

  const { summary, aiContext } = extractSummary($);
  const paletteSet = new Set<string>();
  collectPalette(html, paletteSet);

  const inlineStyles = $('style')
    .map((_, el) => $(el).html() ?? '')
    .get()
    .join('\n');
  collectPalette(inlineStyles, paletteSet);

  // === Font extraction ===
  const fontSet = new Set<string>();
  collectFontsFromCSS(inlineStyles, fontSet);

  const stylesheetLinks = $('link[rel="stylesheet"]').toArray().slice(0, MAX_STYLESHEETS);
  for (const link of stylesheetLinks) {
    const href = $(link).attr('href');
    if (!href) continue;
    const resolved = new URL(href, baseUrl).href;
    const css = await fetchStylesheet(resolved);
    collectPalette(css, paletteSet);
    collectFontsFromCSS(css, fontSet);
  }

  // Google Fonts from <link> tags
  for (const gf of extractGoogleFonts($)) {
    fontSet.add(gf);
  }

  console.log(`[scrapeBrandFromUrl] Fonts found: ${Array.from(fontSet).join(', ')}`);

  const palette = Array.from(paletteSet).slice(0, 6);

  // Logo detection: home link approach — img inside header/nav link to homepage
  const isHomeLink = (href: string): boolean => {
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.origin !== baseUrl.origin) return false;
      const path = resolved.pathname.replace(/\/$/, '') || '/';
      return path === '/' || path === '/index' || path === '/index.html';
    } catch {
      return false;
    }
  };
  let homeLinkLogoUrl: string | null = null;
  $('header a[href], nav a[href]').each((_, el) => {
    if (homeLinkLogoUrl) return;
    const $a = $(el);
    const href = $a.attr('href');
    if (!href || !isHomeLink(href)) return;
    const $imgs = $a.find('img');
    if ($imgs.length !== 1) return; // exactly one img — skip if 0 or 2+
    const src = $imgs.first().attr('src') || $imgs.first().attr('data-src');
    if (!src || src.startsWith('data:')) return;
    try {
      homeLinkLogoUrl = new URL(src, baseUrl).href;
    } catch {
      // Invalid URL
    }
  });
  const appleTouchIconHref = $('link[rel="apple-touch-icon"]').first().attr('href');
  const appleTouchIconUrl = appleTouchIconHref ? (() => { try { return new URL(appleTouchIconHref, baseUrl).href; } catch { return null; } })() : null;
  const faviconHref = $('link[rel="icon"], link[rel="shortcut icon"]').first().attr('href');
  const faviconUrl = faviconHref ? (() => { try { return new URL(faviconHref, baseUrl).href; } catch { return null; } })() : null;
  const logoUrl = pickLogo({ homeLinkLogoUrl, appleTouchIconUrl, faviconUrl });

  // === Extract ALL images from the website (up to 30) ===
  // Separate content images from icons to prioritize content
  const contentImages: { src: string; alt: string }[] = [];
  const iconImages: { src: string; alt: string }[] = [];
  const potentialLogos: string[] = [];
  const seenUrls = new Set<string>();

  const isLikelyIcon = (src: string, alt: string, width: number, height: number, className: string): boolean => {
    const srcLower = src.toLowerCase();
    const altLower = alt.toLowerCase();
    const classLower = className.toLowerCase();
    
    // Size-based detection (if dimensions are known and small)
    if (width > 0 && height > 0 && (width < 80 || height < 80)) return true;
    
    // URL pattern detection
    if (srcLower.includes('/icon') || srcLower.includes('icon-') || srcLower.includes('icons/')) return true;
    if (srcLower.includes('favicon') || srcLower.includes('sprite')) return true;
    if (srcLower.includes('/ui/') || srcLower.includes('/btn/') || srcLower.includes('button')) return true;
    
    // Common UI element patterns
    if (srcLower.includes('arrow') || srcLower.includes('chevron') || srcLower.includes('caret')) return true;
    if (srcLower.includes('close') || srcLower.includes('menu') || srcLower.includes('hamburger')) return true;
    if (srcLower.includes('search') || srcLower.includes('magnif')) return true;
    if (srcLower.includes('check') || srcLower.includes('tick') || srcLower.includes('bullet')) return true;
    
    // Social media icons
    if (srcLower.includes('linkedin') || srcLower.includes('facebook') || srcLower.includes('twitter')) return true;
    if (srcLower.includes('instagram') || srcLower.includes('youtube') || srcLower.includes('tiktok')) return true;
    if (srcLower.includes('social')) return true;
    
    // Class-based detection
    if (classLower.includes('icon') || classLower.includes('svg-icon')) return true;
    
    // Small file indicators in URL
    if (srcLower.includes('-16') || srcLower.includes('-24') || srcLower.includes('-32')) return true;
    if (srcLower.includes('_16') || srcLower.includes('_24') || srcLower.includes('_32')) return true;
    
    return false;
  };

  const isLikelyContentImage = (src: string): boolean => {
    const srcLower = src.toLowerCase();
    
    // Content image paths
    if (srcLower.includes('/uploads/')) return true;
    if (srcLower.includes('/media/')) return true;
    if (srcLower.includes('/content/')) return true;
    if (srcLower.includes('/photos/')) return true;
    if (srcLower.includes('/gallery/')) return true;
    if (srcLower.includes('/blog/')) return true;
    if (srcLower.includes('/posts/')) return true;
    if (srcLower.includes('/products/')) return true;
    if (srcLower.includes('/portfolio/')) return true;
    if (srcLower.includes('/team/')) return true;
    if (srcLower.includes('/about/')) return true;
    if (srcLower.includes('/wp-content/uploads/')) return true;
    
    // Large image indicators
    if (srcLower.includes('-large') || srcLower.includes('_large')) return true;
    if (srcLower.includes('-full') || srcLower.includes('_full')) return true;
    if (srcLower.includes('-hero') || srcLower.includes('hero')) return true;
    if (srcLower.includes('-banner') || srcLower.includes('banner')) return true;
    if (srcLower.includes('-featured') || srcLower.includes('featured')) return true;
    
    return false;
  };

  const addImage = (src: string, alt: string = '', width: number = 0, height: number = 0, className: string = '') => {
    if (!src) return false;
    
    const srcLower = src.toLowerCase();
    
    // Skip data URIs completely
    if (src.startsWith('data:')) return false;
    
    // Skip obvious tracking/spacer images
    if (srcLower.includes('pixel') || srcLower.includes('spacer') || srcLower.includes('blank')) return false;
    if (srcLower.includes('tracking') || srcLower.includes('analytics')) return false;
    
    // Skip SVG files (usually icons)
    if (srcLower.endsWith('.svg')) return false;
    
    try {
      const resolvedSrc = new URL(src, baseUrl).href;
      
      // Skip if already seen
      if (seenUrls.has(resolvedSrc)) return false;
      seenUrls.add(resolvedSrc);
      
      const imgData = { src: resolvedSrc, alt: alt || '' };
      
      // Categorize the image
      if (isLikelyIcon(src, alt, width, height, className)) {
        iconImages.push(imgData);
      } else {
        contentImages.push(imgData);
      }
      
      // Track potential logos
      if (srcLower.includes('logo') || alt.toLowerCase().includes('logo')) {
        if (potentialLogos.length < 5) {
          potentialLogos.push(resolvedSrc);
        }
      }
      
      return true;
    } catch (e) {
      return false;
    }
  };

  console.log(`[scrapeBrandFromUrl] Starting image extraction from: ${url}`);
  console.log(`[scrapeBrandFromUrl] HTML length: ${html.length} chars`);
  console.log(`[scrapeBrandFromUrl] Total img tags found: ${$('img').length}`);
  
  // Log first few img tags for debugging
  $('img').slice(0, 5).each((i, el) => {
    const $img = $(el);
    console.log(`[scrapeBrandFromUrl] Sample img ${i}: src="${$img.attr('src')}", data-src="${$img.attr('data-src')}"`);
  });

  // 1. Standard img tags with various src attributes
  $('img').each((_, el) => {
    const $img = $(el);
    const src = $img.attr('src') || 
                $img.attr('data-src') || 
                $img.attr('data-lazy-src') ||
                $img.attr('data-original') ||
                $img.attr('data-srcset')?.split(',')[0]?.trim().split(' ')[0];
    const alt = $img.attr('alt') || '';
    const width = parseInt($img.attr('width') || '0', 10);
    const height = parseInt($img.attr('height') || '0', 10);
    const className = $img.attr('class') || '';
    
    addImage(src || '', alt, width, height, className);
    
    // Also check srcset - get the LARGEST image
    const srcset = $img.attr('srcset');
    if (srcset) {
      // Parse srcset and get the largest one
      const srcsetParts = srcset.split(',').map(s => s.trim());
      let largestSrc = '';
      let largestWidth = 0;
      
      for (const part of srcsetParts) {
        const [url, descriptor] = part.split(/\s+/);
        const w = parseInt(descriptor?.replace('w', '') || '0', 10);
        if (w > largestWidth) {
          largestWidth = w;
          largestSrc = url;
        }
      }
      
      if (largestSrc) addImage(largestSrc, alt, largestWidth, 0, className);
    }
  });

  // 2. Picture/source elements
  $('picture source').each((_, el) => {
    const srcset = $(el).attr('srcset');
    if (srcset) {
      const firstSrc = srcset.split(',')[0]?.trim().split(' ')[0];
      if (firstSrc) addImage(firstSrc, '');
    }
  });

  // 3. Background images in style attributes
  $('[style*="background"]').each((_, el) => {
    const style = $(el).attr('style') || '';
    const match = style.match(/url\(['"]?([^'")\s]+)['"]?\)/i);
    if (match && match[1]) {
      addImage(match[1], '');
    }
  });

  // 4. Open Graph and meta images
  $('meta[property="og:image"], meta[name="twitter:image"]').each((_, el) => {
    const content = $(el).attr('content');
    if (content) addImage(content, 'Social preview');
  });

  // 5. Link elements with image types
  $('link[rel="image_src"], link[as="image"]').each((_, el) => {
    const href = $(el).attr('href');
    if (href) addImage(href, '');
  });

  // 6. Figure elements
  $('figure img').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src');
    const alt = $(el).attr('alt') || $(el).closest('figure').find('figcaption').text() || '';
    if (src) addImage(src, alt);
  });

  // 7. Any element with data-background or data-image attributes
  $('[data-background], [data-bg], [data-image]').each((_, el) => {
    const bg = $(el).attr('data-background') || $(el).attr('data-bg') || $(el).attr('data-image');
    if (bg) addImage(bg, '');
  });

  // 8. Video posters (thumbnail images)
  $('video[poster]').each((_, el) => {
    const poster = $(el).attr('poster');
    if (poster) addImage(poster, 'Video thumbnail');
  });

  // 9. Anchor tags with image hrefs (galleries, lightboxes)
  $('a[href*=".jpg"], a[href*=".jpeg"], a[href*=".png"], a[href*=".webp"]').each((_, el) => {
    const href = $(el).attr('href');
    if (href) addImage(href, '');
  });

  // 10. Divs/sections with inline background-image styles
  $('div, section, article, header, aside').each((_, el) => {
    const style = $(el).attr('style') || '';
    if (style.includes('background')) {
      const match = style.match(/url\(['"]?([^'")\s]+)['"]?\)/i);
      if (match && match[1]) {
        addImage(match[1], '');
      }
    }
  });

  // 11. Noscript tags often contain fallback images
  $('noscript').each((_, el) => {
    const html = $(el).html() || '';
    const imgMatch = html.match(/src=["']([^"']+)["']/i);
    if (imgMatch && imgMatch[1]) {
      addImage(imgMatch[1], '');
    }
  });

  // 12. Schema.org image properties
  $('[itemprop="image"]').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('content') || $(el).attr('href');
    if (src) addImage(src, 'Schema image');
  });

  // 13. WordPress featured images and thumbnails
  $('.wp-post-image, .attachment-thumbnail, .attachment-large, .attachment-full').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src');
    if (src) addImage(src, '');
  });

  // 14. Common CMS and framework image classes
  $('.hero-image, .banner-image, .featured-image, .post-thumbnail, .entry-image').each((_, el) => {
    const $el = $(el);
    const src = $el.is('img') ? ($el.attr('src') || $el.attr('data-src')) : '';
    const bgStyle = $el.attr('style') || '';
    const bgMatch = bgStyle.match(/url\(['"]?([^'")\s]+)['"]?\)/i);
    
    if (src) addImage(src, '');
    if (bgMatch && bgMatch[1]) addImage(bgMatch[1], '');
  });

  // === Multi-page crawl: follow internal links for more images ===
  console.log(`[scrapeBrandFromUrl] Homepage images so far — content: ${contentImages.length}, icons: ${iconImages.length}`);

  const priorityPaths = ['about', 'team', 'gallery', 'portfolio', 'products', 'services', 'blog', 'work', 'projects', 'clients', 'case-stud'];
  const internalLinks = new Set<string>();

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    if (!href) return;
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.hostname !== baseUrl.hostname) return;
      if (resolved.pathname === '/' || resolved.pathname === baseUrl.pathname) return;
      if (/\.(pdf|zip|png|jpg|jpeg|gif|svg|webp|mp4|mp3|css|js)$/i.test(resolved.pathname)) return;
      internalLinks.add(resolved.origin + resolved.pathname);
    } catch {
      // invalid URL — skip
    }
  });

  // Sort: priority pages first
  const sortedLinks = Array.from(internalLinks).sort((a, b) => {
    const aPath = new URL(a).pathname.toLowerCase();
    const bPath = new URL(b).pathname.toLowerCase();
    const aPriority = priorityPaths.some(p => aPath.includes(p));
    const bPriority = priorityPaths.some(p => bPath.includes(p));
    if (aPriority && !bPriority) return -1;
    if (!aPriority && bPriority) return 1;
    return 0;
  });

  const pagesToCrawl = sortedLinks.slice(0, 5);
  console.log(`[scrapeBrandFromUrl] Found ${internalLinks.size} internal links, crawling ${pagesToCrawl.length}: ${pagesToCrawl.join(', ')}`);

  for (const pageUrl of pagesToCrawl) {
    try {
      const pageRes = await fetch(pageUrl, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(8000), // 8 second timeout per sub-page
      });
      if (!pageRes.ok) continue;
      const pageHtml = await pageRes.text();
      if (!pageHtml) continue;

      const sub$ = load(pageHtml);
      const subBase = new URL(pageUrl);

      // Extract images from this sub-page (resolve URLs against sub-page base)
      sub$('img').each((_, el) => {
        const $img = sub$(el);
        const src = $img.attr('src') || $img.attr('data-src') || $img.attr('data-lazy-src');
        if (!src) return;
        try {
          const resolved = new URL(src, subBase).href;
          const alt = $img.attr('alt') || '';
          const width = parseInt($img.attr('width') || '0', 10);
          const height = parseInt($img.attr('height') || '0', 10);
          const className = $img.attr('class') || '';
          addImage(resolved, alt, width, height, className);
        } catch { /* skip bad URL */ }

        // srcset — get largest
        const srcset = $img.attr('srcset');
        if (srcset) {
          let largestSrc = '';
          let largestWidth = 0;
          for (const part of srcset.split(',').map(s => s.trim())) {
            const [partUrl, descriptor] = part.split(/\s+/);
            const w = parseInt(descriptor?.replace('w', '') || '0', 10);
            if (w > largestWidth) { largestWidth = w; largestSrc = partUrl; }
          }
          if (largestSrc) {
            try { addImage(new URL(largestSrc, subBase).href, ''); } catch { /* skip */ }
          }
        }
      });

      // Picture/source elements
      sub$('picture source').each((_, el) => {
        const srcset = sub$(el).attr('srcset');
        if (srcset) {
          const firstSrc = srcset.split(',')[0]?.trim().split(' ')[0];
          if (firstSrc) {
            try { addImage(new URL(firstSrc, subBase).href, ''); } catch { /* skip */ }
          }
        }
      });

      // Background images
      sub$('[style*="background"]').each((_, el) => {
        const style = sub$(el).attr('style') || '';
        const bgMatch = style.match(/url\(['"]?([^'")\s]+)['"]?\)/i);
        if (bgMatch && bgMatch[1]) {
          try { addImage(new URL(bgMatch[1], subBase).href, ''); } catch { /* skip */ }
        }
      });

      // OG / meta images
      sub$('meta[property="og:image"], meta[name="twitter:image"]').each((_, el) => {
        const content = sub$(el).attr('content');
        if (content) {
          try { addImage(new URL(content, subBase).href, 'Social preview'); } catch { /* skip */ }
        }
      });

      // Figure images
      sub$('figure img').each((_, el) => {
        const src = sub$(el).attr('src') || sub$(el).attr('data-src');
        const alt = sub$(el).attr('alt') || '';
        if (src) {
          try { addImage(new URL(src, subBase).href, alt); } catch { /* skip */ }
        }
      });

      // Data attributes
      sub$('[data-background], [data-bg], [data-image]').each((_, el) => {
        const bg = sub$(el).attr('data-background') || sub$(el).attr('data-bg') || sub$(el).attr('data-image');
        if (bg) {
          try { addImage(new URL(bg, subBase).href, ''); } catch { /* skip */ }
        }
      });

      console.log(`[scrapeBrandFromUrl] After crawling ${pageUrl}: content=${contentImages.length}, icons=${iconImages.length}`);
    } catch (err) {
      console.warn(`[scrapeBrandFromUrl] Sub-page crawl failed for ${pageUrl}:`, err);
    }
  }

  // Combine images: content images first, then icons (up to 100 total)
  const images: { src: string; alt: string }[] = [];

  for (const img of contentImages) {
    if (images.length >= 100) break;
    images.push(img);
  }

  // Only add icons if we don't have enough content images
  if (images.length < 20) {
    for (const img of iconImages) {
      if (images.length >= 100) break;
      images.push(img);
    }
  }

  console.log(`[scrapeBrandFromUrl] Final — content: ${contentImages.length}, icons: ${iconImages.length}, total returned: ${images.length}`);
  if (contentImages.length > 0) {
    console.log(`[scrapeBrandFromUrl] Sample content images:`, contentImages.slice(0, 3).map(i => i.src));
  }
  if (images.length === 0) {
    console.log(`[scrapeBrandFromUrl] No images found! Total img tags: ${$('img').length}`);
  }

  return {
    brand_name: cleanText($('title').first().text()) || null,
    logo_url: logoUrl,
    summary,
    textSample: aiContext || cleanText($('body').text()).slice(0, MAX_HIGHLIGHT_TEXT),
    palette,
    primary_colour: palette[0] || null,
    secondary_colour: palette[1] || null,
    fonts: Array.from(fontSet),
    images,
    potentialLogos,
  };
}

async function generateBrandInsights({
  websiteUrl,
  scraped,
  fallbackName,
}: {
  websiteUrl: string;
  scraped: ScrapeResult | null;
  fallbackName: string;
}): Promise<AiBrandInsights | null> {
  const openaiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openaiKey || !scraped?.textSample) return null;

  const summaryParts = [
    `Website: ${websiteUrl}`,
    scraped.summary ? `Summary: ${scraped.summary}` : null,
    scraped.palette?.length ? `Palette: ${scraped.palette.join(', ')}` : null,
    scraped.textSample ? `Sample copy:\n${scraped.textSample}` : null,
  ]
    .filter(Boolean)
    .join('\n\n');

  const prompt = `
Analyze the following brand information and produce structured Brand DNA insights.

${summaryParts}

Return JSON ONLY using this schema:
{
  "brand_name": "string",
  "tone_of_voice": "string",
  "audience": "string",
  "summary": "string",
  "values": ["string"],
  "colours": ["#HEX"],
  "primary_colour": "#HEX",
  "secondary_colour": "#HEX",
  "logo_url": "string or null"
}
Brand name should default to "${fallbackName}" if you cannot infer it.
`.trim();

  const content = await callAnthropic({
    system: 'You are a brand strategist. Respond ONLY with minified JSON. Never include markdown fences.',
    userMessage: prompt,
    apiKey: openaiKey,
    model: 'gpt-4o',
    maxTokens: 1200,
    temperature: 0.4,
  });
  const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();

  return JSON.parse(cleaned);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing authorization header');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const websiteInput = typeof body?.website_url === 'string' ? body.website_url.trim() : '';
    if (!name) throw new Error('Workspace name is required');

    let website_url: string | null = null;
    if (websiteInput) {
      website_url = normalizeUrl(websiteInput);
    }

    const { data: workspace, error: workspaceError } = await supabase
      .from('workspaces')
      .insert({ name, owner_id: user.id, website_url, onboarding_completed: false })
      .select()
      .single();

    if (workspaceError || !workspace) {
      throw new Error('Failed to create workspace');
    }

    const warnings: string[] = [];
    let scraped: ScrapeResult | null = null;
    let aiInsights: AiBrandInsights | null = null;

    if (website_url) {
      try {
        console.log(`[main] Starting scrape for: ${website_url}`);
        scraped = await scrapeBrandFromUrl(website_url);
        console.log(`[main] Scrape completed. Images found: ${scraped?.images?.length || 0}`);
        console.log(`[main] Scraped data keys:`, scraped ? Object.keys(scraped) : 'null');
      } catch (scrapeError) {
        console.error(`[main] Scrape error:`, scrapeError);
        const message =
          scrapeError instanceof Error ? scrapeError.message : 'Unknown scraping error';
        warnings.push(`Scraping failed: ${message}. Workspace created but scraping failed.`);
      }

      if (Deno.env.get('OPENAI_API_KEY')) {
        try {
          aiInsights = await generateBrandInsights({
            websiteUrl: website_url,
            scraped,
            fallbackName: name,
          });
        } catch (insightError) {
          console.error('AI insight generation failed:', insightError);
          warnings.push('AI enrichment failed. Please complete Brand DNA manually.');
        }
      } else {
        warnings.push('OPENAI_API_KEY not configured. Skipping AI brand enrichment.');
      }
    }

    const colours = Array.from(
      new Set([...(aiInsights?.colours ?? []), ...(scraped?.palette ?? [])]),
    ).filter(Boolean);
    const values = aiInsights?.values ?? [];

    const scrapedFonts = scraped?.fonts ?? [];

    const brandPayload = {
      workspace_id: workspace.id,
      brand_name: aiInsights?.brand_name || scraped?.brand_name || name,
      logo_url: aiInsights?.logo_url || scraped?.logo_url || null,
      summary: aiInsights?.summary || scraped?.summary || null,
      tone_of_voice: aiInsights?.tone_of_voice || null,
      audience: aiInsights?.audience || null,
      primary_colour: aiInsights?.primary_colour || scraped?.primary_colour || null,
      secondary_colour: aiInsights?.secondary_colour || scraped?.secondary_colour || null,
      colours,
      values,
      fonts: scrapedFonts,
    };

    const { data: brandSettings, error: brandError } = await supabase
      .from('brand_settings')
      .insert(brandPayload)
      .select()
      .single();

    if (brandError) {
      warnings.push(`Workspace created but brand settings failed to save: ${brandError.message}`);
    }

    // Include scraped images in response
    const scrapedImages = scraped?.images || [];
    const scrapedLogos = scraped?.potentialLogos || [];

    // Insert brand_assets row
    try {
      const { error: assetsError } = await supabase
        .from('brand_assets')
        .insert({
          workspace_id: workspace.id,
          logo_url: brandPayload.logo_url,
          images: scrapedImages.map(img => img.src),
          fonts: scrapedFonts,
          colours: colours,
        });
      if (assetsError) {
        warnings.push(`Brand assets failed to save: ${assetsError.message}`);
      }
    } catch (assetsErr) {
      warnings.push(`Brand assets insert error: ${assetsErr instanceof Error ? assetsErr.message : String(assetsErr)}`);
    }

    // Insert brand_voice row
    try {
      const { error: voiceError } = await supabase
        .from('brand_voice')
        .insert({
          workspace_id: workspace.id,
          tone: brandPayload.tone_of_voice,
          bio: brandPayload.summary,
          keywords: brandPayload.values || [],
          audience: brandPayload.audience,
          competitors: [],
        });
      if (voiceError) {
        warnings.push(`Brand voice failed to save: ${voiceError.message}`);
      }
    } catch (voiceErr) {
      warnings.push(`Brand voice insert error: ${voiceErr instanceof Error ? voiceErr.message : String(voiceErr)}`);
    }

    const success = !brandError && warnings.length === 0;
    const message = success
      ? 'Workspace created and brand details captured.'
      : 'Workspace created. Please complete Brand DNA manually.';
    
    console.log(`[create-workspace-with-scrape] Returning ${scrapedImages.length} images, ${scrapedLogos.length} logos`);

    return new Response(
      JSON.stringify({
        success,
        message,
        workspace,
        brandSettings: brandSettings || null,
        warnings,
        scraped_images: scrapedImages,
        potential_logos: scrapedLogos,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('create-workspace-with-scrape error:', error);

    // Only expose safe, expected error messages to the client
    const safeMessages = [
      'Missing authorization header',
      'Not authenticated',
      'Workspace name is required',
      'Invalid website URL',
      'Failed to create workspace',
      'URLs pointing to internal networks are not allowed',
    ];
    const rawMessage = error instanceof Error ? error.message : '';
    const errorMessage = safeMessages.includes(rawMessage) ? rawMessage : 'An error occurred. Please try again.';

    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
