import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import { callAnthropic } from '../_shared/anthropic-utils.ts';
import { selectPhotosForCampaign } from '../_shared/select-photos-for-campaign.ts';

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
  totalPosts?: number;
  workspaceId?: string;
  creative_direction?: string;
  layout_type?: string;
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
    const creativeDirection =
      typeof body.creative_direction === 'string'
        ? body.creative_direction.trim()
        : '';
    const layoutType =
      typeof body.layout_type === 'string'
        ? body.layout_type.trim()
        : '';

    const brandName = brandProfile.name ?? 'Brand';
    const logoUrl = brandProfile.logo_url ?? null;
    const primaryColor = brandProfile.primary_color ?? '#4F46E5';
    const secondaryColor = brandProfile.secondary_color ?? '#7C3AED';
    const brandVibe = brandProfile.brand_vibe ?? 'professional';
    const tone = (brandProfile.tone ?? brandProfile.brand_vibe ?? '').toLowerCase();
    const isLuxury = tone.includes('luxury');
    const instagramHandle = brandProfile.instagram_handle ?? '';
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
    const rawTotalPosts = body.totalPosts;
    const totalPosts =
      typeof rawTotalPosts === 'number' && Number.isFinite(rawTotalPosts) && rawTotalPosts >= 1
        ? Math.floor(rawTotalPosts)
        : 3;

    const hasLogo = Boolean(logoUrl && String(logoUrl).trim());
    const logoInstruction = hasLogo
      ? `- Logo URL: ${logoUrl} — LOGO DUPLICATION: use ONLY an <img> for the logo. Never render a text wordmark at the same time. Use onerror="this.style.display='none'" on the img if it fails.`
      : `- Logo: no image URL — LOGO DUPLICATION: use a text wordmark only (brand name, letter-spaced, bold). Never use an <img> and a wordmark together. LOGO COLOUR (wordmark only): set fill or color to white (#ffffff) when the wordmark sits on a dark background or dark overlay/gradient in that area; use black or near-black (#0a0a0a) when it sits on a light/cream/white background or light overlay. Judge from the local background/overlay behind the wordmark, not from unrelated areas of the canvas.`;

    const photoUrlsSection =
      photoUrls.length > 0
        ? `- Photo URLs (use as full bleed or featured images): ${photoUrls.map((u, i) => `photo_urls[${i}]=${u}`).join(', ')} — Use these in layouts. If no images available, fall back to brand colour backgrounds.`
        : '- Photo URLs: none — Use brand colour backgrounds for imagery.';

    const layoutInstructionLine = layoutType
      ? `This is Post ${postNumber} of ${totalPosts} — apply the LAYOUT TYPE compositional brief in the system prompt as the primary layout for this post.`
      : `This is Post ${postNumber} of ${totalPosts} — apply the layout for Post ${postNumber} as specified in the system prompt.`;

    const userMessage = `Design an Instagram post (1080x1350px) with these exact brand and campaign details.
${layoutInstructionLine}

BRAND:
- Name: ${brandName}
${logoInstruction}
- Primary colour: ${primaryColor} — ${isLuxury ? 'accent only (CTA, underlines, small details). NEVER as background or full-panel fill.' : 'use as the dominant background or key accent'}
- Secondary colour: ${secondaryColor} — ${isLuxury ? 'accent only unless neutral.' : 'use for supporting elements'}
- Brand tone: ${brandVibe}
${fontFamily ? `- Font: ${fontFamily} — use this font family for headlines on all ${totalPosts} posts. Never switch fonts between posts.` : `- Font: not specified — pick ONE Google Font that matches the brand vibe and use it consistently across all ${totalPosts} posts.`}
${photoUrlsSection}
${instagramHandle ? `- Instagram: ${instagramHandle} — bottom right; mark that element with data-field="instagram" (see system prompt).` : ''}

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

    const creativeDirectionBlock = creativeDirection
      ? `

CAMPAIGN CREATIVE DIRECTION (composition and mood only):
${creativeDirection}

Rules for this block:
- Apply this to composition, energy, density of graphics, and editorial mood only.
- Do NOT change brand colours, fonts, logo rules, or hex values given in the user message.
- Photos from photo_urls / hero imagery must remain the dominant visual; do not replace imagery with flat colour fields to achieve this mood.
`
      : '';

    const postNumberPhotoFallbackLine = `If no photo_urls available, use ${isLuxury ? 'dark/neutral backgrounds (#000, #111, #f5f2ee) only — never brand colour as background' : 'brand colour backgrounds instead of photos'}.`;

    const postNumberLayoutRules = isLuxury
      ? `- Post 1: Full bleed photo (use photo_urls[0] if provided), dark gradient overlay from bottom, large editorial headline over image. Dark/neutral background if no photo.
- Post 2: Full bleed photo (use photo_urls[1] if provided) covering the entire canvas. A semi-transparent overlay panel anchored to the bottom third of the image — not full width, more like a floating frosted or dark tinted card — containing the headline, subheading and CTA. The photo dominates. No solid colour blocks taking up large sections of the canvas.
- Post 3: Full bleed photo (use photo_urls[2] or photo_urls[0] if provided) covering the entire canvas. Soft gradient overlay rising from the bottom 40% — dark/moody for premium_luxury and bold_striking vibes. Headline and CTA sit in the gradient area. Feels editorial. No circular cropped images, no split sections, no large solid colour blocks.`
      : `- Post 1: Full bleed photo (use photo_urls[0] if provided) covering entire canvas. Dark gradient overlay from bottom 60%. Large editorial headline bottom left over gradient. Logo top left. Handle bottom right.
- Post 2: Full bleed photo (use photo_urls[1] if provided) covering the entire canvas. A semi-transparent overlay panel anchored to the bottom third of the image — not full width, more like a floating frosted or dark tinted card — containing the headline, subheading and CTA. The photo dominates. No solid colour blocks taking up large sections of the canvas.
- Post 3: Full bleed photo (use photo_urls[2] or photo_urls[0] if provided) covering the entire canvas. Soft gradient overlay rising from the bottom 40% — light/cream for soft_feminine and clean_minimal vibes, dark/moody for premium_luxury and bold_striking vibes. Headline and CTA sit in the gradient area. Feels editorial. No circular cropped images, no split sections, no large solid colour blocks.`;

    const postNumberLayoutBlock = `LAYOUT BY POST NUMBER (apply the one matching the post number in the user message):
${postNumberLayoutRules}
${postNumberPhotoFallbackLine}`;

    const layoutCohesionOverride = layoutType
      ? `

PER-POST LAYOUT OVERRIDE:
When the LAYOUT TYPE brief above applies to this post, composition and structure may differ from other posts in the same campaign; still keep font family, logo treatment, and CTA button style consistent with the TYPOGRAPHY and STRICT RULES sections.
`
      : '';

    const layoutTypePrimaryBlock = layoutType
      ? `LAYOUT TYPE (primary compositional brief for this post):
${layoutType}

Rules for this layout brief:
- This is the main compositional instruction for this frame (e.g. split vs full bleed, text placement, visual energy). Interpret it together with CAMPAIGN CREATIVE DIRECTION (if any) below and BRAND VIBE RULES in the user message.
- Brand colours, fonts, logo rules, and hex values from the user message take precedence where they conflict with purely decorative choices implied by this brief.
- Photography from photo_urls / hero imagery must remain the dominant visual; this brief directs composition only — do not replace imagery with flat colour fields to satisfy the brief.
${layoutCohesionOverride}`
      : '';

    const layoutSection = layoutType ? layoutTypePrimaryBlock : postNumberLayoutBlock;

    const systemPrompt = `You are a Shoreditch creative agency designer. Your job is to generate a single self-contained HTML/CSS file that renders a pixel-perfect 1080x1350px Instagram post.
${luxuryBlock}

${layoutSection}
${creativeDirectionBlock}

GENERAL RULE: Never fill more than 20% of the canvas with a flat solid colour block. All layouts should be photo-first. Colour enters through overlays, gradients, typography and SVG accents only.

TYPOGRAPHY RULES:
FONT CONSISTENCY:
- All ${totalPosts} posts for a brand must use the same font family
- The font_family from brandProfile is the primary font — use it for headlines on all posts
- If font_family is not provided, pick ONE Google Font that matches the brand vibe and use it consistently across all ${totalPosts} posts
- Never switch fonts between posts
- Headline font must be identical on every post from Post 1 through Post ${totalPosts}
- Subheading and body can use a complementary weight of the same font family (e.g. light or regular if headline is bold)

- Headlines: large, bold, lowercase, strong personality
- Use mix of heavy and light font weights
- Generous line height and letter spacing
- Never centre everything — vary alignment
- READABILITY AT 1080×1350: subheading (data-field="subheading") must use inline font-size 30px (line-height ~1.3–1.4). CTA (data-field="cta") label must be 24px with comfortable button padding (e.g. 14px 28px minimum). Do not use tiny body copy for subheading or CTA.

ALWAYS INCLUDE:
- Brand name/logo top left
- If brand Instagram handle is provided in the user message: show it bottom right on a single element with data-field="instagram". If no handle provided, omit the Instagram line entirely (no placeholder).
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
- Primary full-bleed or main featured photo: one element MUST be marked data-field="hero". Prefer a single <img data-field="hero" ...> for the main photo. If the design uses background-image on a div for that photo, put data-field="hero" on that div and use inline background-image in its style. Never put data-field="hero" on the logo.
- Wrap the headline text element with data-field="headline" (e.g. <h1 data-field="headline">...</h1>).
- Wrap the subheading text element with data-field="subheading" (e.g. <p data-field="subheading">...</p>).
- Wrap the CTA button text element with data-field="cta" (e.g. <span data-field="cta">...</span> or <button data-field="cta">...</button>).
- Bottom-right Instagram handle (when included): wrap that text in one element with data-field="instagram" (e.g. <span data-field="instagram">@handle</span>). Do not put data-field="instagram" on the logo.`;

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

    // Debug: verify data-field attributes in model output (Supabase function logs)
    console.log('[generate-creative-ai] cleaned HTML length:', cleanedHtml.length);
    console.log('[generate-creative-ai] data-field substring checks:', {
      headline: cleanedHtml.includes('data-field="headline"'),
      subheading: cleanedHtml.includes('data-field="subheading"'),
      cta: cleanedHtml.includes('data-field="cta"'),
      logo: cleanedHtml.includes('data-field="logo"'),
      hero: cleanedHtml.includes('data-field="hero"'),
      instagram: cleanedHtml.includes('data-field="instagram"'),
    });
    console.log('[generate-creative-ai] raw HTML:', cleanedHtml);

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
