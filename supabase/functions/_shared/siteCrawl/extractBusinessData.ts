import { load } from 'npm:cheerio@1.0.0-rc.12';

export interface ServiceItem {
  name: string;
  price: string;
}

export interface BookingInfo {
  method: 'link' | 'phone' | 'dm' | null;
  url: string | null;
  phone: string | null;
}

export type VibeType = 'clean' | 'luxury' | 'girly' | 'modern' | 'bold';

export interface ExtractedBusinessData {
  instagramHandle: string | null;
  booking: BookingInfo;
  services: ServiceItem[];
  vibe: VibeType | null;
  tagline: string | null;
  brandValues: string[];
  brandAesthetic: string[];
}

const BOOKING_PLATFORMS = [
  'bookinbeautiful',
  'calendly',
  'acuity',
  'booksy',
  'fresha',
  'vagaro',
  'square',
  'schedulicity',
  'setmore',
  'simplybook',
  'treatwell',
  'mindbody',
  'styleseat',
  'gloss',
  'appointy',
  'timely',
];

const VIBE_KEYWORDS = {
  luxury: ['luxury', 'luxurious', 'premium', 'exclusive', 'bespoke', 'elegant', 'sophisticated', 'high-end', 'opulent', 'lavish'],
  girly: ['girly', 'pink', 'cute', 'glam', 'sparkle', 'princess', 'feminine', 'pretty', 'fabulous', 'slay', 'queen', 'diva'],
  clean: ['minimal', 'minimalist', 'clean', 'simple', 'modern', 'sleek', 'contemporary', 'fresh'],
  modern: ['modern', 'innovative', 'cutting-edge', 'trendy', 'stylish', 'chic'],
  bold: ['bold', 'edgy', 'fierce', 'dramatic', 'statement', 'vibrant', 'powerful'],
};

const BRAND_VALUE_KEYWORDS = [
  'quality', 'professional', 'experienced', 'passion', 'passionate', 'care', 'attention',
  'detail', 'precision', 'skill', 'expertise', 'trust', 'trusted', 'reliable', 'friendly',
  'welcoming', 'relaxing', 'comfortable', 'personalized', 'custom', 'bespoke', 'luxury',
  'affordable', 'value', 'excellence', 'innovation', 'creative', 'artistic',
];

const AESTHETIC_KEYWORDS = [
  'modern', 'classic', 'vintage', 'retro', 'minimalist', 'bold', 'elegant', 'rustic',
  'industrial', 'bohemian', 'glamorous', 'sophisticated', 'cozy', 'bright', 'dark',
  'neutral', 'colorful', 'monochrome', 'high-contrast', 'soft', 'edgy', 'feminine',
  'masculine', 'luxurious', 'natural', 'organic', 'sleek', 'traditional', 'contemporary',
];

/**
 * Extract Instagram handle from HTML
 */
export function extractInstagramHandle(html: string): string | null {
  try {
    const $ = load(html);
    
    // Method 1: Look for instagram.com links
    const instagramLinks: string[] = [];
    $('a[href*="instagram.com"]').each((_, el) => {
      const href = $(el).attr('href') || '';
      instagramLinks.push(href);
    });
    
    for (const link of instagramLinks) {
      // Match patterns like instagram.com/username or instagram.com/username/
      const match = link.match(/instagram\.com\/([a-zA-Z0-9_.]+)\/?(?:\?|$|#)?/);
      if (match && match[1] && !['p', 'reel', 'stories', 'explore', 'accounts', 'direct'].includes(match[1].toLowerCase())) {
        return `@${match[1]}`;
      }
    }
    
    // Method 2: Look for @username patterns near Instagram mentions
    const bodyText = $('body').text() || '';
    const atHandles = bodyText.match(/@([a-zA-Z0-9_.]{3,30})/g) || [];
    
    // Filter for handles that appear near "instagram" or "insta" mentions
    const lowerBody = bodyText.toLowerCase();
    for (const handle of atHandles) {
      const handleLower = handle.toLowerCase();
      const handleIndex = lowerBody.indexOf(handleLower);
      if (handleIndex > -1) {
        const nearbyText = lowerBody.slice(Math.max(0, handleIndex - 100), handleIndex + 100);
        if (nearbyText.includes('instagram') || nearbyText.includes('insta') || nearbyText.includes('ig')) {
          return handle;
        }
      }
    }
    
    // Method 3: Check meta tags
    const ogInstagram = $('meta[property="instagram:creator"]').attr('content');
    if (ogInstagram) return ogInstagram.startsWith('@') ? ogInstagram : `@${ogInstagram}`;
    
    return atHandles.length > 0 ? atHandles[0] : null;
  } catch (error) {
    console.warn('Error extracting Instagram handle:', error);
    return null;
  }
}

/**
 * Extract booking information from HTML
 */
export function extractBookingInfo(html: string, pageUrl: string): BookingInfo {
  const result: BookingInfo = { method: null, url: null, phone: null };
  
  try {
    const $ = load(html);
    
    // Look for booking links - use safe selectors only (no :contains which can be flaky)
    const bookingSelectors = [
      'a[href*="book"]',
      'a[href*="appointment"]',
      'a[href*="schedule"]',
      '.book-now',
      '.booking-button',
      '[class*="book"]',
    ];
    
    for (const selector of bookingSelectors) {
      try {
        const el = $(selector).first();
        if (el.length) {
          const href = el.attr('href');
          if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
            // Check if it's a known booking platform
            const isBookingPlatform = BOOKING_PLATFORMS.some(platform => 
              href.toLowerCase().includes(platform)
            );
            
            if (isBookingPlatform || href.includes('book') || href.includes('appointment')) {
              try {
                result.url = new URL(href, pageUrl).href;
                result.method = 'link';
                break;
              } catch {
                result.url = href;
                result.method = 'link';
                break;
              }
            }
          }
        }
      } catch {
        // Selector failed, continue
      }
    }
    
    // Look for phone numbers
    const phonePatterns = [
      /\+?1?\s*[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
      /\+44\s?\d{4}\s?\d{6}/g,
      /\+\d{1,3}\s?\d{6,14}/g,
    ];
    
    const bodyText = $('body').text() || '';
    for (const pattern of phonePatterns) {
      const matches = bodyText.match(pattern);
      if (matches && matches.length > 0) {
        result.phone = matches[0].trim();
        if (!result.method) {
          result.method = 'phone';
        }
        break;
      }
    }
    
    // Check for DM booking mentions
    const dmPatterns = ['dm to book', 'dm us', 'message us', 'send us a message', 'dm for'];
    const lowerBody = bodyText.toLowerCase();
    for (const pattern of dmPatterns) {
      if (lowerBody.includes(pattern)) {
        if (!result.method) {
          result.method = 'dm';
        }
        break;
      }
    }
  } catch (error) {
    console.warn('Error extracting booking info:', error);
  }
  
  return result;
}

/**
 * Extract services and prices from HTML
 */
export function extractServices(html: string): ServiceItem[] {
  const $ = load(html);
  const services: ServiceItem[] = [];
  const seenNames = new Set<string>();
  
  // Method 1: Look for JSON-LD structured data
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const json = JSON.parse($(el).html() || '');
      if (json['@type'] === 'Service' || json['@type'] === 'Product') {
        const name = json.name;
        const price = json.offers?.price || json.price;
        if (name && !seenNames.has(name.toLowerCase())) {
          services.push({ name, price: price ? `$${price}` : '' });
          seenNames.add(name.toLowerCase());
        }
      }
      if (Array.isArray(json)) {
        json.forEach((item: any) => {
          if ((item['@type'] === 'Service' || item['@type'] === 'Product') && item.name) {
            if (!seenNames.has(item.name.toLowerCase())) {
              const price = item.offers?.price || item.price;
              services.push({ name: item.name, price: price ? `$${price}` : '' });
              seenNames.add(item.name.toLowerCase());
            }
          }
        });
      }
    } catch {
      // Invalid JSON, skip
    }
  });
  
  // Method 2: Look for price patterns in text
  const pricePattern = /([A-Za-z][A-Za-z\s&\-']+?)(?:\s*[-–:]\s*)?\s*(?:\$|£|€|USD|GBP)?\s*(\d+(?:\.\d{2})?)\s*(?:\$|£|€|USD|GBP)?/g;
  
  // Look in common service containers
  const serviceContainers = [
    '.services', '.pricing', '.menu', '.price-list', '.service-list',
    '[class*="service"]', '[class*="pricing"]', '[class*="menu"]',
    'section', 'article', '.content',
  ];
  
  for (const selector of serviceContainers) {
    try {
      $(selector).each((_, container) => {
        const text = $(container).text();
        let match;
        while ((match = pricePattern.exec(text)) !== null) {
          const name = match[1].trim();
          const price = match[2];
          // Filter out obviously wrong matches
          if (name.length > 2 && name.length < 100 && !seenNames.has(name.toLowerCase())) {
            // Check it's not a date or year
            if (!/^\d+$/.test(name) && !/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(name)) {
              services.push({ name, price: `$${price}` });
              seenNames.add(name.toLowerCase());
            }
          }
        }
      });
    } catch {
      // Selector failed
    }
  }
  
  // Method 3: Look for list items with prices
  $('li, .service-item, .menu-item, tr').each((_, el) => {
    const text = $(el).text();
    const match = text.match(/^([A-Za-z][A-Za-z\s&\-']+?)\s*[-–:.]?\s*(?:\$|£|€)?\s*(\d+(?:\.\d{2})?)/);
    if (match && match[1] && match[2]) {
      const name = match[1].trim();
      if (name.length > 2 && name.length < 80 && !seenNames.has(name.toLowerCase())) {
        services.push({ name, price: `$${match[2]}` });
        seenNames.add(name.toLowerCase());
      }
    }
  });
  
  return services.slice(0, 20); // Limit to 20 services
}

/**
 * Infer vibe from colors, fonts, and content
 */
export function inferVibe(
  html: string,
  colors: string[],
  fonts: string[]
): VibeType | null {
  const $ = load(html);
  const bodyText = $('body').text().toLowerCase();
  
  const scores: Record<VibeType, number> = {
    luxury: 0,
    girly: 0,
    clean: 0,
    modern: 0,
    bold: 0,
  };
  
  // Score based on keywords in content
  for (const [vibe, keywords] of Object.entries(VIBE_KEYWORDS)) {
    for (const keyword of keywords) {
      if (bodyText.includes(keyword)) {
        scores[vibe as VibeType] += 2;
      }
    }
  }
  
  // Score based on colors
  for (const color of colors) {
    const hex = color.toLowerCase();
    // Pink/rose tones = girly
    if (hex.match(/#f[a-f][0-9a-f]{4}/) || hex.match(/#ff[89a-f]/)) {
      scores.girly += 3;
    }
    // Gold/champagne = luxury
    if (hex.match(/#[cd][a-f][a-f][0-9]/i) || hex.match(/#f[def]/i)) {
      scores.luxury += 2;
    }
    // Black/white/gray = clean
    if (hex === '#000000' || hex === '#ffffff' || hex.match(/#[0-3][0-3][0-3]/) || hex.match(/#[cdef][cdef][cdef]/)) {
      scores.clean += 2;
    }
    // Bright saturated colors = bold
    if (hex.match(/#[ef][0-5]/) || hex.match(/#[0-5][ef]/)) {
      scores.bold += 2;
    }
  }
  
  // Score based on fonts
  const fontsLower = fonts.map(f => f.toLowerCase());
  for (const font of fontsLower) {
    // Script/cursive fonts = girly or luxury
    if (font.includes('script') || font.includes('cursive') || font.includes('handwriting') || font.includes('dancing')) {
      scores.girly += 2;
      scores.luxury += 1;
    }
    // Serif fonts = luxury or classic
    if (font.includes('serif') && !font.includes('sans')) {
      scores.luxury += 2;
    }
    if (font.includes('garamond') || font.includes('playfair') || font.includes('cormorant') || font.includes('didot')) {
      scores.luxury += 3;
    }
    // Sans-serif = clean/modern
    if (font.includes('sans') || font.includes('helvetica') || font.includes('inter') || font.includes('roboto')) {
      scores.clean += 1;
      scores.modern += 1;
    }
    // Bold/display fonts
    if (font.includes('bold') || font.includes('black') || font.includes('heavy')) {
      scores.bold += 1;
    }
  }
  
  // Find highest scoring vibe
  const maxScore = Math.max(...Object.values(scores));
  if (maxScore < 3) return null; // Not confident enough
  
  const topVibe = Object.entries(scores).find(([_, score]) => score === maxScore)?.[0] as VibeType;
  return topVibe || null;
}

/**
 * Extract tagline from HTML
 */
export function extractTagline(html: string): string | null {
  const $ = load(html);
  
  // Check meta description
  const metaDesc = $('meta[name="description"]').attr('content');
  if (metaDesc && metaDesc.length > 10 && metaDesc.length < 200) {
    return metaDesc;
  }
  
  // Check OG description
  const ogDesc = $('meta[property="og:description"]').attr('content');
  if (ogDesc && ogDesc.length > 10 && ogDesc.length < 200) {
    return ogDesc;
  }
  
  // Check h1 or first prominent heading
  const h1 = $('h1').first().text().trim();
  if (h1 && h1.length > 5 && h1.length < 150) {
    return h1;
  }
  
  // Check hero section text
  const heroText = $('.hero, [class*="hero"], .banner, [class*="banner"]').first().text().trim();
  if (heroText && heroText.length > 10 && heroText.length < 200) {
    // Get first sentence
    const firstSentence = heroText.split(/[.!?]/)[0];
    if (firstSentence && firstSentence.length > 10) {
      return firstSentence.trim();
    }
  }
  
  return null;
}

/**
 * Extract brand values from content
 */
export function extractBrandValues(html: string): string[] {
  const $ = load(html);
  const bodyText = $('body').text().toLowerCase();
  const values: string[] = [];
  
  for (const keyword of BRAND_VALUE_KEYWORDS) {
    if (bodyText.includes(keyword) && !values.includes(keyword)) {
      // Capitalize first letter
      values.push(keyword.charAt(0).toUpperCase() + keyword.slice(1));
    }
  }
  
  return values.slice(0, 6); // Limit to 6 values
}

/**
 * Extract brand aesthetic descriptors
 */
export function extractBrandAesthetic(html: string, colors: string[], fonts: string[]): string[] {
  const $ = load(html);
  const bodyText = $('body').text().toLowerCase();
  const aesthetics: string[] = [];
  
  // Check for keywords in content
  for (const keyword of AESTHETIC_KEYWORDS) {
    if (bodyText.includes(keyword) && !aesthetics.includes(keyword)) {
      aesthetics.push(keyword);
    }
  }
  
  // Infer from colors
  const hasBlackWhite = colors.some(c => c === '#000000' || c === '#FFFFFF' || c === '#ffffff');
  const hasPink = colors.some(c => c.toLowerCase().match(/#f[a-f][0-9a-f]{4}/));
  const hasDark = colors.some(c => {
    const hex = c.replace('#', '');
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return (r + g + b) / 3 < 80;
  });
  
  if (hasBlackWhite && !aesthetics.includes('high-contrast')) {
    aesthetics.push('high-contrast');
  }
  if (hasDark && !aesthetics.includes('sophisticated')) {
    aesthetics.push('sophisticated');
  }
  if (hasPink && !aesthetics.includes('feminine')) {
    aesthetics.push('feminine');
  }
  
  // Infer from fonts
  const fontsLower = fonts.map(f => f.toLowerCase()).join(' ');
  if (fontsLower.includes('serif') && !fontsLower.includes('sans') && !aesthetics.includes('classic')) {
    aesthetics.push('classic');
  }
  if ((fontsLower.includes('sans') || fontsLower.includes('inter') || fontsLower.includes('roboto')) && !aesthetics.includes('modern')) {
    aesthetics.push('modern');
  }
  
  return aesthetics.slice(0, 5);
}

/**
 * Main function to extract all business data from HTML
 */
export function extractBusinessData(
  html: string,
  pageUrl: string,
  colors: string[] = [],
  fonts: string[] = []
): ExtractedBusinessData {
  // Default empty result
  const defaultResult: ExtractedBusinessData = {
    instagramHandle: null,
    booking: { method: null, url: null, phone: null },
    services: [],
    vibe: null,
    tagline: null,
    brandValues: [],
    brandAesthetic: [],
  };

  if (!html) {
    return defaultResult;
  }

  try {
    return {
      instagramHandle: extractInstagramHandle(html),
      booking: extractBookingInfo(html, pageUrl),
      services: extractServices(html),
      vibe: inferVibe(html, colors, fonts),
      tagline: extractTagline(html),
      brandValues: extractBrandValues(html),
      brandAesthetic: extractBrandAesthetic(html, colors, fonts),
    };
  } catch (error) {
    console.warn('Error extracting business data:', error);
    return defaultResult;
  }
}

