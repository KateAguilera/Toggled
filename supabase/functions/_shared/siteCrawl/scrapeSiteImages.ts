import { load } from 'npm:cheerio@1.0.0-rc.12';

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

const PREFERRED_PATH_HINTS = [
  'about',
  'services',
  'gallery',
  'portfolio',
  'work',
  'projects',
  'pricing',
  'contact',
  'team',
];

interface ImageCandidate {
  src: string;
  alt: string;
}

interface CrawlOptions {
  startUrl: string;
  maxPages?: number;
  sameDomainOnly?: boolean;
}

const normalizeUrl = (href: string, baseUrl: string) => {
  try {
    if (href.startsWith('//')) {
      const base = new URL(baseUrl);
      return `${base.protocol}${href}`;
    }
    if (/^[a-z0-9.-]+\.[a-z]{2,}\/.+/i.test(href)) {
      return new URL(`https://${href}`).href;
    }
    return new URL(href, baseUrl).href;
  } catch {
    return null;
  }
};

const normalizeHostname = (hostname: string) =>
  hostname.replace(/^www\./, '').replace(/\.$/, '').toLowerCase();

const isSameDomain = (url: string, root: string) => {
  try {
    const target = normalizeHostname(new URL(url).hostname);
    const rootHost = normalizeHostname(new URL(root).hostname);
    return target === rootHost;
  } catch {
    return false;
  }
};

const scoreLink = (href: string) => {
  const lower = href.toLowerCase();
  let score = 0;
  for (const hint of PREFERRED_PATH_HINTS) {
    if (lower.includes(hint)) score += 10;
  }
  if (lower.includes('blog')) score -= 3;
  if (lower.includes('privacy') || lower.includes('terms')) score -= 5;
  return score;
};

const isLikelyIcon = (src: string, alt: string, width: number, height: number, className: string): boolean => {
  const srcLower = src.toLowerCase();
  const altLower = alt.toLowerCase();
  const classLower = className.toLowerCase();

  if (width > 0 && height > 0 && width < 80 && height < 80) return true;
  if (srcLower.includes('/icon') || srcLower.includes('icon-') || srcLower.includes('icons/')) return true;
  if (srcLower.includes('favicon') || srcLower.includes('sprite')) return true;
  if (srcLower.includes('/ui/') || srcLower.includes('/btn/') || srcLower.includes('button')) return true;
  if (srcLower.includes('arrow') || srcLower.includes('chevron') || srcLower.includes('caret')) return true;
  if (srcLower.includes('close') || srcLower.includes('menu') || srcLower.includes('hamburger')) return true;
  if (srcLower.includes('search') || srcLower.includes('magnif')) return true;
  if (srcLower.includes('check') || srcLower.includes('tick') || srcLower.includes('bullet')) return true;
  if (srcLower.includes('linkedin') || srcLower.includes('facebook') || srcLower.includes('twitter')) return true;
  if (srcLower.includes('instagram') || srcLower.includes('youtube') || srcLower.includes('tiktok')) return true;
  if (srcLower.includes('social')) return true;
  if (classLower.includes('icon') || classLower.includes('svg-icon')) return true;
  if (srcLower.includes('-16') || srcLower.includes('-24') || srcLower.includes('-32')) return true;
  if (srcLower.includes('_16') || srcLower.includes('_24') || srcLower.includes('_32')) return true;
  if (altLower.includes('logo')) return true;
  return false;
};

const parseSrcset = (value: string) =>
  value
    .split(',')
    .map((part) => part.trim().split(' ')[0])
    .filter(Boolean);

const extractUrlsFromStyle = (style: string) => {
  const urls: string[] = [];
  const regex = /url\((["']?)([^"')]+)\1\)/gi;
  let match = regex.exec(style);
  while (match) {
    urls.push(match[2]);
    match = regex.exec(style);
  }
  return urls;
};

const extractUrlsByRegex = (html: string) => {
  const urls: string[] = [];
  const regex =
    /(?:(?:https?:)?\/\/)?[a-z0-9.-]+\.[a-z]{2,}(?:\/[^"'\\s>]+?\.(?:jpg|jpeg|png|webp|gif|svg))(?:\?[^"'\\s>]*)?/gi;
  let match = regex.exec(html);
  while (match) {
    urls.push(match[0]);
    match = regex.exec(html);
  }
  return urls;
};

const extractLinkedAssets = (html: string, pageUrl: string) => {
  const $ = load(html);
  const assets: string[] = [];
  $('script[src]').each((_, el) => {
    const src = $(el).attr('src') || '';
    const normalized = normalizeUrl(src, pageUrl);
    if (normalized) assets.push(normalized);
  });
  $('link[rel="stylesheet"][href]').each((_, el) => {
    const href = $(el).attr('href') || '';
    const normalized = normalizeUrl(href, pageUrl);
    if (normalized) assets.push(normalized);
  });
  return Array.from(new Set(assets));
};

const fetchTextWithTimeout = async (url: string, timeoutMs: number, maxChars: number) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/css,application/javascript,text/plain,*/*;q=0.1',
      },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const text = await response.text();
    return text.length > maxChars ? text.slice(0, maxChars) : text;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

interface CrawlDebugInfo {
  pages: Array<{ url: string; status: number; imageCount: number }>;
  assetScanUsed: boolean;
  assetsScanned: string[];
  totalImages: number;
}

const extractImagesFromHtml = (html: string, pageUrl: string): ImageCandidate[] => {
  const $ = load(html);
  const images: ImageCandidate[] = [];

  $('img').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src') || '';
    const alt = $(el).attr('alt') || '';
    const className = $(el).attr('class') || '';
    const width = Number($(el).attr('width')) || 0;
    const height = Number($(el).attr('height')) || 0;
    if (!src) return;

    const normalized = normalizeUrl(src, pageUrl);
    if (!normalized) return;

    if (isLikelyIcon(normalized, alt, width, height, className)) return;
    images.push({ src: normalized, alt });

    const srcset = $(el).attr('srcset') || $(el).attr('data-srcset') || '';
    if (srcset) {
      parseSrcset(srcset).forEach((candidate) => {
        const normalizedSet = normalizeUrl(candidate, pageUrl);
        if (!normalizedSet) return;
        if (isLikelyIcon(normalizedSet, alt, width, height, className)) return;
        images.push({ src: normalizedSet, alt });
      });
    }
  });

  $('source').each((_, el) => {
    const srcset = $(el).attr('srcset') || '';
    if (!srcset) return;
    parseSrcset(srcset).forEach((candidate) => {
      const normalizedSet = normalizeUrl(candidate, pageUrl);
      if (!normalizedSet) return;
      images.push({ src: normalizedSet, alt: '' });
    });
  });

  $('[style]').each((_, el) => {
    const style = $(el).attr('style') || '';
    extractUrlsFromStyle(style).forEach((candidate) => {
      const normalizedSet = normalizeUrl(candidate, pageUrl);
      if (!normalizedSet) return;
      images.push({ src: normalizedSet, alt: '' });
    });
  });

  extractUrlsByRegex(html).forEach((candidate) => {
    const normalizedSet = normalizeUrl(candidate, pageUrl);
    if (!normalizedSet) return;
    images.push({ src: normalizedSet, alt: '' });
  });

  return images;
};

const extractCandidateLinks = (html: string, pageUrl: string) => {
  const $ = load(html);
  const links: string[] = [];
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') || '';
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    const normalized = normalizeUrl(href, pageUrl);
    if (!normalized) return;
    links.push(normalized);
  });
  return links;
};

const crawlImages = async (options: CrawlOptions) => {
  const { startUrl, maxPages = 5, sameDomainOnly = true } = options;
  const visited = new Set<string>();
  const imageMap = new Map<string, string>();
  const assetLinks = new Set<string>();
  const debug: CrawlDebugInfo = { pages: [], assetScanUsed: false, assetsScanned: [], totalImages: 0 };

  const MIN_IMAGE_THRESHOLD = 10;
  const MAX_ASSET_FETCH = 6;
  const MAX_ASSET_CHARS = 400000;
  const ASSET_TIMEOUT_MS = 4000;

  const buildCommonPageSeeds = (rootUrl: string) => {
    const paths = [
      '/gallery',
      '/services',
      '/about',
      '/contact',
      '/pricing',
      '/portfolio',
      '/work',
    ];
    return paths
      .map((p) => normalizeUrl(p, rootUrl))
      .filter((u): u is string => Boolean(u))
      .filter((u) => (sameDomainOnly ? isSameDomain(u, rootUrl) : true));
  };

  const fetchHtml = async (url: string) => {
    const response = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    const status = response.status;
    if (!response.ok) return { html: null, status };
    const html = await response.text();
    return { html, status };
  };

  const rootResult = await fetchHtml(startUrl);
  const rootHtml = rootResult?.html;
  if (!rootHtml) return { images: [], debug };

  const candidateLinks = extractCandidateLinks(rootHtml, startUrl)
    .filter((url) => (sameDomainOnly ? isSameDomain(url, startUrl) : true));

  const rankedLinks = candidateLinks
    .map((url) => ({ url, score: scoreLink(url) }))
    .sort((a, b) => b.score - a.score)
    .map((item) => item.url);

  const seeded = buildCommonPageSeeds(startUrl);
  const pagesToFetch = [startUrl, ...seeded, ...rankedLinks]
    .filter((url, index, self) => self.indexOf(url) === index)
    .slice(0, maxPages);

  for (const url of pagesToFetch) {
    if (visited.has(url)) continue;
    visited.add(url);
    const result = url === startUrl ? rootResult : await fetchHtml(url);
    const html = result?.html;
    const status = result?.status ?? 0;
    if (!html) {
      debug.pages.push({ url, status, imageCount: 0 });
      continue;
    }
    const images = extractImagesFromHtml(html, url);
    images.forEach((img) => {
      if (!imageMap.has(img.src)) imageMap.set(img.src, img.alt || '');
    });
    extractLinkedAssets(html, url).forEach((assetUrl) => assetLinks.add(assetUrl));
    debug.pages.push({ url, status, imageCount: images.length });
  }

  if (imageMap.size < MIN_IMAGE_THRESHOLD && assetLinks.size > 0) {
    debug.assetScanUsed = true;
    const assetsToFetch = Array.from(assetLinks).slice(0, MAX_ASSET_FETCH);
    debug.assetsScanned = assetsToFetch;
    for (const assetUrl of assetsToFetch) {
      const text = await fetchTextWithTimeout(assetUrl, ASSET_TIMEOUT_MS, MAX_ASSET_CHARS);
      if (!text) continue;
      extractUrlsByRegex(text).forEach((candidate) => {
        const normalized = normalizeUrl(candidate, startUrl);
        if (!normalized) return;
        if (!imageMap.has(normalized)) imageMap.set(normalized, '');
      });
    }
  }

  const images = Array.from(imageMap.entries()).map(([src, alt]) => ({ src, alt }));
  debug.totalImages = images.length;
  return { images, debug };
};

export async function scrapeSiteImages(options: CrawlOptions): Promise<ImageCandidate[]> {
  const { images } = await crawlImages(options);
  return images;
}

export async function scrapeSiteImagesWithDebug(
  options: CrawlOptions,
): Promise<{ images: ImageCandidate[]; debug: CrawlDebugInfo }> {
  return crawlImages(options);
}

