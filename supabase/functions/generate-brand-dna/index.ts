import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { DOMParser } from 'https://deno.land/x/deno_dom@v0.1.38/deno-dom-wasm.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

async function scrapeWebsite(url: string): Promise<ScrapedData> {
  console.log('Scraping website:', url);
  
  // Ensure URL has protocol
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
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

  // Extract title
  const title = doc.querySelector('title')?.textContent || '';
  
  // Extract meta description
  const metaDesc = doc.querySelector('meta[name="description"]');
  const description = metaDesc ? (metaDesc as any).getAttribute('content') || '' : '';
  
  // Extract colors from CSS (basic extraction from inline styles and meta tags)
  const colors: string[] = [];
  const themeColorEl = doc.querySelector('meta[name="theme-color"]');
  const themeColor = themeColorEl ? (themeColorEl as any).getAttribute('content') : null;
  if (themeColor) colors.push(themeColor);
  
  // Extract images - be more inclusive
  const images: string[] = [];
  const imgElements = doc.querySelectorAll('img');
  imgElements.forEach((img) => {
    const src = (img as any).getAttribute?.('src');
    if (src) {
      try {
        const absoluteUrl = new URL(src, url).href;
        if (!images.includes(absoluteUrl)) {
          images.push(absoluteUrl);
        }
      } catch (e) {
        console.log('Invalid image URL:', src);
      }
    }
  });

  // Also check for background images in style attributes
  const elementsWithStyle = doc.querySelectorAll('[style*="background"]');
  elementsWithStyle.forEach((el) => {
    const style = (el as any).getAttribute('style') || '';
    const bgMatch = style.match(/url\(['"]?([^'")]+)['"]?\)/);
    if (bgMatch && bgMatch[1]) {
      try {
        const absoluteUrl = new URL(bgMatch[1], url).href;
        if (!images.includes(absoluteUrl)) {
          images.push(absoluteUrl);
        }
      } catch (e) {
        console.log('Invalid background URL:', bgMatch[1]);
      }
    }
  });

  // Look for logo (common patterns) - get all variations
  const logoUrls: string[] = [];
  const logoSelectors = [
    'img[alt*="logo" i]',
    'img[class*="logo" i]',
    'img[id*="logo" i]',
    '.logo img',
    '#logo img',
    'header img',
    'nav img',
    '[class*="header"] img',
  ];

  const seenLogoUrls = new Set<string>();
  for (const selector of logoSelectors) {
    const logoElements = doc.querySelectorAll(selector);
    logoElements.forEach((logoEl) => {
      const src = (logoEl as any).getAttribute?.('src');
      if (src) {
        try {
          const absoluteUrl = new URL(src, url).href;
          if (!seenLogoUrls.has(absoluteUrl)) {
            seenLogoUrls.add(absoluteUrl);
            logoUrls.push(absoluteUrl);
          }
        } catch (e) {
          console.log('Invalid logo URL:', src);
        }
      }
    });
  }

  // Filter images to exclude only obvious logos/icons and get content images
  const contentImages: string[] = [];
  const logoUrlSet = new Set(logoUrls);
  
  imgElements.forEach((img) => {
    const src = (img as any).getAttribute?.('src');
    const alt = (img as any).getAttribute?.('alt') || '';
    const className = (img as any).getAttribute?.('class') || '';
    
    if (src) {
      try {
        const absoluteUrl = new URL(src, url).href;
        const srcLower = src.toLowerCase();
        const altLower = alt.toLowerCase();
        const classLower = className.toLowerCase();
        
        // Only skip if it's clearly a logo or icon (be less aggressive)
        const isLogo = logoUrlSet.has(absoluteUrl) || 
                       (srcLower.includes('logo') && !srcLower.includes('blog')) ||
                       srcLower.includes('favicon') ||
                       srcLower.includes('icon') && srcLower.includes('.svg') ||
                       altLower.includes('logo') && !altLower.includes('blog') ||
                       classLower.includes('logo') && !classLower.includes('blog');
        
        // Include if it's not a logo and we haven't added it yet
        if (!isLogo && !contentImages.includes(absoluteUrl)) {
          contentImages.push(absoluteUrl);
        }
      } catch (e) {
        console.log('Invalid image URL:', src);
      }
    }
  });

  // Extract colors more comprehensively
  const extractedColors: string[] = [];
  
  // Get theme color
  if (themeColor) extractedColors.push(themeColor);
  
  // Try to extract from inline styles
  const styleElements = doc.querySelectorAll('[style]');
  styleElements.forEach((el) => {
    const style = (el as any).getAttribute('style') || '';
    const colorMatches = style.match(/#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3}|rgb\([^)]+\)|rgba\([^)]+\)/g);
    if (colorMatches) {
      colorMatches.forEach((color: string) => {
        if (!extractedColors.includes(color)) {
          extractedColors.push(color);
        }
      });
    }
  });
  
  // Extract from common brand color locations
  const brandElements = doc.querySelectorAll('header, nav, .header, .navbar, .hero, .banner, [class*="brand"]');
  brandElements.forEach((el) => {
    const bgStyle = (el as any).style?.backgroundColor;
    const colorStyle = (el as any).style?.color;
    if (bgStyle) extractedColors.push(bgStyle);
    if (colorStyle) extractedColors.push(colorStyle);
  });

  // === EXTRACT FONTS ===
  const extractedFonts: string[] = [];
  
  // 1. Google Fonts from link tags
  const fontLinks = doc.querySelectorAll('link[href*="fonts.googleapis.com"]');
  fontLinks.forEach((link) => {
    const href = (link as any).getAttribute('href') || '';
    const familyMatch = href.match(/family=([^:&]+)/);
    if (familyMatch) {
      const fontName = decodeURIComponent(familyMatch[1]).replace(/\+/g, ' ');
      extractedFonts.push(fontName);
    }
  });
  
  // 2. Fonts from style tags
  const styleTags = doc.querySelectorAll('style');
  styleTags.forEach((styleTag) => {
    const cssText = styleTag.textContent || '';
    const fontMatches = cssText.match(/font-family:\s*([^;{}]+)/g);
    if (fontMatches) {
      fontMatches.forEach((match) => {
        const fonts = match.replace('font-family:', '').trim().split(',');
        fonts.forEach((font) => {
          const cleaned = font.trim().replace(/['"]/g, '');
          if (cleaned && !cleaned.includes('sans-serif') && !cleaned.includes('serif') && !cleaned.includes('monospace')) {
            extractedFonts.push(cleaned);
          }
        });
      });
    }
  });

  // Extract text content from main sections
  const mainContent = doc.querySelector('main')?.textContent || 
                      doc.querySelector('body')?.textContent || '';
  const textContent = mainContent.slice(0, 5000); // Limit to first 5000 chars

  console.log('Scraped data:', { 
    title, 
    description, 
    totalImages: images.length,
    contentImageCount: contentImages.length,
    logoCount: logoUrls.length,
    logoUrls: logoUrls.slice(0, 3),
    colorCount: extractedColors.length,
    colors: extractedColors.slice(0, 5),
    fontCount: extractedFonts.length,
    fonts: [...new Set(extractedFonts)].slice(0, 3),
    textLength: textContent.length 
  });

  return {
    title,
    description,
    images: contentImages.slice(0, 10), // Get 10 content images
    logoUrl: logoUrls[0] || null, // Primary logo
    logoUrls: logoUrls.slice(0, 5), // Up to 5 logo variations
    textContent,
    colors: extractedColors.slice(0, 10), // Limit colors
    fonts: [...new Set(extractedFonts)].slice(0, 10), // Unique fonts
  };
}

async function uploadImageToStorage(supabase: any, imageUrl: string, workspace_id: string, filename: string): Promise<string | null> {
  try {
    console.log('Downloading image:', imageUrl);
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) return null;

    const blob = await imageResponse.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    const path = `${workspace_id}/${filename}`;
    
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

    return publicUrl;
  } catch (error) {
    console.error('Error uploading image:', error);
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { workspace_id, website_url, brand_description } = await req.json();
    
    console.log('=== Brand DNA Generation Started ===');
    console.log('Workspace ID:', workspace_id);
    console.log('Website URL:', website_url);
    console.log('Brand Description:', brand_description);

    if (!workspace_id) {
      console.error('Missing workspace_id');
      throw new Error('workspace_id is required');
    }

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!lovableApiKey) {
      console.error('LOVABLE_API_KEY not configured');
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log('API Key found, preparing prompt...');

    let scrapedData: ScrapedData | null = null;
    let uploadedLogoUrls: string[] = [];
    let uploadedImageUrls: string[] = [];

    // Scrape website if URL provided
    if (website_url) {
      try {
        scrapedData = await scrapeWebsite(website_url);
        
        // Upload all logo variations
        for (let i = 0; i < Math.min(5, scrapedData.logoUrls.length); i++) {
          const uploadedUrl = await uploadImageToStorage(
            supabase,
            scrapedData.logoUrls[i],
            workspace_id,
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
      prompt = `Analyze this brand based on their website data and extract comprehensive brand DNA in JSON format:

Website: ${website_url}
Title: ${scrapedData.title}
Description: ${scrapedData.description}
Content Sample: ${scrapedData.textContent.slice(0, 2000)}
Detected Colors: ${scrapedData.colors.join(', ')}
Detected Fonts: ${scrapedData.fonts.join(', ')}

Extract the following in JSON format:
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
- colours: Extract EXACTLY 5 brand colors as hex codes (primary, secondary, accent, supporting colors). Use detected colors as reference but ensure they're the actual brand colors.
- fonts: 2-3 main font families actually used on the website
- tone: Brand's tone of voice and communication style
- bio: Concise 2-3 sentence brand description
- keywords: 5 defining keywords
- audience: Target audience description
- values: Core brand values
- mission: Mission or vision statement (infer from content if not explicit)

Return ONLY valid JSON, no markdown formatting or additional text.`;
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

    console.log('Calling Lovable AI API...');

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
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
      console.error('Lovable AI API error:', response.status, errorText);
      throw new Error(`AI API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;
    
    console.log('AI Response received, length:', aiResponse?.length);
    console.log('AI Response preview:', aiResponse?.substring(0, 200));

    // Parse the JSON response
    let brandData;
    try {
      // Remove markdown code blocks if present
      let jsonStr = aiResponse.trim();
      
      // Remove ```json and ``` markers
      jsonStr = jsonStr.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/\s*```$/, '');
      
      console.log('Cleaned JSON string preview:', jsonStr.substring(0, 200));
      
      brandData = JSON.parse(jsonStr);
      console.log('Successfully parsed brand data:', JSON.stringify(brandData));
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      console.error('Original AI response:', aiResponse);
      const errorMsg = parseError instanceof Error ? parseError.message : String(parseError);
      throw new Error(`Failed to parse AI response as JSON: ${errorMsg}`);
    }

    console.log('Updating database...');

    // Upsert brand assets
    console.log('Upserting brand_assets...');
    const { error: assetsError } = await supabase
      .from('brand_assets')
      .upsert({
        workspace_id: workspace_id,
        colours: brandData.colours || [],
        fonts: brandData.fonts || [],
        logo_url: uploadedLogoUrls[0] || null,
        images: uploadedImageUrls,
      }, { onConflict: 'workspace_id' });

    if (assetsError) {
      console.error('Error updating brand_assets:', assetsError);
      throw new Error(`Database error (brand_assets): ${assetsError.message}`);
    }

    // Upsert brand voice
    console.log('Upserting brand_voice...');
    const { error: voiceError } = await supabase
      .from('brand_voice')
      .upsert({
        workspace_id: workspace_id,
        tone: brandData.tone || null,
        bio: brandData.bio || null,
        keywords: brandData.keywords || [],
        audience: brandData.audience || null,
        competitors: brandData.competitors || null,
      }, { onConflict: 'workspace_id' });

    if (voiceError) {
      console.error('Error updating brand_voice:', voiceError);
      throw new Error(`Database error (brand_voice): ${voiceError.message}`);
    }

    console.log('=== Brand DNA Generation Completed Successfully ===');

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
    if (error instanceof Error) {
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    } else {
      console.error('Unknown error type:', error);
    }
    
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error instanceof Error ? error.stack : undefined
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
