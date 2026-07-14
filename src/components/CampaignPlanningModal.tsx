import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Sparkles } from "lucide-react";
import type { CampaignDefinition } from "@/config/campaignDefinitions";
import { getPreviewImageForCampaign } from "@/lib/campaignVisualWorld";

// ---------------------------------------------------------------------------
// Campaign-specific question config
// ---------------------------------------------------------------------------

type CampaignPlanningConfig = {
  headline: string;
  offerLabel: string;
  offerPlaceholder: string;
  contextLabel: string;
  contextPlaceholder: string;
};

type PlanningQuestion = {
  label: string;
  placeholder?: string;
};

const CAMPAIGN_PLANNING_CONFIG: Record<string, CampaignPlanningConfig> = {
  slow_week_filler: {
    headline: "Fill last-minute slots",
    offerLabel: "What exact slots are open?",
    offerPlaceholder: "e.g. Thursday 2pm, Friday 11am, Saturday morning",
    contextLabel: "What should people book for?",
    contextPlaceholder: "e.g. BIAB infill, gel manicure, brow lamination, any treatment",
  },
  payday_booking_push: {
    headline: "Turn payday into bookings",
    offerLabel: "What service should clients treat themselves to?",
    offerPlaceholder: "e.g. BIAB refresh, nail art add-on, brow lamination, full set",
    contextLabel: "How should they book?",
    contextPlaceholder: "e.g. Book via link in bio, DM PAYDAY, limited appointments this weekend",
  },
  christmas_gift_voucher_push: {
    headline: "Sell Christmas gift vouchers",
    offerLabel: "How can clients buy a voucher?",
    offerPlaceholder: "e.g. DM to buy, website link, collect in salon, email voucher available",
    contextLabel: "Any deadline or voucher detail?",
    contextPlaceholder: "e.g. Order by 20 December, vouchers from GBP 30, valid for 6 months",
  },
  price_increase_announcement: {
    headline: "Announce a price increase",
    offerLabel: "When does the new pricing start?",
    offerPlaceholder: "e.g. From 1 July, after your next appointment, from next month",
    contextLabel: "What should clients know?",
    contextPlaceholder: "e.g. Existing bookings honoured, new BIAB price from GBP 45, thank you for supporting my work",
  },
  last_minute_availability: {
    headline: "Get those last-minute bookings",
    offerLabel: "What slots are open?",
    offerPlaceholder: "e.g. Saturday from 11am, a few gaps on Thursday",
    contextLabel: "Any deal or urgency you want to add?",
    contextPlaceholder: "e.g. first come first served, or a cheeky discount",
  },
  new_client_welcome: {
    headline: "Welcome new clients",
    offerLabel: "Any intro offer for new clients?",
    offerPlaceholder: "e.g. 20% off first appointment",
    contextLabel: "How should they book?",
    contextPlaceholder: "e.g. link in bio, DM to book, or leave blank",
  },
  rebook_existing_clients: {
    headline: "Bring your clients back",
    offerLabel: "Any loyalty reward or comeback offer?",
    offerPlaceholder: "e.g. £5 off if it's been 6+ weeks, or no offer",
    contextLabel: "Anything specific to highlight?",
    contextPlaceholder: "e.g. a service they always book, seasonal special",
  },
  new_service_launch: {
    headline: "Launch a new treatment",
    offerLabel: "What is the new treatment?",
    offerPlaceholder: "e.g. BIAB extensions, brow lamination, luxury pedicure, nail art add-on",
    contextLabel: "Why should clients book it?",
    contextPlaceholder: "e.g. longer lasting, low maintenance, perfect for holidays, limited intro slots",
  },
  nail_art_showcase: {
    headline: "Show off your nail art",
    offerLabel: "What look or style are you featuring?",
    offerPlaceholder: "e.g. Chrome french, 3D florals, summer chrome",
    contextLabel: "Any booking details or call-to-action?",
    contextPlaceholder: "e.g. DM to request this look, add-on from £10",
  },
  best_sellers: {
    headline: "Put your bestsellers in the spotlight",
    offerLabel: "Which services are you featuring?",
    offerPlaceholder: "e.g. Gel manicure, builder gel, nail art add-ons",
    contextLabel: "Any pricing or booking note?",
    contextPlaceholder: "e.g. from £35, book via the link in bio",
  },
  become_more_premium: {
    headline: "Position yourself as premium",
    offerLabel: "What makes your work premium?",
    offerPlaceholder: "e.g. luxury products, meticulous prep, long-lasting results",
    contextLabel: "Any price point or niche to highlight?",
    contextPlaceholder: "e.g. starting from £60, specialising in nail art",
  },
  client_results_to_bookings: {
    headline: "Turn client results into bookings",
    offerLabel: "What result or transformation are you showing?",
    offerPlaceholder: "e.g. short bitten nails to BIAB growth, soft glam bridal set, lash lift result",
    contextLabel: "What should people book if they want this?",
    contextPlaceholder: "e.g. BIAB journey, detailed nail art appointment, bridal trial, lash lift",
  },
  pre_holiday_appointments: {
    headline: "Fill pre-holiday appointments",
    offerLabel: "What holiday-prep service should this focus on?",
    offerPlaceholder: "e.g. BIAB, gel toes, brows, lashes, low-maintenance colour",
    contextLabel: "Any timing or booking advice?",
    contextPlaceholder: "e.g. Book 3-5 days before travel, appointments before 20 July, link in bio",
  },
  autumn_colour_refresh: {
    headline: "Book autumn colour refreshes",
    offerLabel: "What autumn colours or styles are you featuring?",
    offerPlaceholder: "e.g. deep cherry, tortoiseshell, chocolate chrome, warm copper",
    contextLabel: "What should clients book for this look?",
    contextPlaceholder: "e.g. gel manicure, BIAB infill, colour refresh, nail art add-on",
  },
  black_friday: {
    headline: "Black Friday campaign",
    offerLabel: "What's your Black Friday offer?",
    offerPlaceholder: "e.g. 20% off all services Nov 29 only",
    contextLabel: "Any booking limits or conditions?",
    contextPlaceholder: "e.g. limited slots, must book by end of day",
  },
  spring_refresh: {
    headline: "Spring refresh campaign",
    offerLabel: "Any spring special or seasonal offer?",
    offerPlaceholder: "e.g. spring nails from £40, new pastel collection",
    contextLabel: "What vibes or looks are you pushing?",
    contextPlaceholder: "e.g. florals, pastels, spring chrome",
  },
  summer_glow: {
    headline: "Summer glow campaign",
    offerLabel: "Any summer special or offer?",
    offerPlaceholder: "e.g. summer chrome + gel combo from £50",
    contextLabel: "What summer vibes are you going for?",
    contextPlaceholder: "e.g. beach-ready nails, vacation-proof sets",
  },
  christmas_glam: {
    headline: "Christmas glam campaign",
    offerLabel: "Any festive offer or Christmas special?",
    offerPlaceholder: "e.g. glitter gel sets from £45 throughout December",
    contextLabel: "What Christmas looks are you featuring?",
    contextPlaceholder: "e.g. red, gold, snowflake nail art",
  },
  trend_pack: {
    headline: "Trend-led content pack",
    offerLabel: "What trend are you jumping on?",
    offerPlaceholder: "e.g. glazed donut nails, mob wife aesthetic",
    contextLabel: "Any booking details or pricing?",
    contextPlaceholder: "e.g. from £45, DM to book this look",
  },
  _default: {
    headline: "Set up your campaign",
    offerLabel: "Any offer or detail to include?",
    offerPlaceholder: "e.g. 15% off gel manicures this week",
    contextLabel: "Anything else to personalise this?",
    contextPlaceholder: "e.g. launching a new service, targeting new clients",
  },
};

function getStructuredQuestions(def: CampaignDefinition): PlanningQuestion[] {
  if (!Array.isArray(def.planning_questions)) return [];
  return def.planning_questions
    .filter((question): question is Record<string, unknown> => {
      return question != null && typeof question === "object" && typeof question.label === "string";
    })
    .map((question) => ({
      label: String(question.label),
      placeholder: typeof question.placeholder === "string" ? question.placeholder : undefined,
    }))
    .slice(0, 2);
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface CampaignPlanningModalProps {
  isOpen: boolean;
  def: CampaignDefinition | null;
  generating?: boolean;
  initialOfferDetails?: string;
  initialCampaignContext?: string;
  prefillSourceLabel?: string;
  brandMemoryContext?: string;
  brandMemorySignals?: string[];
  onClose: () => void;
  onGenerate: (offerDetails: string, campaignContext: string) => void;
}

export function CampaignPlanningModal({
  isOpen,
  def,
  generating = false,
  initialOfferDetails = "",
  initialCampaignContext = "",
  prefillSourceLabel,
  brandMemoryContext = "",
  brandMemorySignals = [],
  onClose,
  onGenerate,
}: CampaignPlanningModalProps) {
  const [offerDetails, setOfferDetails] = useState("");
  const [campaignContext, setCampaignContext] = useState("");

  useEffect(() => {
    if (!isOpen || !def) return;
    setOfferDetails(initialOfferDetails);
    setCampaignContext(initialCampaignContext);
  }, [def, initialCampaignContext, initialOfferDetails, isOpen]);

  if (!def) return null;

  const config = CAMPAIGN_PLANNING_CONFIG[def.id] ?? CAMPAIGN_PLANNING_CONFIG._default;
  const structuredQuestions = getStructuredQuestions(def);
  const firstQuestion = structuredQuestions[0];
  const secondQuestion = structuredQuestions[1];
  const previewImage = getPreviewImageForCampaign(def.id, def.title);
  const bestFor = def.best_for?.trim() || def.description?.trim() || "";
  const creates = def.creates_label?.trim() || def.example_outcome?.trim() || "";
  const exampleOutcome = def.example_outcome?.trim() || "Ready-to-export Instagram posts and captions.";
  const hasBrandMemory = brandMemorySignals.length > 0 || Boolean(brandMemoryContext.trim());

  const handleGenerate = () => {
    const offerElement = document.getElementById("cp-offer");
    const contextElement = document.getElementById("cp-context");
    const offerValue =
      offerDetails.trim() ||
      (offerElement instanceof HTMLTextAreaElement ? offerElement.value.trim() : "");
    const contextValue =
      campaignContext.trim() ||
      (contextElement instanceof HTMLTextAreaElement ? contextElement.value.trim() : "");
    onGenerate(offerValue, contextValue);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !generating) {
      setOfferDetails("");
      setCampaignContext("");
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg gap-0 p-0 overflow-hidden">
        {/* Header strip */}
        <div className="bg-primary/10 px-6 pt-6 pb-5">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {config.headline}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground mt-0.5 leading-snug">
              {bestFor}
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Form */}
        <div className="flex flex-col gap-5 px-6 pt-5 pb-6">
          <div className="grid gap-4 rounded-[var(--radius)] border border-border bg-muted/45 p-3 sm:grid-cols-[116px_minmax(0,1fr)]">
            <div className="h-32 overflow-hidden rounded-[10px] bg-background sm:h-full">
              {previewImage ? (
                <img
                  src={previewImage}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-primary/10" />
              )}
            </div>
            <div className="min-w-0 space-y-3 py-1">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  objective
                </p>
                <p className="mt-1 text-sm leading-5 text-foreground">
                  {bestFor || "Create a focused set of on-brand Instagram posts."}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  example outcome
                </p>
                <p className="mt-1 text-sm leading-5 text-foreground">
                  {exampleOutcome}
                </p>
              </div>
              {creates ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    what you'll get
                  </p>
                  <p className="mt-1 text-sm leading-5 text-foreground">
                    {creates}
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="rounded-[var(--radius)] border border-border bg-muted/45 p-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Using Brand DNA
            </p>
            <p className="mt-1 text-sm leading-5 text-foreground">
              {hasBrandMemory
                ? "This campaign will use your saved business details where they fit."
                : "Add services, booking details, proof, and tone in Brand DNA to sharpen generated campaigns."}
            </p>
            {brandMemorySignals.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {brandMemorySignals.slice(0, 5).map((signal) => (
                  <span
                    key={signal}
                    className="rounded-full bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
                  >
                    {signal}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          {/* Primary question → offerDetails */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="cp-offer" className="text-sm font-medium">
                {firstQuestion?.label ?? config.offerLabel}
              </Label>
              {prefillSourceLabel && initialOfferDetails.trim() ? (
                <span className="text-xs text-muted-foreground">{prefillSourceLabel}</span>
              ) : null}
            </div>
            <Textarea
              id="cp-offer"
              value={offerDetails}
              onChange={(e) => setOfferDetails(e.target.value)}
              placeholder={firstQuestion?.placeholder ?? config.offerPlaceholder}
              rows={2}
              className="resize-none text-sm"
              disabled={generating}
            />
          </div>

          {/* Context question → campaignContext */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="cp-context" className="text-sm font-medium">
                {secondQuestion?.label ?? config.contextLabel}{" "}
                <span className="text-xs font-normal text-muted-foreground">(optional)</span>
              </Label>
              {prefillSourceLabel && initialCampaignContext.trim() ? (
                <span className="text-xs text-muted-foreground">{prefillSourceLabel}</span>
              ) : null}
            </div>
            <Textarea
              id="cp-context"
              value={campaignContext}
              onChange={(e) => setCampaignContext(e.target.value)}
              placeholder={secondQuestion?.placeholder ?? config.contextPlaceholder}
              rows={2}
              className="resize-none text-sm"
              disabled={generating}
            />
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2 pt-1">
            <Button
              type="button"
              className="w-full gap-2"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating campaign…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate campaign
                </>
              )}
            </Button>
            <button
              type="button"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors text-center py-1"
              onClick={() => handleOpenChange(false)}
              disabled={generating}
            >
              Cancel
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
