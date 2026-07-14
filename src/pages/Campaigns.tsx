import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useFirstRunTour } from "@/contexts/FirstRunTourContext";
import { useWorkspaceRouteSync } from "@/hooks/useWorkspaceRouteSync";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Info, Loader2, Sparkles, ThumbsUp, ThumbsDown, CalendarCheck } from "lucide-react";
import { CampaignPlanningModal } from "@/components/CampaignPlanningModal";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import {
  fetchCampaignDefinitions,
  formatActiveWindowLabel,
  formatActiveWindowRangeShort,
  isCampaignDefinitionActive,
  isCampaignDefinitionUpcoming,
  type CampaignDefinition,
  type CampaignDefinitionCategory,
} from "@/config/campaignDefinitions";
import { resolveVisualWorld, getPreviewImageForCampaign, getLayoutStyleForCampaign } from "@/lib/campaignVisualWorld";
import { splitTitleTwoLines } from "@/lib/splitTitleTwoLines";
import { PhoneMockupScreen } from "@/components/phoneMockup/PhoneMockupScreen";
import { sanitizeUserFacingMessage } from "@/lib/sanitizeUserFacingMessage";
import { callEdgeFunction } from "@/actions/edgeFunctions";
import { resolveStorageDisplayUrl } from "@/lib/storageSignedUrl";
import { repairedCaptionForCampaign } from "@/lib/campaignCaptionQuality";
import type { Json } from "@/integrations/supabase/types";
import { GenerationProgress, type GenerationStep } from "@/components/GenerationProgress";
import { getBusinessMemoryFromSettings, scoreCampaignDefinition, type BusinessMemory } from "@/lib/weeklyBrief";
import {
  buildCampaignMemoryContext,
  campaignMemoryCompletion,
  inferCampaignMemoryDetails,
  type CampaignMemory,
} from "@/types/campaignMemory";
import {
  CAMPAIGN_OUTCOMES,
  groupCampaignDefinitionsByOutcome,
} from "@/lib/campaignLibrary";
import { buildPackDisplayDetails } from "@/lib/campaignReview";
import "@/styles/campaignsHome.css";

const HOME_GENERATION_STEPS: GenerationStep[] = [
  { label: "Reading your brand…", sublabel: "Loading your colours, fonts and voice" },
  { label: "Choosing the best layouts…", sublabel: "Picking templates for your campaign" },
  { label: "Generating your content…", sublabel: "Building your on-brand creatives" },
  { label: "Almost ready…", sublabel: "Saving your campaign" },
];

type CampaignRow = {
  id: string;
  title: string;
  description: string | null;
  prompt: string;
  created_at: string | null;
  preset_id: string | null;
  campaign_type: string | null;
  social_copy: Json | null;
  first_creative_thumbnail?: string | null;
  first_creative_id?: string | null;
  creative_count: number;
  captions_count: number;
  quality_rating?: number | null;
  offer_details?: string | null;
  campaign_context?: string | null;
  campaign_angle?: string | null;
  creative_direction?: string | null;
  trend_context?: string | null;
};

function countCaptions(social: Json | null): number {
  if (!social || !Array.isArray(social)) return 0;
  return social.length;
}

function heroTitleParts(title: string): { before: string; em: string } {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return { before: "", em: title.trim() || "campaign" };
  const em = words.pop()!;
  return { before: words.join(" "), em };
}

function badgeClassForCampaign(
  row: "active" | "newDrops" | "seasonal",
  def: CampaignDefinition | null,
): string {
  if (def?.category === "seasonal") return "ch-badge ch-badge-seasonal";
  if (def?.category === "evergreen") return "ch-badge ch-badge-evergreen";
  if (def?.category === "promotional") return "ch-badge ch-badge-limited";
  return "ch-badge ch-badge-new";
}

function badgeLabelForCampaign(row: "active" | "newDrops" | "seasonal", def: CampaignDefinition | null): string | null {
  if (row === "active") return null;
  if (def?.category === "seasonal") return "seasonal";
  if (def?.category === "evergreen") return "evergreen";
  if (def?.category === "promotional") return "limited";
  return "new";
}

function bestForFromCategory(category: CampaignDefinitionCategory | null): string {
  switch (category) {
    case "seasonal":
      return "Timed moments, holidays, and seasonal stories that fit the calendar.";
    case "evergreen":
      return "Always-on posts you can reuse and rotate without feeling out of date.";
    case "promotional":
      return "Sales, launches, urgency, and limited-time offers.";
    default:
      return "Flexible campaigns tailored to your brand and goals.";
  }
}

const SEASONAL_TITLE_BY_MONTH: Readonly<Record<number, string>> = {
  0:  "✨ Fresh Start",
  1:  "💍 Bridal Bookings",
  2:  "🌸 Spring Refresh",
  3:  "🌸 Spring Refresh",
  4:  "💍 Bridal Bookings",
  5:  "☀️ Summer Starts Here",
  6:  "☀️ Summer Starts Here",
  7:  "✨ September Reset",
  8:  "✨ September Reset",
  9:  "🍂 Autumn Mood",
  10: "🎁 Gift Season",
  11: "🎄 Christmas Bookings",
} as const;

function getMonthlySeasonalTitle(): string {
  return SEASONAL_TITLE_BY_MONTH[new Date().getMonth()] ?? "✨ Fresh Start";
}

const RECIPE_TOOLTIP_CONTEXT: Record<string, string> = {
  business_essentials: "Perfect if you're just starting out or rebranding",
  new_client_welcome:  "Ideal for attracting first-time clients",
  slow_week_filler:    "Use when you need bookings fast",
  nail_art_showcase:   "Great for showcasing a recent set you're proud of",
  new_service_launch:  "Use when introducing a new treatment or service",
  spring_refresh:      "Use in March/April for fresh season energy",
  summer_glow:         "Best posted in May/June for summer demand",
  wedding_season:      "Start posting in Feb/March for wedding season",
  back_to_school:      "Use in late August to capture the back to school crowd",
  autumn_transition:   "Post in September/October for seasonal engagement",
  halloween:           "Best used 2-3 weeks before Halloween",
  black_friday:        "Use in November before the gifting rush",
  christmas_glam:      "Post in late November to fill your festive diary",
  new_year_reset:      "Perfect for January when clients are looking for a reset",
};

type CampaignCardInfoButtonProps = {
  title: string;
  postCount: number;
  postContext: "saved" | "template" | "locked";
  captionsCount?: number;
  description: string;
  creativeDirection?: string | null;
  category: CampaignDefinitionCategory | null;
  createsLabel?: string | null;
  recipeId?: string;
  /** When set, trigger is still clickable on locked cards (parent uses pointer-events: none). */
  lockedCard?: boolean;
};

function CampaignCardInfoButton({
  title,
  description,
  createsLabel,
  recipeId,
  lockedCard,
}: CampaignCardInfoButtonProps) {
  const context = (recipeId && RECIPE_TOOLTIP_CONTEXT[recipeId]) || description.trim();

  return (
    <HoverCard openDelay={150} closeDelay={100}>
      <HoverCardTrigger asChild>
        <button
          type="button"
          className={`ch-card-info${lockedCard ? " ch-card-info-locked" : ""}`}
          aria-label={`About ${title}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <Info className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden />
        </button>
      </HoverCardTrigger>
      <HoverCardContent
        className="w-72 max-w-[min(18rem,calc(100vw-2rem))] space-y-2 text-left text-[13px] leading-snug bg-[#d4d3d6] border-[#bfbdc4] dark:bg-[#635f72] dark:border-[#6b677a]"
        align="start"
        side="bottom"
        sideOffset={6}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {context ? (
          <p className="text-[#575464] dark:text-[#dddcdd]">{context}</p>
        ) : null}
        {createsLabel ? (
          <p className="text-[#575464] dark:text-[#dddcdd]">
            <span className="font-medium">Creates:</span> {createsLabel}
          </p>
        ) : null}
      </HoverCardContent>
    </HoverCard>
  );
}

const CREATE_CATEGORY_SECTIONS: { category: CampaignDefinitionCategory; rowTitle: string }[] = [
  { category: "seasonal", rowTitle: "seasonal" },
  { category: "evergreen", rowTitle: "evergreen" },
];

export default function Campaigns() {
  const { currentWorkspace, brandSettings } = useWorkspace();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  useWorkspaceRouteSync(workspaceId);
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { setHomeReady, armTourFromOnboarding } = useFirstRunTour();

  const [generating, setGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);

  const [campaignDefinitions, setCampaignDefinitions] = useState<CampaignDefinition[]>([]);
  const [loadingDefinitions, setLoadingDefinitions] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<string>("");
  const [offerDetails, setOfferDetails] = useState<string>("");
  const [businessMemory, setBusinessMemory] = useState<BusinessMemory | null>(null);

  const [planningModal, setPlanningModal] = useState<{
    presetId: string;
    def: CampaignDefinition;
    initialOfferDetails?: string;
    initialCampaignContext?: string;
    prefillSourceLabel?: string;
  } | null>(null);

  const [instagramHandle, setInstagramHandle] = useState<string>("yourbrand");

  const wsId = currentWorkspace?.id ?? workspaceId ?? null;
  const basePath = wsId ? `/workspaces/${wsId}` : "";
  const campaignMemory = useMemo<CampaignMemory | null>(() => {
    if (!businessMemory) return null;
    return {
      service_menu: businessMemory.serviceMenu ?? [],
      proof_points: businessMemory.proofPoints ?? [],
      booking_preferences: businessMemory.bookingPreferences ?? {},
      campaign_defaults: businessMemory.campaignDefaults ?? {},
    };
  }, [businessMemory]);
  const campaignMemoryIdentity = useMemo(
    () => ({
      businessName: brandSettings?.business_name || brandSettings?.brand_name || currentWorkspace?.name,
      toneOfVoice: brandSettings?.tone_of_voice,
      brandVibe: brandSettings?.brand_vibe,
      primaryColour: brandSettings?.primary_colour,
      secondaryColour: brandSettings?.secondary_colour,
      fontFamily: brandSettings?.font_family,
      logoUrl: brandSettings?.logo_url,
    }),
    [
      brandSettings?.brand_name,
      brandSettings?.brand_vibe,
      brandSettings?.business_name,
      brandSettings?.font_family,
      brandSettings?.logo_url,
      brandSettings?.primary_colour,
      brandSettings?.secondary_colour,
      brandSettings?.tone_of_voice,
      currentWorkspace?.name,
    ],
  );
  const brandMemoryContext = useMemo(
    () => (campaignMemory ? buildCampaignMemoryContext(campaignMemory, campaignMemoryIdentity) : ""),
    [campaignMemory, campaignMemoryIdentity],
  );
  const brandMemorySignals = useMemo(
    () =>
      campaignMemory
        ? campaignMemoryCompletion(campaignMemory, campaignMemoryIdentity).complete.map((signal) => signal.label)
        : [],
    [campaignMemory, campaignMemoryIdentity],
  );

  useEffect(() => {
    loadCampaigns();
  }, [currentWorkspace?.id, workspaceId]);

  useEffect(() => {
    loadCampaignDefinitions();
  }, []);

  useEffect(() => {
    const state = location.state as { showFirstRunTour?: boolean } | null;
    if (state?.showFirstRunTour && wsId) {
      armTourFromOnboarding(wsId);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, wsId, armTourFromOnboarding, navigate]);

  useEffect(() => {
    const ready =
      Boolean(wsId) && !loadingCampaigns && !loadingDefinitions && campaignDefinitions.length > 0;
    setHomeReady(ready);
    return () => setHomeReady(false);
  }, [wsId, loadingCampaigns, loadingDefinitions, campaignDefinitions.length, setHomeReady]);

  useEffect(() => {
    if (!wsId) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("brand_settings")
        .select("*")
        .eq("workspace_id", wsId)
        .maybeSingle();
      if (cancelled) return;
      if (error) return;
      const h = typeof data?.instagram_handle === "string" ? data.instagram_handle.trim() : "";
      setInstagramHandle(h || "yourbrand");
      setBusinessMemory(getBusinessMemoryFromSettings((data as Record<string, unknown> | null) ?? null));
    })();
    return () => {
      cancelled = true;
    };
  }, [wsId]);

  useEffect(() => {
    if (campaignDefinitions.length === 0) return;
    const hasSelected = campaignDefinitions.some((d) => d.id === selectedPreset);
    if (!hasSelected) {
      setSelectedPreset(campaignDefinitions[0]!.id);
    }
  }, [campaignDefinitions, selectedPreset]);

  const definitionByPresetId = useMemo(() => {
    const m = new Map<string, CampaignDefinition>();
    for (const d of campaignDefinitions) m.set(d.id, d);
    return m;
  }, [campaignDefinitions]);

  const openDefinition = useCallback((def: CampaignDefinition) => {
    const memoryDetails = campaignMemory ? inferCampaignMemoryDetails(def.id, campaignMemory) : null;
    setPlanningModal({
      presetId: def.id,
      def,
      initialOfferDetails: memoryDetails?.offerDetails ?? "",
      initialCampaignContext: memoryDetails?.campaignContext ?? "",
      prefillSourceLabel:
        memoryDetails?.offerDetails || memoryDetails?.campaignContext ? "Pulled from Campaign Memory" : undefined,
    });
  }, [campaignMemory]);

  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;

  const { activeCampaigns, otherCampaigns } = useMemo(() => {
    const now = Date.now();
    const active: CampaignRow[] = [];
    const activeIds = new Set<string>();

    for (const c of campaigns) {
      const def = c.preset_id ? definitionByPresetId.get(c.preset_id) ?? null : null;
      const inDateWindow = def ? isCampaignDefinitionActive(def.active_window) : false;
      const created = c.created_at ? new Date(c.created_at).getTime() : 0;
      const recentFreeForm = !c.preset_id && created && now - created < fourteenDaysMs;

      if ((c.preset_id && inDateWindow) || recentFreeForm) {
        active.push(c);
        activeIds.add(c.id);
      }
    }

    const other = campaigns.filter((c) => !activeIds.has(c.id));

    return {
      activeCampaigns: active,
      otherCampaigns: other,
    };
  }, [campaigns, definitionByPresetId, fourteenDaysMs]);

  const definitionsToCreateByCategory = useMemo(() => {
    const eligible = campaignDefinitions.filter((d) => !isCampaignDefinitionUpcoming(d.active_window));
    const sortByPriority = (a: CampaignDefinition, b: CampaignDefinition) =>
      (b.priority ?? 0) - (a.priority ?? 0) || a.title.localeCompare(b.title);

    const pick = (category: CampaignDefinitionCategory) =>
      eligible.filter((d) => d.category === category).sort(sortByPriority);

    return {
      seasonal: pick("seasonal"),
      evergreen: pick("evergreen"),
      promotional: pick("promotional"),
    };
  }, [campaignDefinitions]);

  const definitionsByOutcome = useMemo(() => {
    const eligible = campaignDefinitions.filter((d) => !isCampaignDefinitionUpcoming(d.active_window));
    return groupCampaignDefinitionsByOutcome(eligible);
  }, [campaignDefinitions]);

  const bestRightNowDefinitions = useMemo(() => {
    return campaignDefinitions
      .filter((d) => !isCampaignDefinitionUpcoming(d.active_window))
      .sort((a, b) => scoreCampaignDefinition(b) - scoreCampaignDefinition(a) || a.title.localeCompare(b.title))
      .slice(0, 6);
  }, [campaignDefinitions]);

  const upcomingDefinitions = useMemo(
    () => campaignDefinitions.filter((d) => isCampaignDefinitionUpcoming(d.active_window)),
    [campaignDefinitions],
  );

  const firstCreateDefId = useMemo(() => {
    for (const { category } of CREATE_CATEGORY_SECTIONS) {
      const defs = definitionsToCreateByCategory[category];
      if (defs.length > 0) return defs[0]!.id;
    }
    return null;
  }, [definitionsToCreateByCategory]);

  const hero = useMemo(() => {
    const seasonalTitle = getMonthlySeasonalTitle();
    const monthlyDef = campaignDefinitions.find((d) => d.title === seasonalTitle) ?? null;

    const firstDefActive = campaignDefinitions.find(
      (d) => isCampaignDefinitionActive(d.active_window) && !isCampaignDefinitionUpcoming(d.active_window),
    );

    // A saved pack awaiting review takes priority over prompting another
    // generation. Recipes remain directly available in the rows below.
    if (activeCampaigns[0]) {
      const c = activeCampaigns[0]!;
      const def = c.preset_id ? definitionByPresetId.get(c.preset_id) ?? null : null;
      return {
        mode: "campaign" as const,
        campaign: c,
        definition: def,
        title: c.title,
        description: c.description || def?.description || "",
        ctaLabel: "review campaign →",
        presetIdForGenerate: def?.id ?? null,
      };
    }
    if (monthlyDef) {
      return {
        mode: "definition" as const,
        campaign: null,
        definition: monthlyDef,
        title: monthlyDef.title,
        description: monthlyDef.description,
        ctaLabel: "generate posts →",
        presetIdForGenerate: monthlyDef.id,
      };
    }
    if (firstDefActive) {
      return {
        mode: "definition" as const,
        campaign: null,
        definition: firstDefActive,
        title: firstDefActive.title,
        description: firstDefActive.description,
        ctaLabel: "generate posts →",
        presetIdForGenerate: firstDefActive.id,
      };
    }
    // Pick the most relevant existing campaign: prefer preset-backed ones with
    // the highest definition priority, then the one with the most creatives.
    const scoredCampaign = [...campaigns]
      .map((c) => {
        const def = c.preset_id ? definitionByPresetId.get(c.preset_id) ?? null : null;
        return { c, def, priority: def?.priority ?? -1, creativeCount: c.creative_count ?? 0 };
      })
      .sort((a, b) => b.priority - a.priority || b.creativeCount - a.creativeCount)[0];

    if (scoredCampaign) {
      const { c, def } = scoredCampaign;
      return {
        mode: "campaign" as const,
        campaign: c,
        definition: def,
        title: c.title,
        description: c.description || def?.description || "",
        ctaLabel: "review campaign →",
        presetIdForGenerate: def?.id ?? null,
      };
    }
    return {
      mode: "definition" as const,
      campaign: null,
      definition: null,
      title: "build this week’s pack.",
      description: "Start the guided weekly flow from Home, then review and manage the finished pack here.",
      ctaLabel: "go to home →",
      presetIdForGenerate: null,
    };
  }, [activeCampaigns, campaigns, campaignDefinitions, definitionByPresetId]);

  const heroWorld = useMemo(() => {
    if (hero.mode === "campaign" && hero.campaign) {
      return resolveVisualWorld(hero.campaign.preset_id, hero.campaign.title);
    }
    if (hero.definition) {
      return resolveVisualWorld(hero.definition.id, hero.definition.title);
    }
    return resolveVisualWorld(null, hero.title);
  }, [hero]);

  const heroThumb =
    hero.mode === "campaign" && hero.campaign?.first_creative_thumbnail
      ? hero.campaign.first_creative_thumbnail
      : null;

  const loadCampaigns = async () => {
    const id = currentWorkspace?.id ?? workspaceId;
    if (!id) return;

    try {
      setLoadingCampaigns(true);
      const { data, error } = await supabase.from("campaigns").select("*").eq("workspace_id", id).order("created_at", { ascending: false }).limit(20);

      if (error) throw error;

      const campaignList = (data ?? []) as CampaignRow[];

      let thumbnailMap: Record<string, string | null> = {};
      const firstCreativeIdMap: Record<string, string> = {};
      const countMap: Record<string, number> = {};
      const captionCountMap: Record<string, number> = {};

      if (campaignList.length > 0) {
        const campaignIds = campaignList.map((c) => c.id);

        const { data: creativesData, error: creativesError } = await supabase
          .from("creatives")
          .select("id, campaign_id, background_image_url, image_a_url, caption_text, created_at")
          .in("campaign_id", campaignIds)
          .order("created_at", { ascending: true });

        if (creativesError) throw creativesError;

        for (const creative of creativesData || []) {
          const cid = creative.campaign_id;
          if (!thumbnailMap[cid]) {
            thumbnailMap[cid] = creative.background_image_url ?? creative.image_a_url ?? null;
          }
          if (!firstCreativeIdMap[cid] && typeof creative.id === "string") {
            firstCreativeIdMap[cid] = creative.id;
          }
          countMap[cid] = (countMap[cid] ?? 0) + 1;
          if (typeof creative.caption_text === "string" && creative.caption_text.trim()) {
            captionCountMap[cid] = (captionCountMap[cid] ?? 0) + 1;
          }
        }

        const resolvedEntries = await Promise.all(
          Object.entries(thumbnailMap).map(async ([cid, url]) => {
            if (!url) return [cid, null] as const;
            const resolved = await resolveStorageDisplayUrl(url);
            return [cid, resolved] as const;
          }),
        );
        thumbnailMap = Object.fromEntries(resolvedEntries);
      }

      const enriched = campaignList.map((campaign) => ({
        ...campaign,
        first_creative_thumbnail: thumbnailMap[campaign.id] ?? null,
        first_creative_id: firstCreativeIdMap[campaign.id] ?? null,
        creative_count: countMap[campaign.id] ?? 0,
        captions_count: captionCountMap[campaign.id] || countCaptions(campaign.social_copy),
      }));

      setCampaigns(enriched);
    } catch {
      setCampaigns([]);
    } finally {
      setLoadingCampaigns(false);
    }
  };

  const loadCampaignDefinitions = async () => {
    try {
      setLoadingDefinitions(true);
      const definitions = await fetchCampaignDefinitions();
      setCampaignDefinitions(definitions);
    } catch (error: unknown) {
      const message = sanitizeUserFacingMessage(
        error instanceof Error ? error.message : "Failed to load campaign presets",
      );
      toast({
        title: "Could not load campaign presets",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoadingDefinitions(false);
    }
  };

  const handleGenerate = async (
    presetIdOverride?: string,
    context?: { offerDetails?: string; campaignContext?: string },
  ) => {
    const presetId = (presetIdOverride ?? selectedPreset).trim();
    if (!currentWorkspace || !presetId) return;

    const def = campaignDefinitions.find((d) => d.id === presetId) ?? null;
    if (!def) return;

    // Close the planning modal immediately so the generation progress shows
    setPlanningModal(null);

    const resolvedOfferDetails = context?.offerDetails ?? offerDetails;
    const resolvedCampaignContext = context?.campaignContext ?? "";

    try {
      setGenerating(true);
      setGenerationStep(0);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const { data: brandSettings, error: brandError } = await supabase
        .from("brand_settings")
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .maybeSingle();

      if (brandError) throw new Error(`Failed to load brand settings: ${brandError.message}`);
      if (!brandSettings) throw new Error("Brand settings not found for workspace");

      setGenerationStep(1);

      type GenerateCampaignResult = {
        campaign: { id: string; title: string; campaign_type?: string | null; preset_id?: string | null };
        creatives?: Array<{
          id: string;
          header_text: string | null;
          description_text: string | null;
          cta_text: string | null;
          layout_type?: string | null;
          background_image_url?: string | null;
          image_a_url?: string | null;
          image_b_url?: string | null;
          caption_text?: string | null;
        }>;
        creative_direction?: string;
        debug_summary?: unknown;
      };

      let result: GenerateCampaignResult;
      try {
        result = await callEdgeFunction<GenerateCampaignResult>("generate-campaign", {
          workspaceId: currentWorkspace.id,
          type: "preset",
          presetId,
          offerDetails: resolvedOfferDetails.trim() || undefined,
          campaignContext: resolvedCampaignContext || undefined,
          industry: "general",
          templatesVersion: "v1",
        });
      } catch (fetchError: unknown) {
        const msg = fetchError instanceof Error ? fetchError.message : "Failed to connect to server";
        throw new Error(`Network error: ${msg}`);
      }
      if (import.meta.env.DEV && result.debug_summary) {
        console.info("[handleGenerate] generate-campaign debug summary", JSON.stringify(result.debug_summary, null, 2));
      }

      setGenerationStep(2);

      const creativeDirectionFromCampaign =
        typeof result.creative_direction === "string" ? result.creative_direction.trim() : "";

      const creatives = result.creatives ?? [];
      const captionRepairs = creatives
        .map((creative) => ({
          creative,
          caption: repairedCaptionForCampaign(presetId, creative, resolvedOfferDetails),
        }))
        .filter((entry): entry is { creative: typeof creatives[number]; caption: string } => entry.caption !== null);

      if (captionRepairs.length > 0) {
        await Promise.all(
          captionRepairs.map(async ({ creative, caption }) => {
            const { error: captionError } = await supabase
              .from("creatives")
              .update({ caption_text: caption })
              .eq("id", creative.id)
              .eq("campaign_id", result.campaign.id);
            if (captionError) {
              console.error("[handleGenerate] caption repair error", captionError.message);
            } else {
              creative.caption_text = caption;
            }
          }),
        );
      }
      const creativeHtmlMap: Record<
        string,
        {
          html: string;
          toggled_layout_id?: string;
          toggled_theme_id?: string;
          toggled_fields?: Record<string, unknown>;
        }
      > = {};
      type CreativeForAi = {
        id: string;
        header_text: string | null;
        description_text: string | null;
        cta_text: string | null;
        layout_type?: string | null;
        background_image_url?: string | null;
        image_a_url?: string | null;
        image_b_url?: string | null;
      };
      type GenerateCreativeAiResponse = {
        success?: boolean;
        html?: string;
        toggled_layout_id?: string;
        toggled_theme_id?: string;
        toggled_fields?: Record<string, unknown>;
        style_profile?: unknown;
        error?: string;
      };
      let sharedStyleProfile: unknown = null;
      let firstAiError: string | null = null;

      const requestCreativeHtml = async (
        creative: CreativeForAi,
        index: number,
        styleProfileOverride?: unknown,
      ): Promise<GenerateCreativeAiResponse | null> => {
        const layoutTypeForAi =
          typeof creative.layout_type === "string" ? creative.layout_type.trim() || undefined : undefined;

        // Toggled creatives are already rendered with brand theme by generate-campaign.
        // Skip the second pass to avoid double cost and overwrite risk.
        if (layoutTypeForAi?.startsWith("toggled:")) {
          return null;
        }

        const requestBody: Record<string, unknown> = {
          brandProfile: {
            name: brandSettings.business_name ?? brandSettings.brand_name,
            primary_color: brandSettings.primary_colour ?? undefined,
            secondary_color: brandSettings.secondary_colour ?? undefined,
            accent_color: brandSettings.primary_colour ?? undefined,
            font_preference: brandSettings.font_family ?? undefined,
            brand_vibe: brandSettings.brand_vibe ?? brandSettings.tone_of_voice ?? undefined,
            tone: brandSettings.tone ?? undefined,
            logo_url: brandSettings.logo_url ?? undefined,
            instagram_handle: brandSettings.instagram_handle ?? undefined,
            ...(typeof brandSettings.preferred_on_image_text_colour === "string" &&
            brandSettings.preferred_on_image_text_colour.trim()
              ? { text_color: brandSettings.preferred_on_image_text_colour.trim() }
              : {}),
          },
          campaignData: {
            campaign_name: result.campaign.title,
            campaign_type: result.campaign.campaign_type ?? undefined,
            headline: creative.header_text ?? undefined,
            subheading: creative.description_text ?? undefined,
            cta_text: creative.cta_text ?? undefined,
          },
          postNumber: index + 1,
          totalPosts: creatives.length,
          workspaceId: currentWorkspace.id,
          layout_type: layoutTypeForAi,
          creative_direction: creativeDirectionFromCampaign || undefined,
          campaignPresetId: (result.campaign as { preset_id?: string | null })?.preset_id ?? undefined,
          offerDetails: offerDetails.trim() || undefined,
          creative_background_image_url:
            typeof (creative as { background_image_url?: string | null }).background_image_url === "string"
              ? (creative as { background_image_url?: string | null }).background_image_url!.trim() || undefined
              : undefined,
          creative_image_a_url:
            typeof (creative as { image_a_url?: string | null }).image_a_url === "string"
              ? (creative as { image_a_url?: string | null }).image_a_url!.trim() || undefined
              : undefined,
          creative_image_b_url:
            typeof (creative as { image_b_url?: string | null }).image_b_url === "string"
              ? (creative as { image_b_url?: string | null }).image_b_url!.trim() || undefined
              : undefined,
        };

        if (styleProfileOverride != null) {
          requestBody.style_profile = styleProfileOverride;
        }

        try {
          return await callEdgeFunction<GenerateCreativeAiResponse>("generate-creative-ai", requestBody);
        } catch (err: unknown) {
          const extractedMessage =
            err instanceof Error ? err.message : "Failed to generate creative preview";
          if (!firstAiError) firstAiError = extractedMessage;
          console.error("[handleGenerate] generate-creative-ai fetch failed", {
            index,
            creativeId: creative.id,
            extractedMessage,
          });
          return null;
        }
      };

      const applyAiResult = (
        res: GenerateCreativeAiResponse | null,
        creative: CreativeForAi,
        index: number,
      ) => {
        if (!res) return;
        if (res.success && typeof res.html === "string") {
          creativeHtmlMap[creative.id] = {
            html: res.html,
            toggled_layout_id: res.toggled_layout_id,
            toggled_theme_id: res.toggled_theme_id,
            toggled_fields: res.toggled_fields,
          };
          if (res.style_profile != null && sharedStyleProfile == null) {
            sharedStyleProfile = res.style_profile;
          }
          return;
        }

        console.warn("[handleGenerate] generate-creative-ai: response missing success/html", {
          index,
          creativeId: creative.id,
          hasSuccess: res.success,
          htmlType: typeof res.html,
          keys: res && typeof res === "object" ? Object.keys(res as object) : [],
        });
        if (!firstAiError && typeof res.error === "string") {
          firstAiError = res.error;
        }
      };

      if (creatives.length > 0) {
        const firstCreative = creatives[0] as CreativeForAi;

        const firstResult = await requestCreativeHtml(firstCreative, 0);
        applyAiResult(firstResult, firstCreative, 0);

        const remainingCreatives = creatives.slice(1) as CreativeForAi[];
        if (remainingCreatives.length > 0) {
          const remainingResults = await Promise.all(
            remainingCreatives.map((creative, idx) =>
              requestCreativeHtml(creative, idx + 1, sharedStyleProfile ?? undefined),
            ),
          );

          remainingResults.forEach((res, idx) => {
            const creative = remainingCreatives[idx]!;
            applyAiResult(res, creative, idx + 1);
          });
        }

        if (Object.keys(creativeHtmlMap).length === 0) {
          console.warn(
            "[handleGenerate] creativeHtmlMap is empty — ai_html will not be written for any creative (check fetch errors and response shape above).",
          );
          toast({
            title: "Previews unavailable",
            description: firstAiError
              ? `Campaign created, but previews failed: ${sanitizeUserFacingMessage(firstAiError)}`
              : "Campaign was created but layout previews could not be generated. Open a post and save to retry.",
            variant: "destructive",
          });
        }

        await Promise.all(
          Object.entries(creativeHtmlMap).map(async ([creativeId, payload]) => {
            const { error: updateError } = await supabase
              .from("creatives")
              .update({
                ai_html: payload.html,
                ...(typeof payload.toggled_layout_id === "string" &&
                payload.toggled_layout_id.trim() &&
                typeof payload.toggled_theme_id === "string" &&
                payload.toggled_theme_id.trim()
                  ? {
                      toggled_layout_id: payload.toggled_layout_id.trim(),
                      toggled_theme_id: payload.toggled_theme_id.trim(),
                      toggled_fields: (payload.toggled_fields ?? {}) as Record<string, unknown>,
                    }
                  : {}),
              })
              .eq("id", creativeId)
              .eq("campaign_id", result.campaign.id);
            if (updateError) {
              console.error("[handleGenerate] Supabase ai_html update error", {
                creativeId,
                message: updateError.message,
                details: updateError,
              });
            }
          }),
        );
      }

      setGenerationStep(3);

      toast({
        title: "Campaign ready",
        description: `Created ${creatives.length} posts to review and export.`,
      });

      navigate(`/workspaces/${currentWorkspace.id}/campaigns/${result.campaign.id}`);
    } catch (error: unknown) {
      const message = sanitizeUserFacingMessage(
        error instanceof Error ? error.message : "Failed to generate campaign",
      );
      toast({
        title: "Generation failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
      setGenerationStep(0);
    }
  };

  const onHeroCta = () => {
    if (!wsId) return;
    if (!hero.campaign && !hero.definition) {
      navigate(`${basePath}/home`);
      return;
    }
    if (hero.mode === "campaign" && hero.campaign) {
      navigate(`/workspaces/${wsId}/campaigns/${hero.campaign.id}`);
      return;
    }
    if (hero.presetIdForGenerate) {
      navigate(`/workspaces/${wsId}/campaign-library/${hero.presetIdForGenerate}`);
    }
  };

  const openCampaign = (id: string) => {
    if (!wsId) return;
    navigate(`/workspaces/${wsId}/campaigns/${id}`);
  };

  const openCampaignDefinitionDetail = (id: string) => {
    if (!wsId) return;
    navigate(`/workspaces/${wsId}/campaign-library/${id}`);
  };

  const heroTitle = heroTitleParts(hero.title);
  const heroPackDisplay = hero.mode === "campaign" && hero.campaign
    ? buildPackDisplayDetails(hero.campaign, {
        postCount: hero.campaign.creative_count,
        captionCount: hero.campaign.captions_count,
      })
    : null;
  const heroPackContext = heroPackDisplay
    ? [
        heroPackDisplay.goal ? `Goal: ${heroPackDisplay.goal}` : null,
        heroPackDisplay.focus ? `Focus: ${heroPackDisplay.focus}` : null,
      ].filter((value): value is string => Boolean(value)).join(" · ") || null
    : null;

  const renderCampaignCard = (
    c: CampaignRow,
    row: "active" | "newDrops" | "seasonal",
    opts: { featured?: boolean } = {},
  ) => {
    const def = c.preset_id ? definitionByPresetId.get(c.preset_id) ?? null : null;
    const world = resolveVisualWorld(c.preset_id, c.title);
    const packDisplay = buildPackDisplayDetails(c, {
      postCount: c.creative_count,
      captionCount: c.captions_count,
    });
    const [n1, n2] = splitTitleTwoLines(packDisplay.title);
    const range = formatActiveWindowRangeShort(def?.active_window ?? null);
    const windowOrRange = range || (def ? formatActiveWindowLabel(def.active_window) : null);

    return (
      <div
        key={c.id}
        className={`ch-card ${opts.featured ? "ch-active-outline" : ""}`}
        onClick={() => openCampaign(c.id)}
        onKeyDown={(e) => e.key === "Enter" && openCampaign(c.id)}
        role="button"
        tabIndex={0}
      >
        <CampaignCardInfoButton
          title={packDisplay.title}
          postCount={c.creative_count}
          postContext="saved"
          captionsCount={c.captions_count}
          description={packDisplay.summary ?? c.description ?? def?.description ?? ""}
          creativeDirection={def?.creative_direction ?? null}
          category={def?.category ?? null}
          createsLabel={def?.creates_label ?? null}
          recipeId={def?.id}
        />
        <div className="ch-card-visual" style={{ background: world.cardVisualBg }}>
          {badgeLabelForCampaign(row, def) && (
            <span className={badgeClassForCampaign(row, def)}>{badgeLabelForCampaign(row, def)}</span>
          )}
          <div className="ch-phone-wrap">
            <div className="ch-phone-outer" style={{ background: world.phoneOuter }}>
              <div className="ch-phone-scr">
                <PhoneMockupScreen
                  world={world}
                  headline={packDisplay.title}
                  thumb={c.first_creative_thumbnail ?? getPreviewImageForCampaign(c.preset_id, c.title)}
                  layoutStyle={getLayoutStyleForCampaign(c.preset_id, c.title)}
                  handle={instagramHandle}
                />
              </div>
            </div>
          </div>
          <div className={`ch-card-name ${world.cardNameTone === "dark" ? "ch-dark" : ""}`}>
            {n1}
            {n2 ? (
              <>
                <br />
                {n2}.
              </>
            ) : (
              "."
            )}
          </div>
        </div>
        <div className="ch-card-footer">
          <div className="ch-card-footer-meta">
            <span>{packDisplay.countsLabel}</span>
            <span>{packDisplay.createdAtLabel ? `Created ${packDisplay.createdAtLabel}` : windowOrRange ?? "—"}</span>
          </div>
          {packDisplay.contextSummary ? (
            <div className="ch-card-footer-tagline line-clamp-2" title={packDisplay.contextSummary}>
              {packDisplay.contextSummary}
            </div>
          ) : null}
          <div
            className="flex items-center gap-1 pt-1"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              title="Looks like me"
              onClick={(e) => { e.stopPropagation(); void rateCampaign(c.id, c.quality_rating === 1 ? null : 1); }}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                c.quality_rating === 1
                  ? "bg-green-500/20 text-green-600"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Doesn't sound like me"
              onClick={(e) => { e.stopPropagation(); void rateCampaign(c.id, c.quality_rating === -1 ? null : -1); }}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                c.quality_rating === -1
                  ? "bg-red-500/20 text-red-500"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const rateCampaign = async (campaignId: string, rating: number | null) => {
    setCampaigns((prev) =>
      prev.map((c) => (c.id === campaignId ? { ...c, quality_rating: rating } : c)),
    );
    const { error } = await supabase
      .from("campaigns")
      .update({ quality_rating: rating })
      .eq("id", campaignId)
      .eq("workspace_id", workspaceId ?? "");
    if (error) {
      setCampaigns((prev) =>
        prev.map((c) => (c.id === campaignId ? { ...c, quality_rating: undefined } : c)),
      );
    }
  };

  const rowBadgeForSavedCampaign = (c: CampaignRow): "newDrops" | "seasonal" => {
    const def = c.preset_id ? definitionByPresetId.get(c.preset_id) ?? null : null;
    return def?.category === "seasonal" ? "seasonal" : "newDrops";
  };

  const renderDefinitionCreateCard = (def: CampaignDefinition) => {
    const world = resolveVisualWorld(def.id, def.title);
    const [n1, n2] = splitTitleTwoLines(def.title);
    const range = formatActiveWindowRangeShort(def.active_window);
    const windowOrRange = range || formatActiveWindowLabel(def.active_window);
    const row = def.category === "seasonal" ? "seasonal" : "newDrops";
    const postCount = def.creatives?.length ?? 0;
    const isFirstCreateCard = def.id === firstCreateDefId;

    return (
      <div
        key={`create-${def.id}`}
        className="ch-card"
        {...(isFirstCreateCard ? { "data-tour": "home-first-card" } : {})}
        onClick={() => {
          if (!generating) openCampaignDefinitionDetail(def.id);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !generating) openCampaignDefinitionDetail(def.id);
        }}
        role="button"
        tabIndex={0}
        aria-disabled={generating}
      >
        <CampaignCardInfoButton
          title={def.title}
          postCount={postCount}
          postContext="template"
          description={def.description ?? ""}
          creativeDirection={def.creative_direction ?? null}
          category={def.category}
          createsLabel={def.creates_label ?? null}
          recipeId={def.id}
        />
        <div className="ch-card-visual" style={{ background: world.cardVisualBg }}>
          {badgeLabelForCampaign(row, def) && (
            <span className={badgeClassForCampaign(row, def)}>{badgeLabelForCampaign(row, def)}</span>
          )}
          <div className="ch-phone-wrap">
            <div className="ch-phone-outer" style={{ background: world.phoneOuter }}>
              <div className="ch-phone-scr">
                <PhoneMockupScreen
                  world={world}
                  headline={def.title}
                  thumb={getPreviewImageForCampaign(def.id, def.title)}
                  layoutStyle={getLayoutStyleForCampaign(def.id, def.title)}
                  handle={instagramHandle}
                />
              </div>
            </div>
          </div>
          <div className={`ch-card-name ${world.cardNameTone === "dark" ? "ch-dark" : ""}`}>
            {n1}
            {n2 ? (
              <>
                <br />
                {n2}.
              </>
            ) : (
              "."
            )}
          </div>
        </div>
        <div className="ch-card-footer">
          <div className="ch-card-footer-meta">
            <span>
              {postCount} posts · create new
            </span>
            <span>{windowOrRange ?? "—"}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderLockedCard = (def: CampaignDefinition) => {
    const world = resolveVisualWorld(def.id, def.title);
    const [n1, n2] = splitTitleTwoLines(def.title);
    const drop = formatActiveWindowLabel(def.active_window);
    const postCount = def.creatives?.length ?? 0;

    return (
      <div key={`upcoming-${def.id}`} className="ch-card ch-locked" aria-disabled>
        <CampaignCardInfoButton
          lockedCard
          title={def.title}
          postCount={postCount}
          postContext="locked"
          description={def.description ?? ""}
          creativeDirection={def.creative_direction ?? null}
          category={def.category}
          createsLabel={def.creates_label ?? null}
          recipeId={def.id}
        />
        <div className="ch-card-visual" style={{ background: world.cardVisualBg }}>
          <span className="ch-badge ch-badge-soon">soon</span>
          <div className="ch-lock-overlay" aria-hidden>
            🔒
          </div>
          <div className={`ch-card-name ${world.cardNameTone === "dark" ? "ch-dark" : ""}`}>
            {n1}
            {n2 ? (
              <>
                <br />
                {n2}.
              </>
            ) : (
              "."
            )}
          </div>
        </div>
        <div className="ch-card-footer">
          <div className="ch-card-footer-meta">
            <span>{drop ?? "Coming soon"}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <AppLayout mainPadding={false}>
      <div className="relative left-1/2 flex min-h-0 w-screen max-w-[100vw] min-w-0 flex-1 -translate-x-1/2 flex-col overflow-x-hidden bg-[#DDDCDD]">
        <div className="campaigns-home flex min-h-0 w-full min-w-0 flex-1 flex-col">
          <div className="ch-page-scroll flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain">
            <div className="ch-main-column mx-auto flex w-full min-w-0 max-w-[1200px] flex-col px-5 sm:px-7">
            <div className="campaigns-home-shell">
          <div className="ch-scroll">
            <div className="ch-hero" data-tour="home-hero">
              <div className="ch-hero-left">
              <div className="ch-hero-eyebrow">campaigns &amp; packs</div>
                <h1 className="ch-hero-title">
                  {heroTitle.before ? (
                    <>
                      {heroTitle.before}
                      <br />
                      <em>{heroTitle.em}</em>
                    </>
                  ) : (
                    <em>{heroTitle.em}</em>
                  )}
                </h1>
                <p className="ch-hero-desc">{hero.description}</p>
                {heroPackDisplay ? (
                  <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                    <p>
                      {heroPackDisplay.createdAtLabel ? `Created ${heroPackDisplay.createdAtLabel}` : "Saved pack"}
                      {` · ${heroPackDisplay.countsLabel}`}
                    </p>
                    {heroPackContext ? <p className="line-clamp-2" title={heroPackContext}>{heroPackContext}</p> : null}
                  </div>
                ) : null}
                <button
                  type="button"
                  className="ch-hero-btn"
                  data-tour="home-hero-cta"
                  onClick={() => void onHeroCta()}
                  disabled={
                    generating ||
                    (hero.ctaLabel === "generate posts →" && hero.mode === "definition" && !hero.presetIdForGenerate)
                  }
                >
                  {generating ? "working…" : hero.ctaLabel}
                </button>
              </div>
              <div className="ch-hero-phone-outer-wrap">
                <div className="ch-phone-outer" style={{ background: "#2a2830" }}>
                  <div className="ch-phone-scr">
                    <PhoneMockupScreen
                      world={heroWorld}
                      headline={hero.title}
                      thumb={
                        heroThumb ??
                        getPreviewImageForCampaign(
                          hero.campaign?.preset_id ?? hero.definition?.id ?? null,
                          hero.title,
                        )
                      }
                      layoutStyle={getLayoutStyleForCampaign(
                        hero.campaign?.preset_id ?? hero.definition?.id ?? null,
                        hero.title,
                      )}
                      handle={instagramHandle}
                    />
                  </div>
                </div>
              </div>
            </div>


            {loadingCampaigns || loadingDefinitions ? (
              <div className="ch-loading">
                <Loader2 className="inline h-5 w-5 animate-spin" style={{ marginRight: 8 }} />
                Loading campaigns…
              </div>
            ) : (
              <div className="ch-library">

                {/* Fill Empty Appointments — evergreen express shortcut */}
                {campaignDefinitions.some((d) => d.id === "slow_week_filler") && (
                  <div className="ch-row">
                    <div className="ch-row-header">
                      <span className="ch-row-title">quick action</span>
                    </div>
                    <div className="ch-cards-scroll">
                      <button
                        type="button"
                        className="ch-card flex-shrink-0 text-left"
                        style={{ minWidth: 180 }}
                        disabled={generating}
                        onClick={() => {
                          const fillDef = campaignDefinitions.find((d) => d.id === "slow_week_filler");
                          if (fillDef) openCampaignDefinitionDetail(fillDef.id);
                        }}
                      >
                        <div
                          className="ch-card-visual"
                          style={{ background: "linear-gradient(135deg, #3b2f6b 0%, #1a1730 100%)" }}
                        >
                          <div className="flex h-full flex-col items-center justify-center gap-3 p-5">
                            <CalendarCheck className="h-8 w-8 text-accent" />
                            <span className="text-center text-sm font-semibold leading-tight text-white">
                              Fill empty<br />appointments
                            </span>
                          </div>
                        </div>
                        <div className="ch-card-footer">
                          <div className="ch-card-footer-meta">
                            <span>urgent booking content</span>
                            <span>→</span>
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {campaigns.length > 0 && (
                  <div className="ch-row">
                    <div className="ch-row-header">
                      <span className="ch-row-title">your packs</span>
                    </div>
                    <div className="ch-cards-scroll">
                      {campaigns.map((c) => renderCampaignCard(c, rowBadgeForSavedCampaign(c)))}
                    </div>
                  </div>
                )}

                {bestRightNowDefinitions.length > 0 && (
                  <div className="ch-row">
                    <div className="ch-row-header">
                      <span className="ch-row-title">best right now</span>
                    </div>
                    <div className="ch-cards-scroll">{bestRightNowDefinitions.map((d) => renderDefinitionCreateCard(d))}</div>
                  </div>
                )}

                {CAMPAIGN_OUTCOMES.map((outcome) => {
                  const defs = definitionsByOutcome[outcome.key];
                  if (defs.length === 0) return null;
                  return (
                    <div key={`create-${outcome.key}`} className="ch-row">
                      <div className="ch-row-header">
                        <span className="ch-row-title">{outcome.label}</span>
                        <span className="ch-row-link">{outcome.helper}</span>
                      </div>
                      <div className="ch-cards-scroll">{defs.map((d) => renderDefinitionCreateCard(d))}</div>
                    </div>
                  );
                })}

                {upcomingDefinitions.length > 0 && (
                  <div className="ch-row">
                    <div className="ch-row-header">
                      <span className="ch-row-title">coming soon</span>
                    </div>
                    <div className="ch-cards-scroll">{upcomingDefinitions.map(renderLockedCard)}</div>
                  </div>
                )}
              </div>
            )}
          </div>
            </div>
          </div>
          </div>
        </div>
      </div>
      <GenerationProgress
        steps={HOME_GENERATION_STEPS}
        currentStep={generationStep}
        isVisible={generating}
        overlay
      />
      <CampaignPlanningModal
        isOpen={planningModal !== null}
        def={planningModal?.def ?? null}
        generating={generating}
        initialOfferDetails={planningModal?.initialOfferDetails ?? ""}
        initialCampaignContext={planningModal?.initialCampaignContext ?? ""}
        prefillSourceLabel={planningModal?.prefillSourceLabel}
        brandMemoryContext={brandMemoryContext}
        brandMemorySignals={brandMemorySignals}
        onClose={() => setPlanningModal(null)}
        onGenerate={(offerDets, campaignCtx) => {
          if (!planningModal) return;
          const ownerFocus = offerDets.trim();
          const userContext = campaignCtx.trim();
          void handleGenerate(planningModal.presetId, {
            offerDetails: offerDets,
            campaignContext: [
              brandMemoryContext,
              ownerFocus ? `Owner focus: ${ownerFocus}` : "",
              userContext ? `Owner notes: ${userContext}` : "",
            ].filter(Boolean).join("\n\n"),
          });
        }}
      />
    </AppLayout>
  );
}
