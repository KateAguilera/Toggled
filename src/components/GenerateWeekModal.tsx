import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Check, CheckCircle, Loader2, Sparkles, Upload, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { callEdgeFunction } from "@/actions/edgeFunctions";
import { useToast } from "@/hooks/use-toast";
import { countUsableWorkPhotos } from "@/lib/brandAssetPhotos";
import { parseBrandCard } from "@/lib/brandCard";
import type { Json } from "@/integrations/supabase/types";
import { canonicalBrandAssetKeys, stringSetsMatch } from "../../supabase/functions/_shared/brand-asset-rules.ts";

interface GenerateWeekModalProps {
  isOpen: boolean;
  workspaceId: string;
  /** Kept for caller compatibility; scheduling is not used in the export-first launch flow. */
  weekStart: Date;
  userId: string;
  onClose: () => void;
  onComplete: (campaignId?: string) => void;
  brandMemoryContext?: string;
  brandMemorySignals?: string[];
}

type GenerateCampaignResult = {
  campaign: { id: string; title: string; social_copy?: Json };
  creatives?: Array<{ id: string }>;
};

type WeeklyPackFrequency = 3 | 4 | 5;
type GenerateWeekStep = "plan" | "photos" | "preview" | "generating";

type BrandReadiness = {
  loading: boolean;
  migrationPending: boolean;
  invalidBrandCard: boolean;
  staleBrandCard: boolean;
  confirmedAt: string | null;
  workPhotoCount: number;
};

function normalizeReferenceUrls(urls: unknown): string[] {
  if (!Array.isArray(urls)) return [];
  return Array.from(
    new Set(
      urls
        .filter((url): url is string => typeof url === "string" && url.trim().length > 0)
        .map((url) => url.trim()),
    ),
  ).sort();
}

function referenceSetsMatch(a: unknown, b: unknown): boolean {
  return stringSetsMatch(a, b);
}

function styleReferenceUrlsFromBrandCard(raw: unknown): string[] {
  const card = parseBrandCard(raw);
  const sourceInputs = card?.metadata?.sourceInputs;
  if (!sourceInputs || typeof sourceInputs !== "object" || Array.isArray(sourceInputs)) return [];
  return normalizeReferenceUrls((sourceInputs as { styleReferenceUrls?: unknown }).styleReferenceUrls);
}

function styleReferenceKeysFromBrandCard(raw: unknown): string[] {
  const card = parseBrandCard(raw);
  const sourceInputs = card?.metadata?.sourceInputs;
  if (!sourceInputs || typeof sourceInputs !== "object" || Array.isArray(sourceInputs)) return [];
  return canonicalBrandAssetKeys((sourceInputs as { styleReferenceKeys?: unknown }).styleReferenceKeys);
}

function activeStyleReferenceUrlsFromAssets(data: {
  images?: unknown;
  image_tags?: unknown;
  style_reference_active_urls?: unknown;
} | null | undefined): string[] {
  const active = normalizeReferenceUrls(data?.style_reference_active_urls);
  if (active.length > 0) return active;
  const images = Array.isArray(data?.images) ? data.images : [];
  const tags = Array.isArray(data?.image_tags) ? data.image_tags : [];
  return normalizeReferenceUrls(
    images.filter((_url, index) => {
      const tag = typeof tags[index] === "string" ? tags[index].trim().toLowerCase() : "";
      return tag === "style_reference" || tag === "good_example";
    }),
  );
}

function styleReferenceInputsMatch(rawBrandCard: unknown, activeUrls: string[]): boolean {
  const confirmedKeys = styleReferenceKeysFromBrandCard(rawBrandCard);
  const activeKeys = canonicalBrandAssetKeys(activeUrls);
  if (confirmedKeys.length > 0 || activeKeys.length > 0) return referenceSetsMatch(confirmedKeys, activeKeys);
  return referenceSetsMatch(styleReferenceUrlsFromBrandCard(rawBrandCard), activeUrls);
}

type WeeklyOption<T extends string> = {
  key: T;
  label: string;
  helper: string;
};

type WeeklyPackGoal =
  | "fill_quiet_slots"
  | "get_new_clients"
  | "promote_service"
  | "look_premium"
  | "educate_clients"
  | "build_trust";

type WeeklyPackFocus = "booking" | "proof" | "education" | "personality" | "trends" | "offers";

type WeeklyPlanItem = {
  day: string;
  type: string;
  format: string;
  why: string;
};

const FREQUENCIES: WeeklyPackFrequency[] = [3, 4, 5];

const GOAL_OPTIONS: WeeklyOption<WeeklyPackGoal>[] = [
  { key: "fill_quiet_slots", label: "Fill quiet slots", helper: "Make open appointments easy to book" },
  { key: "get_new_clients", label: "Get new clients", helper: "Introduce your services and booking process" },
  { key: "promote_service", label: "Promote a service", helper: "Spotlight BIAB, nail art, pedis, or a new treatment" },
  { key: "look_premium", label: "Look premium", helper: "Show process, care, and value" },
  { key: "educate_clients", label: "Educate clients", helper: "Aftercare, prep, policies, and value explainers" },
  { key: "build_trust", label: "Build trust", helper: "Use reviews, proof, and studio experience" },
];

const FOCUS_OPTIONS: WeeklyOption<WeeklyPackFocus>[] = [
  { key: "booking", label: "Booking", helper: "Availability and CTAs" },
  { key: "proof", label: "Proof", helper: "Recent sets and reviews" },
  { key: "education", label: "Education", helper: "Tips, policies, aftercare" },
  { key: "personality", label: "Personality", helper: "Meet the tech and studio feel" },
  { key: "trends", label: "Trends", helper: "Seasonal and inspo posts" },
  { key: "offers", label: "Offers", helper: "Payday, gift cards, launches" },
];

const PRESET_BY_FREQUENCY: Record<WeeklyPackFrequency, string> = {
  3: "weekly_content_3",
  4: "weekly_content_4",
  5: "this_weeks_content",
};

const FALLBACK_WEEKLY_PRESET = "this_weeks_content";

const GEN_STEPS = [
  "Uploading your photos...",
  "Building this week's plan...",
  "Saving your review pack...",
  "Done.",
];

function optionLabels<T extends string>(options: WeeklyOption<T>[], selected: T[]): string[] {
  return selected
    .map((key) => options.find((option) => option.key === key)?.label)
    .filter((label): label is string => Boolean(label));
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function weekdayLabel(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: "short" });
}

function buildWeeklyPlan(frequency: WeeklyPackFrequency, weekStart: Date): WeeklyPlanItem[] {
  const day = (offset: number) => weekdayLabel(addDays(weekStart, offset));

  if (frequency === 3) {
    return [
      {
        day: day(0),
        type: "Booking post",
        format: "Single post + story",
        why: "Starts the week with a clear reason to book.",
      },
      {
        day: day(2),
        type: "Recent set showcase",
        format: "Photo feature",
        why: "Shows proof and gives clients something to ask for.",
      },
      {
        day: day(4),
        type: "Education or trend",
        format: "Carousel or typography post",
        why: "Builds trust without another direct sales post.",
      },
    ];
  }

  if (frequency === 4) {
    return [
      {
        day: day(0),
        type: "Booking post",
        format: "Single post + story",
        why: "Makes availability visible early in the week.",
      },
      {
        day: day(1),
        type: "Recent set showcase",
        format: "Photo feature",
        why: "Turns your recent work into social proof.",
      },
      {
        day: day(3),
        type: "Trend or seasonal post",
        format: "Single post or carousel",
        why: "Connects your work to what clients are thinking about now.",
      },
      {
        day: day(5),
        type: "Education or trust post",
        format: "Typography post or carousel",
        why: "Answers common questions and makes booking feel easier.",
      },
    ];
  }

  return [
    {
      day: day(0),
      type: "Booking post",
      format: "Single post + story",
      why: "Sets up the week with one clear booking action.",
    },
    {
      day: day(1),
      type: "Recent set showcase",
      format: "Photo feature",
      why: "Shows the kind of result clients can book.",
    },
    {
      day: day(2),
      type: "Trend or seasonal post",
      format: "Carousel or single post",
      why: "Keeps your feed timely and saveable.",
    },
    {
      day: day(4),
      type: "Education post",
      format: "Carousel or typography post",
      why: "Builds trust with aftercare, prep, or policy guidance.",
    },
    {
      day: day(6),
      type: "Personality or offer post",
      format: "Promo card or quote card",
      why: "Adds a final nudge without making every post sales-led.",
    },
  ];
}

export function GenerateWeekModal({
  isOpen,
  workspaceId,
  weekStart,
  userId: _userId,
  onClose,
  onComplete,
  brandMemoryContext = "",
  brandMemorySignals = [],
}: GenerateWeekModalProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<GenerateWeekStep>("plan");
  const [frequency, setFrequency] = useState<WeeklyPackFrequency>(4);
  const [selectedGoals, setSelectedGoals] = useState<WeeklyPackGoal[]>(["fill_quiet_slots"]);
  const [selectedFocus, setSelectedFocus] = useState<WeeklyPackFocus[]>(["booking", "proof", "education", "trends"]);
  const [focusText, setFocusText] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [genStep, setGenStep] = useState(0);
  const [brandReadiness, setBrandReadiness] = useState<BrandReadiness>({
    loading: false,
    migrationPending: false,
    invalidBrandCard: false,
    staleBrandCard: false,
    confirmedAt: null,
    workPhotoCount: 0,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const plan = useMemo(() => buildWeeklyPlan(frequency, weekStart), [frequency, weekStart]);
  const selectedGoalLabels = useMemo(
    () => optionLabels(GOAL_OPTIONS, selectedGoals),
    [selectedGoals],
  );
  const selectedFocusLabels = useMemo(
    () => optionLabels(FOCUS_OPTIONS, selectedFocus),
    [selectedFocus],
  );
  const hasConfirmedBrandIdentity = Boolean(brandReadiness.confirmedAt);
  const hasValidBrandIdentity = hasConfirmedBrandIdentity && !brandReadiness.invalidBrandCard && !brandReadiness.staleBrandCard;
  const hasUsablePhotos = brandReadiness.workPhotoCount + imageFiles.length > 0;

  useEffect(() => {
    if (!isOpen || !workspaceId) return;
    let cancelled = false;
    setBrandReadiness((prev) => ({ ...prev, loading: true }));

    supabase
      .from("brand_assets")
      .select("brand_card, brand_card_confirmed_at, images, image_tags, image_tags_v2, style_reference_active_urls")
      .eq("workspace_id", workspaceId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          const migrationPending = error.message.toLowerCase().includes("brand_card_confirmed_at");
          setBrandReadiness({
            loading: false,
            migrationPending,
            invalidBrandCard: false,
            staleBrandCard: false,
            confirmedAt: null,
            workPhotoCount: 0,
          });
          if (!migrationPending) {
            console.warn("[GenerateWeek] brand readiness read failed:", error.message);
          }
          return;
        }

        const confirmedAt = typeof data?.brand_card_confirmed_at === "string" ? data.brand_card_confirmed_at : null;
        const activeStyleReferenceUrls = activeStyleReferenceUrlsFromAssets(data);
        const staleBrandCard = Boolean(confirmedAt) && !styleReferenceInputsMatch(data?.brand_card, activeStyleReferenceUrls);
        setBrandReadiness({
          loading: false,
          migrationPending: false,
          invalidBrandCard: Boolean(confirmedAt) && !parseBrandCard(data?.brand_card),
          staleBrandCard,
          confirmedAt,
          workPhotoCount: countUsableWorkPhotos({
            images: data?.images,
            imageTags: data?.image_tags,
            imageTagsV2: data?.image_tags_v2,
          }),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, workspaceId]);

  const reset = useCallback(() => {
    setStep("plan");
    setFrequency(4);
    setSelectedGoals(["fill_quiet_slots"]);
    setSelectedFocus(["booking", "proof", "education", "trends"]);
    setFocusText("");
    setImageFiles([]);
    setImagePreviews([]);
    setDragging(false);
    setGenStep(0);
  }, []);

  const handleClose = () => {
    if (step === "generating") return;
    reset();
    onClose();
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) handleClose();
  };

  const toggleGoal = (goal: WeeklyPackGoal) => {
    setSelectedGoals((prev) => {
      if (prev.includes(goal)) return prev.filter((item) => item !== goal);
      if (prev.length >= 2) return [prev[1] ?? goal, goal];
      return [...prev, goal];
    });
  };

  const toggleFocus = (focus: WeeklyPackFocus) => {
    setSelectedFocus((prev) => {
      if (prev.includes(focus)) {
        const next = prev.filter((item) => item !== focus);
        return next.length > 0 ? next : prev;
      }
      return [...prev, focus];
    });
  };

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const valid = Array.from(files).filter((file) => file.type.startsWith("image/"));
    if (!valid.length) return;
    setImageFiles((prev) => [...prev, ...valid]);
    valid.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (typeof event.target?.result === "string") {
          setImagePreviews((prev) => [...prev, event.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const buildCampaignContext = (uploadedUrls: string[]): string => {
    const planSummary = plan
      .map((item, index) => `${index + 1}. ${item.day}: ${item.type} (${item.format}) - ${item.why}`)
      .join("\n");

    return [
      `Weekly pack frequency: ${frequency} posts.`,
      brandReadiness.confirmedAt ? `Brand identity confirmed at: ${brandReadiness.confirmedAt}.` : "",
      selectedGoalLabels.length ? `User goals: ${selectedGoalLabels.join(", ")}.` : "",
      selectedFocusLabels.length ? `Content focus: ${selectedFocusLabels.join(", ")}.` : "",
      focusText.trim() ? `Owner notes: ${focusText.trim()}` : "",
      uploadedUrls.length ? `User uploaded ${uploadedUrls.length} recent nail photo(s) for this week.` : "",
      brandMemoryContext.trim() ? brandMemoryContext.trim() : "",
      `Previewed weekly plan:\n${planSummary}`,
      "Keep the output export-first: ready-to-review posts, captions, and clear booking CTAs. Do not imply direct Instagram scheduling.",
    ].filter(Boolean).join("\n\n");
  };

  // Canonical nail-tech MVP entry point. This modal prepares the confirmed
  // BrandCard/work-photo inputs and delegates the complete weekly pack to
  // generate-campaign; one-off generators are separate experimental paths.
  const handleGenerate = async () => {
    if (selectedGoals.length === 0) {
      toast({
        title: "Choose a goal",
        description: "Pick at least one goal so Toggled knows what this week should do.",
        variant: "destructive",
      });
      return;
    }
    if (!hasValidBrandIdentity) {
      toast({
        title: brandReadiness.migrationPending
          ? "Brand identity setup is not ready"
          : brandReadiness.invalidBrandCard
            ? "Reconfirm your brand identity"
            : brandReadiness.staleBrandCard
              ? "Confirm your updated Brand DNA"
            : "Confirm your brand identity first",
        description: brandReadiness.migrationPending
          ? "The brand card migration needs to be applied before weekly packs can use a confirmed identity."
          : brandReadiness.invalidBrandCard
            ? "Your saved Brand Identity could not be read. Open Brand DNA, review the sample post, and confirm again."
            : brandReadiness.staleBrandCard
              ? "Your style references changed after the last confirmed BrandCard. Open Brand DNA and use the updated Brand DNA for weekly posts."
            : "Open Brand DNA, review the sample post, and confirm the brand identity before generating a week.",
        variant: "destructive",
      });
      setStep("plan");
      return;
    }
    if (!hasUsablePhotos) {
      toast({
        title: "Add a nail photo",
        description: "Upload at least one photo of your nail work so the pack can use your real work instead of generic placeholders.",
        variant: "destructive",
      });
      setStep("photos");
      return;
    }

    setStep("generating");
    setGenStep(0);

    try {
      const uploadedUrls: string[] = [];
      if (imageFiles.length > 0) {
        for (const file of imageFiles) {
          const ext = file.name.split(".").pop() ?? "jpg";
          const path = `${workspaceId}/week-content/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
          const { error: uploadError } = await supabase.storage
            .from("brand-assets")
            .upload(path, file, { upsert: false });

          if (uploadError) {
            console.warn("[GenerateWeek] image upload failed:", uploadError.message);
            continue;
          }

          const { data: pub } = supabase.storage.from("brand-assets").getPublicUrl(path);
          if (pub?.publicUrl) uploadedUrls.push(pub.publicUrl);
        }

        if (uploadedUrls.length === 0 && brandReadiness.workPhotoCount === 0) {
          throw new Error("We could not upload your nail photo. Try again before generating this week.");
        }

        if (uploadedUrls.length > 0) {
          const { data: existing, error: existingError } = await supabase
            .from("brand_assets")
            .select("images, image_tags, image_tags_v2")
            .eq("workspace_id", workspaceId)
            .maybeSingle();

          if (existingError) {
            console.warn("[GenerateWeek] brand_assets read failed:", existingError.message);
          }

          const prevImages: string[] = Array.isArray(existing?.images)
            ? (existing.images as string[])
            : [];
          const prevTags: string[] = Array.isArray(existing?.image_tags)
            ? (existing.image_tags as string[])
            : [];
          const prevV2: unknown[] = Array.isArray(existing?.image_tags_v2)
            ? (existing.image_tags_v2 as unknown[])
            : [];

          const mergedImages = [...prevImages, ...uploadedUrls];
          const mergedTags = [...prevTags, ...uploadedUrls.map(() => "nail_set")];
          const mergedV2 = [...prevV2, ...uploadedUrls.map(() => ["nail_set", "recent_work"])];

          const { error: upsertError } = await supabase.from("brand_assets").upsert(
            {
              workspace_id: workspaceId,
              images: mergedImages,
              image_tags: mergedTags,
              image_tags_v2: mergedV2,
            },
            { onConflict: "workspace_id" },
          );

          if (upsertError) {
            if (brandReadiness.workPhotoCount === 0) {
              throw new Error("We could not save your uploaded nail photo to your brand library. Try again before generating this week.");
            }
            console.warn("[GenerateWeek] brand_assets upsert failed:", upsertError.message);
          }
        }
      }

      setGenStep(1);

      const requestPayload = {
        workspaceId,
        type: "preset",
        presetId: PRESET_BY_FREQUENCY[frequency],
        offerDetails: focusText.trim() || selectedGoalLabels.join(", "),
        campaignContext: buildCampaignContext(uploadedUrls),
        industry: "nail_tech",
        templatesVersion: "v1",
      };

      let result: GenerateCampaignResult;
      try {
        result = await callEdgeFunction<GenerateCampaignResult>("generate-campaign", requestPayload);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        const canFallback =
          message.toLowerCase().includes("preset not found") &&
          requestPayload.presetId !== FALLBACK_WEEKLY_PRESET;

        if (!canFallback) throw error;

        result = await callEdgeFunction<GenerateCampaignResult>("generate-campaign", {
          ...requestPayload,
          presetId: FALLBACK_WEEKLY_PRESET,
          campaignContext: [
            requestPayload.campaignContext,
            `Requested ${frequency} posts, but the live database is missing the ${requestPayload.presetId} weekly preset. Use the closest available weekly pack preset and keep the output aligned to the requested plan.`,
          ].join("\n\n"),
        });
      }

      const creatives = result.creatives ?? [];

      setGenStep(2);
      await new Promise((resolve) => setTimeout(resolve, 250));

      setGenStep(3);
      await new Promise((resolve) => setTimeout(resolve, 800));

      toast({
        title: "Week ready",
        description: `${creatives.length || frequency} posts are ready to review and export.`,
      });
      reset();
      onComplete(result.campaign.id);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Generation failed";
      console.error("[GenerateWeek] generation error:", message);
      toast({ title: "Generation failed", description: message, variant: "destructive" });
      setStep("preview");
    }
  };

  const renderFooter = (backStep: GenerateWeekStep | null, nextStep: GenerateWeekStep | "generate", nextLabel: string) => (
    <div className="flex flex-col gap-2 pt-1">
      <Button
        type="button"
        className="w-full gap-2"
        onClick={() => {
          if (nextStep === "generate") {
            void handleGenerate();
          } else {
            setStep(nextStep);
          }
        }}
      >
        {nextStep === "generate" ? <Sparkles className="h-4 w-4" /> : null}
        {nextLabel}
      </Button>
      <button
        type="button"
        className="text-center text-sm text-muted-foreground transition-colors hover:text-foreground"
        onClick={() => (backStep ? setStep(backStep) : handleClose())}
      >
        {backStep ? "Back" : "Cancel"}
      </button>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl gap-0 overflow-hidden p-0">
        {step === "generating" && (
          <>
            <div className="bg-primary/10 px-6 pb-5 pt-6">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold tracking-tight">
                  Generating your week...
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">
                  Hang tight. Toggled is making a review pack you can export.
                </DialogDescription>
              </DialogHeader>
            </div>
            <div className="flex flex-col gap-4 px-6 py-8">
              {GEN_STEPS.map((label, index) => {
                const done = genStep > index;
                const active = genStep === index;
                return (
                  <div key={label} className="flex items-center gap-3">
                    {done ? (
                      <CheckCircle className="h-5 w-5 shrink-0 text-primary" />
                    ) : active ? (
                      <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" />
                    ) : (
                      <div className="h-5 w-5 shrink-0 rounded-full border-2 border-border" />
                    )}
                    <span
                      className={`text-sm ${
                        active
                          ? "font-semibold text-foreground"
                          : done
                            ? "text-muted-foreground line-through"
                            : "text-muted-foreground"
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {step === "plan" && (
          <>
            <div className="bg-primary/10 px-6 pb-5 pt-6">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold tracking-tight">
                  Build this week's pack
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">
                  Choose the rhythm and goal. Toggled will preview the plan before it generates.
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="flex max-h-[68vh] flex-col gap-5 overflow-y-auto px-6 pb-6 pt-5">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Posts this week</Label>
                <div className="grid grid-cols-3 gap-2">
                  {FREQUENCIES.map((item) => {
                    const isSelected = frequency === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={isSelected}
                        className={`rounded-[var(--radius)] border px-3 py-3 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-foreground hover:bg-muted"
                        }`}
                        onClick={() => setFrequency(item)}
                      >
                        <span className="flex items-center justify-center gap-1.5 text-lg font-semibold">
                          {isSelected ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                          {item}
                        </span>
                        <span className="text-xs opacity-80">posts</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <Label className="text-sm font-medium">Goal</Label>
                  <p className="mt-0.5 text-xs text-muted-foreground">Choose up to two.</p>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {GOAL_OPTIONS.map((option) => {
                    const isSelected = selectedGoals.includes(option.key);
                    return (
                      <button
                        key={option.key}
                        type="button"
                        aria-pressed={isSelected}
                        className={`rounded-[var(--radius)] border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-foreground hover:bg-muted"
                        }`}
                        onClick={() => toggleGoal(option.key)}
                      >
                        <span className="flex items-center gap-1.5 text-sm font-semibold">
                          {isSelected ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                          {option.label}
                        </span>
                        <span className="mt-0.5 block text-xs opacity-80">{option.helper}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Content focus</Label>
                <div className="flex flex-wrap gap-2">
                  {FOCUS_OPTIONS.map((option) => {
                    const isSelected = selectedFocus.includes(option.key);
                    return (
                      <button
                        key={option.key}
                        type="button"
                        aria-pressed={isSelected}
                        className={`rounded-full border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-muted-foreground hover:text-foreground"
                        }`}
                        onClick={() => toggleFocus(option.key)}
                      >
                        <span className="flex items-center gap-1.5">
                          {isSelected ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                          {option.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-[var(--radius)] border border-border bg-card p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Using Brand DNA
                    </p>
                    <p className="mt-1 text-sm text-foreground">
                      {brandMemorySignals.length
                        ? `${brandMemorySignals.length} saved signal${brandMemorySignals.length === 1 ? "" : "s"} will guide this pack.`
                        : "Add services, booking details, and proof in Brand DNA for sharper posts."}
                    </p>
                  </div>
                </div>
                {brandMemorySignals.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {brandMemorySignals.slice(0, 5).map((signal) => (
                      <span
                        key={signal}
                        className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
                      >
                        {signal}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div
                className={`rounded-[var(--radius)] border p-3 ${
                  hasValidBrandIdentity && !brandReadiness.migrationPending
                    ? "border-primary/30 bg-primary/5"
                    : "border-destructive/30 bg-destructive/5"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Brand identity
                    </p>
                    <p className="mt-1 text-sm text-foreground">
                      {brandReadiness.loading
                        ? "Checking your saved brand identity..."
                        : brandReadiness.migrationPending
                          ? "Brand card migration is pending."
                          : brandReadiness.invalidBrandCard
                            ? "Saved Brand Identity needs to be reconfirmed."
                          : brandReadiness.staleBrandCard
                            ? "Style references changed since Brand Identity was confirmed."
                          : hasValidBrandIdentity
                            ? "Confirmed identity will lock the visual style for this week."
                            : "Confirm the sample post in Brand DNA before generating."}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {hasUsablePhotos
                        ? `${brandReadiness.workPhotoCount + imageFiles.length} nail work photo${brandReadiness.workPhotoCount + imageFiles.length === 1 ? "" : "s"} available.`
                        : "Add at least one nail photo so posts use real work."}
                    </p>
                  </div>
                  {!hasValidBrandIdentity ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        window.location.assign(`/workspaces/${workspaceId}/brand-dna`);
                      }}
                    >
                      Open Brand DNA
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gw-focus" className="text-sm font-medium">
                  What's happening this week?
                </Label>
                <Textarea
                  id="gw-focus"
                  value={focusText}
                  onChange={(event) => setFocusText(event.target.value)}
                  placeholder="e.g. Fill Thursday slots, push BIAB infills, show the chrome set from yesterday"
                  rows={4}
                  className="resize-none text-sm"
                />
              </div>

              {renderFooter(null, "photos", "Next")}
            </div>
          </>
        )}

        {step === "photos" && (
          <>
            <div className="bg-primary/10 px-6 pb-5 pt-6">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold tracking-tight">
                  Add this week's photos
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">
                  Upload recent photos of your nail work or skip this and use your existing brand library.
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="flex max-h-[68vh] flex-col gap-5 overflow-y-auto px-6 pb-6 pt-5">
              <div
                className={`relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[var(--radius)] border-2 border-dashed p-8 transition-colors ${
                  dragging
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50 hover:bg-muted"
                }`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  addFiles(event.dataTransfer.files);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") fileInputRef.current?.click();
                }}
                aria-label="Upload images"
              >
                <Upload className="h-8 w-8 text-muted-foreground" />
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">
                    {imageFiles.length > 0 ? "Add more photos" : "Drop photos here"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">or click to browse</p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => addFiles(event.target.files)}
                />
              </div>

              {imagePreviews.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {imagePreviews.map((src, index) => (
                    <div key={`${src}-${index}`} className="relative h-16 w-16 shrink-0">
                      <img
                        src={src}
                        alt={`Upload ${index + 1}`}
                        className="h-full w-full rounded-[var(--radius)] object-cover"
                      />
                      <button
                        type="button"
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow"
                        onClick={() => removeImage(index)}
                        aria-label="Remove image"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-center text-xs text-muted-foreground">
                Saved photos of your nail work count too. If none are saved yet, upload at least one recent nail photo here.
              </p>

              {renderFooter("plan", "preview", "Preview plan")}
            </div>
          </>
        )}

        {step === "preview" && (
          <>
            <div className="bg-primary/10 px-6 pb-5 pt-6">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold tracking-tight">
                  Preview this week
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">
                  {frequency} posts for {selectedGoalLabels.join(" and ").toLowerCase() || "this week"}.
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="flex max-h-[68vh] flex-col gap-5 overflow-y-auto px-6 pb-6 pt-5">
              <div className="grid gap-3">
                {plan.map((item, index) => (
                  <div
                    key={`${item.day}-${item.type}`}
                    className="rounded-[var(--radius)] border border-border bg-card p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Post {index + 1} - {item.day}
                        </div>
                        <h3 className="mt-1 text-sm font-semibold text-foreground">{item.type}</h3>
                      </div>
                      <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                        {item.format}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-5 text-muted-foreground">{item.why}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-[var(--radius)] bg-muted p-4 text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">Focus:</span>{" "}
                {selectedFocusLabels.join(", ")}
                {imageFiles.length > 0 ? `, using ${imageFiles.length} uploaded photo${imageFiles.length > 1 ? "s" : ""}` : ""}
              </div>

              {brandMemorySignals.length > 0 ? (
                <div className="rounded-[var(--radius)] border border-border bg-card p-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Brand DNA applied
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {brandMemorySignals.slice(0, 6).map((signal) => (
                      <span
                        key={signal}
                        className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
                      >
                        {signal}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {renderFooter("photos", "generate", `Generate ${frequency} posts`)}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
