import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { mergeStyleReferencesIntoBrandAssets } from "@/lib/mergeStyleReferencesIntoBrandAssets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Check } from "lucide-react";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { ToggledWordmark } from "@/components/ToggledWordmark";
import { cn } from "@/lib/utils";
import { ToggledTemplateDeck } from "@/components/preview/ToggledTemplateCells";
import { themeForLayoutFamily } from "@/themes";

const TOTAL_STEPS = 7;
const STEP_STORAGE = (workspaceId: string) => `onboarding_step_${workspaceId}`;
const FLOW_STORAGE = (workspaceId: string) => `onboarding_flow_${workspaceId}`;
const STEP_MIGRATION_FLAG = (workspaceId: string) => `onboarding_step_migrated_7_${workspaceId}`;

const TONE_OPTIONS = [
  { value: "friendly", label: "Friendly" },
  { value: "professional", label: "Professional" },
  { value: "playful", label: "Playful" },
  { value: "luxury", label: "Luxury" },
  { value: "bold", label: "Bold" },
] as const;

const FAMILIES = [
  {
    id: "editorial-minimal" as const,
    label: "Studio Minimal",
    description:
      "Soft luxury and quiet editorial energy — rhode-style campaigns, clean BIAB storytelling, neutral polish.",
  },
  {
    id: "cool-girl" as const,
    label: "Downtown Muse",
    description:
      "Indie magazine flash, off-duty model attitude — playful, high-contrast, and made for scroll-stopping drops.",
  },
  {
    id: "bold-promo" as const,
    label: "Night Luxe",
    description:
      "Espresso tones and evening gloss — expensive dinners, flash photography, and bold promos that still feel premium.",
  },
];

type FlowBranch = "website" | "manual" | null;

function readStoredFlow(workspaceId: string): FlowBranch {
  try {
    const v = localStorage.getItem(FLOW_STORAGE(workspaceId));
    if (v === "website" || v === "manual") return v;
    return null;
  } catch {
    return null;
  }
}

/** One-time bump for users mid-wizard when step count went from 6 to 7 (new reference step). */
function migrateAndReadStoredStep(workspaceId: string): number {
  try {
    let n = 1;
    const raw = localStorage.getItem(STEP_STORAGE(workspaceId));
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (Number.isFinite(parsed)) n = parsed;
    }
    if (n < 1) n = 1;

    if (!localStorage.getItem(STEP_MIGRATION_FLAG(workspaceId))) {
      if (n >= 3 && n <= 6) {
        n = Math.min(n + 1, TOTAL_STEPS);
        localStorage.setItem(STEP_STORAGE(workspaceId), String(n));
      }
      localStorage.setItem(STEP_MIGRATION_FLAG(workspaceId), "1");
    }

    if (n > TOTAL_STEPS) return TOTAL_STEPS;
    return n;
  } catch {
    return 1;
  }
}

function normalizeIg(handle: string): string {
  return handle.trim().replace(/^@+/, "");
}

export default function Onboarding() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { workspaces, currentWorkspace, selectWorkspace, refreshWorkspaces } = useWorkspace();
  const { toast } = useToast();

  const [step, setStep] = useState(1);
  const [flow, setFlow] = useState<FlowBranch>(null);
  const [hydrated, setHydrated] = useState(false);

  const [scrapeUrl, setScrapeUrl] = useState("");
  const [scrapeLoading, setScrapeLoading] = useState(false);
  const [previewBusinessName, setPreviewBusinessName] = useState("");
  const [previewInstagram, setPreviewInstagram] = useState("");
  const [previewPrimary, setPreviewPrimary] = useState("#4F46E5");
  const [previewSecondary, setPreviewSecondary] = useState("#7C3AED");
  const [previewTone, setPreviewTone] = useState("");
  const [previewAudience, setPreviewAudience] = useState("");
  const [previewVibe, setPreviewVibe] = useState("");

  const [manualBusiness, setManualBusiness] = useState("");
  const [manualIg, setManualIg] = useState("");
  const [manualLocation, setManualLocation] = useState("");
  const [manualTone, setManualTone] = useState<string>(TONE_OPTIONS[0].value);
  const [manualAudience, setManualAudience] = useState("");

  const [selectedFamily, setSelectedFamily] = useState<(typeof FAMILIES)[number]["id"] | null>(null);
  const [primaryColour, setPrimaryColour] = useState("#4F46E5");
  const [secondaryColour, setSecondaryColour] = useState("#7C3AED");

  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [photosSkipped, setPhotosSkipped] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [savedPhotoCount, setSavedPhotoCount] = useState(0);

  type RefItem = { file: File; url: string };
  const [refItems, setRefItems] = useState<RefItem[]>([]);
  const [refDragOver, setRefDragOver] = useState(false);
  const [refAnalyzing, setRefAnalyzing] = useState(false);
  const [refStorageUrls, setRefStorageUrls] = useState<string[]>([]);
  const [refSuggestions, setRefSuggestions] = useState<{
    primary_hex: string;
    secondary_hex: string;
    brand_vibe: (typeof FAMILIES)[number]["id"];
  } | null>(null);
  const [refAcceptPrimary, setRefAcceptPrimary] = useState(true);
  const [refAcceptSecondary, setRefAcceptSecondary] = useState(true);
  const [refAcceptVibe, setRefAcceptVibe] = useState(true);

  const [finishing, setFinishing] = useState(false);

  const [step7Meta, setStep7Meta] = useState<{
    businessName: string;
    ig: string;
    familyId: string;
    primary: string;
    photoCount: number;
  } | null>(null);

  const ws = useMemo(
    () => (workspaceId ? workspaces.find((w) => w.id === workspaceId) : undefined),
    [workspaceId, workspaces],
  );

  const refItemsRef = useRef(refItems);
  refItemsRef.current = refItems;

  /** Avoid re-running localStorage hydration when `ws` only changes reference (selectWorkspace updates context). */
  const stepHydratedForWorkspaceIdRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      refItemsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, []);

  // Align shell context with URL once; do not depend on `ws` identity or we loop with selectWorkspace → new references.
  useEffect(() => {
    if (!workspaceId) return;
    if (currentWorkspace?.id === workspaceId) return;
    const target = workspaces.find((w) => w.id === workspaceId);
    if (target) {
      selectWorkspace(target);
    }
  }, [workspaceId, currentWorkspace?.id, workspaces, selectWorkspace]);

  useEffect(() => {
    if (!workspaceId || !user) return;
    if (!ws) return;

    if (ws.onboarding_completed === true) {
      navigate(`/workspaces/${workspaceId}/home`, { replace: true });
      return;
    }

    if (stepHydratedForWorkspaceIdRef.current === workspaceId) {
      return;
    }
    stepHydratedForWorkspaceIdRef.current = workspaceId;

    const storedStep = migrateAndReadStoredStep(workspaceId);
    const storedFlow = readStoredFlow(workspaceId);
    setFlow(storedFlow);
    setStep(storedStep === 2 && !storedFlow ? 1 : storedStep);
    setHydrated(true);
  }, [workspaceId, user, ws?.id, ws?.onboarding_completed, navigate]);

  useEffect(() => {
    if (!hydrated || !workspaceId) return;
    localStorage.setItem(STEP_STORAGE(workspaceId), String(step));
  }, [step, hydrated, workspaceId]);

  useEffect(() => {
    if (step !== 7 || !workspaceId) return;
    let cancelled = false;
    (async () => {
      const { data: s } = await supabase
        .from("brand_settings")
        .select("business_name, brand_name, instagram_handle, layout_family, primary_colour")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      const { data: a } = await supabase
        .from("brand_assets")
        .select("images")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (cancelled) return;
      const imgs = Array.isArray(a?.images)
        ? (a!.images as unknown[]).filter((x): x is string => typeof x === "string")
        : [];
      setStep7Meta({
        businessName: String(s?.business_name || s?.brand_name || "").trim(),
        ig: normalizeIg(String(s?.instagram_handle || "")),
        familyId: String(s?.layout_family || ""),
        primary: String(s?.primary_colour || primaryColour || "#4F46E5"),
        photoCount: imgs.length,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [step, workspaceId, primaryColour]);

  const persistBrandSettingsPatch = useCallback(
    async (patch: Record<string, unknown>) => {
      if (!workspaceId) return;
      const { data: row, error: fetchErr } = await supabase
        .from("brand_settings")
        .select("brand_name")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (fetchErr) throw new Error(fetchErr.message);

      const brandName =
        typeof patch.brand_name === "string" && patch.brand_name.trim()
          ? patch.brand_name
          : row?.brand_name?.trim() || "Brand";

      const { error } = await supabase.from("brand_settings").upsert(
        {
          workspace_id: workspaceId,
          brand_name: brandName,
          ...patch,
        },
        { onConflict: "workspace_id" },
      );
      if (error) throw new Error(error.message);
    },
    [workspaceId],
  );

  const appendRefFiles = useCallback((incoming: File[]) => {
    const imageFiles = incoming.filter((f) => f.type.startsWith("image/"));
    setRefItems((prev) => {
      const room = Math.max(0, 5 - prev.length);
      const slice = imageFiles.slice(0, room);
      if (slice.length === 0) return prev;
      return [...prev, ...slice.map((file) => ({ file, url: URL.createObjectURL(file) }))];
    });
  }, []);

  const removeRefAt = useCallback((index: number) => {
    setRefItems((prev) => {
      const next = [...prev];
      const [removed] = next.splice(index, 1);
      if (removed) URL.revokeObjectURL(removed.url);
      return next;
    });
    setRefSuggestions(null);
    setRefStorageUrls([]);
  }, []);

  const resetReferenceStep = useCallback(() => {
    setRefItems((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.url));
      return [];
    });
    setRefStorageUrls([]);
    setRefSuggestions(null);
    setRefDragOver(false);
    setRefAcceptPrimary(true);
    setRefAcceptSecondary(true);
    setRefAcceptVibe(true);
  }, []);

  const skipReferenceStep = () => {
    resetReferenceStep();
    setStep(4);
  };

  const analyzeReferenceImages = async () => {
    if (!workspaceId || refItems.length === 0) {
      toast({ title: "Add images", description: "Upload 1–5 images to analyze.", variant: "destructive" });
      return;
    }
    setRefAnalyzing(true);
    setRefSuggestions(null);
    setRefStorageUrls([]);
    try {
      const publicUrls: string[] = [];
      for (const item of refItems) {
        const ext = item.file.name.split(".").pop() || "jpg";
        const path = `${workspaceId}/onboarding/style-references/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("brand-assets").upload(path, item.file);
        if (upErr) throw new Error(upErr.message);
        const { data: pub } = supabase.storage.from("brand-assets").getPublicUrl(path);
        publicUrls.push(pub.publicUrl);
      }

      await Promise.all(
        publicUrls.map((imageUrl) =>
          supabase.functions.invoke("classify-image-tag", { body: { imageUrl } }),
        ),
      );

      const { data: extractData, error: extractErr } = await supabase.functions.invoke(
        "extract-onboarding-reference-style",
        { body: { workspaceId, imageUrls: publicUrls } },
      );
      if (extractErr) throw new Error(extractErr.message);
      if (extractData && typeof extractData === "object" && "error" in extractData && extractData.error) {
        throw new Error(String(extractData.error));
      }
      const style = extractData?.style as
        | { primary_hex: string; secondary_hex: string; brand_vibe: string }
        | undefined;
      if (!style?.primary_hex || !style?.secondary_hex || !style?.brand_vibe) {
        throw new Error("Could not read style from server");
      }
      const vibe = style.brand_vibe as (typeof FAMILIES)[number]["id"];
      if (!FAMILIES.some((f) => f.id === vibe)) {
        throw new Error("Invalid vibe from analysis");
      }
      setRefStorageUrls(publicUrls);
      setRefSuggestions({
        primary_hex: style.primary_hex,
        secondary_hex: style.secondary_hex,
        brand_vibe: vibe,
      });
      setRefAcceptPrimary(true);
      setRefAcceptSecondary(true);
      setRefAcceptVibe(true);
      toast({ title: "Analysis complete", description: "Review suggestions below." });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Analysis failed";
      toast({ title: "Could not analyze images", description: message, variant: "destructive" });
    } finally {
      setRefAnalyzing(false);
    }
  };

  const continueReferenceStep = async () => {
    if (!workspaceId) return;
    if (refItems.length > 0 && !refSuggestions) {
      toast({
        title: "Analyze first",
        description: "Tap Analyze images, or skip this step.",
        variant: "destructive",
      });
      return;
    }
    if (refSuggestions) {
      if (refAcceptPrimary) setPrimaryColour(refSuggestions.primary_hex);
      if (refAcceptSecondary) setSecondaryColour(refSuggestions.secondary_hex);
      if (refAcceptVibe) setSelectedFamily(refSuggestions.brand_vibe);
    }
    if (refStorageUrls.length > 0) {
      const { error: mergeErr } = await mergeStyleReferencesIntoBrandAssets(supabase, workspaceId!, refStorageUrls);
      if (mergeErr) {
        toast({ title: "Could not save references", description: mergeErr.message, variant: "destructive" });
        return;
      }
    }
    resetReferenceStep();
    setStep(4);
  };

  const handleScrape = async () => {
    if (!workspaceId) return;
    const url = scrapeUrl.trim();
    if (!url) {
      toast({ title: "Enter a URL", description: "Add your website address.", variant: "destructive" });
      return;
    }
    setScrapeLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-brand-dna", {
        body: {
          workspace_id: workspaceId,
          website_url: url,
          brand_description: null,
        },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(String(data.error));

      setPreviewBusinessName(
        String(data?.business_name || data?.brand_name || "").trim() || "",
      );
      setPreviewInstagram(normalizeIg(String(data?.instagram_handle || "")));
      setPreviewPrimary(String(data?.primary_colour || "#4F46E5"));
      setPreviewSecondary(String(data?.secondary_colour || "#7C3AED"));
      setPreviewTone(String(data?.tone_of_voice || data?.tone || ""));
      setPreviewAudience(String(data?.audience || ""));
      setPreviewVibe(String(data?.brand_vibe || ""));

      toast({ title: "Website analyzed", description: "Review and edit the details below." });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Scrape failed";
      toast({ title: "Could not scrape site", description: message, variant: "destructive" });
    } finally {
      setScrapeLoading(false);
    }
  };

  const confirmScrapePreview = async () => {
    if (!workspaceId) return;
    try {
      await persistBrandSettingsPatch({
        business_name: previewBusinessName.trim() || null,
        brand_name: previewBusinessName.trim() || undefined,
        instagram_handle: previewInstagram.trim() || null,
        primary_colour: previewPrimary,
        secondary_colour: previewSecondary || null,
        tone_of_voice: previewTone.trim() || null,
        audience: previewAudience.trim() || null,
        brand_vibe: previewVibe.trim() || null,
      });
      setPrimaryColour(previewPrimary);
      setSecondaryColour(previewSecondary || "#7C3AED");
      setStep(3);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Save failed";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  const saveManualStep = async () => {
    if (!workspaceId) return;
    const name = manualBusiness.trim();
    if (!name) {
      toast({ title: "Business name required", variant: "destructive" });
      return;
    }
    try {
      const label = TONE_OPTIONS.find((t) => t.value === manualTone)?.label ?? manualTone;
      await persistBrandSettingsPatch({
        business_name: name,
        brand_name: name,
        instagram_handle: manualIg.trim() ? normalizeIg(manualIg) : null,
        location: manualLocation.trim() || null,
        tone_of_voice: label,
        audience: manualAudience.trim() || null,
      });
      setPrimaryColour((p) => p);
      setStep(3);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Save failed";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  const saveFamily = async () => {
    if (!selectedFamily) {
      toast({ title: "Choose a style", description: "Pick the card that fits your brand.", variant: "destructive" });
      return;
    }
    try {
      await persistBrandSettingsPatch({ layout_family: selectedFamily });
      setStep(5);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Save failed";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  const saveColours = async () => {
    if (!primaryColour.trim()) {
      toast({ title: "Primary colour required", variant: "destructive" });
      return;
    }
    try {
      await persistBrandSettingsPatch({
        primary_colour: primaryColour,
        secondary_colour: secondaryColour.trim() ? secondaryColour : null,
      });
      setStep(6);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Save failed";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  const uploadPhotosAndContinue = async () => {
    if (!workspaceId || !user) return;
    setUploadingPhotos(true);
    setPhotosSkipped(false);
    try {
      let urls: string[] = [];
      let tags: string[] = [];
      let tagsV2: string[][] = [];

      if (photoFiles.length > 0) {
        for (const file of photoFiles) {
          const ext = file.name.split(".").pop() || "jpg";
          const path = `${workspaceId}/onboarding/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
          const { error: upErr } = await supabase.storage.from("brand-assets").upload(path, file);
          if (upErr) throw new Error(upErr.message);
          const { data: pub } = supabase.storage.from("brand-assets").getPublicUrl(path);
          const publicUrl = pub.publicUrl;
          urls.push(publicUrl);

          let visionTags: string[] = ["lifestyle"];
          try {
            const { data: classifyData } = await supabase.functions.invoke("classify-image-tag", {
              body: { imageUrl: publicUrl },
            });
            if (classifyData?.tags && Array.isArray(classifyData.tags)) {
              visionTags = classifyData.tags as string[];
            }
          } catch {
            // keep default
          }
          tags.push(typeof visionTags[0] === "string" ? visionTags[0] : "lifestyle");
          tagsV2.push(visionTags);
        }
      }

      const { data: existing } = await supabase
        .from("brand_assets")
        .select("images, image_tags, image_tags_v2")
        .eq("workspace_id", workspaceId)
        .maybeSingle();

      const prevImgs = Array.isArray(existing?.images) ? (existing!.images as string[]) : [];
      const prevTags = Array.isArray(existing?.image_tags) ? (existing!.image_tags as string[]) : [];
      const prevV2 = existing?.image_tags_v2;

      const mergedImages = [...prevImgs, ...urls];
      const mergedTags = [...prevTags, ...tags];
      let mergedV2: string[][] = [];
      if (Array.isArray(prevV2)) {
        for (const row of prevV2 as unknown[]) {
          if (Array.isArray(row)) {
            mergedV2.push(row.filter((x): x is string => typeof x === "string"));
          }
        }
      }
      mergedV2 = [...mergedV2, ...tagsV2];
      while (mergedTags.length < mergedImages.length) mergedTags.push("lifestyle");
      while (mergedV2.length < mergedImages.length) mergedV2.push(["lifestyle"]);

      const { error: assetErr } = await supabase.from("brand_assets").upsert(
        {
          workspace_id: workspaceId,
          images: mergedImages,
          image_tags: mergedTags.slice(0, mergedImages.length),
          image_tags_v2: mergedV2.slice(0, mergedImages.length),
        },
        { onConflict: "workspace_id" },
      );
      if (assetErr) throw new Error(assetErr.message);

      setSavedPhotoCount(mergedImages.length);
      setStep(7);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setUploadingPhotos(false);
    }
  };

  const skipPhotos = () => {
    setPhotosSkipped(true);
    setSavedPhotoCount(0);
    setStep(7);
  };

  const completeOnboarding = async () => {
    if (!workspaceId || !user) return;
    setFinishing(true);
    try {
      const { error } = await supabase
        .from("workspaces")
        .update({ onboarding_completed: true })
        .eq("id", workspaceId)
        .eq("owner_id", user.id);
      if (error) throw new Error(error.message);
      localStorage.removeItem(STEP_STORAGE(workspaceId));
      if (workspaceId) localStorage.removeItem(FLOW_STORAGE(workspaceId));
      localStorage.removeItem(STEP_MIGRATION_FLAG(workspaceId));
      await refreshWorkspaces();
      navigate(`/workspaces/${workspaceId}/home`, { replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not finish setup";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setFinishing(false);
    }
  };

  if (!workspaceId || !user) {
    return <BrandedLoadingScreen variant="fullPage" message="Loading…" />;
  }

  if (!ws) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4">
        <ToggledWordmark size="lg" />
        <p className="text-center text-sm text-muted-foreground">
          This workspace was not found or you don&apos;t have access.
        </p>
        <Button variant="outline" onClick={() => navigate("/app", { replace: true })}>
          Go back
        </Button>
      </div>
    );
  }

  const familyLabelResolved =
    FAMILIES.find((f) => f.id === (step7Meta?.familyId || selectedFamily || ""))?.label ?? "—";

  const businessDisplay =
    step7Meta?.businessName || previewBusinessName || manualBusiness || ws.name;
  const igDisplay = step7Meta?.ig || normalizeIg(previewInstagram || manualIg);
  const primaryDisplay = step7Meta?.primary || primaryColour;
  const photoLine = photosSkipped
    ? "Using placeholder photos"
    : `${step7Meta?.photoCount ?? savedPhotoCount} uploaded`;

  return (
    <div className="min-h-screen bg-[#DDDCDD] text-[#575464]">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col px-4 py-6 sm:max-w-2xl sm:py-10">
        <div className="mb-6 flex items-center justify-center gap-1.5 sm:mb-8">
          {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((n) => (
            <div
              key={n}
              className={cn(
                "h-1.5 flex-1 max-w-[48px] rounded-full transition-colors",
                step >= n ? "bg-primary" : "bg-[#cac8ce]",
              )}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="flex flex-1 flex-col justify-center space-y-6 text-center sm:space-y-8">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Let&apos;s set up your brand.</h1>
              <p className="mt-3 text-sm text-muted-foreground sm:text-base">
                It takes less than 2 minutes and helps toggled. create content that actually looks like you.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:mx-auto sm:w-full sm:max-w-md">
              <Button
                size="lg"
                className="w-full"
                onClick={() => {
                  if (workspaceId) localStorage.setItem(FLOW_STORAGE(workspaceId), "website");
                  setFlow("website");
                  setStep(2);
                }}
              >
                I have a website
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full"
                onClick={() => {
                  if (workspaceId) localStorage.setItem(FLOW_STORAGE(workspaceId), "manual");
                  setFlow("manual");
                  setStep(2);
                }}
              >
                Set up manually
              </Button>
            </div>
          </div>
        )}

        {step === 2 && flow === "website" && (
          <div className="space-y-5 pb-8">
            <div>
              <h2 className="text-xl font-semibold sm:text-2xl">Your website</h2>
              <p className="mt-1 text-sm text-muted-foreground">We&apos;ll pull colours, tone, and more from your site.</p>
            </div>
            <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-950 dark:text-amber-100">
              Running the website scrape replaces any existing brand assets for this workspace (photos, tags, and related brand-voice data from a previous scrape).
            </p>
            <div className="space-y-2">
              <Label htmlFor="site-url">Website URL</Label>
              <Input
                id="site-url"
                type="url"
                placeholder="https://yoursalon.com"
                value={scrapeUrl}
                onChange={(e) => setScrapeUrl(e.target.value)}
                className="text-base"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button className="w-full sm:w-auto" onClick={handleScrape} disabled={scrapeLoading}>
                {scrapeLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {scrapeLoading ? "Scraping…" : "Analyze website"}
              </Button>
              <Button variant="ghost" type="button" onClick={() => setStep(1)}>
                Back
              </Button>
            </div>

            {(previewBusinessName || previewTone || previewAudience) && (
              <div className="space-y-4 border-t pt-5">
                <p className="text-sm font-medium">Preview — edit anything before continuing</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Business name</Label>
                    <Input value={previewBusinessName} onChange={(e) => setPreviewBusinessName(e.target.value)} className="text-base" />
                  </div>
                  <div className="space-y-1">
                    <Label>Instagram</Label>
                    <Input
                      value={previewInstagram}
                      onChange={(e) => setPreviewInstagram(e.target.value)}
                      placeholder="@yourbrand"
                      className="text-base"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Brand vibe suggestion</Label>
                    <Input value={previewVibe} onChange={(e) => setPreviewVibe(e.target.value)} className="text-base" />
                  </div>
                  <div className="space-y-1">
                    <Label className="flex items-center gap-2">Primary colour</Label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        className="h-10 w-14 cursor-pointer rounded border border-[#cac8ce] bg-[#f5f5f5]"
                        value={previewPrimary}
                        onChange={(e) => setPreviewPrimary(e.target.value)}
                        aria-label="Primary colour"
                      />
                      <Input value={previewPrimary} onChange={(e) => setPreviewPrimary(e.target.value)} className="font-mono text-sm" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label>Secondary colour</Label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        className="h-10 w-14 cursor-pointer rounded border border-[#cac8ce] bg-[#f5f5f5]"
                        value={previewSecondary}
                        onChange={(e) => setPreviewSecondary(e.target.value)}
                        aria-label="Secondary colour"
                      />
                      <Input value={previewSecondary} onChange={(e) => setPreviewSecondary(e.target.value)} className="font-mono text-sm" />
                    </div>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Tone of voice</Label>
                    <Textarea value={previewTone} onChange={(e) => setPreviewTone(e.target.value)} rows={2} className="text-base" />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Audience</Label>
                    <Textarea value={previewAudience} onChange={(e) => setPreviewAudience(e.target.value)} rows={2} className="text-base" />
                  </div>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button className="flex-1" onClick={confirmScrapePreview}>
                    Looks good, continue
                  </Button>
                  <Button variant="ghost" className="text-muted-foreground sm:flex-none" onClick={() => setStep(1)}>
                    Back
                  </Button>
                </div>
                <p className="text-center text-xs text-muted-foreground">Edit everything above, then continue when you&apos;re happy.</p>
              </div>
            )}
          </div>
        )}

        {step === 2 && flow === "manual" && (
          <div className="space-y-5 pb-8">
            <h2 className="text-xl font-semibold sm:text-2xl">Tell us about your business</h2>
            <div className="space-y-2">
              <Label>Business name *</Label>
              <Input value={manualBusiness} onChange={(e) => setManualBusiness(e.target.value)} className="text-base" />
            </div>
            <div className="space-y-2">
              <Label>Instagram handle (optional)</Label>
              <Input
                value={manualIg}
                onChange={(e) => setManualIg(e.target.value)}
                placeholder="@yourbrand"
                className="text-base"
              />
            </div>
            <div className="space-y-2">
              <Label>Location / city (optional)</Label>
              <Input value={manualLocation} onChange={(e) => setManualLocation(e.target.value)} className="text-base" />
            </div>
            <div className="space-y-2">
              <Label>Tone of voice</Label>
              <Select value={manualTone} onValueChange={setManualTone}>
                <SelectTrigger className="text-base">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TONE_OPTIONS.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Target audience</Label>
              <Textarea
                value={manualAudience}
                onChange={(e) => setManualAudience(e.target.value)}
                placeholder="e.g. women 25-40 who want beautiful low-maintenance nails"
                rows={3}
                className="text-base"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button className="flex-1" onClick={saveManualStep}>
                Continue
              </Button>
              <Button variant="ghost" onClick={() => setStep(1)}>
                Back
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5 pb-8">
            <div>
              <h2 className="text-xl font-semibold sm:text-2xl">Need some inspiration?</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Upload 3–5 images you love the look of and we&apos;ll build your colour palette from them. Great if you
                don&apos;t have branding yet.
              </p>
            </div>
            <div
              className={cn(
                "rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors sm:py-10",
                refDragOver ? "border-primary bg-primary/5" : "border-[#cac8ce] bg-[#cccace]/40",
              )}
              onDragOver={(e) => {
                e.preventDefault();
                setRefDragOver(true);
              }}
              onDragLeave={() => setRefDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setRefDragOver(false);
                appendRefFiles(Array.from(e.dataTransfer.files || []));
              }}
            >
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                id="onboarding-ref-input"
                onChange={(e) => {
                  appendRefFiles(Array.from(e.target.files || []));
                  e.target.value = "";
                }}
              />
              <label htmlFor="onboarding-ref-input" className="cursor-pointer">
                <span className="text-sm font-medium">Tap to upload or drag images here</span>
                <span className="mt-1 block text-xs text-muted-foreground">Up to 5 images</span>
              </label>
            </div>
            {refItems.length > 0 && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {refItems.map((item, i) => (
                  <div key={item.url} className="relative aspect-square">
                    <img src={item.url} alt="" className="h-full w-full rounded-md object-cover" />
                    <button
                      type="button"
                      className="absolute right-1 top-1 rounded-full bg-[#f5f5f5]/90 px-2 py-0.5 text-xs shadow"
                      onClick={() => removeRefAt(i)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
            <Button
              className="w-full"
              onClick={analyzeReferenceImages}
              disabled={refAnalyzing || refItems.length === 0}
            >
              {refAnalyzing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {refAnalyzing ? "Analyzing…" : "Analyze images"}
            </Button>
            {refSuggestions && (
              <div className="space-y-4 rounded-lg border border-[#cac8ce] bg-[#d4d3d6] p-4">
                <p className="text-sm font-medium">Here&apos;s what we found in your images</p>
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-10 w-10 shrink-0 rounded-md border"
                        style={{ backgroundColor: refSuggestions.primary_hex }}
                      />
                      <span className="font-mono text-sm">{refSuggestions.primary_hex}</span>
                      <span className="text-xs text-muted-foreground">Primary</span>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={refAcceptPrimary ? "default" : "outline"}
                        onClick={() => setRefAcceptPrimary(true)}
                      >
                        Accept
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setRefAcceptPrimary(false)}>
                        Dismiss
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-10 w-10 shrink-0 rounded-md border"
                        style={{ backgroundColor: refSuggestions.secondary_hex }}
                      />
                      <span className="font-mono text-sm">{refSuggestions.secondary_hex}</span>
                      <span className="text-xs text-muted-foreground">Secondary</span>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={refAcceptSecondary ? "default" : "outline"}
                        onClick={() => setRefAcceptSecondary(true)}
                      >
                        Accept
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setRefAcceptSecondary(false)}>
                        Dismiss
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Vibe</p>
                      <p className="font-medium">
                        {FAMILIES.find((f) => f.id === refSuggestions.brand_vibe)?.label ?? refSuggestions.brand_vibe}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={refAcceptVibe ? "default" : "outline"}
                        onClick={() => setRefAcceptVibe(true)}
                      >
                        Accept
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setRefAcceptVibe(false)}>
                        Dismiss
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <Button className="w-full" onClick={continueReferenceStep} disabled={refAnalyzing}>
              Continue
            </Button>
            <button
              type="button"
              className="w-full text-center text-xs text-muted-foreground underline"
              onClick={skipReferenceStep}
            >
              Skip this step
            </button>
            <Button variant="ghost" className="w-full" onClick={() => setStep(2)}>
              Back
            </Button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5 pb-8">
            <div>
              <h2 className="text-xl font-semibold sm:text-2xl">Choose your brand family</h2>
              <p className="mt-1 text-sm text-muted-foreground">This defines how your content looks. You can change it later.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {FAMILIES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedFamily(f.id)}
                  className={cn(
                    "flex flex-col overflow-hidden rounded-xl border-2 bg-[#d4d3d6] text-left transition-shadow",
                    selectedFamily === f.id
                      ? "border-primary shadow-md ring-2 ring-primary/20"
                      : "border-[#cac8ce] hover:border-primary/40",
                  )}
                >
                  <ToggledTemplateDeck theme={themeForLayoutFamily(f.id)} className="pointer-events-none aspect-[4/5] w-full" />
                  <div className="space-y-1 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{f.label}</span>
                      {selectedFamily === f.id && <Check className="h-4 w-4 shrink-0 text-primary" />}
                    </div>
                    <p className="text-xs text-muted-foreground">{f.description}</p>
                  </div>
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="flex-1" onClick={saveFamily}>
                Continue
              </Button>
              <Button variant="ghost" onClick={() => setStep(3)}>
                Back
              </Button>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5 pb-8">
            <h2 className="text-xl font-semibold sm:text-2xl">Set your brand colours</h2>
            <div className="space-y-2">
              <Label>Primary colour — used for buttons and accents *</Label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="color"
                  className="h-12 w-16 cursor-pointer rounded border"
                  value={primaryColour}
                  onChange={(e) => setPrimaryColour(e.target.value)}
                  aria-label="Primary colour"
                />
                <Input
                  className="max-w-[200px] font-mono text-sm"
                  value={primaryColour}
                  onChange={(e) => setPrimaryColour(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Secondary colour — used for backgrounds and strips (optional)</Label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="color"
                  className="h-12 w-16 cursor-pointer rounded border"
                  value={secondaryColour}
                  onChange={(e) => setSecondaryColour(e.target.value)}
                  aria-label="Secondary colour"
                />
                <Input
                  className="max-w-[200px] font-mono text-sm"
                  value={secondaryColour}
                  onChange={(e) => setSecondaryColour(e.target.value)}
                />
              </div>
            </div>
            <div className="rounded-lg border border-[#cac8ce] bg-[#cccace]/40 p-4">
              <p className="mb-2 text-xs text-muted-foreground">Preview</p>
              <button
                type="button"
                className="rounded-full px-6 py-2.5 text-sm font-semibold text-white shadow-sm"
                style={{ backgroundColor: primaryColour }}
              >
                Book now
              </button>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="flex-1" onClick={saveColours}>
                Continue
              </Button>
              <Button variant="ghost" onClick={() => setStep(4)}>
                Back
              </Button>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5 pb-8">
            <div>
              <h2 className="text-xl font-semibold sm:text-2xl">Add photos of your work</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                These will appear in your recipes. The more you add the better your content looks.
              </p>
            </div>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#cac8ce] bg-[#cccace]/30 px-4 py-10 transition-colors hover:bg-[#cccace]/50">
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  setPhotoFiles((prev) => [...prev, ...files]);
                  const urls = files.map((f) => URL.createObjectURL(f));
                  setPhotoPreviews((prev) => [...prev, ...urls]);
                  e.target.value = "";
                }}
              />
              <span className="text-sm font-medium">Tap to upload images</span>
              <span className="mt-1 text-xs text-muted-foreground">Drag and drop on desktop</span>
            </label>
            {photoPreviews.length > 0 && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {photoPreviews.map((src, i) => (
                  <img key={src} src={src} alt="" className="aspect-square rounded-md object-cover" />
                ))}
              </div>
            )}
            <Button className="w-full" onClick={uploadPhotosAndContinue} disabled={uploadingPhotos}>
              {uploadingPhotos && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {uploadingPhotos ? "Uploading…" : "Continue"}
            </Button>
            <button
              type="button"
              className="w-full text-center text-xs text-muted-foreground underline"
              onClick={skipPhotos}
            >
              Skip for now
            </button>
            <Button variant="ghost" className="w-full" onClick={() => setStep(5)}>
              Back
            </Button>
          </div>
        )}

        {step === 7 && (
          <div className="flex flex-1 flex-col space-y-6 pb-8">
            <div>
              <h2 className="text-xl font-semibold sm:text-2xl">Your brand is ready</h2>
              <p className="mt-1 text-sm text-muted-foreground">Time to create your first recipe.</p>
            </div>
            <ul className="space-y-3 rounded-lg border border-[#cac8ce] bg-[#d4d3d6] p-4 text-sm">
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">Brand</span>
                <span className="text-right font-medium">
                  {businessDisplay}
                  {igDisplay ? (
                    <span className="block text-xs font-normal text-muted-foreground">@{igDisplay}</span>
                  ) : null}
                </span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">Family</span>
                <span className="font-medium">{familyLabelResolved}</span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">Primary</span>
                <span className="flex items-center gap-2 font-medium">
                  <span className="h-5 w-5 rounded border border-[#cac8ce]" style={{ backgroundColor: primaryDisplay }} />
                  {primaryDisplay}
                </span>
              </li>
              <li className="flex justify-between gap-2">
                <span className="text-muted-foreground">Photos</span>
                <span className="text-right font-medium">{photoLine}</span>
              </li>
            </ul>
            <Button size="lg" className="w-full" onClick={completeOnboarding} disabled={finishing}>
              {finishing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Generate my first recipe
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              We&apos;ll take you to recipes — tap Generate there when you&apos;re ready.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
