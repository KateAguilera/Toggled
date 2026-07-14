import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { getEdgeFunctionInvokeError } from "@/actions/edgeFunctions";
import { deferBrandImageTagging } from "@/lib/deferBrandImageTagging";
import { sanitizeUserFacingMessage } from "@/lib/sanitizeUserFacingMessage";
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
import { Loader2, ChevronLeft } from "lucide-react";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { ToggledWordmark } from "@/components/ToggledWordmark";
import { cn } from "@/lib/utils";
import { layoutFamilyToThemeId } from "@/themes";
import { renderToggledCreativeClientHtml } from "@/lib/renderToggledCreativeClient";
import { TOGGLED_DEMO_LAYOUTS } from "@/lib/toggledTemplateDemoContent";
import {
  brandCardToBrandOverrides,
  type BrandCard,
} from "@/lib/brandCard";
import type { Json } from "@/integrations/supabase/types";
import { normalizeUploadedWorkPhotoTagsForHeroPool } from "../../supabase/functions/_shared/brand-asset-rules.ts";
import { listUsableWorkPhotos } from "@/lib/brandAssetPhotos";
import {
  BRAND_CARD_PRESETS,
  createBrandCardFromPreset,
  getBrandCardPreset,
  normalizePresetWordmarkHandle,
  type BrandCardPresetId,
} from "@/lib/brandCardPresets";
import { saveCanonicalBrandCard } from "@/lib/saveBrandCard";
import { buildWebsiteBrandCard } from "@/lib/websiteBrandCard";
import {
  createManualBrandCard,
  MANUAL_FONT_OPTIONS,
  type ManualBrandFontId,
} from "@/lib/manualBrandCard";
import type { BrandOverrides } from "@/types/brandTheme";
import type { ToggledLayoutId, ToggledThemeId } from "@/lib/toggledLayoutRegistry";
import {
  deriveFlatMemory,
  parseBookingPreferences,
  parseServiceMenu,
  sanitizeServiceMenu,
  type BookingPreferences,
  type ServiceMenuItem,
} from "@/types/campaignMemory";

const TOTAL_STEPS = 4;
const STEP_STORAGE = (workspaceId: string) => `onboarding_step_${workspaceId}`;
const STEP_MIGRATION_FLAG = (workspaceId: string) => `onboarding_step_migrated_5_${workspaceId}`;

const TONE_OPTIONS = [
  { value: "friendly", label: "Friendly" },
  { value: "professional", label: "Professional" },
  { value: "playful", label: "Playful" },
  { value: "luxury", label: "Luxury" },
  { value: "bold", label: "Bold" },
] as const;

const DEFAULT_PRESET_ID: BrandCardPresetId = "minimal-luxe";
type OnboardingBrandSource = "preset" | "website" | "manual";

const BUSINESS_MEMORY_PATCH_KEYS = new Set([
  "booking_link",
  "key_services",
  "most_profitable_service",
  "quiet_periods",
  "booking_lead_time",
  "service_menu",
  "booking_preferences",
  "memory_updated_at",
]);

const COLOR_DIRECTIONS = [
  {
    id: "soft-blush",
    label: "Soft blush",
    helper: "Warm, feminine, natural sets",
    primary: "#B98578",
    secondary: "#F4DED7",
  },
  {
    id: "clean-nude",
    label: "Clean nude",
    helper: "Minimal, premium, BIAB-friendly",
    primary: "#8B7467",
    secondary: "#E8DDD4",
  },
  {
    id: "cool-chrome",
    label: "Cool chrome",
    helper: "Fresh, bright, modern salon feel",
    primary: "#6E7F91",
    secondary: "#DCE7EC",
  },
  {
    id: "bold-berry",
    label: "Bold berry",
    helper: "Confident, glossy, statement nails",
    primary: "#8F335D",
    secondary: "#F0D5E0",
  },
] as const;

const PRESET_LAYOUT_LABELS: Record<string, string> = {
  "editorial-minimal": "Studio Minimal",
  "cool-girl": "Downtown Muse",
  "bold-promo": "Night Luxe",
  "editorial-luxury": "Editorial Luxury",
};

// ─── Brand Reveal helpers ─────────────────────────────────────────────────────

const PREVIEW_SCALE = 0.175;
const PREVIEW_W = Math.round(1080 * PREVIEW_SCALE); // ~189px
const PREVIEW_H = Math.round(1350 * PREVIEW_SCALE); // ~236px

type PreviewLayout = { layoutId: ToggledLayoutId; label: string };

const BRAND_REVEAL_LAYOUTS: PreviewLayout[] = [
  { layoutId: "photo", label: "Work photo" },
  { layoutId: "slots", label: "Appointments" },
  { layoutId: "treatment", label: "Treatment" },
];

/** Map layout to its ToggledFieldsV1 demo content. */
const brandRevealFields = (
  layoutId: ToggledLayoutId,
  options?: { sampleImageUrl?: string; businessName?: string; instagramHandle?: string; logoUrl?: string | null },
): Record<string, unknown> => {
  const sampleImage = options?.sampleImageUrl || TOGGLED_DEMO_LAYOUTS[0]?.image || "";
  const explicitBusinessName = options?.businessName?.trim() || "";
  const handleWordmark = normalizePresetWordmarkHandle(options?.instagramHandle);
  const businessName = explicitBusinessName || handleWordmark;
  const instagramHandle = explicitBusinessName ? "" : handleWordmark;
  const logoUrl = options?.logoUrl?.trim() || null;
  const showTextWordmark = Boolean(businessName || instagramHandle);
  if (layoutId === "photo") {
    return {
      eyebrow: "Recent work",
      title: "BIAB refresh",
      subtitle: "Soft nude finish with a clean chrome detail.",
      cta: "Book similar",
      image: sampleImage,
      showHeader: true,
      showDescription: true,
      showCta: true,
      showLogo: Boolean(logoUrl),
      showInstagramHandle: showTextWordmark,
      logoUrl,
      instagramHandle,
      businessName,
    };
  }
  if (layoutId === "slots") {
    return {
      eyebrow: "Open appointments",
      title: "Slots this week",
      subtitle: "Tuesday 2pm, Thursday 10am, Friday 4pm",
      cta: "Book a slot",
      image: sampleImage,
      showHeader: true,
      showDescription: true,
      showCta: true,
      showLogo: Boolean(logoUrl),
      showInstagramHandle: showTextWordmark,
      logoUrl,
      instagramHandle,
      businessName,
    };
  }
  return {
    eyebrow: "Treatment spotlight",
    title: "Gel toes",
    subtitle: "Holiday-ready, glossy finish, low maintenance",
    cta: "Book the service",
    image: sampleImage,
    showHeader: true,
    showDescription: true,
    showCta: true,
    showLogo: Boolean(logoUrl),
    showInstagramHandle: showTextWordmark,
    logoUrl,
    instagramHandle,
    businessName,
  };
};

// ─── End Brand Reveal helpers ─────────────────────────────────────────────────

/** Map legacy 7-step wizard progress to the streamlined 4-step preset flow. */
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
      const OLD_TO_NEW: Record<number, number> = {
        1: 1,
        2: 2,
        3: 2,
        4: 3,
        5: 3,
        6: 4,
        7: 4,
      };
      if (OLD_TO_NEW[n] != null) {
        n = OLD_TO_NEW[n];
        localStorage.setItem(STEP_STORAGE(workspaceId), String(n));
      }
      localStorage.removeItem(`onboarding_flow_${workspaceId}`);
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

function humanizeBrandToken(value: string | null | undefined): string {
  const cleaned = String(value || "").trim();
  if (!cleaned) return "Not set";
  return cleaned
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function colorPickerValue(value: string, fallback: string): string {
  return HEX_COLOR.test(value) ? value : fallback;
}

function isSchemaCacheColumnError(error: { code?: string; message?: string } | null): boolean {
  const message = error?.message?.toLowerCase() ?? "";
  return error?.code === "42703" || message.includes("schema cache") || message.includes("column");
}

function stripBusinessMemoryPatch(patch: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(patch).filter(([key]) => !BUSINESS_MEMORY_PATCH_KEYS.has(key)),
  );
}

function serviceMenuToText(services: ServiceMenuItem[]): string {
  return sanitizeServiceMenu(services)
    .map((service) => [service.name, service.price_from].filter(Boolean).join(" - "))
    .join("\n");
}

function parseServicesAndPrices(value: string): ServiceMenuItem[] {
  return value
    .split(/\n+/)
    .map((line): ServiceMenuItem | null => {
      const trimmed = line.trim();
      if (!trimmed) return null;
      const parts = trimmed.split(/\s+-\s+|:\s+/).map((part) => part.trim()).filter(Boolean);
      const name = parts[0] ?? trimmed;
      const price = parts.length > 1 ? parts.slice(1).join(" - ") : "";
      return {
        name,
        price_from: price || undefined,
        priority: false,
        seasonal_tags: [],
      };
    })
    .filter((service): service is ServiceMenuItem => Boolean(service?.name));
}

function buildBookingPreferences(params: {
  bookingLink: string;
  availability: string;
  existing?: BookingPreferences;
}): BookingPreferences {
  const bookingLink = params.bookingLink.trim();
  const availability = params.availability.trim();
  return {
    booking_link: bookingLink,
    default_cta: params.existing?.default_cta?.trim() || (bookingLink ? "Book via the link" : ""),
    lead_time: params.existing?.lead_time?.trim() || "",
    quiet_periods: availability,
    preferred_booking_method: params.existing?.preferred_booking_method?.trim() || (bookingLink ? "booking link" : ""),
  };
}

export default function Onboarding() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { workspaces, currentWorkspace, selectWorkspace, refreshWorkspaces } = useWorkspace();
  const { toast } = useToast();

  const [step, setStep] = useState(1);
  const [hydrated, setHydrated] = useState(false);

  const [scrapeUrl, setScrapeUrl] = useState("");
  const [scrapeLoading, setScrapeLoading] = useState(false);
  const [scrapedBrandVibe, setScrapedBrandVibe] = useState("");

  const [manualBusiness, setManualBusiness] = useState("");
  const [manualIg, setManualIg] = useState("");
  const [manualLocation, setManualLocation] = useState("");
  const [manualTone, setManualTone] = useState<string>(TONE_OPTIONS[0].value);
  const [manualAudience, setManualAudience] = useState("");
  const [bookingLink, setBookingLink] = useState("");
  const [servicesPricesText, setServicesPricesText] = useState("");
  const [availabilityText, setAvailabilityText] = useState("");
  const [existingBookingPreferences, setExistingBookingPreferences] = useState<BookingPreferences>({});
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState("");
  const [savedLogoUrl, setSavedLogoUrl] = useState<string | null>(null);

  const [selectedPresetId, setSelectedPresetId] = useState<BrandCardPresetId>(DEFAULT_PRESET_ID);
  const [selectedBrandSource, setSelectedBrandSource] = useState<OnboardingBrandSource>("preset");
  const [manualBackgroundColor, setManualBackgroundColor] = useState("#F7F1EA");
  const [manualAccentColor, setManualAccentColor] = useState("#2A2320");
  const [manualHeadingFontId, setManualHeadingFontId] = useState<ManualBrandFontId>("font_dm_sans");
  const [primaryColour, setPrimaryColour] = useState("#4F46E5");
  const [secondaryColour, setSecondaryColour] = useState("#7C3AED");
  const [websiteExtractionData, setWebsiteExtractionData] = useState<Record<string, unknown> | null>(null);

  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const [voiceSample, setVoiceSample] = useState("");

  type RefItem = { file: File; url: string };
  const [refItems, setRefItems] = useState<RefItem[]>([]);
  const [refDragOver, setRefDragOver] = useState(false);
  const [refAnalyzing, setRefAnalyzing] = useState(false);
  const [refStorageUrls, setRefStorageUrls] = useState<string[]>([]);
  const [refSuggestions, setRefSuggestions] = useState<{
    primary_hex: string;
    secondary_hex: string;
    brand_vibe: string;
  } | null>(null);
  const [refAcceptPrimary, setRefAcceptPrimary] = useState(true);
  const [refAcceptSecondary, setRefAcceptSecondary] = useState(true);
  const [refAcceptVibe, setRefAcceptVibe] = useState(true);

  const [suggestedFromReference, setSuggestedFromReference] = useState({
    family: false,
    colours: false,
  });

  const [finishing, setFinishing] = useState(false);
  const [revealSampleIndex, setRevealSampleIndex] = useState(0);

  const [summaryMeta, setSummaryMeta] = useState<{
    businessName: string;
    ig: string;
    presetId: string;
    layoutFamily: string;
    primary: string;
    photoCount: number;
    sampleImageUrls: string[];
  } | null>(null);

  const ws = useMemo(
    () => (workspaceId ? workspaces.find((w) => w.id === workspaceId) : undefined),
    [workspaceId, workspaces],
  );

  const refItemsRef = useRef(refItems);
  refItemsRef.current = refItems;

  /** Avoid re-running localStorage hydration when `ws` only changes reference (selectWorkspace updates context). */
  const stepHydratedForWorkspaceIdRef = useRef<string | null>(null);
  const settingsHydratedForWorkspaceIdRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      refItemsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, []);

  useEffect(() => {
    return () => {
      if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
    };
  }, [logoPreviewUrl]);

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
    setStep(storedStep);
    setHydrated(true);
  }, [workspaceId, user, ws, navigate]);

  useEffect(() => {
    if (!hydrated || !workspaceId) return;
    localStorage.setItem(STEP_STORAGE(workspaceId), String(step));
  }, [step, hydrated, workspaceId]);

  useEffect(() => {
    if (step !== 4 || !workspaceId) return;
    let cancelled = false;
    (async () => {
      const { data: s } = await supabase
        .from("brand_settings")
        .select("business_name, brand_name, instagram_handle, layout_family, primary_colour")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      const { data: a } = await supabase
        .from("brand_assets")
        .select("images, image_tags, image_tags_v2")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      if (cancelled) return;
      const imgs = Array.isArray(a?.images)
        ? (a!.images as unknown[]).filter((x): x is string => typeof x === "string")
        : [];
      const sampleImageUrls = listUsableWorkPhotos({
        images: a?.images,
        imageTags: a?.image_tags,
        imageTagsV2: a?.image_tags_v2,
      });
      setSummaryMeta({
        businessName: String(s?.business_name || s?.brand_name || "").trim(),
        ig: normalizeIg(String(s?.instagram_handle || "")),
        presetId: selectedPresetId,
        layoutFamily: String(s?.layout_family || getBrandCardPreset(selectedPresetId).card.preferredLayoutStyle || ""),
        primary: String(s?.primary_colour || primaryColour || "#4F46E5"),
        photoCount: imgs.length,
        sampleImageUrls,
      });
      setRevealSampleIndex(0);
    })();
    return () => {
      cancelled = true;
    };
  }, [step, workspaceId, primaryColour, selectedPresetId]);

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
      if (error && isSchemaCacheColumnError(error)) {
        const fallbackPatch = stripBusinessMemoryPatch(patch);
        if (Object.keys(fallbackPatch).length !== Object.keys(patch).length) {
          const { error: fallbackError } = await supabase.from("brand_settings").upsert(
            {
              workspace_id: workspaceId,
              brand_name: brandName,
              ...fallbackPatch,
            },
            { onConflict: "workspace_id" },
          );
          if (fallbackError) throw new Error(fallbackError.message);
          toast({
            title: "Business details saved later",
            description: "The latest Business Memory migration is needed before booking and service details can persist here.",
            variant: "destructive",
          });
          return;
        }
      }
      if (error) throw new Error(error.message);
    },
    [toast, workspaceId],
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

  const selectLogoFile = useCallback((file: File | null) => {
    if (!file || !file.type.startsWith("image/")) return;
    setLogoFile(file);
    setSavedLogoUrl(null);
    setLogoPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }, []);

  const clearLogoFile = useCallback(() => {
    setLogoFile(null);
    setSavedLogoUrl(null);
    setLogoPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return "";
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
    setStep(3);
  };

  const syncScrapeToForm = useCallback(
    (data: {
      business_name?: string;
      brand_name?: string;
      instagram_handle?: string;
      tone_of_voice?: string;
      tone?: string;
      audience?: string;
      primary_colour?: string;
      secondary_colour?: string;
      brand_vibe?: string;
      logo_url?: string;
    }) => {
      const name = String(data.business_name || data.brand_name || "").trim();
      if (name) setManualBusiness(name);
      const ig = normalizeIg(String(data.instagram_handle || ""));
      if (ig) setManualIg(ig);
      const tone = String(data.tone_of_voice || data.tone || "").trim();
      if (tone) {
        const match = TONE_OPTIONS.find(
          (t) => t.label.toLowerCase() === tone.toLowerCase() || t.value === tone.toLowerCase(),
        );
        if (match) setManualTone(match.value);
      }
      const audience = String(data.audience || "").trim();
      if (audience) setManualAudience(audience);
      const primary = String(data.primary_colour || "").trim();
      if (primary) setPrimaryColour(primary);
      const secondary = String(data.secondary_colour || "").trim();
      if (secondary) setSecondaryColour(secondary);
      const vibe = String(data.brand_vibe || "").trim();
      if (vibe) setScrapedBrandVibe(vibe);
      const logo = String(data.logo_url || "").trim();
      if (logo) {
        setSavedLogoUrl(logo);
        setLogoPreviewUrl((current) => {
          if (current) URL.revokeObjectURL(current);
          return "";
        });
      }
    },
    [],
  );

  useEffect(() => {
    if (!workspaceId || !hydrated) return;
    if (settingsHydratedForWorkspaceIdRef.current === workspaceId) return;
    settingsHydratedForWorkspaceIdRef.current = workspaceId;

    let cancelled = false;
    (async () => {
      const selectWithMemory =
        "business_name, brand_name, instagram_handle, location, tone_of_voice, audience, primary_colour, secondary_colour, brand_vibe, logo_url, booking_link, service_menu, booking_preferences, quiet_periods";
      const selectBasics =
        "business_name, brand_name, instagram_handle, location, tone_of_voice, audience, primary_colour, secondary_colour, brand_vibe, logo_url";

      let { data, error } = await supabase
        .from("brand_settings")
        .select(selectWithMemory)
        .eq("workspace_id", workspaceId)
        .maybeSingle();

      if (error && isSchemaCacheColumnError(error)) {
        const fallback = await supabase
          .from("brand_settings")
          .select(selectBasics)
          .eq("workspace_id", workspaceId)
          .maybeSingle();
        data = fallback.data as typeof data;
        error = fallback.error;
      }

      if (cancelled || error || !data) return;

      syncScrapeToForm({
        business_name: data.business_name ?? data.brand_name ?? "",
        instagram_handle: data.instagram_handle ?? "",
        tone_of_voice: data.tone_of_voice ?? "",
        audience: data.audience ?? "",
        primary_colour: data.primary_colour ?? "",
        secondary_colour: data.secondary_colour ?? "",
        brand_vibe: data.brand_vibe ?? "",
        logo_url: data.logo_url ?? "",
      });

      const booking = parseBookingPreferences(
        "booking_preferences" in data ? data.booking_preferences : null,
        {
          booking_link: "booking_link" in data ? data.booking_link || "" : "",
          quiet_periods: "quiet_periods" in data ? data.quiet_periods || "" : "",
        },
      );
      setExistingBookingPreferences(booking);
      setBookingLink(booking.booking_link || "");
      setAvailabilityText(booking.quiet_periods || "");
      setServicesPricesText(serviceMenuToText(parseServiceMenu("service_menu" in data ? data.service_menu : null)));
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrated, syncScrapeToForm, workspaceId]);

  const handleBack = () => {
    if (step === 1) {
      navigate("/app", { replace: true });
      return;
    }
    setStep((s) => s - 1);
  };

  const analyzeReferenceImages = async () => {
    toast({
      title: "Inspiration upload parked",
      description: "Reference-image extraction is retained for a future inspiration step. Choose a preset or manual setup today.",
    });
  };

  const continueReferenceStep = async () => {
    resetReferenceStep();
    setStep(2);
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
      if (error) throw new Error(getEdgeFunctionInvokeError(data, error));
      if (data?.error) throw new Error(String(data.error));

      const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
      const { error: wsError } = await supabase
        .from("workspaces")
        .update({ website_url: normalizedUrl })
        .eq("id", workspaceId);
      if (wsError) {
        console.error("Failed to save website URL:", wsError.message);
      }

      syncScrapeToForm(data);
      const websiteData = {
        ...(data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, unknown> : {}),
        website_url: normalizedUrl,
      };
      const websiteCard = buildWebsiteBrandCard({
        workspaceId,
        data: websiteData,
        brandName: String(data?.business_name || data?.brand_name || manualBusiness || ws?.name || "").trim(),
        logoUrl: String(data?.logo_url || savedLogoUrl || "").trim(),
        confirmedAt: null,
      });
      if (!websiteCard.ok) {
        setSelectedBrandSource("preset");
        setWebsiteExtractionData(null);
        toast({
          title: "Website was too incomplete",
          description: "We could not confidently find a logo, colour, and font from the site. Continue with your details and choose a vibe pack next.",
        });
        return;
      }
      setSelectedBrandSource("preset");
      setWebsiteExtractionData(null);
      toast({
        title: "Website details imported",
        description: "Review the details, then choose one of the four curated vibe packs.",
      });

      const scrapedImages = Array.isArray(data?.images) ? (data.images as string[]).filter(Boolean) : [];
      if (scrapedImages.length > 0) {
        deferBrandImageTagging(workspaceId, scrapedImages);
      }
    } catch (err: unknown) {
      const message = sanitizeUserFacingMessage(err instanceof Error ? err.message : "Scrape failed");
      toast({ title: "Could not scrape site", description: message, variant: "destructive" });
    } finally {
      setScrapeLoading(false);
    }
  };

  const uploadLogoIfNeeded = async (): Promise<string | null> => {
    if (!workspaceId || !logoFile) return savedLogoUrl;
    const ext = logoFile.name.split(".").pop() || "png";
    const path = `${workspaceId}/logo.${ext}`;
    const { error: uploadError } = await supabase.storage.from("brand-assets").upload(path, logoFile, { upsert: true });
    if (uploadError) throw new Error(uploadError.message);
    const { data: pub } = supabase.storage.from("brand-assets").getPublicUrl(path);
    const publicUrl = pub?.publicUrl ?? null;
    setSavedLogoUrl(publicUrl);
    setLogoFile(null);
    setLogoPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return "";
    });
    return publicUrl;
  };

  const saveBrandInfoStep = async () => {
    if (!workspaceId) return;
    const name = manualBusiness.trim();
    if (!name) {
      toast({ title: "Business name required", variant: "destructive" });
      return;
    }
    try {
      const label = TONE_OPTIONS.find((t) => t.value === manualTone)?.label ?? manualTone;
      const logoUrl = await uploadLogoIfNeeded();
      const serviceMenu = sanitizeServiceMenu(parseServicesAndPrices(servicesPricesText));
      const bookingPreferences = buildBookingPreferences({
        bookingLink,
        availability: availabilityText,
        existing: existingBookingPreferences,
      });
      const flatMemory = deriveFlatMemory({
        service_menu: serviceMenu,
        proof_points: [],
        booking_preferences: bookingPreferences,
        campaign_defaults: {},
      });
      await persistBrandSettingsPatch({
        business_name: name,
        brand_name: name,
        logo_url: logoUrl,
        instagram_handle: manualIg.trim() ? normalizeIg(manualIg) : null,
        location: manualLocation.trim() || null,
        tone_of_voice: label,
        audience: manualAudience.trim() || null,
        primary_colour: primaryColour,
        secondary_colour: secondaryColour.trim() ? secondaryColour : null,
        brand_vibe: scrapedBrandVibe.trim() || null,
        voice_sample: voiceSample.trim() || null,
        booking_link: flatMemory.booking_link,
        key_services: flatMemory.key_services,
        most_profitable_service: flatMemory.most_profitable_service,
        quiet_periods: flatMemory.quiet_periods,
        booking_lead_time: flatMemory.booking_lead_time,
        service_menu: serviceMenu as unknown as Json,
        booking_preferences: bookingPreferences as unknown as Json,
        memory_updated_at: new Date().toISOString(),
      });
      const { error: logoAssetError } = await supabase.from("brand_assets").upsert(
        {
          workspace_id: workspaceId,
          logo_url: logoUrl,
        },
        { onConflict: "workspace_id" },
      );
      if (logoAssetError) throw new Error(logoAssetError.message);
      setStep(2);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Save failed";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  const saveVisualStyle = async () => {
    if (selectedBrandSource === "manual") {
      const font = MANUAL_FONT_OPTIONS.find((option) => option.id === manualHeadingFontId) ?? MANUAL_FONT_OPTIONS[1]!;
      try {
        await persistBrandSettingsPatch({
          layout_family: "editorial-minimal",
          primary_colour: manualAccentColor,
          secondary_colour: manualBackgroundColor,
          font_family: font.label,
          brand_vibe: "Manual brand setup",
        });

        setWebsiteExtractionData(null);
        setPrimaryColour(manualAccentColor);
        setSecondaryColour(manualBackgroundColor);
        setStep(3);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Save failed";
        toast({ title: "Error", description: message, variant: "destructive" });
      }
      return;
    }

    const preset = getBrandCardPreset(selectedPresetId);
    if (!preset) {
      toast({ title: "Choose a style", description: "Pick the card that fits your brand.", variant: "destructive" });
      return;
    }
    try {
      await persistBrandSettingsPatch({
        layout_family: preset.card.preferredLayoutStyle,
        primary_colour: preset.card.palette.accent,
        secondary_colour: preset.card.palette.surface,
        brand_vibe: preset.name,
      });

      setWebsiteExtractionData(null);
      setSelectedBrandSource("preset");
      setPrimaryColour(preset.card.palette.accent);
      setSecondaryColour(preset.card.palette.surface);
      setStep(3);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Save failed";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  const uploadPhotosAndContinue = async () => {
    if (!workspaceId || !user) return;
    setUploadingPhotos(true);
    try {
      let urls: string[] = [];

      if (photoFiles.length > 0) {
        urls = await Promise.all(
          photoFiles.map(async (file) => {
            const ext = file.name.split(".").pop() || "jpg";
            const path = `${workspaceId}/onboarding/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
            const { error: upErr } = await supabase.storage.from("brand-assets").upload(path, file);
            if (upErr) throw new Error(upErr.message);
            const { data: pub } = supabase.storage.from("brand-assets").getPublicUrl(path);
            return pub.publicUrl;
          }),
        );
      }

      const classifiedRows = await Promise.all(
        urls.map(async (imageUrl) => {
          try {
            const { data } = await supabase.functions.invoke("classify-image-tag", {
              body: { imageUrl },
            });
            return normalizeUploadedWorkPhotoTagsForHeroPool(
              data?.tags && Array.isArray(data.tags) ? (data.tags as string[]) : ["context_only", "minimal"],
            );
          } catch {
            return normalizeUploadedWorkPhotoTagsForHeroPool(["nail_set", "recent_work"]);
          }
        }),
      );
      const tags = classifiedRows.map((row) => row[0] ?? "context_only");
      const tagsV2 = classifiedRows;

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

      const usableWorkPhotos = listUsableWorkPhotos({
        images: mergedImages,
        imageTags: mergedTags,
        imageTagsV2: mergedV2,
      });
      if (usableWorkPhotos.length === 0) {
        throw new Error("Add one nail photo to confirm your BrandCard.");
      }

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

      if (urls.length > 0) {
        deferBrandImageTagging(workspaceId, urls);
      }

      setStep(4);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setUploadingPhotos(false);
    }
  };

  const buildOnboardingBrandIdentity = useCallback((confirmedAt: string | null): {
    card: BrandCard;
    source: "style_preset" | "website" | "manual";
  } => {
    if (selectedBrandSource === "website" && websiteExtractionData) {
      const websiteCard = buildWebsiteBrandCard({
        workspaceId,
        data: websiteExtractionData,
        brandName: summaryMeta?.businessName || manualBusiness || ws?.name || "",
        logoUrl: savedLogoUrl,
        confirmedAt,
      });
      if (websiteCard.ok) {
        return { card: websiteCard.card, source: "website" };
      }
    }

    if (selectedBrandSource === "manual") {
      return {
        card: createManualBrandCard({
          workspaceId,
          brandName: summaryMeta?.businessName || manualBusiness || ws?.name || "",
          instagramHandle: summaryMeta?.ig || manualIg,
          logoUrl: savedLogoUrl,
          backgroundColor: manualBackgroundColor,
          accentColor: manualAccentColor,
          headingFontId: manualHeadingFontId,
          confirmedAt,
        }),
        source: "manual",
      };
    }

    const preset = getBrandCardPreset(selectedPresetId);
    return {
      card: createBrandCardFromPreset(preset, {
        workspaceId,
        brandName: summaryMeta?.businessName || manualBusiness || ws?.name || "",
        instagramHandle: summaryMeta?.ig || manualIg,
        logoUrl: savedLogoUrl,
        confirmedAt,
      }),
      source: "style_preset",
    };
  }, [
    manualAccentColor,
    manualBackgroundColor,
    manualBusiness,
    manualHeadingFontId,
    manualIg,
    selectedBrandSource,
    selectedPresetId,
    savedLogoUrl,
    summaryMeta?.businessName,
    summaryMeta?.ig,
    websiteExtractionData,
    workspaceId,
    ws?.name,
  ]);

  const buildOnboardingBrandCard = useCallback((confirmedAt: string | null): BrandCard => {
    return buildOnboardingBrandIdentity(confirmedAt).card;
  }, [buildOnboardingBrandIdentity]);

  const saveConfirmedBrandIdentity = async () => {
    const confirmedAt = new Date().toISOString();
    const nextIdentity = buildOnboardingBrandIdentity(confirmedAt);
    const { error } = await saveCanonicalBrandCard(supabase, {
      workspaceId,
      card: nextIdentity.card,
      confirmedAt,
      source: nextIdentity.source,
    });
    if (error) throw new Error(error.message);
  };

  const completeOnboarding = async () => {
    if (!workspaceId || !user) return;
    if (!hasRevealWorkPhoto) {
      toast({
        title: "Add one nail photo to confirm",
        description: "Your brand sample needs to use one of your real work photos before you confirm it.",
        variant: "destructive",
      });
      setStep(3);
      return;
    }
    setFinishing(true);
    try {
      try {
        await saveConfirmedBrandIdentity();
      } catch (brandError: unknown) {
        const message = brandError instanceof Error ? brandError.message : "Could not save brand identity";
        if (message.toLowerCase().includes("brand_card")) {
          toast({
            title: "Brand identity migration pending",
            description: "Apply the brand_card migration before finishing setup so weekly packs have a confirmed identity to use.",
            variant: "destructive",
          });
          return;
        } else {
          throw brandError;
        }
      }

      const { error } = await supabase
        .from("workspaces")
        .update({ onboarding_completed: true })
        .eq("id", workspaceId)
        .eq("owner_id", user.id);
      if (error) throw new Error(error.message);
      localStorage.removeItem(STEP_STORAGE(workspaceId));
      localStorage.removeItem(STEP_MIGRATION_FLAG(workspaceId));
      await refreshWorkspaces();
      navigate(`/workspaces/${workspaceId}/home`, {
        replace: true,
        state: { showFirstRunTour: true },
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not finish setup";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setFinishing(false);
    }
  };

  const selectedPreset = getBrandCardPreset(summaryMeta?.presetId || selectedPresetId);
  const familyLabelResolved =
    PRESET_LAYOUT_LABELS[summaryMeta?.layoutFamily || selectedPreset.card.preferredLayoutStyle] ?? selectedPreset.name;
  const onboardingPreviewBrandCard = useMemo(
    () => buildOnboardingBrandCard(null),
    [buildOnboardingBrandCard],
  );
  const onboardingBrandSummary = useMemo(
    () => [
      {
        label: "Colours",
        value: `${onboardingPreviewBrandCard.palette.background} / ${onboardingPreviewBrandCard.palette.accent}`,
      },
      {
        label: "Type style",
        value: humanizeBrandToken(onboardingPreviewBrandCard.typography.headingCategory),
      },
      {
        label: "Vibe",
        value: onboardingPreviewBrandCard.moodTags.slice(0, 3).map(humanizeBrandToken).join(", ") || familyLabelResolved,
      },
      {
        label: "Photo look",
        value: `${humanizeBrandToken(onboardingPreviewBrandCard.photo.brightness)} / ${humanizeBrandToken(onboardingPreviewBrandCard.photo.contrast)}`,
      },
      {
        label: "Layout feel",
        value: familyLabelResolved !== "—"
          ? familyLabelResolved
          : humanizeBrandToken(onboardingPreviewBrandCard.preferredLayoutStyle),
      },
    ],
    [familyLabelResolved, onboardingPreviewBrandCard],
  );

  // Brand Reveal: resolved theme + overrides for layout previews
  const revealThemeId = useMemo(
    (): ToggledThemeId => layoutFamilyToThemeId(onboardingPreviewBrandCard.preferredLayoutStyle),
    [onboardingPreviewBrandCard.preferredLayoutStyle],
  );
  const revealOverrides = useMemo(
    (): BrandOverrides => brandCardToBrandOverrides(onboardingPreviewBrandCard),
    [onboardingPreviewBrandCard],
  );
  const selectedRevealImageUrl = useMemo(() => {
    const urls = summaryMeta?.sampleImageUrls ?? [];
    if (urls.length > 0) return urls[revealSampleIndex % urls.length] ?? urls[0] ?? "";
    return "";
  }, [revealSampleIndex, summaryMeta?.sampleImageUrls]);
  const hasRevealWorkPhoto = selectedRevealImageUrl.trim().length > 0;
  const revealLayouts = useMemo(() => {
    const offset = revealSampleIndex % BRAND_REVEAL_LAYOUTS.length;
    return [...BRAND_REVEAL_LAYOUTS.slice(offset), ...BRAND_REVEAL_LAYOUTS.slice(0, offset)];
  }, [revealSampleIndex]);
  const revealPreviews = useMemo(
    () =>
      revealLayouts.map(({ layoutId, label }) => ({
        layoutId,
        label,
        html: renderToggledCreativeClientHtml({
          layoutId,
          themeId: revealThemeId,
          fields: brandRevealFields(layoutId, {
            sampleImageUrl: selectedRevealImageUrl,
            businessName: summaryMeta?.businessName || manualBusiness || ws?.name,
            instagramHandle: summaryMeta?.ig || manualIg,
            logoUrl: savedLogoUrl,
          }),
          width: 1080,
          height: 1350,
          brandOverrides: revealOverrides,
        }),
      })),
    [revealLayouts, revealThemeId, revealOverrides, selectedRevealImageUrl, summaryMeta?.businessName, summaryMeta?.ig, manualBusiness, manualIg, savedLogoUrl, ws?.name],
  );

  const regenerateRevealSample = () => {
    setRevealSampleIndex((index) => index + 1);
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

  return (
    <div className="min-h-screen overflow-y-auto bg-[#DDDCDD] text-[#575464] [&_input]:text-foreground [&_textarea]:text-foreground [&_[role=combobox]]:text-foreground">
      <div className="mx-auto flex min-h-min max-w-lg flex-col px-4 py-6 pb-10 sm:max-w-2xl sm:py-10">
        <div className="mb-4 flex items-center justify-between gap-2 sm:mb-6">
          <Button variant="ghost" size="sm" className="-ml-2 shrink-0 gap-1 px-2" onClick={handleBack}>
            <ChevronLeft className="h-4 w-4" />
            {step === 1 ? "Exit" : "Back"}
          </Button>
          <ToggledWordmark size="sm" className="shrink-0" />
          <div className="w-[72px] shrink-0" aria-hidden />
        </div>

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
          <div className="space-y-5 pb-8">
            <div>
              <h2 className="text-xl font-semibold sm:text-2xl">Tell us about your brand</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                It takes less than 2 minutes and helps toggled. create content that actually looks like you.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Business name *</Label>
              <Input
                value={manualBusiness}
                onChange={(e) => setManualBusiness(e.target.value)}
                className="text-base text-foreground"
              />
            </div>
            <div className="space-y-2">
              <Label>
                Logo + brand assets <span className="text-xs font-normal text-muted-foreground">(optional)</span>
              </Label>
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#cac8ce] bg-[#cccace]/30 p-3">
                {logoPreviewUrl || savedLogoUrl ? (
                  <img
                    src={logoPreviewUrl || savedLogoUrl || ""}
                    alt="Brand logo preview"
                    className="h-14 w-14 rounded-md border border-[#cac8ce] bg-white object-contain p-1"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-md border border-dashed border-[#b8b6bf] text-[10px] font-semibold uppercase text-muted-foreground">
                    Logo
                  </div>
                )}
                <div className="min-w-[180px] flex-1">
                  <input
                    id="onboarding-logo-input"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => {
                      selectLogoFile(event.target.files?.[0] ?? null);
                      event.target.value = "";
                    }}
                  />
                  <label
                    htmlFor="onboarding-logo-input"
                    className="inline-flex cursor-pointer rounded-md border border-[#b8b6bf] bg-[#dddcdd] px-3 py-2 text-xs font-semibold text-[#1c1b21] transition hover:bg-[#eceaec]"
                  >
                    Upload logo
                  </label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Used as a small brand mark, never as a post photo.
                  </p>
                </div>
                {logoPreviewUrl || savedLogoUrl ? (
                  <button
                    type="button"
                    className="text-xs text-muted-foreground underline"
                    onClick={clearLogoFile}
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Instagram handle (optional)</Label>
              <Input
                value={manualIg}
                onChange={(e) => setManualIg(e.target.value)}
                placeholder="@yourbrand"
                className="text-base text-foreground"
              />
            </div>
            <div className="space-y-2">
              <Label>Location / city (optional)</Label>
              <Input
                value={manualLocation}
                onChange={(e) => setManualLocation(e.target.value)}
                className="text-base text-foreground"
              />
            </div>
            <div className="space-y-2">
              <Label>Booking link</Label>
              <Input
                value={bookingLink}
                onChange={(e) => setBookingLink(e.target.value)}
                placeholder="https://yourbookinglink.com"
                className="text-base text-foreground"
              />
            </div>
            <div className="space-y-2">
              <Label>Services and prices</Label>
              <Textarea
                value={servicesPricesText}
                onChange={(e) => setServicesPricesText(e.target.value)}
                placeholder={"BIAB infill - from GBP 38\nGel manicure - from GBP 30\nNail art - from GBP 5"}
                rows={4}
                className="text-base text-foreground"
              />
              <p className="text-xs text-muted-foreground">
                One service per line. Toggled uses this for weekly post ideas, captions, and booking prompts.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Availability</Label>
              <Textarea
                value={availabilityText}
                onChange={(e) => setAvailabilityText(e.target.value)}
                placeholder="e.g. Tuesday afternoon, Friday morning, taking new clients from next week"
                rows={3}
                className="text-base text-foreground"
              />
            </div>
            <div className="space-y-2">
              <Label>Tone of voice</Label>
              <Select value={manualTone} onValueChange={setManualTone}>
                <SelectTrigger className="text-base text-foreground">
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
                className="text-base text-foreground"
              />
            </div>
            <div className="space-y-2">
              <Label>
                Write a caption you&apos;d actually post{" "}
                <span className="text-xs font-normal text-muted-foreground">(optional but powerful)</span>
              </Label>
              <p className="text-xs text-muted-foreground">
                Drop in a caption the way <em>you</em> would actually post it — emojis, slang, all of it. We use this to make AI-generated copy sound like you, not a robot.
              </p>
              <Textarea
                value={voiceSample}
                onChange={(e) => setVoiceSample(e.target.value)}
                placeholder="Write a caption you'd actually post"
                rows={3}
                className="text-base text-foreground"
              />
            </div>
            <details className="rounded-lg border border-[#cac8ce] bg-[#cccace]/25 p-4">
              <summary className="cursor-pointer text-sm font-semibold text-foreground">
                Optional: import from website
              </summary>
              <div className="mt-3 space-y-3">
                <p className="text-xs text-muted-foreground">
                  Website extraction is secondary for this MVP. It can prefill details, but the next step still uses one
                  of the four curated vibe packs.
                </p>
                <Input
                  id="site-url"
                  type="url"
                  placeholder="https://yoursalon.com"
                  value={scrapeUrl}
                  onChange={(e) => setScrapeUrl(e.target.value)}
                  className="text-base text-foreground"
                />
                <Button className="w-full sm:w-auto" onClick={handleScrape} disabled={scrapeLoading || !scrapeUrl.trim()}>
                  {scrapeLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {scrapeLoading ? "Analyzing..." : "Analyze website"}
                </Button>
              </div>
            </details>
            <Button className="w-full" onClick={saveBrandInfoStep}>
              Continue
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5 pb-8">
            <div>
              <h2 className="text-xl font-semibold sm:text-2xl">Choose your vibe pack</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Pick one of four curated nail-tech looks. Toggled saves it as your BrandCard, then uses your real nail
                photos inside editable layouts.
              </p>
            </div>
            <div className="rounded-xl border border-[#cac8ce] bg-[#cccace]/35 p-4">
              <p className="text-sm font-semibold text-foreground">MVP path</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Vibe pack first, real nail photos next. Website and inspiration extraction are parked for launch setup.
              </p>
              <button
                type="button"
                className={cn(
                  "mt-3 text-xs font-semibold underline underline-offset-4 transition",
                  selectedBrandSource === "manual" ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
                onClick={() => setSelectedBrandSource(selectedBrandSource === "manual" ? "preset" : "manual")}
              >
                {selectedBrandSource === "manual" ? "Use the four vibe packs instead" : "Use custom colours instead"}
              </button>
            </div>
            {selectedBrandSource === "manual" ? (
              <div className="space-y-4 rounded-xl border border-[#cac8ce] bg-[#d4d3d6] p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="manual-background-color">Background colour</Label>
                    <div className="flex gap-2">
                      <input
                        id="manual-background-color"
                        type="color"
                        value={colorPickerValue(manualBackgroundColor, "#F7F1EA")}
                        onChange={(event) => setManualBackgroundColor(event.target.value.toUpperCase())}
                        className="h-10 w-12 rounded-md border border-[#b8b6bf] bg-transparent p-1"
                      />
                      <Input
                        value={manualBackgroundColor}
                        onChange={(event) => setManualBackgroundColor(event.target.value)}
                        className="font-mono text-sm text-foreground"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="manual-accent-color">Accent / ink colour</Label>
                    <div className="flex gap-2">
                      <input
                        id="manual-accent-color"
                        type="color"
                        value={colorPickerValue(manualAccentColor, "#2A2320")}
                        onChange={(event) => setManualAccentColor(event.target.value.toUpperCase())}
                        className="h-10 w-12 rounded-md border border-[#b8b6bf] bg-transparent p-1"
                      />
                      <Input
                        value={manualAccentColor}
                        onChange={(event) => setManualAccentColor(event.target.value)}
                        className="font-mono text-sm text-foreground"
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Heading font</Label>
                  <Select
                    value={manualHeadingFontId}
                    onValueChange={(value) => setManualHeadingFontId(value as ManualBrandFontId)}
                  >
                    <SelectTrigger className="text-base text-foreground">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MANUAL_FONT_OPTIONS.map((font) => (
                        <SelectItem key={font.id} value={font.id}>
                          {font.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-xs text-muted-foreground">
                  If you uploaded a logo, it will be used as the brand mark. Without a logo, the post mark falls back to
                  your business name, then your Instagram handle.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {BRAND_CARD_PRESETS.map((preset) => {
                  const selected = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={cn(
                        "rounded-xl border bg-[#d4d3d6] p-4 text-left transition",
                        selected
                          ? "border-primary shadow-sm ring-2 ring-primary/20"
                          : "border-[#cac8ce] hover:border-primary/40",
                      )}
                      onClick={() => {
                        setSelectedBrandSource("preset");
                        setSelectedPresetId(preset.id);
                        setPrimaryColour(preset.card.palette.accent);
                        setSecondaryColour(preset.card.palette.surface);
                      }}
                    >
                      <span className="flex items-center justify-between gap-3">
                        <span>
                          <span className="block text-sm font-semibold text-foreground">{preset.name}</span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">{preset.description}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1">
                          {[preset.card.palette.background, preset.card.palette.surface, preset.card.palette.ink, preset.card.palette.accent].map((color) => (
                            <span
                              key={color}
                              className="h-5 w-5 rounded-full border border-[#b8b6bf]"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </span>
                      </span>
                      <span className="mt-3 flex flex-wrap gap-1.5">
                        {preset.previewWords.map((word) => (
                          <span key={word} className="rounded-full bg-[#eceaec]/75 px-2 py-1 text-[11px] font-medium text-muted-foreground">
                            {word}
                          </span>
                        ))}
                      </span>
                      <span className="mt-3 block space-y-1.5 text-xs text-muted-foreground">
                        <span className="block">
                          <span className="font-semibold text-foreground">Type:</span>{" "}
                          {preset.vibe.typographyDirection}
                        </span>
                        <span className="block">
                          <span className="font-semibold text-foreground">Photos:</span>{" "}
                          {preset.vibe.imageTreatment}
                        </span>
                        <span className="block">
                          <span className="font-semibold text-foreground">Voice:</span>{" "}
                          {preset.vibe.toneOfVoice}
                        </span>
                      </span>
                      <span className="mt-3 block text-xs text-muted-foreground">
                        {preset.vibe.nailTechUsageNotes[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            <div className="rounded-lg border border-[#cac8ce] bg-[#cccace]/40 p-4 text-xs text-muted-foreground">
              Reference-image extraction is parked for launch setup. Presets and manual setup create the same canonical
              BrandCard without guessing from mixed inspiration posts.
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="flex-1" onClick={saveVisualStyle}>
                Continue
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5 pb-8">
            <div>
              <h2 className="text-xl font-semibold sm:text-2xl">Upload photos of your nail work</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Add 3-10 real nail photos if you have them. At least one work photo is needed before Toggled can confirm your BrandCard.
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
              <span className="text-sm font-medium">Tap to upload photos of your nail work</span>
              <span className="mt-1 text-xs text-muted-foreground">Drag and drop on desktop</span>
            </label>
            {photoPreviews.length > 0 && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {photoPreviews.map((src) => (
                  <img key={src} src={src} alt="" className="aspect-square rounded-md object-cover" />
                ))}
              </div>
            )}
            <Button className="w-full" onClick={uploadPhotosAndContinue} disabled={uploadingPhotos}>
              {uploadingPhotos && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {uploadingPhotos ? "Uploading…" : "Continue"}
            </Button>
          </div>
        )}

        {step === 4 && (
          <div className="flex flex-1 flex-col space-y-6 pb-8">
            <>
	                <div>
	                  <h2 className="text-xl font-semibold sm:text-2xl">We made your Brand Identity</h2>
	                  <p className="mt-1 text-sm text-muted-foreground">
	                    Your brand setup has been saved as a complete BrandCard draft. Confirm it to use it for weekly posts.
	                  </p>
                </div>

                {/* Layout previews — 3 scaled iframes side by side */}
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {revealPreviews.map(({ layoutId, label, html }) => (
                    <div key={layoutId} className="flex shrink-0 flex-col items-center gap-1.5">
                      <div
                        style={{
                          width: PREVIEW_W,
                          height: PREVIEW_H,
                          overflow: "hidden",
                          borderRadius: 8,
                          border: "1px solid #cac8ce",
                          background: "#1a1a1a",
                        }}
                      >
                        <iframe
                          srcDoc={html}
                          style={{
                            width: 1080,
                            height: 1350,
                            border: "none",
                            transform: `scale(${PREVIEW_SCALE})`,
                            transformOrigin: "top left",
                            pointerEvents: "none",
                          }}
                          title={label}
                          sandbox="allow-scripts"
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">{label}</span>
                    </div>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={regenerateRevealSample}
                >
                  Regenerate sample
                </Button>

                <div className="rounded-lg border border-[#cac8ce] bg-[#d4d3d6] p-4">
                  <p className="text-sm font-medium">What Toggled understood</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    This is the Brand Identity that will guide your weekly posts after you confirm it.
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {onboardingBrandSummary.map((item) => (
                      <div key={item.label} className="rounded-md bg-[#eceaec]/70 p-2">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                          {item.label}
                        </div>
                        <div className="mt-1 text-xs font-medium text-foreground">{item.value}</div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {hasRevealWorkPhoto
                      ? "The sample posts are using one of your uploaded photos of your nail work."
                      : "Add one nail photo to confirm. Toggled can use references to understand your style, but the confirmed sample needs a real work photo."}
                  </p>
                </div>

                <Button size="lg" className="w-full" onClick={completeOnboarding} disabled={finishing || !hasRevealWorkPhoto}>
                  {finishing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {hasRevealWorkPhoto ? "Looks good" : "Add a nail photo to confirm"}
                </Button>
                <button
                  type="button"
                  className="w-full text-center text-xs text-muted-foreground underline"
                  onClick={() => setStep(2)}
                >
                  Change brand setup
                </button>
              </>
          </div>
        )}
      </div>
    </div>
  );
}
