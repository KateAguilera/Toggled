import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { DOMParser } from 'https://deno.land/x/deno_dom@v0.1.38/deno-dom-wasm.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { validateUUID, AuthError } from '../_shared/auth-utils.ts';

const corsHeaders = getCorsHeaders();

interface ScrapedData {
  title: string;
  description: string;
  images: string[];
  logoUrl: string | null;
  logoUrls: string[];
  textContent: string;
  colors: string[];
  fonts: string[];
}

// Helper function to convert RGB to hex
function rgbToHex(rgb: string): string {
  const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return '';
  const r = parseInt(match[1]);
  const g = parseInt(match[2]);
  const b = parseInt(match[3]);
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}

// Helper function to check if image is likely a logo
function isLikelyLogo(src: string, alt: string, className: string, width?: number, height?: number): boolean {
  const srcLower = src.toLowerCase();
  const altLower = alt.toLowerCase();
  const classLower = className.toLowerCase();
  
  // Keyword filtering
  const logoKeywords = ['logo', 'favicon', 'icon', 'brandmark', 'symbol', 'mark', 'sprite'];
  const hasLogoKeyword = logoKeywords.some(keyword => 
    srcLower.includes(keyword) || altLower.includes(keyword) || classLower.includes(keyword)
  );
  
  // SVG logos (unless clearly content)
  const isSvgLogo = srcLower.endsWith('.svg') && hasLogoKeyword;
  
  // Dimension check (favicon-sized)
  const isTooSmall = !!(width && height && width < 80 && height < 80);
  
  return hasLogoKeyword || isSvgLogo || isTooSmall;
}

interface ImageData {
  url: string;
  width?: number;
  height?: number;
  src: string;
  alt: string;
  className: string;
}

async function scrapeWebsite(url: string): Promise<ScrapedData> {
  console.log('=== DEEP WEBSITE CRAWL STARTED ===');
  console.log('Target URL:', url);
  
  // Ensure URL has protocol
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }

  // SSRF protection - block internal networks
  try {
    const parsedUrl = new URL(url);

    // Only allow http/https protocols
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error('URLs pointing to internal networks are not allowed');
    }

    const hostname = parsedUrl.hostname.toLowerCase();
    const blocked = /^(localhost|127\.|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|169\.254\.|0\.|metadata\.google)/i;
    // Also block IPv6 private/loopback addresses
    const blockedIPv6 = /^(::1|fc|fd|fe80)/i;
    if (blocked.test(hostname) || blockedIPv6.test(hostname) || hostname === '[::1]') {
      throw new Error('URLs pointing to internal networks are not allowed');
    }
  } catch (e) {
    if (e instanceof Error && e.message.includes('internal networks')) throw e;
    throw new Error('Invalid URL');
  }

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; BrandDNA/1.0)',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch website: ${response.status}`);
  }

  const html = await response.text();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  
  if (!doc) {
    throw new Error('Failed to parse HTML');
  }

  console.log('HTML parsed, starting full DOM extraction...');

  // === PHASE 1: BASIC METADATA ===
  const title = doc.querySelector('title')?.textContent || '';
  const metaDesc = doc.querySelector('meta[name="description"]');
  const description = metaDesc ? (metaDesc as any).getAttribute('content') || '' : '';
  
  console.log('Metadata extracted:', { title, descriptionLength: description.length });

  // === PHASE 2: COMPREHENSIVE IMAGE EXTRACTION ===
  console.log('Starting comprehensive image extraction...');
  const allImages: ImageData[] = [];
  
  // 2.1: Extract from <img> tags
  const imgElements = doc.querySelectorAll('img');
  console.log(`Found ${imgElements.length} <img> elements`);
  
  imgElements.forEach((img) => {
    const src = (img as any).getAttribute?.('src') || (img as any).getAttribute?.('data-src');
    const alt = (img as any).getAttribute?.('alt') || '';
    const className = (img as any).getAttribute?.('class') || '';
    const width = parseInt((img as any).getAttribute?.('width') || '0');
    const height = parseInt((img as any).getAttribute?.('height') || '0');
    
    if (src) {
      try {
        const absoluteUrl = new URL(src, url).href;
        allImages.push({
          url: absoluteUrl,
          width: width || undefined,
          height: height || undefined,
          src,
          alt,
          className
        });
      } catch (e) {
        // Invalid URL
      }
    }
  });

  // 2.2: Extract from <picture> and <source> elements
  const pictureElements = doc.querySelectorAll('picture source, source');
  console.log(`Found ${pictureElements.length} <picture>/<source> elements`);
  
  pictureElements.forEach((source) => {
    const srcset = (source as any).getAttribute?.('srcset');
    if (srcset) {
      const urls = srcset.split(',').map((s: string) => s.trim().split(' ')[0]);
      urls.forEach((src: string) => {
        try {
          const absoluteUrl = new URL(src, url).href;
          allImages.push({
            url: absoluteUrl,
            src,
            alt: '',
            className: ''
          });
        } catch (e) {
          // Invalid URL
        }
      });
    }
  });

  // 2.3: Extract from inline background-image styles
  const elementsWithStyle = doc.querySelectorAll('[style*="background"]');
  console.log(`Found ${elementsWithStyle.length} elements with background styles`);
  
  elementsWithStyle.forEach((el) => {
    const style = (el as any).getAttribute('style') || '';
    const bgMatches = style.matchAll(/url\(['"]?([^'")]+)['"]?\)/g);
    for (const match of bgMatches) {
      try {
        const absoluteUrl = new URL(match[1], url).href;
        allImages.push({
          url: absoluteUrl,
          src: match[1],
          alt: '',
          className: (el as any).getAttribute?.('class') || ''
        });
      } catch (e) {
        // Invalid URL
      }
    }
  });

  // 2.4: Extract from CSS <style> tags
  const styleTags = doc.querySelectorAll('style');
  console.log(`Found ${styleTags.length} <style> tags`);
  
  styleTags.forEach((styleTag) => {
    const cssText = styleTag.textContent || '';
    const bgMatches = cssText.matchAll(/background(?:-image)?:\s*url\(['"]?([^'")]+)['"]?\)/g);
    for (const match of bgMatches) {
      try {
        const absoluteUrl = new URL(match[1], url).href;
        allImages.push({
          url: absoluteUrl,
          src: match[1],
          alt: '',
          className: ''
        });
      } catch (e) {
        // Invalid URL
      }
    }
  });

  // Remove duplicates
  const uniqueImages = Array.from(new Map(allImages.map(img => [img.url, img])).values());
  console.log(`Total unique images found: ${uniqueImages.length}`);

  // === PHASE 3: LOGO DETECTION ===
  console.log('Starting logo detection...');
  const logoImages: ImageData[] = [];
  
  // Find images in header/nav
  const headerLogos = doc.querySelectorAll('header img, nav img, [class*="header" i] img, [class*="navbar" i] img');
  headerLogos.forEach((img) => {
    const src = (img as any).getAttribute?.('src');
    if (src) {
      try {
        const absoluteUrl = new URL(src, url).href;
        const matchingImage = uniqueImages.find(i => i.url === absoluteUrl);
        if (matchingImage && !logoImages.find(l => l.url === absoluteUrl)) {
          logoImages.push(matchingImage);
        }
      } catch (e) {
        // Invalid URL
      }
    }
  });

  // Find images with logo-related attributes
  uniqueImages.forEach((img) => {
    if (isLikelyLogo(img.src, img.alt, img.className, img.width, img.height)) {
      if (!logoImages.find(l => l.url === img.url)) {
        logoImages.push(img);
      }
    }
  });

  const logoUrls = logoImages.slice(0, 5).map(img => img.url);
  console.log(`Logos detected: ${logoUrls.length}`);
  console.log('Logo URLs:', logoUrls);

  // === PHASE 4: CONTENT IMAGE FILTERING ===
  console.log('Filtering content images...');
  const logoUrlSet = new Set(logoUrls);
  let contentImages = uniqueImages.filter(img => {
    // Exclude logos
    if (logoUrlSet.has(img.url)) return false;
    
    // Exclude based on logo detection rules
    if (isLikelyLogo(img.src, img.alt, img.className, img.width, img.height)) return false;
    
    // Prefer landscape/wide images (width > 300px if available)
    if (img.width && img.width < 300) return false;
    
    return true;
  });

  console.log(`Content images after filtering: ${contentImages.length}`);
  
  // Sort by size (prefer larger images)
  contentImages.sort((a, b) => {
    const sizeA = (a.width || 0) * (a.height || 0);
    const sizeB = (b.width || 0) * (b.height || 0);
    return sizeB - sizeA;
  });

  const finalContentImages = contentImages.slice(0, 10).map(img => img.url);
  console.log(`Final content images selected: ${finalContentImages.length}`);

  // === PHASE 5: ENHANCED COLOR EXTRACTION ===
  console.log('Starting enhanced color extraction...');
  const rawColors: string[] = [];

  // 5.1: Theme color
  const themeColorEl = doc.querySelector('meta[name="theme-color"]');
  const themeColor = themeColorEl ? (themeColorEl as any).getAttribute('content') : null;
  if (themeColor) {
    rawColors.push(themeColor);
    console.log('Theme color found:', themeColor);
  }

  // 5.2: ALL CSS variables from style tags (broader search)
  styleTags.forEach((styleTag) => {
    const cssText = styleTag.textContent || '';
    // Look for ANY CSS variable with a color value
    const varMatches = cssText.matchAll(/--[^:]*:\s*([^;]+);/gi);
    for (const match of varMatches) {
      const colorValue = match[1].trim();
      if (colorValue.startsWith('#') || colorValue.startsWith('rgb') || colorValue.startsWith('hsl')) {
        rawColors.push(colorValue);
      }
    }
    
    // Also extract any hex/rgb colors from CSS rules
    const colorMatches = cssText.matchAll(/(background-color|color|border-color|fill|stroke):\s*([^;{}]+)/gi);
    for (const match of colorMatches) {
      const colorValue = match[2].trim();
      if (colorValue.startsWith('#') || colorValue.startsWith('rgb') || colorValue.startsWith('hsl')) {
        rawColors.push(colorValue);
      }
    }
  });

  // 5.3: Inline styles from ALL elements (more comprehensive)
  const allElements = doc.querySelectorAll('*');
  let elementCount = 0;
  allElements.forEach((el) => {
    if (elementCount > 500) return; // Limit to first 500 elements for performance
    elementCount++;
    
    const style = (el as any).getAttribute('style') || '';
    const colorMatches = style.match(/#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3}|rgb\([^)]+\)|rgba\([^)]+\)|hsl\([^)]+\)/gi);
    if (colorMatches) {
      rawColors.push(...colorMatches);
    }
  });

  console.log(`Raw colors extracted: ${rawColors.length}`);

  // 5.4: Convert all to hex and deduplicate
  const hexColors = new Set<string>();
  rawColors.forEach(color => {
    let hex = color;
    if (color.startsWith('rgb')) {
      hex = rgbToHex(color);
    }
    // Note: Skip hsl conversion for now as it's complex, AI will handle it
    if (hex.match(/^#[0-9A-Fa-f]{6}$/)) {
      hexColors.add(hex.toUpperCase());
    } else if (hex.match(/^#[0-9A-Fa-f]{3}$/)) {
      // Expand 3-digit hex
      const expanded = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
      hexColors.add(expanded.toUpperCase());
    }
  });

  // Filter out pure white, pure black, and very light grays (likely backgrounds)
  const filteredColors = Array.from(hexColors).filter(color => {
    return color !== '#FFFFFF' && color !== '#000000' && 
           color !== '#FAFAFA' && color !== '#F5F5F5' &&
           color !== '#EEEEEE' && color !== '#E0E0E0';
  });

  const extractedColors = filteredColors;
  console.log(`Unique hex colors: ${extractedColors.length}`);
  console.log('Color palette preview:', extractedColors.slice(0, 15));

  // === PHASE 6: FONT EXTRACTION ===
  console.log('Starting font extraction...');
  const extractedFonts = new Set<string>();

  // 6.1: Google Fonts from link tags
  const fontLinks = doc.querySelectorAll('link[href*="fonts.googleapis.com"]');
  fontLinks.forEach((link) => {
    const href = (link as any).getAttribute('href') || '';
    const familyMatches = href.matchAll(/family=([^:&]+)/g);
    for (const match of familyMatches) {
      const fontName = decodeURIComponent(match[1]).replace(/\+/g, ' ');
      extractedFonts.add(fontName);
    }
  });

  // 6.2: Fonts from style tags
  styleTags.forEach((styleTag) => {
    const cssText = styleTag.textContent || '';
    const fontMatches = cssText.matchAll(/font-family:\s*([^;{}]+)/g);
    for (const match of fontMatches) {
      const fonts = match[1].split(',');
      fonts.forEach((font) => {
        const cleaned = font.trim().replace(/['"]/g, '');
        if (cleaned && !cleaned.match(/sans-serif|serif|monospace|system-ui|inherit|initial/i)) {
          extractedFonts.add(cleaned);
        }
      });
    }
  });

  // 6.3: Fonts from inline styles on major elements
  const elementsWithFonts = doc.querySelectorAll('body, h1, h2, h3, h4, h5, h6, p, nav, button, [style*="font"]');
  elementsWithFonts.forEach((el) => {
    const style = (el as any).getAttribute('style') || '';
    const fontMatch = style.match(/font-family:\s*([^;]+)/);
    if (fontMatch) {
      const fonts = fontMatch[1].split(',');
      fonts.forEach((font: string) => {
        const cleaned = font.trim().replace(/['"]/g, '');
        if (cleaned && !cleaned.match(/sans-serif|serif|monospace|system-ui|inherit|initial/i)) {
          extractedFonts.add(cleaned);
        }
      });
    }
  });

  const finalFonts = Array.from(extractedFonts).slice(0, 3);
  console.log(`Fonts detected: ${finalFonts.length}`, finalFonts);

  // === PHASE 7: TEXT CONTENT EXTRACTION ===
  const mainContent = doc.querySelector('main')?.textContent || 
                      doc.querySelector('body')?.textContent || '';
  const textContent = mainContent.slice(0, 5000);
  console.log(`Text content extracted: ${textContent.length} characters`);

  // === FINAL SUMMARY ===
  console.log('=== EXTRACTION COMPLETE ===');
  console.log('Summary:', {
    totalImagesFound: uniqueImages.length,
    logosDetected: logoUrls.length,
    contentImagesSelected: finalContentImages.length,
    colorsExtracted: extractedColors.length,
    fontsDetected: finalFonts.length,
    textContentLength: textContent.length
  });

  return {
    title,
    description,
    images: finalContentImages,
    logoUrl: logoUrls[0] || null,
    logoUrls,
    textContent,
    colors: extractedColors,
    fonts: finalFonts,
  };
}

async function uploadImageToStorage(supabase: any, imageUrl: string, workspace_id: string, user_id: string, filename: string): Promise<string | null> {
  try {
    // SECURITY: Validate image URL to prevent SSRF via attacker-controlled scraped HTML
    const { validateExternalUrl } = await import('../_shared/auth-utils.ts');
    validateExternalUrl(imageUrl);
    console.log('Downloading image:', imageUrl);
    const imageResponse = await fetch(imageUrl);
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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const { workspace_id, website_url, brand_description } = await req.json();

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
      .select('id, owner_id')
      .eq('id', workspace_id)
      .eq('owner_id', user.id)
      .single();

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

    // === STEP 1: COMPLETE DATA RESET ===
    console.log('=== STEP 1: Resetting existing Brand DNA data ===');
    
    // Delete existing brand_assets
    const { error: deleteAssetsError } = await supabase
      .from('brand_assets')
      .delete()
      .eq('workspace_id', workspace_id);
    
    if (deleteAssetsError) {
      console.error('Error deleting brand_assets:', deleteAssetsError);
    } else {
      console.log('✓ Deleted existing brand_assets');
    }

    // Delete existing brand_voice
    const { error: deleteVoiceError } = await supabase
      .from('brand_voice')
      .delete()
      .eq('workspace_id', workspace_id);
    
    if (deleteVoiceError) {
      console.error('Error deleting brand_voice:', deleteVoiceError);
    } else {
      console.log('✓ Deleted existing brand_voice');
    }

    // === STEP 2: CREATE FRESH BLANK ROWS ===
    console.log('=== STEP 2: Creating fresh blank rows ===');
    
    // Create blank brand_assets row
    const { error: insertAssetsError } = await supabase
      .from('brand_assets')
      .insert({
        workspace_id,
        logo_url: null,
        images: [],
        colours: [],
        fonts: []
      });
    
    if (insertAssetsError) {
      console.error('Error creating blank brand_assets:', insertAssetsError);
      throw new Error('Failed to initialize brand assets');
    } else {
      console.log('✓ Created blank brand_assets row');
    }

    // Create blank brand_voice row
    const { error: insertVoiceError } = await supabase
      .from('brand_voice')
      .insert({
        workspace_id,
        tone: null,
        keywords: [],
        bio: null,
        audience: null,
        competitors: null
      });
    
    if (insertVoiceError) {
      console.error('Error creating blank brand_voice:', insertVoiceError);
      throw new Error('Failed to initialize brand voice');
    } else {
      console.log('✓ Created blank brand_voice row');
    }

    console.log('API Key found, preparing prompt...');

    // === STEP 3: SCRAPE WEBSITE (FRESH DATA ONLY) ===
    console.log('=== STEP 3: Starting fresh website scraping ===');
    let scrapedData: ScrapedData | null = null;
    let uploadedLogoUrls: string[] = [];
    let uploadedImageUrls: string[] = [];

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
        
        // Upload all logo variations
        for (let i = 0; i < Math.min(5, scrapedData.logoUrls.length); i++) {
          const uploadedUrl = await uploadImageToStorage(
            supabase,
            scrapedData.logoUrls[i],
            workspace_id,
            user.id,
            `logo-${i + 1}.png`
          );
          if (uploadedUrl) uploadedLogoUrls.push(uploadedUrl);
        }

        // Upload 10 content images
        for (let i = 0; i < Math.min(10, scrapedData.images.length); i++) {
          const uploadedUrl = await uploadImageToStorage(
            supabase,
            scrapedData.images[i],
            workspace_id,
            user.id,
            `image-${i + 1}.png`
          );
          if (uploadedUrl) uploadedImageUrls.push(uploadedUrl);
        }

        console.log('Assets uploaded:', { logoCount: uploadedLogoUrls.length, imageCount: uploadedImageUrls.length });
      } catch (scrapeError) {
        console.error('Error scraping website:', scrapeError);
        // Continue with AI analysis even if scraping fails
      }
    }

    // Create prompt based on what user provided
    let prompt = '';
    if (website_url && scrapedData) {
      // Extract domain for better AI context
      const domain = website_url.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
      
      prompt = `Analyze this brand based on their website data and extract comprehensive brand DNA in JSON format:

Website: ${website_url} (${domain})
Title: ${scrapedData.title}
Description: ${scrapedData.description}
Content Sample: ${scrapedData.textContent.slice(0, 3000)}

EXTRACTED DATA FROM WEBSITE:
${scrapedData.colors.length > 0 
  ? `Colors Found: ${scrapedData.colors.slice(0, 15).join(', ')}`
  : `Colors Found: None detected - you must infer appropriate colors from ${domain}'s brand`
}
${scrapedData.fonts.length > 0
  ? `Fonts Found: ${scrapedData.fonts.filter(f => f !== 'unset').join(', ')}`
  : `Fonts Found: None detected - you must suggest appropriate fonts for ${domain}`
}

Extract the following in JSON format:
{
  "colours": ["#hex1", "#hex2", "#hex3", "#hex4", "#hex5"],
  "fonts": ["Font Name 1", "Font Name 2", "Font Name 3"],
  "tone": "description",
  "bio": "description",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "audience": "description",
  "values": "description",
  "mission": "description"
}

REQUIREMENTS for ${domain}:

1. COLOURS - exactly 5 hex codes that MUST reflect ${domain}'s actual brand colors:
   ${scrapedData.colors.length > 0
     ? `- DETECTED COLORS FROM WEBSITE: ${scrapedData.colors.slice(0, 15).join(', ')}\n   - You MUST use these as your primary reference\n   - Select the 5 most prominent brand colors from this list\n   - If there are fewer than 5, add complementary colors that match the brand`
     : `- WARNING: No colors detected from scraping\n   - Research ${domain}'s actual brand identity and industry\n   - DO NOT use generic grays - infer real brand colors from the company type and content`
   }
   - CRITICAL: Colors must match ${domain}'s visual identity and industry
   - If it's a tech company, use modern blues/purples
   - If it's gaming, use vibrant energetic colors
   - If it's professional services, use sophisticated colors
   - Format: uppercase hex (e.g., #FF5733)

2. FONTS - 2-3 actual font families for ${domain}:
   ${scrapedData.fonts.length > 0
     ? `- Detected: ${scrapedData.fonts.filter(f => f !== 'unset').join(', ')}\n   - Use these or similar professional alternatives`
     : `- Suggest modern, professional fonts that match ${domain}'s personality and industry`
   }
   - NO generic fonts like Arial/Helvetica unless actually detected
   - Choose fonts that reflect the brand's character

3. TONE: ${domain}'s specific communication style from the content (NOT "neutral and objective" - be specific!)

4. BIO: 2-3 sentences about what ${domain} ACTUALLY does based on the website content

5. KEYWORDS: 5 words that specifically describe ${domain}'s brand (NOT generic terms)

6. AUDIENCE: Who ${domain} serves based on the website content

7. VALUES: What ${domain} stands for based on the website

8. MISSION: ${domain}'s mission inferred from the content

CRITICAL: Analyze the ACTUAL website "${scrapedData.title}" at ${domain}. DO NOT return generic neutral data. Make it specific to THIS brand.

Return ONLY valid JSON, no markdown formatting or additional text.`;
    } else if (brand_description) {
      prompt = `Based on this brand description: "${brand_description}", generate comprehensive brand DNA in JSON format:
{
  "colours": ["#hex1", "#hex2", "#hex3", "#hex4", "#hex5"],
  "fonts": ["Font Name 1", "Font Name 2"],
  "tone": "description",
  "bio": "description",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "audience": "description",
  "values": "description",
  "mission": "description"
}

Requirements:
- colours: Suggest EXACTLY 5 brand colors as hex codes that fit this brand
- fonts: Suggest 2-3 font families that match the brand personality
- tone: Define the brand's tone of voice
- bio: Expand into compelling 2-3 sentence brand bio
- keywords: 5 defining keywords
- audience: Target audience description
- values: Core brand values
- mission: Mission or vision statement

Return ONLY valid JSON, no markdown formatting or additional text.`;
    } else {
      console.error('Missing both website_url and brand_description');
      throw new Error('Either website_url or brand_description is required');
    }

    console.log('Calling OpenAI API...');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-mini-2025-08-07',
        messages: [
          { 
            role: 'system', 
            content: 'You are a brand strategist who extracts and generates brand DNA information. Always return valid JSON only, with no markdown formatting or additional text.' 
          },
          { role: 'user', content: prompt }
        ],
      }),
    });

    console.log('AI API response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
      throw new Error('AI generation failed. Please try again.');
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content;
    
    console.log('AI Response received, length:', aiResponse?.length);
    console.log('AI Response preview:', aiResponse?.substring(0, 200));

    // Validate AI response exists
    if (!aiResponse || typeof aiResponse !== 'string') {
      console.error('Invalid AI response:', data);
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
      
      // Ensure required fields exist (even if empty)
      brandData = {
        colours: brandData.colours || [],
        fonts: brandData.fonts || [],
        tone: brandData.tone || null,
        bio: brandData.bio || null,
        keywords: brandData.keywords || [],
        audience: brandData.audience || null,
        values: brandData.values || null,
        mission: brandData.mission || null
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
    ]);

    const clientMessage = safeMessages.has(message) ? message : 'An error occurred. Please try again.';
    const status = (message === 'workspace_id is required' || message === 'Either website_url or brand_description is required') ? 400 : 500;

    return new Response(
      JSON.stringify({ error: clientMessage }),
      { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
