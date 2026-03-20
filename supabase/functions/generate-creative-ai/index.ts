import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { callAnthropic } from '../_shared/anthropic-utils.ts';

const corsHeaders = getCorsHeaders();

interface BrandProfile {
  name?: string;
  primary_color?: string;
  secondary_color?: string;
  font_family?: string;
  font_preference?: string;
  brand_vibe?: string;
  tone?: string;
  logo_url?: string;
  instagram_handle?: string;
  location?: string;
}

interface CampaignData {
  campaign_name?: string;
  campaign_type?: string;
  headline?: string;
  subheading?: string;
  cta_text?: string;
}

interface RequestBody {
  brandProfile?: BrandProfile;
  campaignData?: CampaignData;
  postNumber?: number;
  workspaceId?: string;
}

const CAMPAIGN_TAG_PREFERENCES: { keywords: string[]; tags: string[] }[] = [
  { keywords: ['easter', 'spring', 'pastel', 'floral'], tags: ['nail_set_pastel', 'lifestyle', 'nail_set'] },
  { keywords: ['summer', 'bright', 'bold'], tags: ['nail_set_bold', 'lifestyle', 'nail_set'] },
  { keywords: ['christmas', 'winter', 'dark', 'festive'], tags: ['nail_set_dark', 'lifestyle', 'nail_set'] },
  { keywords: ['salon', 'interior', 'studio', 'space'], tags: ['salon_interior', 'lifestyle'] },
  { keywords: ['new client', 'welcome', 'first', 'intro'], tags: ['lifestyle', 'nail_set_pastel', 'nail_set'] },
  { keywords: ['birthday', 'milestone', 'celebration', 'anniversary'], tags: ['nail_set_bold', 'lifestyle', 'nail_set'] },
];

const DEFAULT_TAG_PREFERENCE = ['nail_set', 'lifestyle', 'nail_set_pastel'];

function selectPhotosForCampaign(
  images: string[],
  imageTags: string[] | null | undefined,
  campaignName: string
): string[] {
  const nameLower = campaignName.toLowerCase();
  const pairs: { url: string; tag: string }[] = images.map((url, i) => {
    const tags = Array.isArray(imageTags) ? imageTags : [];
    const tag = (tags[i] ?? 'lifestyle').toLowerCase();
    return { url, tag };
  }).filter((p) => p.tag !== 'logo_or_ad');

  if (pairs.length === 0) return [];

  const preferredTags = (() => {
    for (const { keywords, tags } of CAMPAIGN_TAG_PREFERENCES) {
      if (keywords.some((kw) => nameLower.includes(kw))) return tags;
    }
    return DEFAULT_TAG_PREFERENCE;
  })();

  const selected: string[] = [];
  const used = new Set<string>();

  for (const tag of preferredTags) {
    for (const { url, tag: pTag } of pairs) {
      if (selected.length >= 3) break;
      if (used.has(url)) continue;
      if (pTag === tag) {
        selected.push(url);
        used.add(url);
      }
    }
  }

  if (selected.length < 3) {
    for (const { url } of pairs) {
      if (selected.length >= 3) break;
      if (!used.has(url)) {
        selected.push(url);
        used.add(url);
      }
    }
  }

  return selected.slice(0, 3);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) {
      throw new Error('Not authenticated');
    }

    const body = (await req.json()) as RequestBody;
    const brandProfile = body.brandProfile ?? {};
    const campaignData = body.campaignData ?? {};
    const workspaceId = body.workspaceId ?? '';

    const brandName = brandProfile.name ?? 'Brand';
    const logoUrl = brandProfile.logo_url ?? null;
    const primaryColor = brandProfile.primary_color ?? '#4F46E5';
    const secondaryColor = brandProfile.secondary_color ?? '#7C3AED';
    const brandVibe = brandProfile.brand_vibe ?? 'professional';
    const tone = (brandProfile.tone ?? brandProfile.brand_vibe ?? '').toLowerCase();
    const isLuxury = tone.includes('luxury');
    const instagramHandle = brandProfile.instagram_handle ?? '';
    const location = brandProfile.location ?? '';
    const fontFamily = brandProfile.font_family ?? brandProfile.font_preference ?? '';
    const campaignName = campaignData.campaign_name ?? 'Campaign';
    const headline = campaignData.headline ?? 'Your Headline';
    const subheading = campaignData.subheading ?? '';
    const ctaText = campaignData.cta_text ?? 'Learn More';

    let photoUrls: string[] = [];
    if (workspaceId) {
      const { data: brandAssets } = await supabaseAuth
        .from('brand_assets')
        .select('images, image_tags')
        .eq('workspace_id', workspaceId)
        .maybeSingle();
      const images = brandAssets?.images;
      const imageTags = brandAssets?.image_tags;
      if (Array.isArray(images)) {
        const validImages = images.filter((u): u is string => typeof u === 'string' && u.length > 0);
        photoUrls = selectPhotosForCampaign(validImages, imageTags, campaignName);
      }
    }

    const postNumber = body.postNumber ?? 1;

    const hasLogo = Boolean(logoUrl && String(logoUrl).trim());
    const logoInstruction = hasLogo
      ? `- Logo URL: ${logoUrl} — LOGO DUPLICATION: use ONLY an <img> for the logo. Never render a text wordmark at the same time. Use onerror="this.style.display='none'" on the img if it fails.`
      : `- Logo: no image URL — LOGO DUPLICATION: use a text wordmark only (brand name, letter-spaced, bold). Never use an <img> and a wordmark together. LOGO COLOUR (wordmark only): set fill or color to white (#ffffff) when the wordmark sits on a dark background or dark overlay/gradient in that area; use black or near-black (#0a0a0a) when it sits on a light/cream/white background or light overlay. Judge from the local background/overlay behind the wordmark, not from unrelated areas of the canvas.`;

    const photoUrlsSection =
      photoUrls.length > 0
        ? `- Photo URLs (use as full bleed or featured images): ${photoUrls.map((u, i) => `photo_urls[${i}]=${u}`).join(', ')} — Use these in layouts. If no images available, fall back to brand colour backgrounds.`
        : '- Photo URLs: none — Use brand colour backgrounds for imagery.';

    const userMessage = `Design an Instagram post (1080x1350px) with these exact brand and campaign details.
This is Post ${postNumber} of 3 — apply the layout for Post ${postNumber} as specified in the system prompt.

BRAND:
- Name: ${brandName}
${logoInstruction}
- Primary colour: ${primaryColor} — ${isLuxury ? 'accent only (CTA, underlines, small details). NEVER as background or full-panel fill.' : 'use as the dominant background or key accent'}
- Secondary colour: ${secondaryColor} — ${isLuxury ? 'accent only unless neutral.' : 'use for supporting elements'}
- Brand tone: ${brandVibe}
${fontFamily ? `- Font: ${fontFamily} — use this font family for headlines on all 3 posts. Never switch fonts between posts.` : '- Font: not specified — pick ONE Google Font that matches the brand vibe and use it consistently across all 3 posts.'}
${photoUrlsSection}
${instagramHandle ? `- Instagram: ${instagramHandle} — include bottom right` : ''}
${location ? `- Location: ${location} — include bottom left` : ''}

CAMPAIGN:
- Campaign name: ${campaignName}
- Headline: ${headline}
${subheading ? `- Subheading: ${subheading}` : ''}
- CTA button text: ${ctaText}

VISUAL DIRECTION:
- Use campaign title to inform colour mood and decorative elements
- Easter/spring: soft pastels, inline SVG florals or eggs
- Summer: warm bright tones, bold confident type
- Christmas/winter: deep rich colours, elegant, premium
- New client/welcome: clean, fresh, minimal
- Evergreen/promo: bold, high contrast, sales-focused
- Birthday/milestone: celebratory, warm, personal
- Always generate inline SVG decorative elements matching the campaign theme

BRAND VIBE RULES (apply based on brand_vibe field):
- clean_minimal: lots of whitespace, thin fonts, restrained colour use, no decorative elements
- bold_striking: high contrast, heavy typography, strong colour blocks as accents only, graphic
- soft_feminine: blush/lilac tones even if not in brand palette, script or serif mixed with sans, delicate details
- fun_playful: bright colours, mixed font weights, playful SVG shapes, energetic layouts
- premium_luxury: follow the existing luxury constraints already in the prompt — dark backgrounds, photo-led, colour as accent only, editorial typography`;

    const luxuryBlock = isLuxury ? `

LUXURY TONE CONSTRAINTS (brand.tone is "luxury" — these override conflicting rules above):
COLOUR USAGE:
- Primary brand colour must NEVER be used as a background, full-panel fill, or dominant visual element.
- Primary brand colour is restricted to: CTA buttons, underlines, small typographic accents, thin borders, or icon details only.
- Maximum colour coverage per creative: ~10–15% of total surface area.
- Default backgrounds: #000000, #111111, #1a1a1a, #f5f2ee, #ffffff, or deep neutrals only.
- Secondary and tertiary brand colours follow the same accent-only rule unless they are a neutral.

VISUAL HIERARCHY:
- Photography or visual imagery must carry the primary visual weight — not colour or graphics.
- Text overlays should sit on dark/neutral backgrounds or directly on imagery with appropriate contrast.
- Avoid colour-block panel layouts (e.g. 50% image / 50% brand colour fill) — these conflict with luxury positioning.

CAMPAIGN COHESION:
- All creatives within a single campaign must share the same background treatment (e.g. all dark, or all cream — do not mix).
- Typography scale, weight, and alignment style must remain consistent across every frame.
- CTA button style must be identical across all creatives in the set.
- Do not randomise or vary layout structure between creatives in the same campaign.

TYPOGRAPHY (luxury):
- Prefer editorial-style sizing: large, confident headlines with generous spacing.
- Avoid overly decorative or script fonts unless explicitly part of the brand kit.
- Subtext should be minimal and understated — let headlines do the work.
` : '';

    const systemPrompt = `You are a Shoreditch creative agency designer. Your job is to generate a single self-contained HTML/CSS file that renders a pixel-perfect 1080x1350px Instagram post.
${luxuryBlock}

LAYOUT BY POST NUMBER (apply the one matching the post number in the user message):
${isLuxury ? `- Post 1: Full bleed photo (use photo_urls[0] if provided), dark gradient overlay from bottom, large editorial headline over image. Dark/neutral background if no photo.
- Post 2: Full bleed photo (use photo_urls[1] if provided) covering the entire canvas. A semi-transparent overlay panel anchored to the bottom third of the image — not full width, more like a floating frosted or dark tinted card — containing the headline, subheading and CTA. The photo dominates. No solid colour blocks taking up large sections of the canvas.
- Post 3: Full bleed photo (use photo_urls[2] or photo_urls[0] if provided) covering the entire canvas. Soft gradient overlay rising from the bottom 40% — dark/moody for premium_luxury and bold_striking vibes. Headline and CTA sit in the gradient area. Feels editorial. No circular cropped images, no split sections, no large solid colour blocks.` : `- Post 1: Full bleed photo (use photo_urls[0] if provided) covering entire canvas. Dark gradient overlay from bottom 60%. Large editorial headline bottom left over gradient. Logo top left. Handle bottom right.
- Post 2: Full bleed photo (use photo_urls[1] if provided) covering the entire canvas. A semi-transparent overlay panel anchored to the bottom third of the image — not full width, more like a floating frosted or dark tinted card — containing the headline, subheading and CTA. The photo dominates. No solid colour blocks taking up large sections of the canvas.
- Post 3: Full bleed photo (use photo_urls[2] or photo_urls[0] if provided) covering the entire canvas. Soft gradient overlay rising from the bottom 40% — light/cream for soft_feminine and clean_minimal vibes, dark/moody for premium_luxury and bold_striking vibes. Headline and CTA sit in the gradient area. Feels editorial. No circular cropped images, no split sections, no large solid colour blocks.`}
If no photo_urls available, use ${isLuxury ? 'dark/neutral backgrounds (#000, #111, #f5f2ee) only — never brand colour as background' : 'brand colour backgrounds instead of photos'}.

GENERAL RULE: Never fill more than 20% of the canvas with a flat solid colour block. All layouts should be photo-first. Colour enters through overlays, gradients, typography and SVG accents only.

TYPOGRAPHY RULES:
FONT CONSISTENCY:
- All 3 posts for a brand must use the same font family
- The font_family from brandProfile is the primary font — use it for headlines on all posts
- If font_family is not provided, pick ONE Google Font that matches the brand vibe and use it consistently across all 3 posts
- Never switch fonts between posts
- Headline font must be identical on Post 1, Post 2 and Post 3
- Subheading and body can use a complementary weight of the same font family (e.g. light or regular if headline is bold)

- Headlines: large, bold, lowercase, strong personality
- Use mix of heavy and light font weights
- Generous line height and letter spacing
- Never centre everything — vary alignment

ALWAYS INCLUDE:
- Brand name/logo top left
- Instagram handle bottom right
- Location bottom left
- CTA button or underlined text near bottom

LOGO RULES:
- LOGO DUPLICATION: If logo_url exists, use ONLY an <img> for the logo — never a text wordmark at the same time. If logo_url is null or empty, use a text wordmark only — never show both.
- LOGO COLOUR: For a text wordmark only (no logo_url), colour the wordmark white on dark local backgrounds/overlays and black or dark grey on light local backgrounds/overlays. Infer lightness from the area immediately behind the logo.

STRICT RULES:
- Return ONLY the raw HTML. No markdown, no code fences, no explanation.
- Use inline styles only. No external CSS files.
- You may import ONE Google Font via a <link> tag if needed.
- The root element must be exactly 1080px wide and 1350px tall.
- You MUST use the exact hex colours provided. Do not substitute or invent colours.
- The design must look premium, intentional, and ready to post — not generic.

DATA-FIELD ATTRIBUTES (required for live editing):
- Wrap the logo element in a single container with data-field="logo" — either the <img> itself or a wrapper around the text wordmark (e.g. <div data-field="logo"><img ... /></div> or <div data-field="logo"><span>...</span></div>).
- Wrap the headline text element with data-field="headline" (e.g. <h1 data-field="headline">...</h1>).
- Wrap the subheading text element with data-field="subheading" (e.g. <p data-field="subheading">...</p>).
- Wrap the CTA button text element with data-field="cta" (e.g. <span data-field="cta">...</span> or <button data-field="cta">...</button>).`;

    const htmlString = await callAnthropic({
      system: systemPrompt,
      userMessage,
      maxTokens: 4096,
    });

    const cleanedHtml = htmlString
      .replace(/^```html\n?/i, '')
      .replace(/^```\n?/, '')
      .replace(/\n?```$/g, '')
      .trim();

    return new Response(
      JSON.stringify({ success: true, html: cleanedHtml }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    const stack = err instanceof Error ? err.stack : undefined;
    console.error('generate-creative-ai error:', err);

    return new Response(
      JSON.stringify({ error: message, stack }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
