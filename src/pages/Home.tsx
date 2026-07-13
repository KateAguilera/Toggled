import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspaceRouteSync } from "@/hooks/useWorkspaceRouteSync";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { GenerateWeekModal } from "@/components/GenerateWeekModal";
import { resolveStorageDisplayUrl } from "@/lib/storageSignedUrl";
import type { Json } from "@/integrations/supabase/types";
import { getBusinessMemoryFromSettings, type BusinessMemory } from "@/lib/weeklyBrief";
import {
  startOfWeek,
} from "date-fns";
import "@/styles/campaignsHome.css";
import {
  campaignMemoryCompletion,
  buildCampaignMemoryContext,
  type CampaignMemory,
} from "@/types/campaignMemory";

function countCaptions(social: Json | null): number {
  if (!social || !Array.isArray(social)) return 0;
  return social.length;
}

// ── Types ──────────────────────────────────────────────────────────────────

type CampaignRow = {
  id: string;
  title: string;
  description: string | null;
  prompt: string;
  created_at: string | null;
  preset_id: string | null;
  campaign_type: string | null;
  social_copy: Json | null;
  thumbnails: (string | null)[];
  first_creative_id: string | null;
  creative_count: number;
  captions_count: number;
  quality_rating?: number | null;
};

// ── Component ──────────────────────────────────────────────────────────────

export default function Home() {
  const { currentWorkspace, brandSettings } = useWorkspace();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const { user } = useAuth();
  useWorkspaceRouteSync(workspaceId);
  const navigate = useNavigate();

  const wsId = currentWorkspace?.id ?? workspaceId ?? null;
  const basePath = wsId ? `/workspaces/${wsId}` : "";

  // ── Greeting ────────────────────────────────────────────────────────────
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "good morning" : hour < 18 ? "good afternoon" : "good evening";
  const businessName =
    brandSettings?.business_name ??
    brandSettings?.brand_name ??
    currentWorkspace?.name ??
    "your brand";

  // ── Campaign data ────────────────────────────────────────────────────────
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);
  const [businessMemory, setBusinessMemory] = useState<BusinessMemory | null>(null);
  const [generateWeekOpen, setGenerateWeekOpen] = useState(false);

  // ── Week dates ────────────────────────────────────────────────────────────
  const today = useMemo(() => new Date(), []);
  const weekStart = useMemo(() => startOfWeek(today, { weekStartsOn: 1 }), [today]);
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
      businessName,
      toneOfVoice: brandSettings?.tone_of_voice,
      brandVibe: brandSettings?.brand_vibe,
      primaryColour: brandSettings?.primary_colour,
      secondaryColour: brandSettings?.secondary_colour,
      fontFamily: brandSettings?.font_family,
      logoUrl: brandSettings?.logo_url,
    }),
    [
      brandSettings?.brand_vibe,
      brandSettings?.font_family,
      brandSettings?.logo_url,
      brandSettings?.primary_colour,
      brandSettings?.secondary_colour,
      brandSettings?.tone_of_voice,
      businessName,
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

  // ── Data loading ─────────────────────────────────────────────────────────

  const loadCampaigns = useCallback(async () => {
    const id = currentWorkspace?.id ?? workspaceId;
    if (!id) return;
    try {
      setLoadingCampaigns(true);
      const { data, error } = await supabase
        .from("campaigns")
        .select("*")
        .eq("workspace_id", id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;

      const campaignList = (data ?? []) as Array<{
        id: string;
        title: string;
        description: string | null;
        prompt: string;
        created_at: string | null;
        preset_id: string | null;
        campaign_type: string | null;
        social_copy: Json | null;
        quality_rating?: number | null;
      }>;

      let thumbnailsMap: Record<string, Array<string | null>> = {};
      const firstCreativeIdMap: Record<string, string> = {};
      const countMap: Record<string, number> = {};

      if (campaignList.length > 0) {
        const campaignIds = campaignList.map((c) => c.id);
        const { data: creativesData, error: creativesError } = await supabase
          .from("creatives")
          .select("id, campaign_id, background_image_url, image_a_url, created_at")
          .in("campaign_id", campaignIds)
          .order("created_at", { ascending: true });
        if (creativesError) throw creativesError;

        for (const creative of creativesData ?? []) {
          const cid = creative.campaign_id as string;
          if (!thumbnailsMap[cid]) thumbnailsMap[cid] = [];
          if (thumbnailsMap[cid].length < 2) {
            thumbnailsMap[cid].push(
              (creative.background_image_url as string | null) ??
              (creative.image_a_url as string | null) ??
              null,
            );
          }
          if (!firstCreativeIdMap[cid] && typeof creative.id === "string") {
            firstCreativeIdMap[cid] = creative.id;
          }
          countMap[cid] = (countMap[cid] ?? 0) + 1;
        }

        const resolvedMap: Record<string, (string | null)[]> = {};
        await Promise.all(
          Object.entries(thumbnailsMap).map(async ([cid, urls]) => {
            resolvedMap[cid] = await Promise.all(
              urls.map(async (url) => (url ? resolveStorageDisplayUrl(url) : null)),
            );
          }),
        );
        thumbnailsMap = resolvedMap;
      }

      setCampaigns(
        campaignList.map((c) => ({
          ...c,
          thumbnails: thumbnailsMap[c.id] ?? [],
          first_creative_id: firstCreativeIdMap[c.id] ?? null,
          creative_count: countMap[c.id] ?? 0,
          captions_count: countCaptions(c.social_copy),
        })),
      );
    } catch {
      setCampaigns([]);
    } finally {
      setLoadingCampaigns(false);
    }
  }, [currentWorkspace?.id, workspaceId]);

  const loadBusinessMemory = useCallback(async () => {
    if (!wsId) return;
    try {
      const { data, error } = await supabase
        .from("brand_settings")
        .select("*")
        .eq("workspace_id", wsId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      setBusinessMemory(getBusinessMemoryFromSettings((data as Record<string, unknown> | null) ?? null));
    } catch {
      setBusinessMemory(null);
    }
  }, [wsId]);

  useEffect(() => { void loadCampaigns(); }, [loadCampaigns]);
  useEffect(() => { void loadBusinessMemory(); }, [loadBusinessMemory]);

  const loading = loadingCampaigns;
  const readyToFinishCampaigns = campaigns.filter((campaign) => campaign.creative_count > 0).slice(0, 3);
  const primaryReadyCampaign = readyToFinishCampaigns[0] ?? null;
  const secondaryReadyCampaigns = primaryReadyCampaign ? readyToFinishCampaigns.slice(1) : readyToFinishCampaigns;
  const nextAction = (() => {
    if (primaryReadyCampaign) {
      return {
        kind: "review" as const,
        title: primaryReadyCampaign.title,
        description: "Your campaign pack is ready.",
        output: `${primaryReadyCampaign.creative_count} posts + captions`,
        outputSecondary: "Ready to download",
        cta: "Review & download",
        campaign: primaryReadyCampaign,
      };
    }
    return {
      kind: "generate_week" as const,
      title: "Build this week’s pack",
      description: "Generate a balanced week of posts through the guided weekly flow.",
      output: "Creates 3–5 posts with captions.",
      outputSecondary: "Ready to review and export",
      cta: "Generate this week",
    };
  })();
  const weeklySuggestedMix = [
    "Booking post",
    "Recent set showcase",
    "Trend or seasonal post",
    "Aftercare tip",
  ];

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <AppLayout mainPadding={false}>
      <div className="relative left-1/2 flex min-h-0 w-screen max-w-[100vw] min-w-0 flex-1 -translate-x-1/2 flex-col overflow-x-hidden bg-[#DDDCDD] dark:bg-[#1e1c2a]">
        <div className="campaigns-home flex min-h-0 w-full min-w-0 flex-1 flex-col">
          <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain">
            <div className="mx-auto flex w-full min-w-0 max-w-[1200px] flex-col px-5 pb-16 sm:px-7">

              <div className="pt-8 pb-5">
                <p className="text-sm text-muted-foreground">{greeting}</p>
                <h1 className="mt-1 text-3xl font-bold leading-tight tracking-tight text-foreground">
                  Create your weekly content pack.
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                  Create 3-5 on-brand Instagram posts for your nail business in one sitting.
                </p>
              </div>

              {loading ? (
                <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading your dashboard…
                </div>
              ) : (
                <>
                  {/* ── SECTION 1: Weekly pack cockpit ──────────────────── */}
                  <section className="mb-8">
                    <div className="rounded-[var(--radius)] border border-border bg-card p-5 shadow-sm sm:p-7">
                      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                        <div className="min-w-0 flex-1">
                          <span className="inline-flex w-fit rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                            This week
                          </span>
                          <h2 className="mt-3 max-w-2xl text-2xl font-bold leading-tight text-foreground sm:text-3xl">
                            Build this week’s pack
                          </h2>
                          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                            Toggled will plan a balanced week of booking, proof, trend, and education posts,
                            then turn it into finished designs and captions.
                          </p>
                          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {weeklySuggestedMix.map((item) => (
                              <div
                                key={item}
                                className="rounded-[var(--radius)] border border-border bg-muted px-3 py-2 text-sm font-medium text-foreground"
                              >
                                {item}
                              </div>
                            ))}
                          </div>
                          <div className="mt-5 flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
                              disabled={!user}
                              onClick={() => setGenerateWeekOpen(true)}
                            >
                              <Sparkles className="h-4 w-4" />
                              Generate this week
                            </button>
                            <span className="text-xs text-muted-foreground">Preview the plan before generating</span>
                          </div>
                        </div>

                        <div className="rounded-[var(--radius)] border border-border bg-muted p-4 lg:w-[320px]">
                          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Recommended next
                          </div>
                          <h3 className="mt-2 text-base font-semibold text-foreground">
                            {nextAction.kind === "review" ? "Review finished posts" : nextAction.title}
                          </h3>
                          <p className="mt-2 text-sm leading-5 text-muted-foreground">
                            {nextAction.kind === "review" ? "You have a generated pack waiting to export." : nextAction.description}
                          </p>
                          <button
                            type="button"
                            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-background disabled:opacity-50"
                            onClick={() => {
                              if (nextAction.kind === "review") {
                                navigate(`/workspaces/${wsId}/campaigns/${nextAction.campaign.id}`);
                                return;
                              }
                              setGenerateWeekOpen(true);
                            }}
                          >
                            {nextAction.kind === "review" ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : (
                              <Sparkles className="h-4 w-4" />
                            )}
                            {nextAction.cta}
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>

                  {secondaryReadyCampaigns.length > 0 ? (
                    <section className="mb-8">
                      <div className="mb-3 flex items-end justify-between gap-3">
                        <div>
                          <h2 className="text-base font-semibold text-foreground">Recent packs</h2>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Continue reviewing, editing, or downloading your content.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {secondaryReadyCampaigns.map((campaign) => (
                          <div
                            key={campaign.id}
                            className="rounded-[var(--radius)] border border-border bg-card p-4 text-left"
                          >
                            <span className="block truncate text-sm font-semibold text-foreground">
                              {campaign.title}
                            </span>
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {campaign.creative_count} posts + captions
                            </span>
                            <button
                              type="button"
                              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
                              onClick={() => navigate(`/workspaces/${wsId}/campaigns/${campaign.id}`)}
                            >
                              Review & download
                            </button>
                          </div>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  <section className="mb-8">
                    <div className="rounded-[var(--radius)] border border-border bg-card p-5 shadow-sm">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h2 className="text-base font-semibold text-foreground">Need something specific?</h2>
                          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
                            Browse campaign recipes for availability posts, service promos, client education, seasonal ideas, and brand-building packs.
                          </p>
                        </div>
                        <button
                          type="button"
                          className="inline-flex w-fit items-center justify-center gap-2 rounded-full border border-border bg-muted px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-background"
                          onClick={() => navigate(`${basePath}/campaigns`)}
                        >
                          Browse campaign recipes
                        </button>
                      </div>
                    </div>
                  </section>

                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {user && (
        <GenerateWeekModal
          isOpen={generateWeekOpen}
          workspaceId={wsId ?? ""}
          weekStart={weekStart}
          userId={user.id}
          brandMemoryContext={brandMemoryContext}
          brandMemorySignals={brandMemorySignals}
          onClose={() => setGenerateWeekOpen(false)}
          onComplete={(campaignId) => {
            setGenerateWeekOpen(false);
            if (campaignId) navigate(`/workspaces/${wsId}/campaigns/${campaignId}`);
          }}
        />
      )}
    </AppLayout>
  );
}
