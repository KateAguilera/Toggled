import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { CampaignPlanningModal } from "@/components/CampaignPlanningModal";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { Button } from "@/components/ui/button";
import {
  fetchCampaignDefinitionBySlug,
  type CampaignDefinition,
} from "@/config/campaignDefinitions";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceRouteSync } from "@/hooks/useWorkspaceRouteSync";
import { useToast } from "@/hooks/use-toast";
import { callEdgeFunction } from "@/actions/edgeFunctions";
import { sanitizeUserFacingMessage } from "@/lib/sanitizeUserFacingMessage";
import {
  buildCampaignPlanPreview,
  campaignWhyThisWorks,
  getCampaignOutcome,
} from "@/lib/campaignLibrary";
import { getPreviewImageForCampaign } from "@/lib/campaignVisualWorld";
import { getBusinessMemoryFromSettings } from "@/lib/weeklyBrief";
import {
  buildCampaignMemoryContext,
  campaignMemoryCompletion,
  type CampaignMemory,
} from "@/types/campaignMemory";

type GenerateCampaignResult = {
  campaign: { id: string; title: string };
  creatives?: Array<{ id: string }>;
};

export default function CampaignLibraryDetail() {
  const { workspaceId, definitionId } = useParams<{ workspaceId: string; definitionId: string }>();
  useWorkspaceRouteSync(workspaceId);
  const { currentWorkspace, brandSettings } = useWorkspace();
  const navigate = useNavigate();
  const { toast } = useToast();
  const wsId = currentWorkspace?.id ?? workspaceId ?? "";
  const [definition, setDefinition] = useState<CampaignDefinition | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [planningOpen, setPlanningOpen] = useState(false);
  const [selectedPostIndex, setSelectedPostIndex] = useState(0);

  const plan = useMemo(
    () => (definition ? buildCampaignPlanPreview(definition) : []),
    [definition],
  );
  const selectedPost = plan[selectedPostIndex] ?? plan[0] ?? null;
  const outcome = definition ? getCampaignOutcome(definition) : null;
  const whyThisWorks = definition ? campaignWhyThisWorks(definition) : "";
  const previewImage = definition ? getPreviewImageForCampaign(definition.id, definition.title) : "";
  const businessName =
    brandSettings?.business_name ||
    brandSettings?.brand_name ||
    currentWorkspace?.name ||
    "Your nail business";
  const primaryColour = brandSettings?.primary_colour || "#575464";
  const secondaryColour = brandSettings?.secondary_colour || "#DDDCDD";
  const logoUrl = brandSettings?.logo_url || "";
  const fontFamily = brandSettings?.font_family || "Inter";
  const toneLabel = brandSettings?.tone_of_voice || "Your saved tone";
  const campaignMemory = useMemo<CampaignMemory | null>(() => {
    const memory = getBusinessMemoryFromSettings((brandSettings as Record<string, unknown> | null) ?? null);
    if (
      !memory.serviceMenu?.length &&
      !memory.proofPoints?.length &&
      !memory.bookingPreferences?.booking_link &&
      !memory.bookingPreferences?.default_cta &&
      !memory.campaignDefaults?.current_offer
    ) {
      return null;
    }
    return {
      service_menu: memory.serviceMenu ?? [],
      proof_points: memory.proofPoints ?? [],
      booking_preferences: memory.bookingPreferences ?? {},
      campaign_defaults: memory.campaignDefaults ?? {},
    };
  }, [brandSettings]);
  const campaignMemoryIdentity = useMemo(
    () => ({
      businessName,
      toneOfVoice: brandSettings?.tone_of_voice,
      brandVibe: brandSettings?.brand_vibe,
      primaryColour,
      secondaryColour,
      fontFamily,
      logoUrl,
    }),
    [
      brandSettings?.brand_vibe,
      brandSettings?.tone_of_voice,
      businessName,
      fontFamily,
      logoUrl,
      primaryColour,
      secondaryColour,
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
  const defaultCta = campaignMemory?.booking_preferences.default_cta || selectedPost?.cta || "Book now";
  const priorityService =
    campaignMemory?.service_menu.find((service) => service.priority)?.name ||
    campaignMemory?.service_menu[0]?.name ||
    definition?.title ||
    "Your next post";

  useEffect(() => {
    let cancelled = false;

    async function loadDefinition() {
      if (!definitionId) {
        navigate(`/workspaces/${workspaceId}/campaigns`, { replace: true });
        return;
      }

      try {
        setLoading(true);
        const row = await fetchCampaignDefinitionBySlug(definitionId);
        if (cancelled) return;
        if (!row) throw new Error("Campaign not found.");
        setDefinition(row);
      } catch (error: unknown) {
        if (cancelled) return;
        toast({
          title: "Could not open campaign",
          description: sanitizeUserFacingMessage(error instanceof Error ? error.message : "Please try again."),
          variant: "destructive",
        });
        navigate(`/workspaces/${workspaceId}/campaigns`, { replace: true });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadDefinition();
    return () => {
      cancelled = true;
    };
  }, [definitionId, navigate, toast, workspaceId]);

  const openPlanning = useCallback(() => {
    setPlanningOpen(true);
  }, []);

  const generateDefinition = useCallback(
    async (offerDetails: string, campaignContext: string) => {
      if (!definition || !wsId) return;
      setPlanningOpen(false);
      setGenerating(true);

      const actionContext = "Generate the full campaign pack from the previewed plan.";
      const previewContext = plan
        .map((item) => `${item.index + 1}. ${item.suggestedDay}: ${item.title} - ${item.goal} CTA: ${item.cta}`)
        .join("\n");

      try {
        const result = await callEdgeFunction<GenerateCampaignResult>("generate-campaign", {
          workspaceId: wsId,
          type: "preset",
          presetId: definition.id,
          offerDetails: offerDetails.trim() || undefined,
          campaignContext: [
            actionContext,
            campaignContext.trim() ? `Owner notes:\n${campaignContext.trim()}` : "",
            brandMemoryContext,
            `Previewed campaign plan:\n${previewContext}`,
          ].filter(Boolean).join("\n\n"),
          industry: "nail_tech",
          templatesVersion: "v1",
        });

        toast({
          title: "Campaign ready",
          description: `${result.creatives?.length ?? plan.length} posts are ready to review.`,
        });
        navigate(`/workspaces/${wsId}/campaigns/${result.campaign.id}`);
      } catch (error: unknown) {
        toast({
          title: "Generation failed",
          description: sanitizeUserFacingMessage(error instanceof Error ? error.message : "Please try again."),
          variant: "destructive",
        });
      } finally {
        setGenerating(false);
      }
    },
    [brandMemoryContext, definition, navigate, plan, toast, wsId],
  );

  if (loading) {
    return (
      <AppLayout>
        <BrandedLoadingScreen variant="embedded" className="min-h-[40vh]" />
      </AppLayout>
    );
  }

  if (!definition || !outcome) return null;

  return (
    <AppLayout mainPadding={false}>
      <div className="relative left-1/2 flex min-h-0 w-screen max-w-[100vw] min-w-0 flex-1 -translate-x-1/2 flex-col overflow-x-hidden bg-[#DDDCDD] dark:bg-[#1e1c2a]">
        <div className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col px-5 py-6 sm:px-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              className="gap-2 px-0 text-muted-foreground hover:text-foreground"
              onClick={() => navigate(`/workspaces/${workspaceId}/campaigns`)}
            >
              <ArrowLeft className="h-4 w-4" />
              Campaign recipes
            </Button>
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              asChild
            >
              <Link to={`/workspaces/${workspaceId}/home`}>Back to weekly pack</Link>
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <main className="min-w-0">
              <header className="rounded-[var(--radius)] border border-border bg-card p-5 shadow-sm sm:p-7">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                    {outcome.label}
                  </span>
                  <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                    {plan.length} post{plan.length === 1 ? "" : "s"}
                  </span>
                  {definition.intent_label ? (
                    <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                      {definition.intent_label}
                    </span>
                  ) : null}
                </div>
                <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground">
                  {definition.title}
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                  {definition.description}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Button
                    type="button"
                    className="gap-2 rounded-full"
                    disabled={generating}
                    onClick={openPlanning}
                  >
                    {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    Generate campaign pack
                  </Button>
                </div>
              </header>

              <section className="mt-5 rounded-[var(--radius)] border border-border bg-card p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  Why this works
                </p>
                <p className="mt-2 text-sm leading-6 text-foreground">{whyThisWorks}</p>
              </section>

              <section className="mt-5">
                <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">Plan preview</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Choose a post if you only want to generate one.
                    </p>
                  </div>
                </div>
                <div className="grid gap-3">
                  {plan.map((item) => {
                    const selected = selectedPost?.index === item.index;
                    return (
                      <button
                        key={`${item.index}-${item.title}`}
                        type="button"
                        className={`rounded-[var(--radius)] border bg-card p-4 text-left transition ${
                          selected
                            ? "border-accent ring-2 ring-accent/30"
                            : "border-border hover:border-accent/60"
                        }`}
                        onClick={() => setSelectedPostIndex(item.index)}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                              Post {item.index + 1} - {item.suggestedDay}
                            </p>
                            <h3 className="mt-1 text-base font-semibold text-foreground">{item.title}</h3>
                          </div>
                          <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                            {item.format}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-5 text-muted-foreground">{item.goal}</p>
                        <p className="mt-3 text-xs font-semibold text-foreground">CTA: {item.cta}</p>
                      </button>
                    );
                  })}
                </div>
              </section>
            </main>

            <aside className="min-w-0 space-y-5">
              <div className="overflow-hidden rounded-[var(--radius)] border border-border bg-card shadow-sm">
                <div className="relative aspect-[4/5] bg-muted">
                  {previewImage ? (
                    <img src={previewImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : null}
                  <div className="absolute inset-x-4 bottom-4 rounded-[var(--radius)] bg-card/90 p-4 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Preview
                    </p>
                    <p className="mt-1 text-lg font-bold leading-tight text-foreground">{definition.title}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-[var(--radius)] border border-border bg-card p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  Brand preview
                </p>
                <div className="mt-4 rounded-[var(--radius)] border border-border bg-muted p-4">
                  <div
                    className="overflow-hidden rounded-[var(--radius)] border border-border bg-card"
                    style={{ fontFamily }}
                  >
                    <div className="relative aspect-square p-4" style={{ background: secondaryColour }}>
                      <div className="absolute inset-x-0 top-0 h-2" style={{ background: primaryColour }} />
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-card"
                          style={{ borderColor: primaryColour }}
                        >
                          {logoUrl ? (
                            <img src={logoUrl} alt="" className="h-full w-full object-contain p-1.5" />
                          ) : (
                            <span className="text-sm font-bold text-foreground">{businessName.slice(0, 1)}</span>
                          )}
                        </div>
                        <span
                          className="rounded-full px-3 py-1 text-[11px] font-semibold"
                          style={{ background: primaryColour, color: "#fff" }}
                        >
                          {outcome.label}
                        </span>
                      </div>
                      <div className="mt-8 rounded-[var(--radius)] bg-card/95 p-4 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          {businessName}
                        </p>
                        <p className="mt-2 text-xl font-bold leading-tight text-foreground">
                          {selectedPost?.title || priorityService}
                        </p>
                        <p className="mt-2 text-sm leading-5 text-muted-foreground">
                          {selectedPost?.goal || `A branded campaign push for ${priorityService}.`}
                        </p>
                        <div className="mt-4 inline-flex rounded-full px-3 py-1.5 text-xs font-semibold" style={{ background: primaryColour, color: "#fff" }}>
                          {defaultCta}
                        </div>
                      </div>
                    </div>
                    <div className="border-t border-border bg-background p-3">
                      <div className="flex flex-wrap gap-1.5">
                        {[toneLabel, brandSettings?.brand_vibe, priorityService]
                          .filter((item): item is string => Boolean(item && item.trim()))
                          .slice(0, 3)
                          .map((item) => (
                            <span key={item} className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                              {item}
                            </span>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-5 text-muted-foreground">
                  Generated posts will use your saved colours, logo, voice, services, and booking details where available.
                </p>
                {brandMemorySignals.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {brandMemorySignals.slice(0, 6).map((signal) => (
                      <span key={signal} className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                        {signal}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </aside>
          </div>
        </div>
      </div>

      <CampaignPlanningModal
        isOpen={planningOpen}
        def={definition}
        generating={generating}
        brandMemoryContext={brandMemoryContext}
        brandMemorySignals={brandMemorySignals}
        initialCampaignContext=""
        onClose={() => setPlanningOpen(false)}
        onGenerate={(offerDetails, campaignContext) => {
          void generateDefinition(offerDetails, campaignContext);
        }}
      />
    </AppLayout>
  );
}
