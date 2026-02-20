import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { validateUUID } from '../_shared/auth-utils.ts';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

const corsHeaders = getCorsHeaders();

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
    return handleCorsPreFlight();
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
    const presetId = typeof body?.presetId === 'string' ? body.presetId.trim().slice(0, 100) : undefined;
    const offerDetails = typeof body?.offerDetails === 'string' ? body.offerDetails.trim().slice(0, 500) : '';
    const industry = typeof body?.industry === 'string' ? body.industry.trim().slice(0, 50) : 'general';
    const templatesVersion = body?.templatesVersion === 'v2' ? 'v2' : 'v1';

    console.log('[generate-campaign] Request:', { workspaceId, type, presetId, offerDetails, industry, templatesVersion });

    if (!workspaceId) throw new Error('workspaceId is required');
    validateUUID(workspaceId, 'workspaceId');

    // Verify user owns this workspace
    const { data: wsCheck, error: wsCheckError } = await supabase
      .from('workspaces')
      .select('id, owner_id')
      .eq('id', workspaceId)
      .single();

    if (wsCheckError || !wsCheck || wsCheck.owner_id !== user.id) {
      throw new Error('Workspace not found or access denied');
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
    if (!preset) throw new Error('Preset not found');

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

    // Only expose safe, expected error messages to the client
    const safeMessages = [
      'Missing authorization header',
      'Not authenticated',
      'workspaceId is required',
      'Invalid workspaceId format',
      'Workspace not found or access denied',
      'Only preset campaigns are supported in this version',
      'presetId is required for preset campaigns',
      'Brand settings not found for workspace',
      'Preset not found',
    ];
    const rawMessage = error instanceof Error ? error.message : '';
    const isSafe = safeMessages.includes(rawMessage);
    const errorMessage = isSafe ? rawMessage : 'An error occurred generating the campaign. Please try again.';

    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
