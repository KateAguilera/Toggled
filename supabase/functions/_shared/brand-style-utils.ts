/**
 * Brand Style Utilities for Image Generation
 *
 * These utilities transform brand settings into natural language descriptions
 * for AI image generation, ensuring brand assets are treated as STYLE guidance
 * only, not content to be copied.
 */

import { validateExternalUrl } from './auth-utils.ts';

// Brand settings structure (matching database schema)
export interface BrandSettings {
  brand_name: string;
  primary_colour?: string | null;
  secondary_colour?: string | null;
  colours?: string[] | any; // Can be JSONB array
  tone_of_voice?: string | null;
  image_style?: string | null;
  audience?: string | null;
  summary?: string | null;
  example_images?: string[] | null;
}

/**
 * Configuration options for image generation
 */
export interface ImageGenerationOptions {
  // Text rendering strategy
  useHybridText: boolean;  // true = programmatic overlay, false = let DALL-E render
  
  // Layout matching strength
  layoutMatchingStrength: 'loose' | 'moderate' | 'strict';
  
  // Whether to extract detailed layout from references
  extractLayout: boolean;
  
  // Whether to analyze reference images for style
  analyzeStyle: boolean;
}

// Format specification for image generation
export interface ImageFormatSpec {
  width?: number;
  height?: number;
  aspectRatio?: string; // e.g., "16:9", "1:1", "9:16"
  description?: string; // e.g., "square social media post", "wide hero banner"
}

/**
 * Convert brand settings to a natural language style description
 * 
 * This function extracts visual style cues from brand settings and formats them
 * into a concise description that guides the AI without including literal brand assets.
 * 
 * @param brandSettings - Brand settings from database
 * @returns Natural language brand style description
 */
export function buildBrandStyleDescription(brandSettings: BrandSettings): string {
  const parts: string[] = [];

  // Brand name
  if (brandSettings.brand_name) {
    parts.push(`Brand: ${brandSettings.brand_name}.`);
  }

  // Color palette - normalize from various formats
  const colors: string[] = [];
  if (brandSettings.primary_colour) {
    colors.push(`primary ${brandSettings.primary_colour}`);
  }
  if (brandSettings.secondary_colour) {
    colors.push(`secondary ${brandSettings.secondary_colour}`);
  }
  
  // Handle colours array (can be JSONB or TEXT[])
  if (brandSettings.colours) {
    let colourArray: string[] = [];
    if (Array.isArray(brandSettings.colours)) {
      colourArray = brandSettings.colours.filter(Boolean);
    } else if (typeof brandSettings.colours === 'string') {
      try {
        const parsed = JSON.parse(brandSettings.colours);
        if (Array.isArray(parsed)) {
          colourArray = parsed.filter(Boolean);
        }
      } catch {
        // Not JSON, ignore
      }
    }
    
    // Add non-primary/secondary colors as accents
    colourArray.forEach((color, index) => {
      if (color && 
          color !== brandSettings.primary_colour && 
          color !== brandSettings.secondary_colour) {
        colors.push(`accent ${color}`);
      }
    });
  }

  if (colors.length > 0) {
    parts.push(`Use this color palette: ${colors.join(', ')}.`);
  }

  // Style keywords from image_style field
  if (brandSettings.image_style) {
    // Extract style keywords (clean up common phrases)
    const styleText = brandSettings.image_style
      .toLowerCase()
      .replace(/style:|visual style:/gi, '')
      .trim();
    
    if (styleText) {
      parts.push(`The visual style should be ${styleText}.`);
    }
  }

  // Tone/mood from tone_of_voice
  if (brandSettings.tone_of_voice) {
    const tone = brandSettings.tone_of_voice.toLowerCase().trim();
    parts.push(`The mood should feel ${tone}.`);
  }

  // Audience context (helps with appropriate imagery)
  if (brandSettings.audience) {
    parts.push(`Target audience: ${brandSettings.audience}.`);
  }

  // Critical: Add forbidden elements to prevent brand asset copying
  const forbiddenElements = [
    'logos',
    'brand marks',
    'color swatch blocks',
    'palette strips',
    'brand guideline layouts',
    'text labels',
    'typography samples',
    'UI mockups'
  ];

  parts.push(
    `Do NOT include the following inside the illustration: ${forbiddenElements.join(', ')}.`
  );

  return parts.filter(Boolean).join(' ');
}

/**
 * Build a complete image generation prompt with brand style + scene + format
 * 
 * This combines the brand style description with the user's scene request and
 * format specifications, adding strong negative prompting to prevent unwanted elements.
 * 
 * @param options.brandStyleDescription - Output from buildBrandStyleDescription
 * @param options.sceneDescription - What the user wants to see in the image
 * @param options.formatDescription - Size/format of the output image
 * @param options.additionalStyleNotes - Optional extra style guidance (e.g., from reference image analysis)
 * @returns Complete prompt ready for DALL-E or other image models
 */
export function buildImagePrompt(options: {
  brandStyleDescription: string;
  sceneDescription: string;
  formatDescription?: string;
  additionalStyleNotes?: string;
}): string {
  const {
    brandStyleDescription,
    sceneDescription,
    formatDescription = 'square 1080x1080 marketing image',
    additionalStyleNotes = ''
  } = options;

  const prompt = `
Create a ${formatDescription} for a marketing campaign.

${brandStyleDescription}

Scene: ${sceneDescription}

${additionalStyleNotes ? `Style guidance: ${additionalStyleNotes}\n` : ''}
CRITICAL REQUIREMENTS:
- Use the brand colors for background, highlights, and design elements only
- Keep the composition clean, modern, and easy to read
- Do NOT include logos, brand marks, or brand identifiers inside the illustration
- Do NOT include color swatch strips, palette bars, or brand guideline layouts
- Do NOT write any text, slogans, or typography inside the illustration
- Leave enough negative space so designers can overlay text and logos later
- Focus on creating an abstract or conceptual visual that supports the message
- The illustration should feel professional and polished
`.trim();

  return prompt;
}

/**
 * Detailed layout structure extracted from reference images
 */
export interface DetailedLayoutStructure {
  layoutStructure: string;        // Overall layout description
  textPositions: string[];         // Where text elements are positioned
  elementHierarchy: string;        // Visual hierarchy of elements
  compositionGrid: string;         // How the canvas is divided
  backgroundDescription: string;   // Background style/elements
  negativeSpace: string;           // Where empty space is concentrated
}

/**
 * Analyze reference images to extract DETAILED LAYOUT STRUCTURE
 * 
 * This function uses GPT-4o-mini vision to analyze reference images and extract
 * very specific layout information that can be used to match the composition closely.
 * 
 * @param imageUrls - Array of reference image URLs to analyze
 * @param openaiApiKey - OpenAI API key for vision model
 * @returns Detailed layout structure
 */
export async function extractDetailedLayout(
  imageUrls: string[],
  openaiApiKey: string
): Promise<DetailedLayoutStructure | null> {
  if (!imageUrls || imageUrls.length === 0) {
    return null;
  }

  // Validate URLs to prevent SSRF
  const validatedUrls = imageUrls.filter(url => {
    try {
      validateExternalUrl(url);
      return true;
    } catch {
      console.warn('Skipping invalid/blocked URL:', url);
      return false;
    }
  });

  if (validatedUrls.length === 0) {
    return null;
  }

  try {
    // Analyze first reference image for layout (limit to 1 for detailed analysis)
    const imageToAnalyze = validatedUrls[0];

    const imageContent = [{
      type: 'image_url' as const,
      image_url: { url: imageToAnalyze }
    }];

    const messages = [
      {
        role: 'user' as const,
        content: [
          {
            type: 'text' as const,
            text: `You are analyzing a reference image to extract DETAILED LAYOUT STRUCTURE for replication.

Analyze this image and provide SPECIFIC, ACTIONABLE layout information:

1. **Layout Structure**: How is the canvas divided? (e.g., "top 20% has small elements, middle 60% is main focal area, bottom 20% has text/CTA")

2. **Text Positions**: Where are text elements located? Be SPECIFIC with positions (e.g., "large headline centered in middle third", "small text bottom-right corner", "CTA button bottom center")

3. **Element Hierarchy**: What's the visual hierarchy? (e.g., "dominant central image, secondary text overlay, tertiary background elements")

4. **Composition Grid**: How is space organized? (e.g., "rule of thirds with focal point at top-right intersection", "centered composition", "asymmetric split 60/40 left/right")

5. **Background Description**: What's happening in the background? (e.g., "gradient from dark to light top to bottom", "busy pattern background", "solid color with subtle texture")

6. **Negative Space**: Where is empty space? (e.g., "concentrated in left third", "minimal - fully packed design", "surrounding central element")

CRITICAL RULES:
- Be VERY specific about positions using percentages or descriptive locations
- Describe text placement zones even if you can't read the text
- Focus on SPATIAL ARRANGEMENT, not content
- Ignore logos, brand names, specific products - only describe layout/composition
- Format each section clearly

Respond in this EXACT JSON format:
{
  "layoutStructure": "description of overall layout division",
  "textPositions": ["position 1", "position 2", "position 3"],
  "elementHierarchy": "description of visual hierarchy",
  "compositionGrid": "description of spatial organization",
  "backgroundDescription": "description of background",
  "negativeSpace": "description of empty space usage"
}`
          },
          ...imageContent
        ]
      }
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-5-mini-2025-08-07',
        messages,
        max_tokens: 800,
        temperature: 0.3, // Lower temperature for more consistent structure
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[extractDetailedLayout] OpenAI API error:', errorText);
      return null;
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim() || '{}';
    
    let layoutData: DetailedLayoutStructure;
    try {
      layoutData = JSON.parse(content);
    } catch (parseError) {
      console.error('[extractDetailedLayout] Failed to parse JSON:', parseError);
      return null;
    }

    console.log('[extractDetailedLayout] Extracted layout:', layoutData);
    return layoutData;
  } catch (error) {
    console.error('[extractDetailedLayout] Error:', error);
    return null;
  }
}

/**
 * Analyze reference images to extract style descriptions (no brand asset copying)
 * 
 * Uses GPT-4o-mini vision to analyze brand reference images and extract only
 * high-level style characteristics like composition, color usage, and aesthetic mood.
 * Explicitly avoids describing logos, text, or specific brand elements.
 * 
 * @param imageUrls - Array of reference image URLs to analyze
 * @param openaiApiKey - OpenAI API key for vision model
 * @returns Style description text derived from the images
 */
export async function analyzeReferenceImagesForStyle(
  imageUrls: string[],
  openaiApiKey: string
): Promise<string> {
  if (!imageUrls || imageUrls.length === 0) {
    return '';
  }

  // Validate URLs to prevent SSRF
  const validatedUrls = imageUrls.filter(url => {
    try {
      validateExternalUrl(url);
      return true;
    } catch {
      console.warn('Skipping invalid/blocked URL:', url);
      return false;
    }
  });

  if (validatedUrls.length === 0) {
    return '';
  }

  try {
    // Limit to first 3 images to control costs
    const imagesToAnalyze = validatedUrls.slice(0, 3);

    // Build vision API request with all images
    const imageContent = imagesToAnalyze.map(url => ({
      type: 'image_url' as const,
      image_url: { url }
    }));

    const messages = [
      {
        role: 'user' as const,
        content: [
          {
            type: 'text' as const,
            text: `You are analyzing brand style reference images. Your task is to extract ONLY high-level visual style characteristics that can guide new image generation.

Analyze the provided reference image(s) and describe:
1. Composition style (minimal/busy/balanced/dynamic/static)
2. Color usage patterns (bold/subtle/monochromatic/vibrant)
3. Level of detail (simple/moderate/intricate)
4. Overall aesthetic mood (modern/classic/playful/serious/elegant/casual)
5. Design approach (flat/geometric/organic/abstract/illustrative)

CRITICAL RULES:
- Do NOT describe any logos, brand marks, or brand names
- Do NOT describe any text, slogans, or typography
- Do NOT describe any color swatches, palette strips, or brand guideline layouts
- Do NOT describe specific products or identifiable brand elements
- ONLY describe the visual style, composition, and aesthetic approach

Format your response as a concise style description (2-3 sentences maximum) that could guide an AI image generator.`
          },
          ...imageContent
        ]
      }
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-5-mini-2025-08-07',
        messages,
        max_tokens: 300,
        temperature: 0.5
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[analyzeReferenceImagesForStyle] OpenAI API error:', errorText);
      return ''; // Fail gracefully, continue without style analysis
    }

    const data = await response.json();
    const styleDescription = data.choices?.[0]?.message?.content?.trim() || '';

    console.log('[analyzeReferenceImagesForStyle] Extracted style:', styleDescription);
    return styleDescription;
  } catch (error) {
    console.error('[analyzeReferenceImagesForStyle] Error:', error);
    return ''; // Fail gracefully
  }
}

/**
 * Build a layout-matching prompt that replicates reference image composition
 * 
 * This function creates a very specific DALL-E prompt that describes exact positioning
 * and layout structure based on analyzed reference images. It includes explicit text
 * rendering instructions to improve (though not perfect) text quality.
 * 
 * @param options.brandStyleDescription - Brand style from buildBrandStyleDescription
 * @param options.layoutStructure - Detailed layout from extractDetailedLayout
 * @param options.sceneDescription - What the user wants to see
 * @param options.headline - Exact headline text to render
 * @param options.body - Exact body text to render  
 * @param options.cta - Exact CTA text to render
 * @param options.formatDescription - Image size/format
 * @returns Complete DALL-E prompt with layout matching and text instructions
 */
export function buildLayoutMatchingPrompt(options: {
  brandStyleDescription: string;
  layoutStructure: DetailedLayoutStructure | null;
  sceneDescription: string;
  headline?: string;
  body?: string;
  cta?: string;
  formatDescription?: string;
}): string {
  const {
    brandStyleDescription,
    layoutStructure,
    sceneDescription,
    headline,
    body,
    cta,
    formatDescription = 'square 1080x1080 marketing image'
  } = options;

  // If no layout structure, fall back to basic prompt
  if (!layoutStructure) {
    return buildImagePrompt({
      brandStyleDescription,
      sceneDescription,
      formatDescription
    });
  }

  // Build comprehensive layout-matching prompt
  const textInstructions: string[] = [];
  
  if (headline) {
    textInstructions.push(`- Headline text: "${headline}" (render EXACTLY as written, clearly legible)`);
  }
  if (body) {
    textInstructions.push(`- Body text: "${body}" (render EXACTLY as written, clearly legible)`);
  }
  if (cta) {
    textInstructions.push(`- CTA button text: "${cta}" (render EXACTLY as written, clearly legible)`);
  }

  const textSection = textInstructions.length > 0 
    ? `\nTEXT PLACEMENT (CRITICAL - SPELL CORRECTLY):
${textInstructions.join('\n')}

TEXT RENDERING RULES:
- Text must be clearly legible and CORRECTLY SPELLED
- Use clean, professional typography
- DO NOT add extra letters, symbols, or gibberish to the text
- DO NOT modify or misspell the provided text
- Render text as if it's part of a professional marketing design with perfect spelling`
    : '';

  const prompt = `
Create a ${formatDescription} with this EXACT LAYOUT STRUCTURE:

${brandStyleDescription}

LAYOUT TO MATCH (BE VERY SPECIFIC):
Canvas Division: ${layoutStructure.layoutStructure}

Text Element Positions: ${layoutStructure.textPositions.join(', ')}

Visual Hierarchy: ${layoutStructure.elementHierarchy}

Composition Grid: ${layoutStructure.compositionGrid}

Background Style: ${layoutStructure.backgroundDescription}

Negative Space: ${layoutStructure.negativeSpace}

SCENE CONTENT:
${sceneDescription}
${textSection}

CRITICAL REQUIREMENTS:
- Match the EXACT layout structure described above
- Position all elements according to the specified locations
- Maintain the described visual hierarchy
- Follow the composition grid precisely
- Replicate the background style
- Use negative space as described
- Do NOT include logos, brand marks, or brand identifiers
- Do NOT include color swatch strips or palette bars
- Keep text rendering clean and professional
- The final image should look like a professional marketing design matching the reference layout
`.trim();

  return prompt;
}

/**
 * Build a Flux.1-optimized prompt
 * 
 * Flux.1 works better with natural language and direct instructions.
 * This function creates prompts optimized for Flux's capabilities,
 * especially for accurate text rendering.
 * 
 * @param options.brandStyleDescription - Brand style from buildBrandStyleDescription
 * @param options.sceneDescription - What to show in the image
 * @param options.headline - Exact headline text to render
 * @param options.body - Exact body text to render
 * @param options.cta - Exact CTA text to render
 * @param options.layoutInstructions - Optional specific layout instructions
 * @returns Flux.1-optimized prompt
 */
export function buildFluxPrompt(options: {
  brandStyleDescription: string;
  sceneDescription: string;
  headline?: string;
  body?: string;
  cta?: string;
  layoutInstructions?: string;
  isImg2Img?: boolean;
}): string {
  const {
    brandStyleDescription,
    sceneDescription,
    headline,
    body,
    cta,
    layoutInstructions,
    isImg2Img = false
  } = options;

  const parts: string[] = [];

  // If using reference image, add explicit instructions at the top
  if (isImg2Img) {
    parts.push('IMPORTANT: Use the provided reference image as a layout and style guide ONLY.');
    parts.push('Keep: Same composition, positioning, visual hierarchy, background style, and design aesthetic.');
    parts.push('MUST CHANGE: Replace ALL text in the reference image with the new text specified below.');
    parts.push('MUST CHANGE: Replace the person/subject with one matching the new prompt.');
    parts.push('DO NOT: Copy any text from reference image. DO NOT: Add random objects or props.\n');
  }

  // Scene description (what to show)
  parts.push(sceneDescription);

  // Brand style
  parts.push(brandStyleDescription);

  // Text elements to render (Flux.1 is excellent at text)
  if (headline || body || cta) {
    parts.push('\n🔴 CRITICAL - TEXT TO RENDER (Replace ALL existing text with this):');
    if (headline) {
      parts.push(`PRIMARY TEXT: "${headline}"`);
      parts.push(`Render this headline in large, bold text. Spell exactly as written: ${headline}`);
    }
    if (body) {
      parts.push(`SECONDARY TEXT: "${body}"`);
      parts.push(`Spell exactly as written: ${body}`);
    }
    if (cta) {
      parts.push(`BUTTON/CTA TEXT: "${cta}"`);
      parts.push(`Spell exactly as written: ${cta}`);
    }
    parts.push('Remove any text from reference image. Only show the new text above.');
  }

  // Layout instructions if provided
  if (layoutInstructions) {
    parts.push(`\nLayout: ${layoutInstructions}`);
  }

  // General quality instructions for Flux
  parts.push('\nStyle: Professional marketing design, high quality, clean composition.');
  
  // Negative prompting for img2img to avoid hallucinations
  if (isImg2Img) {
    parts.push('Avoid: Random objects, props, accessories, or elements not mentioned in the prompt.');
  }

  return parts.join('\n').trim();
}

/**
 * Helper to normalize colors array from various database formats
 * 
 * @param colours - Colours field from database (can be JSONB, TEXT[], or string)
 * @returns Normalized array of color strings
 */
export function normalizeColoursArray(colours: any): string[] {
  if (!colours) return [];
  
  if (Array.isArray(colours)) {
    return colours.filter(Boolean).map(c => String(c).trim());
  }
  
  if (typeof colours === 'string') {
    try {
      const parsed = JSON.parse(colours);
      if (Array.isArray(parsed)) {
        return parsed.filter(Boolean).map(c => String(c).trim());
      }
    } catch {
      // Not JSON, might be comma-separated
      return colours.split(',').map(c => c.trim()).filter(Boolean);
    }
  }
  
  return [];
}

/**
 * Helper to extract style keywords from image_style field
 * 
 * @param imageStyle - The image_style field value
 * @returns Array of style keywords
 */
export function extractStyleKeywords(imageStyle: string | null | undefined): string[] {
  if (!imageStyle) return [];
  
  const text = imageStyle.toLowerCase();
  const keywords: string[] = [];
  
  // Common style keywords to look for
  const styleTerms = [
    'modern', 'minimal', 'minimalist', 'clean', 'flat', 'bold',
    'geometric', 'abstract', 'illustrative', 'playful', 'professional',
    'elegant', 'dynamic', 'simple', 'sophisticated', 'vibrant',
    'muted', 'warm', 'cool', 'bright', 'dark', 'light'
  ];
  
  styleTerms.forEach(term => {
    if (text.includes(term)) {
      keywords.push(term);
    }
  });
  
  return keywords;
}

/**
 * ============================================================================
 * PHASE 1: NEW CLEAN IMAGE GENERATION UTILITIES
 * ============================================================================
 * These functions implement a new approach where images are generated as
 * clean backgrounds/illustrations WITHOUT text, logos, or layout elements.
 * Text and logos are handled separately by the frontend editor.
 */

/**
 * Visual Style Summary - A concise description of brand visual style
 */
export interface VisualStyleSummary {
  colorPalette: string[];           // Hex codes with descriptions
  styleKeywords: string[];          // e.g., ["minimalist", "bold", "geometric"]
  compositionStyle: string;         // e.g., "Clean with single focal point"
  mood: string;                     // e.g., "Professional and energetic"
  detailLevel: string;              // e.g., "Simple and flat" or "Detailed and textured"
  referenceStyleNotes?: string;     // Optional: extracted from example images
  summary: string;                  // Complete natural language summary
}

/**
 * Generate a visual style summary from brand settings and optional reference images
 * 
 * This creates a concise description of the brand's visual style that can be used
 * to guide image generation. It focuses ONLY on visual aesthetics (colors, composition,
 * mood) and explicitly excludes content elements (text, logos, products).
 * 
 * The summary can be cached per workspace and reused across multiple generations.
 * 
 * @param brandSettings - Brand settings from database
 * @param exampleImageUrls - Optional array of example image URLs to analyze
 * @param openaiApiKey - OpenAI API key (required if analyzing example images)
 * @returns Visual style summary
 */
export async function generateVisualStyleSummary(
  brandSettings: BrandSettings,
  exampleImageUrls?: string[],
  openaiApiKey?: string
): Promise<VisualStyleSummary> {
  console.log('[generateVisualStyleSummary] Creating visual style summary...');
  
  // Extract color palette
  const colorPalette: string[] = [];
  if (brandSettings.primary_colour) {
    colorPalette.push(brandSettings.primary_colour);
  }
  if (brandSettings.secondary_colour) {
    colorPalette.push(brandSettings.secondary_colour);
  }
  
  // Add additional colors from colours array
  const additionalColors = normalizeColoursArray(brandSettings.colours);
  additionalColors.forEach(color => {
    if (color && 
        color !== brandSettings.primary_colour && 
        color !== brandSettings.secondary_colour &&
        !colorPalette.includes(color)) {
      colorPalette.push(color);
    }
  });
  
  console.log('[generateVisualStyleSummary] Color palette:', colorPalette);
  
  // Extract style keywords
  const styleKeywords = extractStyleKeywords(brandSettings.image_style);
  
  // Determine composition style based on keywords
  let compositionStyle = 'Balanced composition with clear focal point';
  if (styleKeywords.includes('minimal') || styleKeywords.includes('minimalist')) {
    compositionStyle = 'Minimal composition with lots of negative space and single focal point';
  } else if (styleKeywords.includes('bold') || styleKeywords.includes('dynamic')) {
    compositionStyle = 'Bold, dynamic composition with strong visual hierarchy';
  } else if (styleKeywords.includes('clean') || styleKeywords.includes('simple')) {
    compositionStyle = 'Clean, simple composition with organized elements';
  }
  
  // Determine mood from tone of voice
  let mood = 'Professional and engaging';
  if (brandSettings.tone_of_voice) {
    const tone = brandSettings.tone_of_voice.toLowerCase();
    if (tone.includes('playful') || tone.includes('fun')) {
      mood = 'Playful and energetic';
    } else if (tone.includes('elegant') || tone.includes('sophisticated')) {
      mood = 'Elegant and sophisticated';
    } else if (tone.includes('bold') || tone.includes('confident')) {
      mood = 'Bold and confident';
    } else if (tone.includes('warm') || tone.includes('friendly')) {
      mood = 'Warm and approachable';
    } else if (tone.includes('professional') || tone.includes('corporate')) {
      mood = 'Professional and trustworthy';
    }
  }
  
  // Determine detail level
  let detailLevel = 'Moderate detail with clean execution';
  if (styleKeywords.includes('flat') || styleKeywords.includes('minimal')) {
    detailLevel = 'Flat design with minimal detail';
  } else if (styleKeywords.includes('illustrative')) {
    detailLevel = 'Illustrative with moderate detail';
  } else if (styleKeywords.includes('abstract') || styleKeywords.includes('geometric')) {
    detailLevel = 'Abstract geometric shapes with clean lines';
  }
  
  // Analyze reference images if provided
  let referenceStyleNotes: string | undefined;
  if (exampleImageUrls && exampleImageUrls.length > 0 && openaiApiKey) {
    console.log('[generateVisualStyleSummary] Analyzing reference images for style...');
    try {
      referenceStyleNotes = await analyzeReferenceImagesForStyle(
        exampleImageUrls,
        openaiApiKey
      );
      console.log('[generateVisualStyleSummary] Reference style notes:', referenceStyleNotes);
    } catch (error) {
      console.warn('[generateVisualStyleSummary] Failed to analyze reference images:', error);
    }
  }
  
  // Build complete summary
  const summaryParts: string[] = [];
  
  // Color palette description
  if (colorPalette.length > 0) {
    summaryParts.push(`Color palette: ${colorPalette.join(', ')}`);
  }
  
  // Style keywords
  if (styleKeywords.length > 0) {
    summaryParts.push(`Visual style: ${styleKeywords.join(', ')}`);
  }
  
  // Composition
  summaryParts.push(compositionStyle);
  
  // Mood
  summaryParts.push(`Mood: ${mood}`);
  
  // Detail level
  summaryParts.push(detailLevel);
  
  // Reference notes if available
  if (referenceStyleNotes) {
    summaryParts.push(`Reference style: ${referenceStyleNotes}`);
  }
  
  const summary = summaryParts.join('. ') + '.';
  
  console.log('[generateVisualStyleSummary] ✅ Summary created:', summary);
  
  return {
    colorPalette,
    styleKeywords,
    compositionStyle,
    mood,
    detailLevel,
    referenceStyleNotes,
    summary
  };
}

/**
 * Build a clean image prompt for background/illustration generation
 * 
 * This creates a prompt that generates ONLY a clean background or illustration,
 * with NO text, NO logos, NO UI elements. The focus is on creating a reusable
 * visual asset that can have text and logos overlaid later.
 * 
 * Key differences from old approach:
 * - No text rendering instructions
 * - No logo placement
 * - No layout instructions
 * - Strong negative prompts to prevent unwanted elements
 * - Emphasis on single focal point and negative space
 * - Strict color palette enforcement
 * 
 * @param options.sceneDescription - What to show (e.g., "sunny beach scene")
 * @param options.visualStyleSummary - Visual style from generateVisualStyleSummary()
 * @param options.aspectRatio - Image dimensions (default: "1:1")
 * @param options.emphasizeColors - Whether to strongly emphasize brand colors (default: true)
 * @returns Clean image prompt ready for Flux
 */
export function buildCleanImagePrompt(options: {
  sceneDescription: string;
  visualStyleSummary: VisualStyleSummary;
  aspectRatio?: string;
  emphasizeColors?: boolean;
}): string {
  const {
    sceneDescription,
    visualStyleSummary,
    aspectRatio = '1:1',
    emphasizeColors = true
  } = options;
  
  console.log('[buildCleanImagePrompt] Building clean prompt...');
  console.log('[buildCleanImagePrompt] Scene:', sceneDescription);
  console.log('[buildCleanImagePrompt] Style:', visualStyleSummary.summary);
  
  const parts: string[] = [];
  
  // Start with scene description
  parts.push(`Create a ${aspectRatio} background illustration: ${sceneDescription}`);
  
  // Add visual style
  parts.push(`\nVisual Style: ${visualStyleSummary.summary}`);
  
  // Strong color palette enforcement
  if (emphasizeColors && visualStyleSummary.colorPalette.length > 0) {
    parts.push(`\n🎨 COLOR REQUIREMENTS (CRITICAL):`);
    parts.push(`Use ONLY these exact colors: ${visualStyleSummary.colorPalette.join(', ')}`);
    parts.push(`Do not use any colors outside this palette.`);
    parts.push(`Apply these colors to all elements in the illustration.`);
  }
  
  // Composition requirements
  parts.push(`\n📐 COMPOSITION REQUIREMENTS:`);
  parts.push(`- ${visualStyleSummary.compositionStyle}`);
  parts.push(`- Single clear focal point`);
  parts.push(`- Substantial negative space (at least 30% of canvas)`);
  parts.push(`- Clean, uncluttered layout`);
  parts.push(`- Suitable as a background for text overlay`);
  
  // Strict negative prompts - this is critical
  parts.push(`\n🚫 FORBIDDEN ELEMENTS (DO NOT INCLUDE):`);
  parts.push(`- NO text, letters, words, or typography of any kind`);
  parts.push(`- NO logos, brand marks, or brand identifiers`);
  parts.push(`- NO UI elements (buttons, forms, menus)`);
  parts.push(`- NO product packaging or labels`);
  parts.push(`- NO people's faces (if people needed, show from behind or silhouettes only)`);
  parts.push(`- NO busy patterns or cluttered elements`);
  parts.push(`- NO realistic photography (illustration/flat design only)`);
  
  // Quality requirements
  parts.push(`\n✨ QUALITY REQUIREMENTS:`);
  parts.push(`- Professional marketing illustration quality`);
  parts.push(`- ${visualStyleSummary.detailLevel}`);
  parts.push(`- ${visualStyleSummary.mood} aesthetic`);
  parts.push(`- High contrast and visual clarity`);
  parts.push(`- Optimized for social media use`);
  
  const prompt = parts.join('\n');
  
  console.log('[buildCleanImagePrompt] ✅ Clean prompt built (length: ' + prompt.length + ' chars)');
  
  return prompt;
}

/**
 * Transform a user's campaign prompt into a simple scene description
 * 
 * This helper takes a marketing-focused prompt like "summer sale announcement"
 * and transforms it into a simple visual scene like "sunny beach with palm trees".
 * 
 * This can use AI (GPT) to intelligently extract the visual concept, or use
 * simple heuristics for common patterns.
 * 
 * @param userPrompt - User's campaign/marketing prompt
 * @param openaiApiKey - Optional OpenAI API key for AI transformation
 * @returns Simple scene description
 */
export async function transformPromptToScene(
  userPrompt: string,
  openaiApiKey?: string
): Promise<string> {
  console.log('[transformPromptToScene] Transforming prompt:', userPrompt);
  
  // If no API key, use simple heuristics
  if (!openaiApiKey) {
    // Remove marketing language and extract visual concepts
    let scene = userPrompt
      .toLowerCase()
      .replace(/announcement|campaign|promotion|sale|offer|deal/gi, '')
      .replace(/social media post|post|content/gi, '')
      .trim();
    
    if (!scene) {
      scene = 'abstract geometric composition';
    }
    
    console.log('[transformPromptToScene] Simple transformation:', scene);
    return scene;
  }
  
  // Use GPT to intelligently extract scene
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-5-mini-2025-08-07',
        messages: [{
          role: 'user',
          content: `Transform this marketing prompt into a simple visual scene description (2-3 sentences max, no text/logos):

Marketing prompt: "${userPrompt}"

Extract only the visual concept. Focus on scenes, objects, environments, or abstract concepts that could be illustrated.

Examples:
- "Summer sale announcement" → "Sunny beach scene with palm trees and ocean waves"
- "New product launch" → "Modern minimalist product showcase with geometric shapes"
- "Holiday promotion" → "Festive winter scene with snowflakes and warm lighting"

Respond with ONLY the scene description, nothing else.`
        }],
        temperature: 0.7,
        max_tokens: 150
      })
    });
    
    if (!response.ok) {
      throw new Error('OpenAI API error');
    }
    
    const data = await response.json();
    const scene = data.choices?.[0]?.message?.content?.trim() || userPrompt;
    
    console.log('[transformPromptToScene] AI transformation:', scene);
    return scene;
  } catch (error) {
    console.warn('[transformPromptToScene] AI transformation failed, using fallback:', error);
    return userPrompt;
  }
}

