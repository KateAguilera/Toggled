import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { campaigns as designCampaigns } from '../_shared/designSystem/campaignLibrary.ts';
import { postTypes as designPostTypes } from '../_shared/designSystem/postTypes.ts';
import { layouts as designLayouts } from '../_shared/designSystem/layouts.ts';
import { chooseLayout } from '../_shared/designSystem/chooseLayout.ts';
import { generateSlotValues } from '../_shared/designSystem/generateSlotValues.ts';
import { generateCaption } from '../_shared/designSystem/generateCaption.ts';
import { getWeeklyPackById } from '../_shared/designSystem/weeklyPacks.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Industry-specific defaults for v2 campaigns
// Matches src/config/industryConfigs.ts
const INDUSTRY_CONFIGS: Record<string, any> = {
  hair_salon: {
    id: 'hair_salon',
    name: 'Hair Salon / Stylist',
    textDefaults: {
      heading_1: 'Hair that turns heads',
      heading_2: 'New look, new you',
      cta: 'Book your chair',
      body: 'Expert cuts, colors, and styling for every occasion.',
    },
    iconDefaults: { icon_main: 'scissors' },
    imageDefaults: { image_main: 'stock/hair_salon_01.jpg' },
  },
  spa: {
    id: 'spa',
    name: 'Spa / Wellness',
    textDefaults: {
      heading_1: 'Relax, reset, renew',
      heading_2: 'Your sanctuary awaits',
      cta: 'Book your treatment',
      body: 'Escape the everyday with our rejuvenating treatments.',
    },
    iconDefaults: { icon_main: 'lotus' },
    imageDefaults: { image_main: 'stock/spa_01.jpg' },
  },
  nail_tech: {
    id: 'nail_tech',
    name: 'Nail Technician',
    textDefaults: {
      heading_1: 'Nails that glow all week',
      heading_2: 'Flawless finish, every time',
      cta: 'Book your slot',
      body: 'From classic manicures to custom nail art.',
    },
    iconDefaults: { icon_main: 'nail_polish' },
    imageDefaults: { image_main: 'stock/nails_01.jpg' },
  },
  fitness: {
    id: 'fitness',
    name: 'Fitness / Personal Training',
    textDefaults: {
      heading_1: 'Your goals, our plan',
      heading_2: 'Stronger every session',
      cta: 'Start your journey',
      body: 'Personalized training programs for every fitness level.',
    },
    iconDefaults: { icon_main: 'dumbbell' },
    imageDefaults: { image_main: 'stock/fitness_01.jpg' },
  },
  massage: {
    id: 'massage',
    name: 'Massage Therapy',
    textDefaults: {
      heading_1: 'Melt the stress away',
      heading_2: 'Feel the difference',
      cta: 'Book your session',
      body: 'Therapeutic massage tailored to your needs.',
    },
    iconDefaults: { icon_main: 'hands' },
    imageDefaults: { image_main: 'stock/massage_01.jpg' },
  },
  beauty: {
    id: 'beauty',
    name: 'Beauty / Makeup Artist',
    textDefaults: {
      heading_1: 'Glow like never before',
      heading_2: 'Your best look yet',
      cta: 'Book your appointment',
      body: 'Professional makeup artistry for any occasion.',
    },
    iconDefaults: { icon_main: 'makeup_brush' },
    imageDefaults: { image_main: 'stock/beauty_01.jpg' },
  },
};

// Hardcoded preset definitions (matching frontend)
const CAMPAIGN_PRESETS: Record<string, any> = {
  'valentines_glow': {
    id: 'valentines_glow',
    title: "Valentine's Glow",
    description: "Three-post Valentine's Day mini campaign for beauty and wellness brands.",
    category: "seasonal",
    creatives: [
      {
        layout_type: 'valentines_lovemode_card',
        role: 'teaser',
        defaultHeader: "Love mode:",
        defaultDescription: "",
        defaultCta: "on",
        defaultContent: "",
      },
      {
        layout_type: 'valentines_offer_special_grid',
        role: 'offer',
        defaultHeader: "40% OFF EVERYTHING",
        defaultDescription: "",
        defaultCta: "Shop Now",
        defaultContent: "+ FREE SHIPPING",
      },
      {
        layout_type: 'valentines_scattered_sale',
        role: 'reminder',
        defaultHeader: "20% OFF",
        defaultDescription: "",
        defaultCta: "Shop now",
        defaultContent: "",
      },
    ]
  },
  'monthly_reset': {
    id: 'monthly_reset',
    title: "Monthly Reset",
    description: "Six-post campaign for service businesses to showcase offerings and create urgency.",
    category: "evergreen",
    creatives: [
      {
        layout_type: 'monthly_reset_take_what_you_need',
        role: 'teaser',
        defaultHeader: "take what you need",
        defaultDescription: "",
        defaultCta: "",
        defaultContent: "",
      },
      {
        layout_type: 'monthly_reset_running_on_fumes',
        role: 'teaser',
        defaultHeader: "RUNNING ON FUMES?",
        defaultDescription: "",
        defaultCta: "IT'S TIME FOR A RESET.",
        defaultContent: "",
      },
      {
        layout_type: 'monthly_reset_pick_your_vibe',
        role: 'offer',
        defaultHeader: "PICK YOUR VIBE",
        defaultDescription: "",
        defaultCta: "VOTE IN THE COMMENTS 👇",
        defaultContent: "",
      },
      {
        layout_type: 'monthly_reset_fresh_feeling',
        role: 'offer',
        defaultHeader: "THAT FRESH",
        defaultDescription: "",
        defaultCta: "",
        defaultContent: "✨ CLIENT LOVE ✨",
      },
      {
        layout_type: 'monthly_reset_time_is_ticking',
        role: 'reminder',
        defaultHeader: "TIME IS",
        defaultDescription: "",
        defaultCta: "BOOK NOW",
        defaultContent: "",
      },
      {
        layout_type: 'last_call_availability_card',
        role: 'reminder',
        defaultHeader: "LAST CALL ",
        defaultDescription: "For This Month ",
        defaultCta: "Don't Wait!",
        defaultContent: "",
      },
    ]
  },
  'last_call_availability': {
    id: 'last_call_availability',
    title: "Last Call Availability",
    description: "V2 template for availability scheduling with urgency messaging.",
    category: "evergreen",
    creatives: [
      {
        layout_type: 'last_call_availability_card',
        role: 'reminder',
        defaultHeader: "LAST CALL ",
        defaultDescription: "For This Month ",
        defaultCta: "Don't Wait!",
        defaultContent: "",
      },
    ]
  },
  'airdrop_reveal': {
    id: 'airdrop_reveal',
    title: "AirDrop Reveal",
    description: "Single-post notification-style reveal perfect for before/after, client showcases, or special announcements.",
    category: "evergreen",
    creatives: [
      {
        layout_type: 'airdrop_notification',
        role: 'teaser',
        defaultHeader: "New Look Alert",
        defaultDescription: "Your transformation is ready to view",
        defaultCta: "",
        defaultContent: "",
      },
    ]
  }
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing authorization header');

    // Auth verification
    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Service role client for DB operations
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const body = await req.json();
    const workspaceId = body?.workspaceId;
    const type = body?.type || 'preset';
    const presetId = body?.presetId;
    const campaignId = body?.campaignId;
    const offerDetails = body?.offerDetails;
    const industry = body?.industry || 'general';
    const templatesVersion = body?.templatesVersion || 'v1';
    const availableImageUrls = Array.isArray(body?.availableImageUrls)
      ? body.availableImageUrls.filter((url: unknown) => typeof url === 'string' && url.trim())
      : [];
    const imageAssignments = body?.imageAssignments && typeof body.imageAssignments === 'object'
      ? body.imageAssignments as Record<string, { image?: string; image_1?: string; image_2?: string }>
      : null;
    const debugImages = Boolean(body?.debugImages);

    console.log('[generate-campaign] Request:', { workspaceId, type, presetId, campaignId, offerDetails, industry, templatesVersion });

    if (!workspaceId) throw new Error('workspaceId is required');
    
    if (type === 'design-system') {
      if (!campaignId) throw new Error('campaignId is required for design-system campaigns');

      const campaignDefinition = designCampaigns.find((campaign) => campaign.id === campaignId);
      if (!campaignDefinition) {
        throw new Error(`Campaign definition not found: ${campaignId}`);
      }

      const layoutsById = Object.fromEntries(designLayouts.map((layout) => [layout.id, layout]));
      const postTypesById = Object.fromEntries(designPostTypes.map((postType) => [postType.id, postType]));

      const { data: brandKit, error: brandKitError } = await supabase
        .from('brand_kit')
        .select('*')
        .eq('workspace_id', workspaceId)
        .maybeSingle();

      if (brandKitError || !brandKit) {
        throw new Error('Brand kit not found for workspace');
      }

      const campaignInsert: any = {
        workspace_id: workspaceId,
        title: campaignDefinition.title,
        description: campaignDefinition.description,
        prompt: `design-system:${campaignId}`,
        campaign_type: 'preset',
        preset_id: campaignId,
        templates_version: 'v1',
      };

      const { data: campaign, error: campaignError } = await supabase
        .from('campaigns')
        .insert(campaignInsert)
        .select()
        .single();

      if (campaignError || !campaign) {
        throw new Error(`Failed to create campaign: ${campaignError?.message || 'Unknown error'}`);
      }

      const creatives = [];
      const imageDebug: Array<{
        index: number;
        layout_type: string;
        isBeforeAfter: boolean;
        picked_image: string | null;
        picked_image_1: string | null;
        picked_image_2: string | null;
        poolSize: number;
      }> = [];

      // Prefer images passed from client; fall back to brand_assets if empty
      let imagePool = availableImageUrls;
      if (imagePool.length === 0) {
        const { data: assets, error: assetsError } = await supabase
          .from('brand_assets')
          .select('images')
          .eq('workspace_id', workspaceId)
          .maybeSingle();
        if (!assetsError && Array.isArray(assets?.images)) {
          imagePool = assets.images.filter((url: unknown) => typeof url === 'string' && url.trim());
        }
      }

      const pickRandomImage = () => {
        if (imagePool.length === 0) return null;
        const idx = Math.floor(Math.random() * imagePool.length);
        return imagePool[idx] ?? null;
      };

      for (let i = 0; i < campaignDefinition.postTypeSequence.length; i++) {
        const postTypeId = campaignDefinition.postTypeSequence[i];
        const postType = postTypesById[postTypeId];
        if (!postType) {
          throw new Error(`Post type definition not found: ${postTypeId}`);
        }

        const layoutId = chooseLayout(postType.allowedLayoutIds, layoutsById, brandKit.vibe);
        const layout = layoutsById[layoutId];
        if (!layout) {
          throw new Error(`Layout definition not found: ${layoutId}`);
        }

        const slotValues = generateSlotValues(postType.copyTemplates, brandKit, i);
        const caption = generateCaption(postType.copyTemplates, brandKit, i);
        const overlayPack = campaignId === 'valentines' ? 'valentines' : null;
        const isBeforeAfter = layout.renderer?.templateId === 'feed_before_after_split';
        const assignment = imageAssignments?.[String(i)] ?? {};
        let backgroundImageUrl: string | null = null;
        let backgroundVariants: Record<string, string | null> | null = null;
        let imageAssignmentPayload: Record<string, string | null> = { image: null, image_1: null, image_2: null };

        if (isBeforeAfter) {
          let image1 = assignment.image_1 || assignment.image || pickRandomImage();
          let image2 = assignment.image_2 || pickRandomImage();
          if (!image2 && image1) image2 = image1;
          backgroundImageUrl = image1 ?? null;
          backgroundVariants = image1 || image2 ? { image_1: image1 ?? null, image_2: image2 ?? null } : null;
          imageAssignmentPayload = {
            image: null,
            image_1: image1 ?? null,
            image_2: image2 ?? null,
          };
        } else {
          const image = assignment.image || pickRandomImage();
          backgroundImageUrl = image ?? null;
          imageAssignmentPayload = {
            image: image ?? null,
            image_1: null,
            image_2: null,
          };
        }

        const headerText = slotValues.headline1 || slotValues.headline2 || '';
        const descriptionText = slotValues.primary1 || slotValues.primary2 || '';
        const ctaText = slotValues.cta1 || slotValues.cta2 || '';
        const contentText = slotValues.primary2 || slotValues.badge1 || slotValues.badge2 || '';

        const isStoryLayout = layoutId.startsWith('layout_story_') || layoutId === 'offer_story';
        const aspectRatio = isStoryLayout ? '1080x1920' : '1080x1350';

        const { data: creative, error: creativeError } = await supabase
          .from('creatives')
          .insert({
            campaign_id: campaign.id,
            layout_type: layout.renderer.templateId,
            layout_id: layoutId,
            post_type_id: postType.id,
            slot_values: slotValues,
            caption,
            overlay_pack: overlayPack,
            status: 'draft',
            aspect_ratio: aspectRatio,
            background_image_url: backgroundImageUrl,
            background_variants: backgroundVariants,
            image_assignments: imageAssignmentPayload,
            header_text: headerText,
            description_text: descriptionText,
            cta_text: ctaText,
            content_text: contentText,
            show_header: Boolean(headerText),
            show_description: Boolean(descriptionText),
            show_cta: Boolean(ctaText),
          })
          .select()
          .single();

        if (creativeError || !creative) {
          throw new Error(`Failed to create creative ${i + 1}: ${creativeError?.message || 'Unknown error'}`);
        }

        creatives.push(creative);
        if (debugImages) {
          imageDebug.push({
            index: i,
            layout_type: layout.renderer?.templateId ?? layoutId,
            isBeforeAfter,
            picked_image: imageAssignmentPayload.image ?? null,
            picked_image_1: imageAssignmentPayload.image_1 ?? null,
            picked_image_2: imageAssignmentPayload.image_2 ?? null,
            poolSize: imagePool.length,
          });
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          campaign,
          creatives,
          image_debug: debugImages ? imageDebug : undefined,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // =====================================================================
    // WEEKLY PACK MODE
    // Creates 7 creatives from a WeeklyPack definition (5 feed + 2 story).
    // Each creative stores pack_id and slot_id so the editor can look up
    // allowed swap templates later.
    //
    // Text generation uses generateSlotValues() + generateCaption() from
    // the slot's linked post type, with template sampleFields as fallback.
    // =====================================================================

    // Template sampleFields lookup — mirrors the sampleFields defined in each
    // template JSON file under public/Campaigns/design-system/templates/.
    // The edge function cannot read those files at runtime, so we inline them.
    const TEMPLATE_SAMPLE_FIELDS: Record<string, Record<string, string>> = {
      feed_photo_spotlight_minimal:    { text_1: '@{{handle}}' },
      feed_01_spotlight_polaroid:      { subheading: 'soft pink BIAB', text_1: '@{{handle}}' },
      feed_01_spotlight_noframe_label: { headline: 'new set', text_1: '@{{handle}}' },
      feed_02_grid2_sidebyside:        { headline: 'new set', text_1: '@{{handle}}' },
      feed_02_grid2_stacked:           { headline: 'new set', text_1: '@{{handle}}' },
      feed_grid2_collage:              { text_1: '@{{handle}}' },
      feed_03_grid3_hero_left:         { headline: "Which one's your fave?", text_1: '@{{handle}}' },
      feed_03_grid3_equal:             { headline: "Which one's your fave?", text_1: '@{{handle}}' },
      feed_grid3_collage_editorial:    { text_1: '@{{handle}}' },
      feed_04_beforeafter_side_labels: { headline: 'Before', subheading: 'After', cta: 'Infill refresh', text_1: '@{{handle}}' },
      feed_04_beforeafter_stack_labels:{ headline: 'Before', subheading: 'After', cta: 'Infill refresh', text_1: '@{{handle}}' },
      feed_booking_nudge_sticker_corner: { headline: 'DM to book', text_1: '@{{handle}}' },
      feed_05_booking_cta_bar:         { headline: 'DM to book', text_1: '@{{handle}}' },
      feed_05_booking_slots_panel:     { headline: 'AVAILABLE APPOINTMENTS', subheading: 'AUGUST', text_1: '@{{handle}}' },
      story_01_bts_label_top:          { headline: "Today's set", text_1: '@{{handle}}' },
      story_01_bts_label_timestamp:    { headline: '11:00 AM', subheading: 'pilates done & pictures', text_1: '@{{handle}}' },
      story_bts_phone_frame:           { headline: 'BTS', text_1: '@{{handle}}' },
      story_02_slots_week:             { headline: 'AVAILABLE APPOINTMENTS', subheading: 'AUGUST', text_1: '@{{handle}}' },
      story_02_slots_day:              { headline: 'AVAILABLE', subheading: 'Appointments', text_1: 'FRIDAY, OCT 14' },
    };

    // Simple token replacer for sampleFields (handles {{handle}} etc.)
    const applySampleTokens = (text: string, brandKit: any) => {
      return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) => {
        if (key === 'handle') return brandKit?.handle || '';
        if (key === 'booking_method') return brandKit?.booking_method || 'Book now';
        if (key === 'booking_url') return brandKit?.booking_url || '';
        return '';
      });
    };

    if (type === 'weekly-pack') {
      const packId = body?.packId;
      if (!packId) throw new Error('packId is required for weekly-pack campaigns');

      const pack = getWeeklyPackById(packId);
      if (!pack) throw new Error(`Weekly pack not found: ${packId}`);

      // Fetch brand kit for text tokens (optional – works without it)
      const { data: brandKit } = await supabase
        .from('brand_kit')
        .select('*')
        .eq('workspace_id', workspaceId)
        .maybeSingle();

      // Fetch brand settings for logo etc. (optional)
      const { data: brandSettings } = await supabase
        .from('brand_settings')
        .select('*')
        .eq('workspace_id', workspaceId)
        .maybeSingle();

      // Build image pool
      let imagePool = availableImageUrls;
      if (imagePool.length === 0) {
        const { data: assets } = await supabase
          .from('brand_assets')
          .select('images')
          .eq('workspace_id', workspaceId)
          .maybeSingle();
        if (Array.isArray(assets?.images)) {
          imagePool = assets.images.filter((url: unknown) => typeof url === 'string' && (url as string).trim());
        }
      }

      const pickRandomImage = () => {
        if (imagePool.length === 0) return null;
        return imagePool[Math.floor(Math.random() * imagePool.length)] ?? null;
      };

      // Create campaign row
      const { data: campaign, error: campaignError } = await supabase
        .from('campaigns')
        .insert({
          workspace_id: workspaceId,
          title: pack.name,
          description: `${pack.slots.length}-post weekly pack (${packId})`,
          prompt: `weekly-pack:${packId}`,
          campaign_type: 'preset',
          preset_id: packId,
          templates_version: 'v1',
        })
        .select()
        .single();

      if (campaignError || !campaign) {
        throw new Error(`Failed to create campaign: ${campaignError?.message || 'Unknown error'}`);
      }

      console.log('[generate-campaign] Weekly pack campaign created:', campaign.id);

      const creatives = [];

      for (let i = 0; i < pack.slots.length; i++) {
        const slot = pack.slots[i];
        const templateId = slot.default_template_id;
        const isStory = slot.format === 'story';
        const aspectRatio = isStory ? '1080x1920' : '1080x1350';

        // Determine how many images this slot's template needs.
        // Templates bind to background_variants.image_1/2/3 for multi-image,
        // or background_image_url for single-image layouts.
        const multiImageSlots: Record<string, number> = {
          feed_grid2: 2,
          feed_grid3: 3,
          feed_before_after: 2,
        };
        const imageCount = multiImageSlots[slot.slot_id] ?? 0; // 0 = single image

        // Image handling
        const assignment = imageAssignments?.[String(i)] ?? {};
        let backgroundImageUrl: string | null = null;
        let backgroundVariants: Record<string, string | null> | null = null;
        let imageAssignmentPayload: Record<string, string | null> = { image: null, image_1: null, image_2: null };

        if (imageCount >= 2) {
          // Multi-image template: populate background_variants
          const image1 = assignment.image_1 || assignment.image || pickRandomImage();
          let image2 = assignment.image_2 || pickRandomImage();
          if (!image2 && image1) image2 = image1;
          backgroundImageUrl = image1 ?? null;
          const variants: Record<string, string | null> = {
            image_1: image1 ?? null,
            image_2: image2 ?? null,
          };
          if (imageCount >= 3) {
            const image3 = pickRandomImage();
            variants.image_3 = image3 ?? image1 ?? null;
          }
          backgroundVariants = variants;
          imageAssignmentPayload = { image: null, image_1: image1 ?? null, image_2: image2 ?? null };
        } else {
          // Single-image template
          const image = assignment.image || pickRandomImage();
          backgroundImageUrl = image ?? null;
          imageAssignmentPayload = { image: image ?? null, image_1: null, image_2: null };
        }

        // Use public:design-system:<templateId> as layout_type for JSON-driven rendering
        const layoutType = `public:design-system:${templateId}`;

        // -----------------------------------------------------------------
        // Text generation: use generateSlotValues + template sampleFields
        // -----------------------------------------------------------------
        const postType = designPostTypes.find((pt) => pt.id === slot.post_type_id);
        const copyTemplates = postType?.copyTemplates ?? { slots: {}, captions: [] };

        // Generate context-aware text from the post type's copy templates + brand kit
        const generatedSlots = generateSlotValues(copyTemplates, brandKit, i);

        // Generate a caption from the post type's caption templates
        const caption = generateCaption(copyTemplates, brandKit, i);

        // Fallback placeholder text from the template's sampleFields
        const sampleFields = TEMPLATE_SAMPLE_FIELDS[templateId] ?? {};
        const resolveSample = (field: string) =>
          sampleFields[field] ? applySampleTokens(sampleFields[field], brandKit) : '';

        // Map generated slots → DB columns.
        // Template sampleFields take priority (they match the visual design);
        // generated slots are the fallback for templates without sampleFields.
        const headerText = resolveSample('headline') || generatedSlots.headline1 || '';
        const descriptionText = resolveSample('subheading') || generatedSlots.primary1 || '';
        const ctaText = resolveSample('cta') || generatedSlots.cta1 || '';

        // text_1 is typically the handle watermark — if the sampleField contains
        // a handle token, resolve it; otherwise fall back to generated text
        const sampleText1 = resolveSample('text_1');
        const contentText = sampleText1 || generatedSlots.primary2 || '';

        // Build slot_values with pack/slot metadata so the editor can look up allowed swaps
        const slotValues: Record<string, any> = {
          _pack_id: packId,
          _slot_id: slot.slot_id,
          ...generatedSlots,
        };

        // Merge text visibility flags and body color into background_variants
        const mergedVariants: Record<string, any> = {
          ...(backgroundVariants ?? {}),
          show_text_1: Boolean(contentText),
          text_1_color: '#FFFFFF',
        };

        const { data: creative, error: creativeError } = await supabase
          .from('creatives')
          .insert({
            campaign_id: campaign.id,
            layout_type: layoutType,
            layout_id: templateId,
            post_type_id: slot.slot_id,
            slot_values: slotValues,
            caption,
            status: 'draft',
            aspect_ratio: aspectRatio,
            background_image_url: backgroundImageUrl,
            background_variants: mergedVariants,
            image_assignments: imageAssignmentPayload,
            header_text: headerText,
            description_text: descriptionText,
            cta_text: ctaText,
            content_text: contentText,
            show_header: Boolean(headerText),
            show_description: Boolean(descriptionText),
            show_cta: Boolean(ctaText),
            show_logo: true,
            brand_logo_url: brandSettings?.logo_url ?? null,
            font_family: brandSettings?.font_family || 'Poppins',
            cta_bg_color: brandSettings?.primary_colour || '#111111',
          })
          .select()
          .single();

        if (creativeError || !creative) {
          throw new Error(`Failed to create creative ${i + 1} (${slot.slot_id}): ${creativeError?.message || 'Unknown error'}`);
        }

        creatives.push(creative);
        console.log(`[generate-campaign] Weekly pack creative ${i + 1}/${pack.slots.length} created: ${slot.slot_id} → ${templateId} (postType: ${slot.post_type_id})`);
      }

      return new Response(
        JSON.stringify({
          success: true,
          campaign,
          creatives,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // MVP: Only support preset mode
    if (type !== 'preset') {
      throw new Error('Only preset campaigns are supported in this version');
    }
    
    if (!presetId) throw new Error('presetId is required for preset campaigns');

    // Fetch brand settings
    const { data: brandSettings, error: brandError } = await supabase
      .from('brand_settings')
      .select('*')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (brandError || !brandSettings) {
      throw new Error('Brand settings not found for workspace');
    }

    console.log('[generate-campaign] Brand settings loaded:', brandSettings.brand_name);

    // Get preset definition
    const preset = CAMPAIGN_PRESETS[presetId];
    if (!preset) throw new Error(`Preset not found: ${presetId}`);

    console.log('[generate-campaign] Using preset:', preset.title);

    // Build campaign prompt
    const campaignPrompt = offerDetails 
      ? `preset:${presetId} | offer: ${offerDetails}`
      : `preset:${presetId}`;

    // Generate initial social copy for each platform
    // This separates social captions from on-image creative text
    const socialCopy = [
      {
        id: crypto.randomUUID(),
        platform: 'instagram',
        variant: 'short',
        text: offerDetails 
          ? `${offerDetails} 💫\n\n${preset.description}\n\n#sale #offer`
          : `${preset.description}\n\n#${brandSettings.brand_name.toLowerCase().replace(/\s+/g, '')}`,
      },
      {
        id: crypto.randomUUID(),
        platform: 'facebook',
        variant: 'long',
        text: offerDetails
          ? `🎉 ${offerDetails}\n\n${preset.description}\n\nCheck out our latest campaign!`
          : `${preset.description}\n\nVisit us to learn more!`,
      },
      {
        id: crypto.randomUUID(),
        platform: 'linkedin',
        variant: 'standard',
        text: `${preset.description}${offerDetails ? `\n\n${offerDetails}` : ''}`,
      },
    ];

    // Create campaign record with social copy, industry, and templates version
    const campaignInsert: any = {
      workspace_id: workspaceId,
      title: preset.title,
      description: preset.description,
      prompt: campaignPrompt,
      campaign_type: 'preset',
      preset_id: presetId,
      social_copy: socialCopy,
      industry: industry,
      templates_version: templatesVersion,
    };
    
    console.log('[generate-campaign] Attempting to insert campaign:', campaignInsert);
    
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .insert(campaignInsert)
      .select()
      .single();

    if (campaignError || !campaign) {
      console.error('[generate-campaign] Campaign creation error:', campaignError);
      console.error('[generate-campaign] Campaign error details:', JSON.stringify(campaignError, null, 2));
      throw new Error(`Failed to create campaign: ${campaignError?.message || 'Unknown error'}`);
    }

    console.log('[generate-campaign] Campaign created:', campaign.id);

    // =================================================================
    // COLOR HANDLING
    // By default, set colors to null so template fallbacks (original design) apply.
    // Users can override with brand colors via the editor if they choose.
    // =================================================================

    // Resolve industry config for v2 campaigns
    const industryConfig = templatesVersion === 'v2' ? INDUSTRY_CONFIGS[industry] : undefined;
    
    if (templatesVersion === 'v2' && industryConfig) {
      console.log(`[generate-campaign] Using industry config for: ${industryConfig.name}`);
    } else if (templatesVersion === 'v2') {
      console.log(`[generate-campaign] V2 campaign but no industry config found for: ${industry}`);
    }

    // Generate creatives (without images for now - can be added later)
    const creatives = [];
    
    for (let i = 0; i < preset.creatives.length; i++) {
      const template = preset.creatives[i];
      console.log(`[generate-campaign] Creating creative ${i + 1}/${preset.creatives.length}: ${template.role}`);

      // V2 Templates: monthly_reset_running_on_fumes, last_call_availability_card
      const isV2Template = template.layout_type === 'monthly_reset_running_on_fumes' || 
                          template.layout_type === 'last_call_availability_card';
      
      // Start with preset defaults
      let headerText = template.defaultHeader;
      let ctaText = template.defaultCta;
      let descriptionText = template.defaultDescription;
      let contentText = template.defaultContent || null;
      
      // For v2 campaigns with v2 templates, apply industry defaults
      if (templatesVersion === 'v2' && isV2Template && industryConfig) {
        console.log(`[generate-campaign] Applying industry defaults to v2 template: ${template.layout_type}`);
        
        // Apply industry text defaults, falling back to preset defaults
        headerText = industryConfig.textDefaults?.heading_1 || headerText;
        ctaText = industryConfig.textDefaults?.cta || ctaText;
        
        // For v2, description could map to body or heading_2
        if (industryConfig.textDefaults?.body) {
          descriptionText = industryConfig.textDefaults.body;
        }
        
        console.log(`[generate-campaign] Industry-applied text - header: "${headerText}", cta: "${ctaText}"`);
      }

      // Default: null = use template's original fallback colors
      let creativeHeaderColor = null;
      let creativeCTABgColor = null;
      let creativeCTATextColor = null;
      let creativeDescriptionColor = null;

      // Special override: lovemode_card needs dark header text (white card background)
      if (template.layout_type === 'valentines_lovemode_card') {
        creativeHeaderColor = '#101828'; // Always dark for readability on white
      }

      const { data: creative, error: creativeError } = await supabase
        .from('creatives')
        .insert({
          campaign_id: campaign.id,
          layout_type: template.layout_type,
          aspect_ratio: '1080x1350',
          background_image_url: null, // TODO: Generate with Flux later
          background_source: 'ai_generated',
          header_text: headerText,
          description_text: descriptionText,
          cta_text: ctaText,
          content_text: contentText,
          show_header: true,
          show_description: descriptionText !== '',
          show_cta: ctaText !== '',
          show_logo: true,
          brand_logo_url: brandSettings.logo_url,
          font_family: brandSettings.font_family || 'Poppins',
          header_color: creativeHeaderColor,
          header_font_size: 48,
          description_color: creativeDescriptionColor,
          description_font_size: 24,
          cta_text_color: creativeCTATextColor,
          cta_bg_color: creativeCTABgColor,
          cta_font_size: 18,
        })
        .select()
        .single();

      if (creativeError || !creative) {
        console.error('[generate-campaign] Creative creation error:', creativeError);
        throw new Error(`Failed to create creative ${i + 1}`);
      }

      creatives.push(creative);
      console.log(`[generate-campaign] Creative ${i + 1} created successfully with layout_type: ${creative.layout_type}`);
    }

    console.log('[generate-campaign] All creatives created successfully');
    console.log('[generate-campaign] Response creatives:', creatives.map(c => ({ id: c.id, layout_type: c.layout_type })));

    return new Response(
      JSON.stringify({
        success: true,
        campaign: campaign,
        creatives: creatives,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[generate-campaign] Error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unexpected error';
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
