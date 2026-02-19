/// <reference path="../global.d.ts" />
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { load } from 'npm:cheerio@1.0.0-rc.12';
import { scrapeSiteImages, scrapeSiteImagesWithDebug } from '../_shared/siteCrawl/scrapeSiteImages.ts';
// Inline types to avoid module loading issues
interface ServiceItem {
  name: string;
  price: string;
}

interface BookingInfo {
  method: 'link' | 'phone' | 'dm' | null;
  url: string | null;
  phone: string | null;
}

type VibeType = 'clean' | 'luxury' | 'girly' | 'modern' | 'bold' | null;

interface ExtractedBusinessData {
  instagramHandle: string | null;
  booking: BookingInfo;
  services: ServiceItem[];
  vibe: VibeType;
  tagline: string | null;
  brandValues: string[];
  brandAesthetic: string[];
}

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
  serve: (
    handler: (request: Request) => Response | Promise<Response>,
    options?: Record<string, unknown>
  ) => void;
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';
const MAX_HIGHLIGHT_TEXT = 2000;
const MAX_STYLESHEETS = 2;
const MAX_SAVED_IMAGES = 30;

const selectSpread = <T,>(items: T[], maxItems: number) => {
  if (items.length <= maxItems) return items;
  const step = items.length / maxItems;
  const selected: T[] = [];
  for (let i = 0; i < maxItems; i++) {
    const idx = Math.floor(i * step);
    selected.push(items[idx]);
  }
  return selected;
};

interface ScrapeResult {
  brand_name: string | null;
  logo_url: string | null;
  summary: string | null;
  textSample: string | null;
  palette: string[];
  primary_colour: string | null;
  secondary_colour: string | null;
  images: { src: string; alt: string }[];
  potentialLogos: string[];
  fonts: string[];
  businessData: ExtractedBusinessData;
  html: string; // Store HTML for additional parsing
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
    const parsed = new URL(normalized);
    parsed.hostname = parsed.hostname.replace(/\.$/, '');
    return parsed.href;
  } catch {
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

const getExtensionFromUrl = (url: string) => {
  try {
    const pathname = new URL(url).pathname;
    const ext = pathname.split('.').pop()?.toLowerCase();
    if (ext && ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext)) {
      return ext === 'jpeg' ? 'jpg' : ext;
    }
  } catch {
    // Ignore URL parse failures
  }
  return 'jpg';
};

async function uploadRemoteImageToStorage(
  supabaseAdmin: ReturnType<typeof createClient>,
  sourceUrl: string,
  path: string,
): Promise<string | null> {
  try {
    const response = await fetch(sourceUrl, {
      headers: { 'User-Agent': USER_AGENT },
    });
    if (!response.ok) {
      console.warn(`[uploadRemoteImageToStorage] Failed to fetch ${sourceUrl}: ${response.status}`);
      return null;
    }

    const contentType = response.headers.get('content-type');
    if (contentType && !contentType.startsWith('image/')) {
      console.warn(`[uploadRemoteImageToStorage] Skipping non-image content: ${contentType}`);
      return null;
    }

    const buffer = new Uint8Array(await response.arrayBuffer());
    const { error: uploadError } = await supabaseAdmin.storage
      .from('brand-assets')
      .upload(path, buffer, {
        contentType: contentType ?? 'image/jpeg',
        upsert: true,
      });

    if (uploadError) {
      console.warn(`[uploadRemoteImageToStorage] Upload failed: ${uploadError.message}`);
      return null;
    }

    const { data: publicUrlData } = supabaseAdmin.storage
      .from('brand-assets')
      .getPublicUrl(path);
    return publicUrlData?.publicUrl ?? null;
  } catch (error) {
    console.warn('[uploadRemoteImageToStorage] Unexpected error', error);
    return null;
  }
}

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

async function fetchStylesheet(href: string) {
  try {
    const res = await fetch(href, { headers: { 'User-Agent': USER_AGENT, Accept: 'text/css,*/*;q=0.1' } });
    if (!res.ok) return '';
    return await res.text();
  } catch (error) {
    console.warn('Failed to fetch stylesheet', href, error);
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

  const stylesheetLinks = $('link[rel="stylesheet"]').toArray().slice(0, MAX_STYLESHEETS);
  for (const link of stylesheetLinks) {
    const href = $(link).attr('href');
    if (!href) continue;
    const resolved = new URL(href, baseUrl).href;
    const css = await fetchStylesheet(resolved);
    collectPalette(css, paletteSet);
  }

  const palette = Array.from(paletteSet).slice(0, 5); // Expand to 5 colors
  
  // Extract fonts from Google Fonts links and font-family declarations
  const fonts: string[] = [];
  const seenFonts = new Set<string>();
  
  // Google Fonts links
  $('link[href*="fonts.googleapis.com"]').each((_, el) => {
    const href = $(el).attr('href') || '';
    // Parse family parameter: fonts.googleapis.com/css2?family=Roboto:wght@400;700&family=Open+Sans
    const familyMatches = href.match(/family=([^&:]+)/g) || [];
    familyMatches.forEach(match => {
      const fontName = decodeURIComponent(match.replace('family=', '').replace(/\+/g, ' '));
      if (fontName && !seenFonts.has(fontName.toLowerCase())) {
        fonts.push(fontName);
        seenFonts.add(fontName.toLowerCase());
      }
    });
  });
  
  // Font-face declarations in stylesheets
  const fontFaceRegex = /font-family:\s*['"]?([^'";,}]+)['"]?/gi;
  let fontMatch;
  const allCss = inlineStyles + html;
  while ((fontMatch = fontFaceRegex.exec(allCss)) !== null) {
    const fontName = fontMatch[1].trim();
    // Filter out generic font families and common system fonts
    const genericFonts = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'inherit', 'initial', 'unset'];
    if (fontName && !genericFonts.includes(fontName.toLowerCase()) && !seenFonts.has(fontName.toLowerCase())) {
      fonts.push(fontName);
      seenFonts.add(fontName.toLowerCase());
    }
  }
  
  console.log(`[scrapeBrandFromUrl] Fonts found: ${fonts.length}`, fonts.slice(0, 5));
  const selectors = ['img[src*="logo"]', 'img[alt*="logo" i]', 'img[class*="logo" i]'];
  let logoUrl: string | null = null;
  for (const selector of selectors) {
    const img = $(selector).first();
    if (img.length) {
      const src = img.attr('src') || img.attr('data-src');
      if (src) {
        logoUrl = new URL(src, baseUrl).href;
        break;
      }
    }
  }
  if (!logoUrl) {
    const iconLink = $('link[rel~="icon"], link[rel~="shortcut icon"]').first();
    if (iconLink.length) {
      const href = iconLink.attr('href');
      if (href) logoUrl = new URL(href, baseUrl).href;
    }
  }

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

  // Combine images: content images first, then icons (up to 30 total)
  // Prioritize content images heavily
  const images: { src: string; alt: string }[] = [];
  
  // Add all content images first
  for (const img of contentImages) {
    if (images.length >= 30) break;
    images.push(img);
  }
  
  // Only add icons if we don't have enough content images
  if (images.length < 10) {
    for (const img of iconImages) {
      if (images.length >= 30) break;
      images.push(img);
    }
  }

  console.log(`[scrapeBrandFromUrl] Content images: ${contentImages.length}, Icons: ${iconImages.length}`);
  console.log(`[scrapeBrandFromUrl] Final images to return: ${images.length}`);
  if (contentImages.length > 0) {
    console.log(`[scrapeBrandFromUrl] Sample content images:`, contentImages.slice(0, 3).map(i => i.src));
  }
  if (images.length === 0) {
    console.log(`[scrapeBrandFromUrl] No images found! Total img tags: ${$('img').length}`);
  }

  // Extract business data (Instagram, booking, services, vibe, etc.) - inline to avoid module issues
  const businessData: ExtractedBusinessData = {
    instagramHandle: null,
    booking: { method: null, url: null, phone: null },
    services: [],
    vibe: null,
    tagline: null,
    brandValues: [],
    brandAesthetic: [],
  };

  try {
    // Extract Instagram handle
    const instaLinks: string[] = [];
    $('a[href*="instagram.com"]').each((_, el) => {
      const href = $(el).attr('href') || '';
      instaLinks.push(href);
    });
    for (const link of instaLinks) {
      const match = link.match(/instagram\.com\/([a-zA-Z0-9_.]+)\/?(?:\?|$|#)?/);
      if (match && match[1] && !['p', 'reel', 'stories', 'explore', 'accounts', 'direct'].includes(match[1].toLowerCase())) {
        businessData.instagramHandle = `@${match[1]}`;
        break;
      }
    }

    // Extract booking info
    const bookingSelectors = ['a[href*="book"]', 'a[href*="appointment"]', '.book-now', '.booking-button'];
    for (const selector of bookingSelectors) {
      try {
        const el = $(selector).first();
        if (el.length) {
          const href = el.attr('href');
          if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
            try {
              businessData.booking.url = new URL(href, url).href;
              businessData.booking.method = 'link';
              break;
            } catch {
              businessData.booking.url = href;
              businessData.booking.method = 'link';
              break;
            }
          }
        }
      } catch { /* ignore selector errors */ }
    }

    // Extract tagline from meta description
    const metaDesc = cleanText($('meta[name="description"]').attr('content'));
    if (metaDesc && metaDesc.length > 10 && metaDesc.length < 200) {
      businessData.tagline = metaDesc;
    }

    // Infer vibe from colors
    const hasBlackWhite = palette.some((c: string) => c === '#000000' || c === '#FFFFFF' || c.toLowerCase() === '#ffffff');
    const hasPink = palette.some((c: string) => c.toLowerCase().match(/#f[a-f][0-9a-f]{4}/));
    if (hasPink) businessData.vibe = 'girly';
    else if (hasBlackWhite) businessData.vibe = 'clean';

  } catch (error) {
    console.warn('[scrapeBrandFromUrl] Error extracting business data:', error);
  }

  console.log(`[scrapeBrandFromUrl] Business data extracted:`, {
    instagram: businessData.instagramHandle,
    booking: businessData.booking.method,
    services: businessData.services.length,
    vibe: businessData.vibe,
  });

  return {
    brand_name: cleanText($('title').first().text()) || null,
    logo_url: logoUrl,
    summary,
    textSample: aiContext || cleanText($('body').text()).slice(0, MAX_HIGHLIGHT_TEXT),
    palette,
    primary_colour: palette[0] || null,
    secondary_colour: palette[1] || null,
    images,
    potentialLogos,
    fonts: fonts.slice(0, 5),
    businessData,
    html,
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

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${openaiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.4,
      messages: [
        {
          role: 'system',
          content: 'You are a brand strategist. Respond ONLY with minified JSON. Never include markdown fences.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI error: ${errorText}`);
  }

  const completion = await response.json();
  const content = completion.choices?.[0]?.message?.content ?? '';
  const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();

  return JSON.parse(cleaned);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing authorization header');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const websiteInput = typeof body?.website_url === 'string' ? body.website_url.trim() : '';
    const debugEnabled = Boolean(body?.debug);
    if (!name) throw new Error('Workspace name is required');
    if (!websiteInput) throw new Error('Website URL is required');

    const website_url = normalizeUrl(websiteInput);

    const { data: workspace, error: workspaceError } = await supabase
      .from('workspaces')
      .insert({ name, owner_id: user.id, website_url })
      .select()
      .single();

    if (workspaceError || !workspace) {
      throw new Error(`Failed to create workspace: ${workspaceError?.message ?? 'Unknown error'}`);
    }

    const warnings: string[] = [];
    let scraped: ScrapeResult | null = null;
    let aiInsights: AiBrandInsights | null = null;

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

    const colours = Array.from(
      new Set([...(aiInsights?.colours ?? []), ...(scraped?.palette ?? [])]),
    ).filter(Boolean);
    const values = aiInsights?.values ?? [];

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
    };

    const { data: brandSettings, error: brandError } = await supabase
      .from('brand_settings')
      .insert(brandPayload)
      .select()
      .single();

    if (brandError) {
      warnings.push(`Workspace created but brand settings failed to save: ${brandError.message}`);
    }

    const { error: voiceError } = await supabaseAdmin
      .from('brand_voice')
      .upsert(
        {
          workspace_id: workspace.id,
          tone: aiInsights?.tone_of_voice || null,
          bio: aiInsights?.summary || null,
          audience: aiInsights?.audience || null,
          keywords: [],
          competitors: [],
        },
        { onConflict: 'workspace_id' },
      );

    if (voiceError) {
      warnings.push(`Workspace created but brand voice failed to save: ${voiceError.message}`);
    }

    const uploadedImageUrls: string[] = [];
    let uploadedLogoUrl: string | null = null;
    const logoUrlToUpload = aiInsights?.logo_url || scraped?.logo_url || null;

    if (logoUrlToUpload) {
      const logoExt = getExtensionFromUrl(logoUrlToUpload);
      const logoPath = `${workspace.id}/logo-scan.${logoExt}`;
      uploadedLogoUrl = await uploadRemoteImageToStorage(supabaseAdmin, logoUrlToUpload, logoPath);
    }

    let crawledImages: { src: string; alt: string }[] = [];
    let crawlDebug: unknown = null;
    if (debugEnabled) {
      const result = await scrapeSiteImagesWithDebug({
        startUrl: website_url,
        maxPages: 6,
        sameDomainOnly: true,
      });
      crawledImages = result.images;
      crawlDebug = result.debug;
    } else {
      crawledImages = await scrapeSiteImages({
        startUrl: website_url,
        maxPages: 6,
        sameDomainOnly: true,
      });
    }
    const imagesFromSite = crawledImages.length > 0 ? crawledImages : scraped?.images || [];

    let mergedImages: string[] = [];
    if (imagesFromSite.length) {
      const imagesToSave = selectSpread(imagesFromSite, MAX_SAVED_IMAGES);
      const finalImageUrls: string[] = [];
      for (let i = 0; i < imagesToSave.length; i++) {
        const sourceUrl = imagesToSave[i]?.src;
        if (!sourceUrl) continue;
        const ext = getExtensionFromUrl(sourceUrl);
        const path = `${workspace.id}/images/scrape-${i + 1}.${ext}`;
        const uploaded = await uploadRemoteImageToStorage(supabaseAdmin, sourceUrl, path);
        finalImageUrls.push(uploaded || sourceUrl);
      }
      mergedImages = finalImageUrls;
    } else {
      const fallbackImages = imagesFromSite.map((img) => img.src).filter(Boolean);
      mergedImages = selectSpread(fallbackImages, MAX_SAVED_IMAGES);
    }
    // Get fonts from scraped data
    const extractedFonts = scraped?.fonts || [];
    
    const { error: assetsError } = await supabaseAdmin
      .from('brand_assets')
      .upsert(
        {
          workspace_id: workspace.id,
          logo_url: uploadedLogoUrl || brandPayload.logo_url,
          images: mergedImages,
          colours,
          fonts: extractedFonts,
        },
        { onConflict: 'workspace_id' },
      );

    if (assetsError) {
      warnings.push(`Workspace created but brand assets failed to save: ${assetsError.message}`);
    }

    // Auto-populate brand_kit with extracted business data
    const businessData = scraped?.businessData;
    if (businessData) {
      const { error: brandKitError } = await supabaseAdmin
        .from('brand_kit')
        .upsert(
          {
            workspace_id: workspace.id,
            handle: businessData.instagramHandle || null,
            location_enabled: false,
            location_text: null,
            booking_method: businessData.booking.method || null,
            booking_url: businessData.booking.url || null,
            services: businessData.services.length > 0 ? businessData.services : [],
            vibe: businessData.vibe || null,
          },
          { onConflict: 'workspace_id' },
        );

      if (brandKitError) {
        console.warn(`Brand kit upsert warning: ${brandKitError.message}`);
        // Don't add to warnings - brand_kit is optional enhancement
      } else {
        console.log('[create-workspace-with-scrape] Brand kit saved successfully');
      }
    }

    const success = !brandError && warnings.length === 0;
    const message = success
      ? 'Workspace created and brand details captured.'
      : 'Workspace created. Please complete Brand DNA manually.';

    // Include scraped images in response
    const scrapedImages = crawledImages.length > 0 ? crawledImages : scraped?.images || [];
    const scrapedLogos = scraped?.potentialLogos || [];
    
    console.log(`[create-workspace-with-scrape] Returning ${scrapedImages.length} images, ${scrapedLogos.length} logos`);

    // Build comprehensive response with all extracted data
    const extractedBusinessData = scraped?.businessData || null;
    
    return new Response(
      JSON.stringify({
        success,
        message,
        workspace,
        brandSettings: brandSettings || null,
        warnings,
        scraped_images: scrapedImages,
        crawl_debug: debugEnabled ? crawlDebug : null,
        potential_logos: scrapedLogos,
        // New enhanced data
        fonts: scraped?.fonts || [],
        business_data: extractedBusinessData ? {
          instagram_handle: extractedBusinessData.instagramHandle,
          booking: extractedBusinessData.booking,
          services: extractedBusinessData.services,
          vibe: extractedBusinessData.vibe,
          tagline: extractedBusinessData.tagline,
          brand_values: extractedBusinessData.brandValues,
          brand_aesthetic: extractedBusinessData.brandAesthetic,
        } : null,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('create-workspace-with-scrape error:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unexpected error',
      }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
