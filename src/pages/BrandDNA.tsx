import { useState, useEffect, useMemo, useRef, useCallback, type RefObject } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceRouteSync } from "@/hooks/useWorkspaceRouteSync";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { ArrowDown, ArrowUp, CheckCircle2, Loader2, Star, Trash2 } from "lucide-react";
import { useParams } from "react-router-dom";
import type { Json } from "@/integrations/supabase/types";
import { ScaledToggledTemplateCell } from "@/components/preview/ToggledTemplateCells";
import { TOGGLED_DEMO_LAYOUTS } from "@/lib/toggledTemplateDemoContent";
import {
  applyBrandLookNudge,
  buildFallbackBrandProfile,
  getBrandStyleCacheEntries,
  listBrandStyleChoices,
  resolveActiveBrandStyleProfile,
  setActiveBrandStyleInCache,
  updateActiveBrandStyleProfileInCache,
  type BrandLookNudge,
} from "@/lib/brandVisualProfile";
import { resolveBrandTheme } from "@/server/renderToggledDocument";
import { layoutFamilyToThemeId } from "@/themes";
import type { ToggledLayoutId, ToggledThemeId } from "@/lib/toggledLayoutRegistry";
import { useFirstRunTourActiveStep } from "@/contexts/FirstRunTourContext";
import { getEdgeFunctionInvokeError } from "@/actions/edgeFunctions";
import { deferBrandImageTagging } from "@/lib/deferBrandImageTagging";
import { sanitizeUserFacingMessage } from "@/lib/sanitizeUserFacingMessage";
import {
  brandCardToBrandOverrides,
  buildBrandCardFromVisualProfile,
  phase1BrandCardTokensFromThemeCache,
  type BrandCard,
} from "@/lib/brandCard";
import {
  bucketBrandAssetImagesBySource,
  listUsableWorkPhotos,
  type BrandAssetImageSourceEntry,
} from "@/lib/brandAssetPhotos";
import {
  canonicalBrandAssetKeys,
  normalizeUploadedWorkPhotoTagsForHeroPool,
  stringSetsMatch,
} from "../../supabase/functions/_shared/brand-asset-rules.ts";
import {
  campaignMemoryStatus,
  campaignMemoryCompletion,
  deriveFlatMemory,
  memoryStatusCopy,
  parseBookingPreferences,
  parseCampaignDefaults,
  parseProofPoints,
  parseServiceMenu,
  sanitizeProofPoints,
  sanitizeServiceMenu,
  splitMemoryList,
  type CampaignMemory,
  type ProofPoint,
  type ServiceMenuItem,
} from "@/types/campaignMemory";
import "@/styles/brandDnaPage.css";

const LAYOUT_OPTIONS = [
  { id: "editorial-minimal", label: "Studio Minimal" },
  { id: "bold-promo", label: "Night Luxe" },
  { id: "cool-girl", label: "Downtown Muse" },
] as const;

const AESTHETIC_OPTIONS = ["editorial", "bold", "cool girl", "warm", "luxury", "playful"] as const;
const TONE_PILL_OPTIONS = ["Bubbly", "Friendly", "Professional", "Casual", "Welcoming"] as const;
const BRAND_VALUE_OPTIONS = [
  "Professionalism",
  "Creativity",
  "Expertise",
  "Personalization",
  "Continuous Learning",
] as const;
const CONTENT_GOAL_OPTIONS = ["Bookings", "Awareness", "Loyalty", "Premium positioning"] as const;
const BRAND_LOOK_PREVIEW_LAYOUTS: Array<{ layoutId: ToggledLayoutId; label: string }> = [
  { layoutId: "photo", label: "Nail work photo" },
  { layoutId: "promo", label: "Promo / offer" },
  { layoutId: "slots", label: "Appointments" },
];

const BRAND_LOOK_DEMO_WORK_IMAGES = [
  "https://d3p3fw3rutb1if.cloudfront.net/photos/8577659d-88cf-4cbe-95fa-0102bf14ecd2",
  "https://d3p3fw3rutb1if.cloudfront.net/photos/ac43593e-b455-4c10-9596-2d98fd7c6d59",
  "https://d3p3fw3rutb1if.cloudfront.net/photos/02df7b8d-3c97-4037-ace7-fc2b614d6bb3",
];

const VISUAL_WORLD_LABELS: Record<string, string> = {
  y2k_webcore: "Y2K nail zine",
  soft_luxury: "Soft luxury",
  editorial_luxury: "Editorial luxury",
  bold_editorial: "Bold editorial",
  clinical_minimal: "Clinical minimal",
  clean_premium: "Clean premium",
};

const GOOGLE_FONTS = [
  // Sans-serif
  "Inter",
  "DM Sans",
  "Plus Jakarta Sans",
  "Outfit",
  "Nunito",
  "Lato",
  "Raleway",
  "Poppins",
  "Montserrat",
  "Open Sans",
  "Source Sans 3",
  "Jost",
  "Mulish",
  "Urbanist",
  "Barlow",
  "Work Sans",
  // Serif
  "Cormorant Garamond",
  "Playfair Display",
  "Libre Baskerville",
  "Lora",
  "EB Garamond",
  "DM Serif Display",
  "Fraunces",
  "Spectral",
  "Bodoni Moda",
  // Display / editorial
  "Bebas Neue",
  "Anton",
  "Oswald",
  "Space Grotesk",
  "Syne",
  "Clash Display",
  // Mono
  "JetBrains Mono",
  "Space Mono",
] as const;

function parseImageTagsV2Client(raw: unknown): string[][] | null {
  if (!Array.isArray(raw)) return null;
  const out: string[][] = [];
  for (const item of raw) {
    if (!Array.isArray(item)) return null;
    out.push(
      item
        .filter((x): x is string => typeof x === "string")
        .map((s) => s.trim())
        .filter(Boolean),
    );
  }
  return out;
}

function alignImageTagsV2ToLegacy(images: string[], legacy: string[], rawV2: unknown): string[][] {
  const parsed = parseImageTagsV2Client(rawV2);
  return images.map((_, i) => {
    if (parsed?.[i]?.length) return [...parsed[i]!];
    const leg = legacy[i];
    return [typeof leg === "string" && leg.trim() ? leg : "lifestyle"];
  });
}

function normalizeReferenceUrlsForIdentity(urls: unknown): string[] {
  if (!Array.isArray(urls)) return [];
  return Array.from(
    new Set(
      urls
        .filter((url): url is string => typeof url === "string" && url.trim().length > 0)
        .map((url) => url.trim()),
    ),
  ).sort();
}

function referenceUrlSetsMatch(a: unknown, b: unknown): boolean {
  return stringSetsMatch(a, b);
}

function brandCardStyleReferenceUrls(card: BrandCard | null): string[] {
  const sourceInputs = card?.metadata?.sourceInputs;
  if (!sourceInputs || typeof sourceInputs !== "object" || Array.isArray(sourceInputs)) return [];
  return normalizeReferenceUrlsForIdentity((sourceInputs as { styleReferenceUrls?: unknown }).styleReferenceUrls);
}

function brandCardStyleReferenceKeys(card: BrandCard | null): string[] {
  const sourceInputs = card?.metadata?.sourceInputs;
  if (!sourceInputs || typeof sourceInputs !== "object" || Array.isArray(sourceInputs)) return [];
  return canonicalBrandAssetKeys((sourceInputs as { styleReferenceKeys?: unknown }).styleReferenceKeys);
}

function brandCardMatchesActiveStyleReferences(card: BrandCard | null, activeReferenceUrls: string[]): boolean {
  const confirmedKeys = brandCardStyleReferenceKeys(card);
  const activeKeys = canonicalBrandAssetKeys(activeReferenceUrls);
  if (confirmedKeys.length > 0 || activeKeys.length > 0) {
    return stringSetsMatch(confirmedKeys, activeKeys);
  }
  return referenceUrlSetsMatch(brandCardStyleReferenceUrls(card), activeReferenceUrls);
}

type BrandValuesJson = { aesthetics?: string[]; values?: string[] };

function parseBrandValues(raw: unknown): BrandValuesJson {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const o = raw as Record<string, unknown>;
  const aesthetics = Array.isArray(o.aesthetics)
    ? o.aesthetics.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];
  const values = Array.isArray(o.values)
    ? o.values.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];
  return { aesthetics, values };
}

function layoutFamilyToBrandVibe(layout: string): string {
  if (layout === "bold-promo") return "bold_striking";
  if (layout === "cool-girl") return "soft_feminine";
  return "clean_minimal";
}

function splitCsvTones(raw: string | null | undefined): string[] {
  if (!raw || typeof raw !== "string") return [];
  return raw
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function displayDomain(url: string | null): string {
  if (!url || !url.trim()) return "";
  const t = url.trim();
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

/** Match onboarding storage: strip leading @ for DB. */
function normalizeInstagramStorage(handle: string): string {
  return handle.trim().replace(/^@+/, "");
}

/** Show @handle in inputs when DB stores handle without @. */
function formatInstagramForInput(stored: string | null | undefined): string {
  const t = normalizeInstagramStorage(stored ?? "");
  if (!t) return "";
  return `@${t}`;
}

function resolveBusinessDisplayName(
  settings: { business_name?: unknown; brand_name?: unknown } | null,
  workspaceName: string | undefined,
): string {
  const bn = typeof settings?.business_name === "string" ? settings.business_name.trim() : "";
  if (bn) return bn;
  const br = typeof settings?.brand_name === "string" ? settings.brand_name.trim() : "";
  if (br) return br;
  return workspaceName?.trim() ?? "";
}

function websitePrefillForGenerate(domain: string | null | undefined, workspaceUrl: string | null | undefined): string {
  const d = domain?.trim() || "";
  if (d) return d;
  return workspaceUrl?.trim() || "";
}

function toggleInList(list: string[], item: string, cmp: (a: string, b: string) => boolean): string[] {
  const i = list.findIndex((x) => cmp(x, item));
  if (i >= 0) return list.filter((_, idx) => idx !== i);
  return [...list, item];
}

export default function BrandDNA() {
  const { currentWorkspace, refreshWorkspaces } = useWorkspace();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  useWorkspaceRouteSync(workspaceId);
  const { toast } = useToast();
  const tourStep = useFirstRunTourActiveStep();

  const [activeTab, setActiveTab] = useState("overview");

  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const [brandVibe, setBrandVibe] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#575464");
  const [secondaryColor, setSecondaryColor] = useState("#f5c88a");
  const [accentColor, setAccentColor] = useState("");
  const [fontPreference, setFontPreference] = useState("");
  const [industry, setIndustry] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [instagramHandle, setInstagramHandle] = useState("");
  const [domain, setDomain] = useState("");
  const [taglineText, setTaglineText] = useState("");
  const [overviewSummary, setOverviewSummary] = useState("");
  const [layoutFamily, setLayoutFamily] = useState<string>("editorial-minimal");
  const [selectedAesthetics, setSelectedAesthetics] = useState<string[]>([]);
  const [selectedTonePills, setSelectedTonePills] = useState<string[]>([]);
  const [selectedBrandValues, setSelectedBrandValues] = useState<string[]>([]);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [existingImageTags, setExistingImageTags] = useState<string[]>([]);
  const [existingImageTagsV2, setExistingImageTagsV2] = useState<string[][]>([]);
  const [styleReferenceActiveUrls, setStyleReferenceActiveUrls] = useState<string[]>([]);
  const [styleProfileCache, setStyleProfileCache] = useState<Record<string, unknown> | null>(null);
  const [brandCard, setBrandCard] = useState<BrandCard | null>(null);
  const [brandCardConfirmedAt, setBrandCardConfirmedAt] = useState<string | null>(null);
  const [brandIdentityConfirming, setBrandIdentityConfirming] = useState(false);
  const [brandLookLoading, setBrandLookLoading] = useState(false);
  const [styleReferenceUploadLoading, setStyleReferenceUploadLoading] = useState(false);
  const [styleReferenceUpdateNeeded, setStyleReferenceUpdateNeeded] = useState(false);
  const [brandLookPreviewMode, setBrandLookPreviewMode] = useState<ToggledLayoutId>("photo");
  const [harmonizeImagesEnabled, setHarmonizeImagesEnabled] = useState(false);
  const [styleRefColumnMissingWarned, setStyleRefColumnMissingWarned] = useState(false);
  const [colours, setColours] = useState<string[]>([""]);
  const [fonts, setFonts] = useState<string[]>(["", ""]);
  const [tone, setTone] = useState("");
  const [bio, setBio] = useState("");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [audience, setAudience] = useState("");
  const [competitors, setCompetitors] = useState<string[]>([""]);
  const [bookingLink, setBookingLink] = useState("");
  const [quietPeriods, setQuietPeriods] = useState("");
  const [bookingLeadTime, setBookingLeadTime] = useState("");
  const [currentOffer, setCurrentOffer] = useState("");
  const [preferredContentGoal, setPreferredContentGoal] = useState("");
  const [serviceMenu, setServiceMenu] = useState<ServiceMenuItem[]>([]);
  const [proofPoints, setProofPoints] = useState<ProofPoint[]>([]);
  const [bookingMethod, setBookingMethod] = useState("");
  const [defaultCta, setDefaultCta] = useState("");
  const [offerTerms, setOfferTerms] = useState("");
  const [offerExpiry, setOfferExpiry] = useState("");
  const [mustMentionText, setMustMentionText] = useState("");
  const [avoidPhrasesText, setAvoidPhrasesText] = useState("");

  const [websiteUrl, setWebsiteUrl] = useState("");
  const [brandDescription, setBrandDescription] = useState("");

  const [saveToastVisible, setSaveToastVisible] = useState(false);
  const saveToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const nailWorkImagesInputRef = useRef<HTMLInputElement>(null);
  const styleReferenceImagesInputRef = useRef<HTMLInputElement>(null);
  const logoAssetImagesInputRef = useRef<HTMLInputElement>(null);
  const otherBusinessImagesInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const currentCampaignMemory = useMemo<CampaignMemory>(() => ({
    service_menu: serviceMenu,
    proof_points: proofPoints,
    booking_preferences: {
      booking_link: bookingLink,
      default_cta: defaultCta,
      lead_time: bookingLeadTime,
      quiet_periods: quietPeriods,
      preferred_booking_method: bookingMethod,
    },
    campaign_defaults: {
      preferred_goal: preferredContentGoal,
      current_offer: currentOffer,
      offer_terms: offerTerms,
      offer_expiry: offerExpiry,
      must_mention: splitMemoryList(mustMentionText),
      avoid_phrases: splitMemoryList(avoidPhrasesText),
    },
  }), [
    avoidPhrasesText,
    bookingLeadTime,
    bookingLink,
    bookingMethod,
    currentOffer,
    defaultCta,
    mustMentionText,
    offerExpiry,
    offerTerms,
    preferredContentGoal,
    proofPoints,
    quietPeriods,
    serviceMenu,
  ]);
  const memoryStatus = campaignMemoryStatus(currentCampaignMemory);
  const memoryStatusText = memoryStatusCopy(memoryStatus);
  const campaignMemoryTrust = useMemo(
    () =>
      campaignMemoryCompletion(currentCampaignMemory, {
        businessName,
        toneOfVoice: selectedTonePills.length ? selectedTonePills.join(", ") : tone,
        brandVibe,
        primaryColour: primaryColor,
        secondaryColour: secondaryColor,
        fontFamily: fontPreference || fonts[0],
        logoUrl,
      }),
    [
      brandVibe,
      businessName,
      currentCampaignMemory,
      fontPreference,
      fonts,
      logoUrl,
      primaryColor,
      secondaryColor,
      selectedTonePills,
      tone,
    ],
  );
  const brandLookDisplayProfile = useMemo(
    () => {
      const activeProfile = resolveActiveBrandStyleProfile(styleProfileCache);
      return activeProfile && typeof activeProfile === "object" && !Array.isArray(activeProfile)
        ? activeProfile as Record<string, unknown>
        : buildFallbackBrandProfile({
        primaryColor,
        secondaryColor,
        fontFamily: fontPreference || fonts[0] || undefined,
        referenceCount: styleReferenceActiveUrls.length,
      });
    },
    [fontPreference, fonts, primaryColor, secondaryColor, styleProfileCache, styleReferenceActiveUrls.length],
  );
  const brandLookStyleChoices = useMemo(
    () => listBrandStyleChoices(styleProfileCache),
    [styleProfileCache],
  );
  const activeBrandLookStyle = useMemo(
    () => brandLookStyleChoices.find((style) => style.isActive) ?? null,
    [brandLookStyleChoices],
  );
  const analysedStyleReferenceUrls = useMemo(
    () =>
      getBrandStyleCacheEntries(styleProfileCache)
        .filter((style) => style.source === "style_reference" && style.referenceUrl)
        .map((style) => style.referenceUrl as string),
    [styleProfileCache],
  );
  const brandLookReferenceImages = useMemo(
    () => styleReferenceActiveUrls.filter(Boolean),
    [styleReferenceActiveUrls],
  );
  const confirmedBrandCardMatchesActiveReferences = useMemo(
    () => brandCardMatchesActiveStyleReferences(brandCard, brandLookReferenceImages),
    [brandCard, brandLookReferenceImages],
  );
  const brandIdentityHasUnconfirmedReferenceChanges =
    Boolean(brandCardConfirmedAt) && !confirmedBrandCardMatchesActiveReferences;
  const missingAnalysedStyleReferenceUrls = useMemo(
    () => brandLookReferenceImages.filter((url) => !analysedStyleReferenceUrls.includes(url)),
    [analysedStyleReferenceUrls, brandLookReferenceImages],
  );
  const activeStyleUsesReference = activeBrandLookStyle?.source === "style_reference";
  const activeProfileIsReferenceLed =
    brandLookDisplayProfile.source === "style_reference" ||
    brandLookDisplayProfile.referenceInfluence === "high" ||
    Number(brandLookDisplayProfile.visualWorldConfidence || 0) >= 80;
  const brandIdentityNeedsReferenceUpdate =
    styleReferenceUpdateNeeded ||
    (brandLookReferenceImages.length > 0 &&
      ((missingAnalysedStyleReferenceUrls.length > 0 && !activeProfileIsReferenceLed) ||
        (brandLookStyleChoices.length > 0 && !activeStyleUsesReference)));
  const influencingStyleReferenceUrls = useMemo(() => {
    if (activeBrandLookStyle?.source === "style_reference" && activeBrandLookStyle.referenceUrl) {
      return [activeBrandLookStyle.referenceUrl];
    }
    return brandLookReferenceImages.slice(0, 3);
  }, [activeBrandLookStyle, brandLookReferenceImages]);
  const imageSourceBuckets = useMemo(
    () =>
      bucketBrandAssetImagesBySource({
        images: existingImages,
        imageTags: existingImageTags,
        imageTagsV2: existingImageTagsV2,
      }),
    [existingImageTags, existingImageTagsV2, existingImages],
  );
  const logoAssetCount = useMemo(() => {
    const urls = new Set(imageSourceBuckets.logo_asset.map((entry) => entry.url));
    if (logoUrl) urls.add(logoUrl);
    return urls.size;
  }, [imageSourceBuckets.logo_asset, logoUrl]);
  const proposedBrandCard = useMemo(() => {
    if (!currentWorkspace) return null;
    const phase1BrandCardTokens = phase1BrandCardTokensFromThemeCache(styleProfileCache);
    return buildBrandCardFromVisualProfile({
      workspaceId: currentWorkspace.id,
      profile: brandLookDisplayProfile,
      brandName: businessName || currentWorkspace.name || "Your brand",
      logoUrl,
      primaryColor,
      secondaryColor,
      fontFamily: fontPreference || fonts[0] || undefined,
      referenceCount: brandLookReferenceImages.length,
      styleReferenceUrls: brandLookReferenceImages,
      styleReferenceKeys: canonicalBrandAssetKeys(brandLookReferenceImages),
      workPhotoCount: imageSourceBuckets.nail_work.length,
      logoAssetCount,
      confirmedAt: brandCardConfirmedAt,
      preferredLayoutStyle: layoutFamily,
      avoid: splitMemoryList(avoidPhrasesText),
      phase1BrandCardTokens,
    });
  }, [
    avoidPhrasesText,
    brandCardConfirmedAt,
    brandLookDisplayProfile,
    brandLookReferenceImages,
    brandLookReferenceImages.length,
    businessName,
    currentWorkspace,
    fontPreference,
    fonts,
    imageSourceBuckets.nail_work.length,
    layoutFamily,
    logoAssetCount,
    logoUrl,
    primaryColor,
    secondaryColor,
    styleProfileCache,
  ]);
  const brandLookOverrides = useMemo(
    () => {
      if (proposedBrandCard) {
        return brandCardToBrandOverrides(proposedBrandCard, { harmonizeImagesEnabled });
      }
      const fallbackFont = fontPreference || fonts[0] || undefined;
      return {
        primaryColor,
        accentColor: primaryColor,
        secondaryColor,
        fontFamily: fallbackFont,
        photoDominance: "high" as const,
        harmonizeImagesEnabled,
      };
    },
    [fontPreference, fonts, harmonizeImagesEnabled, primaryColor, proposedBrandCard, secondaryColor],
  );
  const brandLookThemeId = useMemo(
    (): ToggledThemeId => layoutFamilyToThemeId(proposedBrandCard?.preferredLayoutStyle ?? layoutFamily),
    [layoutFamily, proposedBrandCard?.preferredLayoutStyle],
  );
  const brandLookPreviewTheme = useMemo(
    () => resolveBrandTheme(brandLookThemeId, brandLookOverrides),
    [brandLookOverrides, brandLookThemeId],
  );
  const brandLookPreviewLayouts = useMemo(
    () =>
      BRAND_LOOK_PREVIEW_LAYOUTS.map(({ layoutId, label }) => {
        const layout = TOGGLED_DEMO_LAYOUTS.find((item) => item.type === layoutId);
        return layout ? { label, layout } : null;
      }).filter((item): item is NonNullable<typeof item> => Boolean(item)),
    [],
  );
  const selectedBrandLookPreviewLayout = useMemo(
    () => brandLookPreviewLayouts.find(({ layout }) => layout.type === brandLookPreviewMode) ?? brandLookPreviewLayouts[0],
    [brandLookPreviewLayouts, brandLookPreviewMode],
  );
  const brandLookUsableWorkImages = useMemo(
    () =>
      listUsableWorkPhotos({
        images: existingImages,
        imageTags: existingImageTags,
        imageTagsV2: existingImageTagsV2,
      }).filter((url) => !styleReferenceActiveUrls.includes(url)),
    [existingImageTags, existingImageTagsV2, existingImages, styleReferenceActiveUrls],
  );
  const brandLookContentImages = useMemo(() => {
    return (brandLookUsableWorkImages.length > 0 ? brandLookUsableWorkImages : BRAND_LOOK_DEMO_WORK_IMAGES).slice(0, 3);
  }, [brandLookUsableWorkImages]);
  const hasBrandLookWorkPhoto = brandLookUsableWorkImages.length > 0;
  const brandLookPreviewProps = useMemo(() => {
    const [primary, secondary = primary, tertiary = secondary] = brandLookContentImages;
    const visualWorldId = String(proposedBrandCard?.metadata.visualWorldId || "");
    const common = {
      image: primary,
      images: [primary, secondary, tertiary].filter((url): url is string => Boolean(url)),
    };
    if (brandLookPreviewMode === "promo") {
      return {
        ...common,
        eyebrow: "Complete!",
        title: "40% off everything",
        subtitle: "New style drop",
        cta: "Shop now",
        visualRecipeId: visualWorldId === "y2k_webcore" ? "y2k_pixel_promo_card" : undefined,
      };
    }
    if (brandLookPreviewMode === "slots") {
      return {
        ...common,
        eyebrow: "Open appointments",
        title: "Slots this week",
        subtitle: "Tuesday 2pm, Thursday 10am, Friday 4pm",
        cta: "Book a slot",
        visualRecipeId: visualWorldId === "y2k_webcore" ? "y2k_slot_drop_board" : undefined,
      };
    }
    return {
      ...common,
      eyebrow: "New style",
      title: "Nail inspo",
      subtitle: "Fresh set, chrome detail, saved for later.",
      cta: "Book similar",
      visualRecipeId: visualWorldId === "y2k_webcore" ? "y2k_magazine_cover_photo" : undefined,
    };
  }, [brandLookContentImages, brandLookPreviewMode, proposedBrandCard]);
  const brandLookSwatches = [
    { label: "Background", value: String(proposedBrandCard?.palette.background || "#F7F1EA") },
    { label: "Surface", value: String(proposedBrandCard?.palette.surface || "#FFFDFC") },
    { label: "Text", value: String(proposedBrandCard?.palette.ink || "#2A2320") },
    { label: "Accent", value: String(proposedBrandCard?.palette.accent || primaryColor) },
  ];
  const brandLookStyleItems = [
    VISUAL_WORLD_LABELS[String(brandLookDisplayProfile.visualWorldId || "")] || null,
    brandLookDisplayProfile.referenceSummary || brandLookDisplayProfile.styleNotes,
    ...(Array.isArray(brandLookDisplayProfile.visualWorldTraits) ? brandLookDisplayProfile.visualWorldTraits.slice(0, 4) : []),
    `${String(brandLookDisplayProfile.layoutMood || "premium")} mood`,
    `${String(brandLookDisplayProfile.headingStyle || "modern-medium").replace(/-/g, " ")} headings`,
    `${String(brandLookDisplayProfile.imageFrameStyle || "soft-card").replace(/-/g, " ")} images`,
    `${String(brandLookDisplayProfile.ctaStyle || "pill").replace(/-/g, " ")} CTA`,
  ].filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  const brandLookConfidenceLabel =
    brandLookDisplayProfile.referenceConflict === "major"
      ? "References conflict"
      : (brandLookDisplayProfile.confidence ?? 0) >= 80
        ? "Strong match"
        : brandLookReferenceImages.length > 0
          ? "Needs review"
          : "Needs references";
  const brandIdentityConfirmed = Boolean(brandCardConfirmedAt);
  const styleReferenceUpdateDescription = missingAnalysedStyleReferenceUrls.length > 0
      ? "Style references added. Update your Brand DNA to apply this look."
      : brandLookReferenceImages.length > 0 && !activeStyleUsesReference
        ? "Style references are analysed, but Normal brand is still selected. Update your Brand DNA to apply a reference-led look."
        : "";
  const brandIdentityStatusLabel = brandIdentityNeedsReferenceUpdate
    ? "Update needed"
    : brandIdentityHasUnconfirmedReferenceChanges
      ? "Ready to confirm"
    : brandIdentityConfirmed
      ? "Confirmed"
      : brandLookReferenceImages.length > 0
        ? "Ready to confirm"
        : "Starter identity";
  const brandIdentityStatusDescription = brandIdentityNeedsReferenceUpdate
    ? styleReferenceUpdateDescription
    : brandIdentityHasUnconfirmedReferenceChanges
      ? "Confirm this BrandCard preview so weekly generation uses the updated style references."
    : brandIdentityConfirmed
    ? `Confirmed ${new Date(brandCardConfirmedAt as string).toLocaleDateString()}`
    : brandLookReferenceImages.length > 0
      ? "Review the BrandCard draft, then confirm it as the saved identity for weekly generation."
      : "Draft BrandCard from saved brand details. Style references can sharpen the visual direction.";

  const updateServiceMenuItem = (index: number, patch: Partial<ServiceMenuItem>) => {
    setServiceMenu((prev) => prev.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      const next = { ...item, ...patch };
      return patch.priority ? { ...next, priority: true } : next;
    }).map((item, itemIndex) => (patch.priority && itemIndex !== index ? { ...item, priority: false } : item)));
  };

  const updateProofPoint = (index: number, patch: Partial<ProofPoint>) => {
    setProofPoints((prev) => prev.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  };

  const getStyleReferenceUrls = (images: string[], tags: string[]): string[] =>
    images.filter((url, index) => (tags[index] ?? "lifestyle") === "style_reference" && !!url);

  const normalizeActiveStyleReferences = (active: string[], styleRefs: string[]): string[] => {
    const styleSet = new Set(styleRefs);
    const deduped = active.filter((url, index) => styleSet.has(url) && active.indexOf(url) === index);
    return deduped.slice(0, 3);
  };

  const upsertBrandAssetsSafe = async (
    payload: Record<string, unknown>,
  ): Promise<{ error: Error | null; activePersisted: boolean }> => {
    if (!currentWorkspace) {
      return { error: new Error("No active workspace."), activePersisted: false };
    }
    const basePayload = { workspace_id: currentWorkspace.id, ...payload };
    const initial = await supabase.from("brand_assets").upsert(basePayload as never, { onConflict: "workspace_id" });
    if (!initial.error) return { error: null, activePersisted: true };

    const message = initial.error.message?.toLowerCase?.() ?? "";
    if (!message.includes("style_reference_active_urls")) {
      return { error: new Error(initial.error.message), activePersisted: false };
    }

    const fallbackPayload = { ...basePayload } as Record<string, unknown>;
    delete fallbackPayload.style_reference_active_urls;
    const retry = await supabase.from("brand_assets").upsert(fallbackPayload as never, { onConflict: "workspace_id" });
    if (retry.error) return { error: new Error(retry.error.message), activePersisted: false };

    if (!styleRefColumnMissingWarned) {
      toast({
        title: "Style refs migration pending",
        description:
          "style_reference_active_urls is not in your DB yet. Pinning works temporarily but won't persist until migrations run.",
        variant: "destructive",
      });
      setStyleRefColumnMissingWarned(true);
    }
    return { error: null, activePersisted: false };
  };

  const isBrandCardMigrationPending = (message: string) => {
    const lower = message.toLowerCase();
    return lower.includes("brand_card") || lower.includes("brand_assets_brand_card");
  };

  const saveProposedBrandCard = async (
    nextCard: BrandCard,
    options: { confirmedAt: string | null; source: "user_confirmed" | "user_edit" },
  ) => {
    const updatedAt = new Date().toISOString();
    return upsertBrandAssetsSafe({
      brand_card: {
        ...nextCard,
        timestamps: {
          ...nextCard.timestamps,
          updatedAt,
          confirmedAt: options.confirmedAt,
        },
        metadata: {
          ...nextCard.metadata,
          confirmed: Boolean(options.confirmedAt),
          confirmedAt: options.confirmedAt,
          updatedAt,
        },
      } as unknown as Json,
      brand_card_confirmed_at: options.confirmedAt,
      brand_card_derived_at: updatedAt,
      brand_card_source: options.source,
    });
  };

  // Only call this from explicit user edits to the Brand Identity draft.
  // Background reference analysis can seed the preview, but must not silently
  // clear confirmation or persist a new card behind the user's back.
  const clearBrandIdentityConfirmation = async (
    nextProfile?: Record<string, unknown>,
    options: { styleReferenceUrls?: string[] } = {},
  ) => {
    if (!proposedBrandCard) return;
    const nextStyleReferenceUrls = normalizeReferenceUrlsForIdentity(options.styleReferenceUrls ?? brandLookReferenceImages);
    const nextCard = nextProfile && currentWorkspace
      ? buildBrandCardFromVisualProfile({
          workspaceId: currentWorkspace.id,
          profile: nextProfile,
          brandName: businessName || currentWorkspace.name || "Your brand",
          logoUrl,
          primaryColor,
          secondaryColor,
          fontFamily: fontPreference || fonts[0] || undefined,
          referenceCount: nextStyleReferenceUrls.length,
          styleReferenceUrls: nextStyleReferenceUrls,
          styleReferenceKeys: canonicalBrandAssetKeys(nextStyleReferenceUrls),
          workPhotoCount: imageSourceBuckets.nail_work.length,
          logoAssetCount,
          confirmedAt: null,
          preferredLayoutStyle: layoutFamily,
          avoid: splitMemoryList(avoidPhrasesText),
          phase1BrandCardTokens: phase1BrandCardTokensFromThemeCache(styleProfileCache),
        })
      : {
          ...proposedBrandCard,
          timestamps: { ...proposedBrandCard.timestamps, updatedAt: new Date().toISOString(), confirmedAt: null },
          metadata: {
            ...proposedBrandCard.metadata,
            confirmed: false,
            confirmedAt: null,
            source: nextStyleReferenceUrls.length > 0 ? "style_reference" : proposedBrandCard.metadata.source,
            sourceInputs: {
              ...proposedBrandCard.metadata.sourceInputs,
              styleReferenceCount: nextStyleReferenceUrls.length,
              styleReferenceUrls: nextStyleReferenceUrls,
              styleReferenceKeys: canonicalBrandAssetKeys(nextStyleReferenceUrls),
            },
          },
        };
    setBrandCard(nextCard);
    setBrandCardConfirmedAt(null);
    const { error } = await saveProposedBrandCard(nextCard, { confirmedAt: null, source: "user_edit" });
    if (error && !isBrandCardMigrationPending(error.message)) {
      console.warn("[BrandDNA] Could not clear brand identity confirmation:", error.message);
    }
  };

  const confirmBrandIdentity = async () => {
    if (!proposedBrandCard) return;
    if (!hasBrandLookWorkPhoto) {
      toast({
        title: "Add a nail work photo first",
        description: "Confirming Brand Identity needs a sample that uses your real work, not references or demo photos.",
        variant: "destructive",
      });
      return;
    }
    const confirmedAt = new Date().toISOString();
    const confirmedStyleReferenceUrls = normalizeReferenceUrlsForIdentity(brandLookReferenceImages);
    const confirmedStyleReferenceKeys = canonicalBrandAssetKeys(confirmedStyleReferenceUrls);
    const nextCard = {
      ...proposedBrandCard,
      timestamps: { ...proposedBrandCard.timestamps, updatedAt: confirmedAt, confirmedAt },
      metadata: {
        ...proposedBrandCard.metadata,
        source: confirmedStyleReferenceUrls.length > 0 ? "style_reference" : proposedBrandCard.metadata.source,
        confirmed: true,
        confirmedAt,
        updatedAt: confirmedAt,
        sourceInputs: {
          ...proposedBrandCard.metadata.sourceInputs,
          styleReferenceCount: confirmedStyleReferenceUrls.length,
          styleReferenceUrls: confirmedStyleReferenceUrls,
          styleReferenceKeys: confirmedStyleReferenceKeys,
        },
      },
    };
    setBrandIdentityConfirming(true);
    try {
      const { error } = await saveProposedBrandCard(nextCard, { confirmedAt, source: "user_confirmed" });
      if (error) {
        if (isBrandCardMigrationPending(error.message)) {
          toast({
            title: "Brand identity migration pending",
            description: "The preview is ready, but the brand_card columns need to be applied before confirmation can be saved.",
            variant: "destructive",
          });
          return;
        }
        throw error;
      }
      setBrandCard(nextCard);
      setBrandCardConfirmedAt(confirmedAt);
      toast({
        title: "Brand identity confirmed",
        description: "Weekly content will use this saved look until you edit it.",
      });
    } catch (error: unknown) {
      toast({
        title: "Could not confirm brand identity",
        description: sanitizeUserFacingMessage(error instanceof Error ? error.message : "Try again in a moment."),
        variant: "destructive",
      });
    } finally {
      setBrandIdentityConfirming(false);
    }
  };

  const showSavedToast = useCallback(() => {
    if (saveToastTimer.current) clearTimeout(saveToastTimer.current);
    setSaveToastVisible(true);
    saveToastTimer.current = setTimeout(() => {
      setSaveToastVisible(false);
      saveToastTimer.current = null;
    }, 2500);
  }, []);

  useEffect(() => {
    if (currentWorkspace) void loadExistingData();
  }, [currentWorkspace]);

  useEffect(() => {
    if (tourStep === 6) {
      setActiveTab("images");
    }
  }, [tourStep]);

  useEffect(() => {
    const addedLinks: HTMLLinkElement[] = [];
    const fontList = [fontPreference, fonts[0], fonts[1]].filter(Boolean);
    fontList.forEach((font) => {
      if (font && !font.includes("system") && !document.querySelector(`link[href*="${encodeURIComponent(font)}"]`)) {
        const link = document.createElement("link");
        link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}:wght@400;700&display=swap`;
        link.rel = "stylesheet";
        document.head.appendChild(link);
        addedLinks.push(link);
      }
    });
    return () => addedLinks.forEach((l) => l.remove());
  }, [fonts, fontPreference]);

  useEffect(() => {
    const styleRefs = getStyleReferenceUrls(existingImages, existingImageTags);
    setStyleReferenceActiveUrls((prev) => normalizeActiveStyleReferences(prev, styleRefs));
  }, [existingImages, existingImageTags]);

  const loadExistingData = async () => {
    if (!currentWorkspace) return;
    try {
      const { data: settingsData, error: settingsError } = await supabase
        .from("brand_settings")
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .maybeSingle();

      if (settingsError) {
        toast({ title: "Could not load brand settings", description: settingsError.message, variant: "destructive" });
        return;
      }

      if (settingsData) {
        setBrandVibe(settingsData.brand_vibe || "");
        setPrimaryColor(settingsData.primary_colour || "#575464");
        setSecondaryColor(settingsData.secondary_colour || "#f5c88a");
        setAccentColor(settingsData.preferred_on_image_text_colour?.trim() || "");
        setFontPreference(settingsData.font_family || "");
        setIndustry(settingsData.industry || "");
        setBusinessName(resolveBusinessDisplayName(settingsData, currentWorkspace.name));
        setInstagramHandle(formatInstagramForInput(settingsData.instagram_handle));
        setDomain(settingsData.domain || "");
        setHarmonizeImagesEnabled(settingsData.harmonize_images_enabled === true);
        setTaglineText(settingsData.tagline?.trim() || "");
        const summary = settingsData.summary?.trim() || settingsData.about?.trim() || "";
        setOverviewSummary(summary);
        setLayoutFamily(
          LAYOUT_OPTIONS.some((o) => o.id === settingsData.layout_family)
            ? (settingsData.layout_family as string)
            : "editorial-minimal",
        );
        const bv = parseBrandValues(settingsData.brand_values as Json);
        setSelectedAesthetics(bv.aesthetics ?? []);
        setSelectedBrandValues(bv.values ?? []);
        setSelectedTonePills(splitCsvTones(settingsData.tone_of_voice));
        setTone(settingsData.tone || "");

        let kws: string[] = [];
        if (Array.isArray(settingsData.keywords)) {
          kws = settingsData.keywords.filter((k): k is string => typeof k === "string" && k.trim().length > 0);
        }
        setKeywords(kws);
        setAudience(typeof settingsData.audience === "string" ? settingsData.audience : "");
        const flatServices = Array.isArray(settingsData.key_services)
          ? settingsData.key_services.filter((service): service is string => typeof service === "string" && service.trim().length > 0)
          : [];
        const parsedServices = parseServiceMenu(
          settingsData.service_menu,
          flatServices,
          settingsData.most_profitable_service || "",
        );
        const parsedBooking = parseBookingPreferences(settingsData.booking_preferences, {
          booking_link: settingsData.booking_link || "",
          lead_time: settingsData.booking_lead_time || "",
          quiet_periods: settingsData.quiet_periods || "",
        });
        const parsedDefaults = parseCampaignDefaults(settingsData.campaign_defaults, {
          current_offer: settingsData.current_offer || "",
          preferred_goal: settingsData.preferred_content_goal || "",
        });
        const parsedProof = parseProofPoints(settingsData.proof_points);
        setServiceMenu(parsedServices);
        setProofPoints(parsedProof);
        setBookingLink(parsedBooking.booking_link || "");
        setBookingMethod(parsedBooking.preferred_booking_method || "");
        setDefaultCta(parsedBooking.default_cta || "");
        setQuietPeriods(parsedBooking.quiet_periods || "");
        setBookingLeadTime(parsedBooking.lead_time || "");
        setCurrentOffer(parsedDefaults.current_offer || "");
        setOfferTerms(parsedDefaults.offer_terms || "");
        setOfferExpiry(parsedDefaults.offer_expiry || "");
        setMustMentionText((parsedDefaults.must_mention || []).join(", "));
        setAvoidPhrasesText((parsedDefaults.avoid_phrases || []).join(", "));
        setPreferredContentGoal(parsedDefaults.preferred_goal || "");
      }

      const { data: assetsData, error: assetsError } = await supabase
        .from("brand_assets")
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .maybeSingle();

      if (assetsError) {
        toast({ title: "Could not load brand assets", description: assetsError.message, variant: "destructive" });
      }

      if (assetsData) {
        setColours(Array.isArray(assetsData.colours) && assetsData.colours.length ? (assetsData.colours as string[]) : [""]);
        const f = (assetsData.fonts as string[]) || [];
        setFonts(f.length >= 2 ? f : f.length === 1 ? [f[0]!, ""] : ["", ""]);
        setLogoUrl(assetsData.logo_url);
        const images = (assetsData.images as string[]) || [];
        const tags = ((assetsData as { image_tags?: string[] }).image_tags || []) as string[];
        const tagsV2 = alignImageTagsV2ToLegacy(
          images,
          tags,
          (assetsData as { image_tags_v2?: unknown }).image_tags_v2,
        );
        const styleRefs = getStyleReferenceUrls(images, tags);
        const activeStyleRefsRaw =
          ((assetsData as { style_reference_active_urls?: string[] }).style_reference_active_urls as string[]) || [];
        setExistingImages(images);
        setExistingImageTags(tags);
        setExistingImageTagsV2(tagsV2);
        setStyleReferenceActiveUrls(normalizeActiveStyleReferences(activeStyleRefsRaw, styleRefs));
        const cache = (assetsData as { style_profile_cache?: unknown }).style_profile_cache;
        setStyleProfileCache(cache && typeof cache === "object" && !Array.isArray(cache) ? cache as Record<string, unknown> : null);
        const loadedBrandCard = (assetsData as { brand_card?: unknown }).brand_card;
        setBrandCard(
          loadedBrandCard && typeof loadedBrandCard === "object" && !Array.isArray(loadedBrandCard)
            ? loadedBrandCard as BrandCard
            : null,
        );
        setBrandCardConfirmedAt(
          typeof (assetsData as { brand_card_confirmed_at?: unknown }).brand_card_confirmed_at === "string"
            ? (assetsData as { brand_card_confirmed_at: string }).brand_card_confirmed_at
            : null,
        );
        if (!settingsData?.primary_colour && images.length === 0 && (assetsData.colours as string[])?.[0]) {
          setPrimaryColor((assetsData.colours as string[])[0]!);
        }
        if (!settingsData?.secondary_colour && (assetsData.colours as string[])?.[1]) {
          setSecondaryColor((assetsData.colours as string[])[1]!);
        }
        if (!settingsData?.font_family && (assetsData.fonts as string[])?.[0]) {
          setFontPreference((assetsData.fonts as string[])[0]!);
        }
      } else {
        setExistingImages([]);
        setExistingImageTags([]);
        setExistingImageTagsV2([]);
        setStyleReferenceActiveUrls([]);
        setStyleProfileCache(null);
        setBrandCard(null);
        setBrandCardConfirmedAt(null);
      }

      const { data: voiceData, error: voiceError } = await supabase
        .from("brand_voice")
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .maybeSingle();

      if (voiceError) {
        toast({ title: "Could not load brand voice", description: voiceError.message, variant: "destructive" });
      }

      if (voiceData) {
        if (!settingsData?.tagline?.trim()) {
          setTaglineText((prev) => prev || voiceData.bio?.split("\n")[0]?.trim() || "");
        }
        if (!settingsData?.audience?.trim()) {
          setAudience((prev) => prev || voiceData.audience || "");
        }
        if (!Array.isArray(settingsData?.keywords) || settingsData.keywords.length === 0) {
          const vk = (voiceData.keywords || []).filter((k): k is string => typeof k === "string" && k.trim());
          if (vk.length) setKeywords(vk);
        }
        setBio(voiceData.bio || "");
        setTone((t) => t || voiceData.tone || "");
        setCompetitors(
          Array.isArray(voiceData.competitors) && voiceData.competitors.length
            ? voiceData.competitors.filter((c): c is string => typeof c === "string")
            : [""],
        );
      }

      if (settingsData?.layout_family) {
        setBrandVibe(layoutFamilyToBrandVibe(settingsData.layout_family));
      }

      setWebsiteUrl(websitePrefillForGenerate(settingsData?.domain ?? null, currentWorkspace.website_url ?? null));
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  const persistActiveStyleReferences = async (nextActive: string[]) => {
    if (!currentWorkspace) return false;
    const { error } = await upsertBrandAssetsSafe({ style_reference_active_urls: nextActive });
    if (error) {
      toast({ title: "Error", description: "Failed to update active style references", variant: "destructive" });
      return false;
    }
    return true;
  };

  const toggleActiveStyleReference = async (url: string) => {
    const isActive = styleReferenceActiveUrls.includes(url);
    const styleRefs = getStyleReferenceUrls(existingImages, existingImageTags);
    let nextActive: string[];
    if (isActive) nextActive = styleReferenceActiveUrls.filter((e) => e !== url);
    else {
      if (styleReferenceActiveUrls.length >= 3) {
        toast({
          title: "Active references limit reached",
          description: "You can pin up to 3 active style references.",
          variant: "destructive",
        });
        return;
      }
      nextActive = [...styleReferenceActiveUrls, url];
    }
    nextActive = normalizeActiveStyleReferences(nextActive, styleRefs);
    const prev = [...styleReferenceActiveUrls];
    setStyleReferenceActiveUrls(nextActive);
    const ok = await persistActiveStyleReferences(nextActive);
    if (!ok) setStyleReferenceActiveUrls(prev);
    else {
      setStyleReferenceUpdateNeeded(true);
      setBrandCardConfirmedAt(null);
      void clearBrandIdentityConfirmation(undefined, { styleReferenceUrls: nextActive });
    }
  };

  const moveActiveStyleReference = async (url: string, direction: "up" | "down") => {
    const currentIndex = styleReferenceActiveUrls.indexOf(url);
    if (currentIndex === -1) return;
    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= styleReferenceActiveUrls.length) return;
    const nextActive = [...styleReferenceActiveUrls];
    const [item] = nextActive.splice(currentIndex, 1);
    nextActive.splice(targetIndex, 0, item!);
    const prev = [...styleReferenceActiveUrls];
    setStyleReferenceActiveUrls(nextActive);
    const ok = await persistActiveStyleReferences(nextActive);
    if (!ok) setStyleReferenceActiveUrls(prev);
  };

  const removeStyleReference = async (url: string) => {
    if (!currentWorkspace) return;
    const nextImages: string[] = [];
    const nextTags: string[] = [];
    const nextTagsV2: string[][] = [];

    existingImages.forEach((imageUrl, index) => {
      if (imageUrl === url) return;
      nextImages.push(imageUrl);
      nextTags.push(existingImageTags[index] ?? "lifestyle");
      nextTagsV2.push(existingImageTagsV2[index] ?? [existingImageTags[index] ?? "lifestyle"]);
    });

    const nextStyleRefs = getStyleReferenceUrls(nextImages, nextTags);
    const nextActive = normalizeActiveStyleReferences(
      styleReferenceActiveUrls.filter((activeUrl) => activeUrl !== url),
      nextStyleRefs,
    );

    const { error } = await upsertBrandAssetsSafe({
      images: nextImages,
      image_tags: nextTags,
      image_tags_v2: nextTagsV2,
      style_reference_active_urls: nextActive,
    });
    if (error) {
      toast({
        title: "Could not remove style reference",
        description: sanitizeUserFacingMessage(error.message),
        variant: "destructive",
      });
      return;
    }

    setExistingImages(nextImages);
    setExistingImageTags(nextTags);
    setExistingImageTagsV2(nextTagsV2);
    setStyleReferenceActiveUrls(nextActive);
    setStyleReferenceUpdateNeeded(true);
    void clearBrandIdentityConfirmation(undefined, { styleReferenceUrls: nextActive });
    toast({
      title: "Style reference removed",
      description: "Review and confirm the BrandCard draft again when it looks right.",
    });
  };

  const regenerateBrandLook = async (nudge?: BrandLookNudge) => {
    if (!currentWorkspace) return;
    setBrandLookLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-brand-theme", {
        body: { workspaceId: currentWorkspace.id, ...(nudge ? { nudge } : {}) },
      });
      if (error) throw new Error(getEdgeFunctionInvokeError(data, error));
      const theme = (data as { theme?: unknown } | null)?.theme;
      if (theme && typeof theme === "object" && !Array.isArray(theme)) {
        let nextTheme = theme as Record<string, unknown>;
        const activeReturnedStyle = listBrandStyleChoices(nextTheme).find((style) => style.isActive) ?? null;
        const firstReferenceStyle = getBrandStyleCacheEntries(nextTheme).find((style) => style.source === "style_reference");
        if (styleReferenceActiveUrls.length > 0 && firstReferenceStyle && activeReturnedStyle?.source !== "style_reference") {
          nextTheme = setActiveBrandStyleInCache(nextTheme, firstReferenceStyle.id) as Record<string, unknown>;
          const { error: activeStyleError } = await upsertBrandAssetsSafe({
            style_profile_cache: nextTheme as unknown as Json,
            style_profile_cache_updated_at: new Date().toISOString(),
          });
          if (activeStyleError) throw activeStyleError;
        }
        setStyleProfileCache(nextTheme);
        setStyleReferenceUpdateNeeded(false);
        void clearBrandIdentityConfirmation(resolveActiveBrandStyleProfile(nextTheme) as Record<string, unknown>, {
          styleReferenceUrls: styleReferenceActiveUrls,
        });
      }
      toast({
        title: nudge ? "Brand Identity draft nudged" : "Brand Identity draft refreshed",
        description: "Review and confirm this BrandCard draft before weekly generation uses it.",
      });
    } catch (error: unknown) {
      toast({
        title: "Could not update Brand Identity draft",
        description: sanitizeUserFacingMessage(error instanceof Error ? error.message : "Try again in a moment."),
        variant: "destructive",
      });
    } finally {
      setBrandLookLoading(false);
    }
  };

  const selectBrandLookStyle = async (styleId: string) => {
    if (!currentWorkspace) return;
    const nextCache = setActiveBrandStyleInCache(styleProfileCache, styleId);
    if (nextCache === styleProfileCache) return;
    setStyleProfileCache(nextCache as Record<string, unknown>);
    const { error } = await upsertBrandAssetsSafe({
      style_profile_cache: nextCache as unknown as Json,
      style_profile_cache_updated_at: new Date().toISOString(),
    });
    if (error) {
      toast({
        title: "Could not switch Brand Identity draft",
        description: sanitizeUserFacingMessage(error.message),
        variant: "destructive",
      });
      return;
    }
    const activeProfile = resolveActiveBrandStyleProfile(nextCache);
    if (activeProfile && typeof activeProfile === "object" && !Array.isArray(activeProfile)) {
      setStyleReferenceUpdateNeeded(false);
      void clearBrandIdentityConfirmation(activeProfile as Record<string, unknown>, {
        styleReferenceUrls: styleReferenceActiveUrls,
      });
    }
    toast({
      title: "Brand Identity draft switched",
      description: "Review and confirm the selected BrandCard direction when it looks right.",
    });
  };

  const applyLocalBrandLookNudge = async (nudge: BrandLookNudge) => {
    if (!currentWorkspace) return;
    const nextProfile = applyBrandLookNudge(brandLookDisplayProfile, nudge, {
      primaryColor,
      secondaryColor,
      fontFamily: fontPreference || fonts[0] || undefined,
      referenceCount: styleReferenceActiveUrls.length,
    });
    const nextCache = updateActiveBrandStyleProfileInCache(styleProfileCache, nextProfile);
    setStyleProfileCache(nextCache as unknown as Record<string, unknown>);
    const { error } = await upsertBrandAssetsSafe({
      style_profile_cache: nextCache as unknown as Json,
      style_profile_cache_updated_at: nextProfile.generatedAt ?? new Date().toISOString(),
    });
    if (error) {
      toast({
        title: "Could not save Brand Identity draft",
        description: sanitizeUserFacingMessage(error.message),
        variant: "destructive",
      });
      return;
    }
    toast({
      title: "Brand Identity draft updated",
      description: `${nudge === "more_premium" ? "More premium" : nudge.charAt(0).toUpperCase() + nudge.slice(1)} applied. Confirm the BrandCard when it looks right.`,
    });
    void clearBrandIdentityConfirmation(nextProfile as unknown as Record<string, unknown>, {
      styleReferenceUrls: styleReferenceActiveUrls,
    });
  };

  const handleStyleReferenceUpload = async (files: File[]) => {
    if (!currentWorkspace || files.length === 0) return;
    setStyleReferenceUploadLoading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const fileExt = file.name.split(".").pop() ?? "jpg";
        const fileName = `${currentWorkspace.id}/style-references/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from("brand-assets").upload(fileName, file, { upsert: false });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from("brand-assets").getPublicUrl(fileName);
        if (data?.publicUrl) uploadedUrls.push(data.publicUrl);
      }
      if (uploadedUrls.length === 0) throw new Error("No style reference files were uploaded.");
      const nextImages = [...existingImages, ...uploadedUrls];
      const nextTags = [...existingImageTags];
      while (nextTags.length < existingImages.length) nextTags.push("lifestyle");
      const nextTagsV2 = [...existingImageTagsV2];
      while (nextTagsV2.length < existingImages.length) nextTagsV2.push(["hand_lifestyle", "minimal"]);
      for (let i = 0; i < uploadedUrls.length; i++) {
        nextTags.push("style_reference");
        nextTagsV2.push(["style_reference"]);
      }
      const styleRefs = getStyleReferenceUrls(nextImages, nextTags);
      const nextActive = normalizeActiveStyleReferences([...styleReferenceActiveUrls, ...uploadedUrls], styleRefs);
      const { error: updateError } = await upsertBrandAssetsSafe({
        images: nextImages,
        image_tags: nextTags,
        image_tags_v2: nextTagsV2,
        style_reference_active_urls: nextActive,
      });
      if (updateError) throw updateError;
      setExistingImages(nextImages);
      setExistingImageTags(nextTags);
      setExistingImageTagsV2(nextTagsV2);
      setStyleReferenceActiveUrls(nextActive);
      setStyleReferenceUpdateNeeded(true);
      setBrandCardConfirmedAt(null);
      void clearBrandIdentityConfirmation(undefined, { styleReferenceUrls: nextActive });
      toast({
        title: "Style references uploaded",
        description: "Style references added. Update your Brand DNA to apply this look.",
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to upload style reference images";
      toast({ title: "Upload failed", description: message, variant: "destructive" });
    } finally {
      setStyleReferenceUploadLoading(false);
    }
  };

  const uploadBrandImageFiles = async (files: File[], role: "nail_work" | "other_business" = "nail_work") => {
    if (!currentWorkspace || files.length === 0) return;
    const nextUrls = [...existingImages];
    const nextTags = [...existingImageTags];
    let nextV2 = [...existingImageTagsV2];
    let heroEligibleCount = 0;
    try {
      for (const file of files) {
        const fileExt = file.name.split(".").pop();
        const fileName = `${currentWorkspace.id}/images/${Date.now()}-${Math.random()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from("brand-assets").upload(fileName, file);
        if (uploadError) throw uploadError;
        const { data: pub } = supabase.storage.from("brand-assets").getPublicUrl(fileName);
        const publicUrl = pub?.publicUrl;
        if (!publicUrl) continue;
        nextUrls.push(publicUrl);
        let tags = role === "nail_work"
          ? ["context_only", "minimal"]
          : ["other_business", "salon_interior", "context_only"];
        if (role === "nail_work") {
          try {
            const { data: classifyData } = await supabase.functions.invoke("classify-image-tag", {
              body: { imageUrl: publicUrl },
            });
            if (classifyData?.tags && Array.isArray(classifyData.tags)) {
              tags = normalizeUploadedWorkPhotoTagsForHeroPool(classifyData.tags as string[]);
            } else {
              tags = normalizeUploadedWorkPhotoTagsForHeroPool(tags);
            }
          } catch {
            tags = normalizeUploadedWorkPhotoTagsForHeroPool(tags);
          }
        }
        if (role === "nail_work" && tags.some((tag) => ["nail_set", "nail_art", "nail_closeup", "hand_lifestyle", "recent_work", "work_photo"].includes(tag))) {
          heroEligibleCount += 1;
        }
        nextTags.push(tags[0] ?? "hand_lifestyle");
        nextV2.push(tags);
      }
      while (nextV2.length < nextUrls.length) nextV2.push(["hand_lifestyle", "minimal"]);
      nextV2 = nextV2.slice(0, nextUrls.length);
      const styleRefs = getStyleReferenceUrls(nextUrls, nextTags);
      const nextActive = normalizeActiveStyleReferences(styleReferenceActiveUrls, styleRefs);
      const { error } = await upsertBrandAssetsSafe({
        images: nextUrls,
        image_tags: nextTags,
        image_tags_v2: nextV2,
        style_reference_active_urls: nextActive,
      });
      if (error) throw error;
      setExistingImages(nextUrls);
      setExistingImageTags(nextTags);
      setExistingImageTagsV2(nextV2);
      setStyleReferenceActiveUrls(nextActive);
      toast({
        title: role === "nail_work" ? "Photos of your nail work uploaded" : "Business images uploaded",
        description: role === "nail_work"
          ? `${heroEligibleCount} of ${files.length} file(s) added to the hero/content image pool. Non-nail context images were saved outside hero eligibility.`
          : `${files.length} file(s) saved, but excluded from hero post imagery by default.`,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Upload failed";
      toast({ title: "Upload failed", description: message, variant: "destructive" });
    }
  };

  const uploadLogoAssetFiles = async (files: File[]) => {
    if (!currentWorkspace || files.length === 0) return;
    const nextUrls = [...existingImages];
    const nextTags = [...existingImageTags];
    let nextV2 = [...existingImageTagsV2];
    let finalLogoUrl = logoUrl;
    try {
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index]!;
        const fileExt = file.name.split(".").pop() ?? "png";
        const fileName = `${currentWorkspace.id}/logo-assets/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from("brand-assets").upload(fileName, file, { upsert: false });
        if (uploadError) throw uploadError;
        const { data: pub } = supabase.storage.from("brand-assets").getPublicUrl(fileName);
        const publicUrl = pub?.publicUrl;
        if (!publicUrl) continue;
        if (!finalLogoUrl && index === 0) finalLogoUrl = publicUrl;
        nextUrls.push(publicUrl);
        nextTags.push("logo");
        nextV2.push(["logo", "brand_logo"]);
      }
      while (nextV2.length < nextUrls.length) nextV2.push(["logo"]);
      nextV2 = nextV2.slice(0, nextUrls.length);
      const styleRefs = getStyleReferenceUrls(nextUrls, nextTags);
      const nextActive = normalizeActiveStyleReferences(styleReferenceActiveUrls, styleRefs);
      const { error } = await upsertBrandAssetsSafe({
        logo_url: finalLogoUrl,
        images: nextUrls,
        image_tags: nextTags,
        image_tags_v2: nextV2,
        style_reference_active_urls: nextActive,
      });
      if (error) throw error;
      setLogoUrl(finalLogoUrl);
      setExistingImages(nextUrls);
      setExistingImageTags(nextTags);
      setExistingImageTagsV2(nextV2);
      setStyleReferenceActiveUrls(nextActive);
      toast({
        title: "Logo + brand assets uploaded",
        description: `${files.length} file(s) saved as brand elements, not post hero photos.`,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Upload failed";
      toast({ title: "Upload failed", description: message, variant: "destructive" });
    }
  };

  const handleManualSave = async () => {
    if (!currentWorkspace) return;
    setLoading(true);
    try {
      let finalLogoUrl = logoUrl;
      if (logoFile) {
        const fileExt = logoFile.name.split(".").pop();
        const fileName = `${currentWorkspace.id}/logo.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from("brand-assets").upload(fileName, logoFile, { upsert: true });
        if (uploadError) throw uploadError;
        const { data: pub } = supabase.storage.from("brand-assets").getPublicUrl(fileName);
        finalLogoUrl = pub?.publicUrl ?? finalLogoUrl;
      }

      const finalImageUrls = [...existingImages];
      const finalImageTags = [...existingImageTags];
      let finalImageTagsV2 = [...existingImageTagsV2];
      for (const file of imageFiles) {
        const fileExt = file.name.split(".").pop();
        const fileName = `${currentWorkspace.id}/images/${Date.now()}-${Math.random()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from("brand-assets").upload(fileName, file);
        if (!uploadError) {
          const { data: pub } = supabase.storage.from("brand-assets").getPublicUrl(fileName);
          const publicUrl = pub?.publicUrl;
          if (!publicUrl) continue;
          finalImageUrls.push(publicUrl);
          let tags: string[] = ["hand_lifestyle", "minimal"];
          try {
            const { data: classifyData } = await supabase.functions.invoke("classify-image-tag", {
              body: { imageUrl: publicUrl },
            });
            if (classifyData?.tags && Array.isArray(classifyData.tags)) tags = classifyData.tags as string[];
          } catch {
            // keep default
          }
          tags = normalizeUploadedWorkPhotoTagsForHeroPool(tags);
          finalImageTags.push(tags[0] ?? "hand_lifestyle");
          finalImageTagsV2.push(tags);
        }
      }
      while (finalImageTagsV2.length < finalImageUrls.length) finalImageTagsV2.push(["hand_lifestyle", "minimal"]);
      finalImageTagsV2 = finalImageTagsV2.slice(0, finalImageUrls.length);

      const styleRefs = getStyleReferenceUrls(finalImageUrls, finalImageTags);
      const normalizedActiveStyleRefs = normalizeActiveStyleReferences(styleReferenceActiveUrls, styleRefs);

      const derivedVibe = layoutFamilyToBrandVibe(layoutFamily);
      setBrandVibe(derivedVibe);

      const brandValuesPayload: Json = {
        aesthetics: selectedAesthetics,
        values: selectedBrandValues,
      } as unknown as Json;

      const toneJoined = selectedTonePills.length ? selectedTonePills.join(", ") : tone.trim() || null;

      const { error: assetsError } = await upsertBrandAssetsSafe({
        logo_url: finalLogoUrl,
        images: finalImageUrls,
        image_tags: finalImageTags,
        image_tags_v2: finalImageTagsV2,
        style_reference_active_urls: normalizedActiveStyleRefs,
        colours: colours.filter((c) => c.trim()),
        fonts: [fontPreference || fonts[0] || "", fonts[1] || ""].filter((f) => f.trim()),
      });
      if (assetsError) throw assetsError;

      const { error: voiceError } = await supabase.from("brand_voice").upsert(
        {
          workspace_id: currentWorkspace.id,
          tone: toneJoined || tone || null,
          bio: overviewSummary.trim() || bio || null,
          keywords: keywords.filter((k) => k.trim()),
          audience: audience || null,
          competitors: competitors.filter((c) => c.trim()),
        },
        { onConflict: "workspace_id" },
      );
      if (voiceError) throw voiceError;

      const sanitizedCampaignMemory: CampaignMemory = {
        service_menu: sanitizeServiceMenu(serviceMenu),
        proof_points: sanitizeProofPoints(proofPoints),
        booking_preferences: {
          booking_link: bookingLink.trim(),
          default_cta: defaultCta.trim(),
          lead_time: bookingLeadTime.trim(),
          quiet_periods: quietPeriods.trim(),
          preferred_booking_method: bookingMethod.trim(),
        },
        campaign_defaults: {
          preferred_goal: preferredContentGoal,
          current_offer: currentOffer.trim(),
          offer_terms: offerTerms.trim(),
          offer_expiry: offerExpiry.trim(),
          must_mention: splitMemoryList(mustMentionText),
          avoid_phrases: splitMemoryList(avoidPhrasesText),
        },
      };
      const flatMemory = deriveFlatMemory(sanitizedCampaignMemory);

      const settingsPayload = {
          workspace_id: currentWorkspace.id,
          brand_name: (businessName.trim() || currentWorkspace.name || "Brand").trim(),
          brand_vibe: derivedVibe,
          primary_colour: primaryColor || null,
          secondary_colour: secondaryColor || null,
          preferred_on_image_text_colour: accentColor.trim() || null,
          colours: colours.filter((c) => c.trim()),
          font_family: fontPreference || fonts[0] || null,
          fonts: [fontPreference || fonts[0] || "", fonts[1] || ""].filter((f) => f.trim()),
          industry: industry || null,
          business_name: businessName.trim() || null,
          instagram_handle: normalizeInstagramStorage(instagramHandle) || null,
          domain: domain.trim() || null,
          tagline: taglineText.trim() || null,
          summary: overviewSummary.trim() || null,
          layout_family: layoutFamily,
          tone_of_voice: toneJoined,
          brand_values: brandValuesPayload,
          keywords: keywords.filter((k) => k.trim()),
          audience: audience || null,
          location: null,
          booking_link: flatMemory.booking_link,
          key_services: flatMemory.key_services,
          most_profitable_service: flatMemory.most_profitable_service,
          quiet_periods: flatMemory.quiet_periods,
          booking_lead_time: flatMemory.booking_lead_time,
          current_offer: flatMemory.current_offer,
          preferred_content_goal: flatMemory.preferred_content_goal,
          service_menu: sanitizedCampaignMemory.service_menu as unknown as Json,
          proof_points: sanitizedCampaignMemory.proof_points as unknown as Json,
          booking_preferences: sanitizedCampaignMemory.booking_preferences as unknown as Json,
          campaign_defaults: sanitizedCampaignMemory.campaign_defaults as unknown as Json,
          harmonize_images_enabled: harmonizeImagesEnabled,
          memory_updated_at: new Date().toISOString(),
        };

      let settingsError = (
        await supabase.from("brand_settings").upsert(settingsPayload, { onConflict: "workspace_id" })
      ).error;
      if (settingsError?.code === "42703" || settingsError?.message?.toLowerCase().includes("schema cache")) {
        const {
          booking_link: _bookingLink,
          key_services: _keyServices,
          most_profitable_service: _mostProfitableService,
          quiet_periods: _quietPeriods,
          booking_lead_time: _bookingLeadTime,
          current_offer: _currentOffer,
          preferred_content_goal: _preferredContentGoal,
          service_menu: _serviceMenu,
          proof_points: _proofPoints,
          booking_preferences: _bookingPreferences,
          campaign_defaults: _campaignDefaults,
          harmonize_images_enabled: _harmonizeImagesEnabled,
          memory_updated_at: _memoryUpdatedAt,
          ...fallbackSettingsPayload
        } = settingsPayload;
        settingsError = (
          await supabase.from("brand_settings").upsert(fallbackSettingsPayload, { onConflict: "workspace_id" })
        ).error;
        if (!settingsError) {
          toast({
            title: "Business Memory migration pending",
            description: "Brand DNA saved, but the new Business Memory fields need the latest migration before they persist.",
            variant: "destructive",
          });
        }
      }
      if (settingsError) throw settingsError;

      await refreshWorkspaces();
      setLogoFile(null);
      setImageFiles([]);
      setStyleReferenceActiveUrls(normalizedActiveStyleRefs);
      const preservedConfirmedAt =
        brandCardConfirmedAt && brandCardMatchesActiveStyleReferences(brandCard, normalizedActiveStyleRefs)
          ? brandCardConfirmedAt
          : null;
      const savedProfileCard = buildBrandCardFromVisualProfile({
        workspaceId: currentWorkspace.id,
        profile: brandLookDisplayProfile,
        brandName: businessName || currentWorkspace.name || "Your brand",
        logoUrl: finalLogoUrl,
        primaryColor,
        secondaryColor,
        fontFamily: fontPreference || fonts[0] || undefined,
        referenceCount: normalizedActiveStyleRefs.length,
        styleReferenceUrls: normalizedActiveStyleRefs,
        styleReferenceKeys: canonicalBrandAssetKeys(normalizedActiveStyleRefs),
        workPhotoCount: finalImageUrls.filter((url, index) => {
          const tags = [finalImageTags[index] || "", ...(Array.isArray(finalImageTagsV2[index]) ? finalImageTagsV2[index] as string[] : [])];
          return tags.some((tag) => ["nail_set", "recent_work", "work_photo", "hand_lifestyle"].includes(String(tag).toLowerCase()));
        }).length,
        logoAssetCount: finalLogoUrl ? 1 : 0,
        confirmedAt: preservedConfirmedAt,
        preferredLayoutStyle: layoutFamily,
        avoid: splitMemoryList(avoidPhrasesText),
        phase1BrandCardTokens: phase1BrandCardTokensFromThemeCache(styleProfileCache),
      });
      setBrandCard(savedProfileCard);
      setBrandCardConfirmedAt(preservedConfirmedAt);
      const { error: saveCardError } = await saveProposedBrandCard(savedProfileCard, {
        confirmedAt: preservedConfirmedAt,
        source: preservedConfirmedAt ? "user_confirmed" : "user_edit",
      });
      if (saveCardError && !isBrandCardMigrationPending(saveCardError.message)) {
        throw saveCardError;
      }
      await loadExistingData();
      showSavedToast();
      toast({ title: "Saved", description: "Brand DNA updated." });

      // Fire-and-forget: regenerate the brand theme cache in the background.
      // No await — the user is not blocked while AI generation runs (~5s).
      // This is seed analysis only. It may refresh the on-screen draft for
      // unconfirmed identities, but it must not write brand_card or clear
      // brand_card_confirmed_at without an explicit user confirmation/edit.
      void supabase.functions
        .invoke("generate-brand-theme", {
          body: { workspaceId: currentWorkspace.id },
        })
        .then(({ data, error }) => {
          if (error) {
            toast({
              title: "Theme generation failed",
              description: "Your brand settings were saved, but the visual theme couldn't be refreshed. Try saving again.",
              variant: "destructive",
            });
          } else {
            const theme = (data as { theme?: unknown } | null)?.theme;
            if (theme && typeof theme === "object" && !Array.isArray(theme)) {
              setStyleProfileCache(theme as Record<string, unknown>);
              const activeProfile = resolveActiveBrandStyleProfile(theme);
              if (activeProfile && typeof activeProfile === "object" && !Array.isArray(activeProfile)) {
                const refreshedCard = buildBrandCardFromVisualProfile({
                  workspaceId: currentWorkspace.id,
                  profile: activeProfile as Record<string, unknown>,
                  brandName: businessName || currentWorkspace.name || "Your brand",
                  logoUrl: finalLogoUrl,
                  primaryColor,
                  secondaryColor,
                        fontFamily: fontPreference || fonts[0] || undefined,
                        referenceCount: normalizedActiveStyleRefs.length,
                        styleReferenceUrls: normalizedActiveStyleRefs,
                        styleReferenceKeys: canonicalBrandAssetKeys(normalizedActiveStyleRefs),
                        workPhotoCount: finalImageUrls.filter((url, index) => {
                    const tags = [finalImageTags[index] || "", ...(Array.isArray(finalImageTagsV2[index]) ? finalImageTagsV2[index] as string[] : [])];
                    return tags.some((tag) => ["nail_set", "recent_work", "work_photo", "hand_lifestyle"].includes(String(tag).toLowerCase()));
                  }).length,
                  logoAssetCount: finalLogoUrl ? 1 : 0,
                  confirmedAt: null,
                  preferredLayoutStyle: layoutFamily,
                  avoid: splitMemoryList(avoidPhrasesText),
                  phase1BrandCardTokens: phase1BrandCardTokensFromThemeCache(theme),
                });
                if (!brandIdentityConfirmed) {
                  setBrandCard(refreshedCard);
                }
              }
            }
            toast({
              title: "Reference analysis updated",
              description: "Review the Brand Identity preview and confirm the BrandCard when it looks right.",
            });
          }
        });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to save Brand DNA";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (!confirm("Discard unsaved changes and reload your last saved Brand DNA from the server?")) return;
    void loadExistingData();
  };

  const handleAISetup = async () => {
    if (!currentWorkspace || (!websiteUrl && !brandDescription)) {
      toast({
        title: "Error",
        description: "Please provide either a website URL or brand description",
        variant: "destructive",
      });
      return;
    }
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-brand-dna", {
        body: {
          workspace_id: currentWorkspace.id,
          website_url: websiteUrl || null,
          brand_description: brandDescription || null,
        },
      });
      if (error) throw new Error(getEdgeFunctionInvokeError(data, error));
      if (data?.error) throw new Error(String(data.error));
      if (websiteUrl.trim()) {
        const trimmed = websiteUrl.trim();
        const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
        const { error: wsError } = await supabase
          .from("workspaces")
          .update({ website_url: normalizedUrl })
          .eq("id", currentWorkspace.id);
        if (wsError) {
          console.error("Failed to save website URL:", wsError.message);
        }
      }
      if (data) {
        if (data.brand_vibe) setBrandVibe(data.brand_vibe);
        if (data.business_name) setBusinessName(data.business_name);
        if (data.instagram_handle) setInstagramHandle(formatInstagramForInput(String(data.instagram_handle)));
        if (data.industry) setIndustry(data.industry);
        if (data.font_family) setFontPreference(data.font_family);
        if (data.primary_colour) setPrimaryColor(data.primary_colour);
        if (data.secondary_colour) setSecondaryColor(data.secondary_colour);
        if (data.tone_of_voice || data.tone) {
          const t = (data.tone_of_voice || data.tone) as string;
          setTone(t);
          setSelectedTonePills(splitCsvTones(t));
        }
      }
      await new Promise((r) => setTimeout(r, 500));
      await loadExistingData();
      await refreshWorkspaces();

      const scrapedImages = Array.isArray(data?.images) ? (data.images as string[]).filter(Boolean) : [];
      if (scrapedImages.length > 0) {
        deferBrandImageTagging(currentWorkspace.id, scrapedImages);
      }

      toast({ title: "Success", description: "Brand DNA updated — data refreshed." });
    } catch (error: unknown) {
      const message = sanitizeUserFacingMessage(
        error instanceof Error ? error.message : "Failed to generate Brand DNA",
      );
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setAiLoading(false);
    }
  };

  const styleReferenceSourceEntries = useMemo<BrandAssetImageSourceEntry[]>(() => {
    const byUrl = new Map<string, BrandAssetImageSourceEntry>();
    for (const entry of imageSourceBuckets.style_reference) {
      byUrl.set(entry.url, entry);
    }
    for (const url of styleReferenceActiveUrls) {
      if (byUrl.has(url)) continue;
      const existingIndex = existingImages.indexOf(url);
      byUrl.set(url, {
        url,
        index: existingIndex >= 0 ? existingIndex : byUrl.size,
        tags: ["style_reference", "active_reference"],
        role: "style_reference",
      });
    }
    return Array.from(byUrl.values());
  }, [existingImages, imageSourceBuckets.style_reference, styleReferenceActiveUrls]);
  const activeStyleReferenceCount = styleReferenceActiveUrls.length;
  const totalStyleReferenceCount = styleReferenceSourceEntries.length;
  const styleReferenceInfluenceLabel = brandIdentityNeedsReferenceUpdate
    ? "Style references added; update Brand DNA"
    : activeStyleUsesReference && activeBrandLookStyle?.label
      ? activeBrandLookStyle.label
      : activeProfileIsReferenceLed && activeStyleReferenceCount > 0
        ? `${activeStyleReferenceCount} active style reference${activeStyleReferenceCount === 1 ? "" : "s"}`
      : activeStyleReferenceCount > 0
        ? "Not applied yet"
        : "None";
  const brandCardPreviewRows = [
    { label: "Nail photo count", value: String(imageSourceBuckets.nail_work.length) },
    {
      label: "Style reference count",
      value: totalStyleReferenceCount > 0
        ? `${activeStyleReferenceCount} active / ${totalStyleReferenceCount} uploaded`
        : "0",
    },
    { label: "Logo / asset count", value: String(logoAssetCount) },
    {
      label: "Extracted colours",
      value: brandLookSwatches.map((swatch) => swatch.value).join(" / "),
    },
    {
      label: "Style direction",
      value: VISUAL_WORLD_LABELS[String(brandLookDisplayProfile.visualWorldId || "")]
        || String(brandLookDisplayProfile.layoutMood || "Clean premium"),
    },
    {
      label: "Typography category",
      value: proposedBrandCard?.typography.headingCategory.replace(/-/g, " ") || String(brandLookDisplayProfile.headingStyle || "modern medium").replace(/-/g, " "),
    },
    {
      label: "Image treatment",
      value: [
        proposedBrandCard?.photo.brightness,
        proposedBrandCard?.photo.contrast,
        String(brandLookDisplayProfile.imageFrameStyle || "").replace(/-/g, " "),
      ].filter(Boolean).join(" / ") || "Not set",
    },
    {
      label: "Layout style",
      value: String(proposedBrandCard?.preferredLayoutStyle || brandLookDisplayProfile.layoutMood || layoutFamily).replace(/-/g, " "),
    },
    {
      label: "Tone / brand notes",
      value: selectedTonePills.length
        ? selectedTonePills.join(", ")
        : overviewSummary || tone || brandLookStyleItems.slice(0, 2).join(", ") || "Not set",
    },
    { label: "References influencing style", value: styleReferenceInfluenceLabel },
    { label: "Hero imagery source", value: "Photos of your nail work" },
    { label: "Style-only source", value: "Style references" },
  ];

  const renderImageSourceSection = (
    options: {
      title: string;
      helper: string;
      countLabel: string;
      entries: BrandAssetImageSourceEntry[];
      uploadLabel: string;
	      inputRef: RefObject<HTMLInputElement>;
	      onFiles: (files: File[]) => void;
	      onRemove?: (entry: BrandAssetImageSourceEntry) => void;
	    },
  ) => (
    <section className="bdp-source-section">
      <div className="bdp-img-tab-header">
        <div>
          <span className="bdp-img-card-title">{options.title}</span>
          <p className="bdp-source-helper">{options.helper}</p>
        </div>
        <span className="bdp-img-count">{options.countLabel}</span>
      </div>
      <input
        ref={options.inputRef}
        type="file"
        accept="image/*"
        multiple
        className="bdp-hidden-input"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          options.onFiles(files);
          e.currentTarget.value = "";
        }}
      />
      <div className="bdp-img-grid">
        <button type="button" className="bdp-upload-tile" onClick={() => options.inputRef.current?.click()}>
          <span className="bdp-upload-icon">↑</span>
          <span className="bdp-upload-label">
            Upload
            <br />
            {options.uploadLabel}
          </span>
        </button>
	        {options.entries.map((entry) => (
	          <div
	            key={`${entry.url}-${entry.index}`}
	            className="bdp-img-tile sq"
	            style={{ backgroundImage: `url(${JSON.stringify(entry.url)})` }}
	            role="img"
	            aria-label={`${options.title} ${entry.index + 1}`}
	          >
	            {options.onRemove ? (
	              <button
	                type="button"
	                className="bdp-img-remove-btn"
	                aria-label={`Remove ${options.title.toLowerCase()} ${entry.index + 1}`}
	                onClick={() => options.onRemove?.(entry)}
	              >
	                <Trash2 className="h-3.5 w-3.5" />
	              </button>
	            ) : null}
	          </div>
	        ))}
      </div>
    </section>
  );

  return (
    <AppLayout mainPadding={false}>
      <div className="brand-dna-page flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-3 sm:px-5">
        <div className="brand-dna-page-shell mx-auto w-full max-w-[1200px]">
          <div className="bdp-page-top" data-tour="brand-header">
            <div className="bdp-page-top-title">Your Brand DNA</div>
            <div className="bdp-page-top-sub">
              This is the pulse of your brand. toggled. uses it to create on-brand content that feels unmistakably you.
            </div>
          </div>

          <div className="bdp-tab-shell mx-auto w-full">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="bdp-tabs flex min-h-0 flex-1 flex-col">
              <TabsList className="bdp-tab-list">
                <TabsTrigger value="overview" className="bdp-tab-trigger">
                  Business Overview
                </TabsTrigger>
                <TabsTrigger value="images" className="bdp-tab-trigger" data-tour="brand-images-tab">
                  Images
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="bdp-tab-panel">
                <div className="bdp-tab-panel-inner">
                  <div className="bdp-icard">
                    <div className="bdp-biz-name">{businessName || "Your business"}</div>
                    <div className="bdp-biz-url">🔗 {displayDomain(domain) || "add your website"}</div>
                    <div className="bdp-fields-grid">
                      <div className="bdp-field-group full">
                        <div className="bdp-field-label">business name</div>
                        <input
                          className="bdp-field-input"
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                        />
                      </div>
                      <div className="bdp-field-group">
                        <div className="bdp-field-label">instagram</div>
                        <input
                          className="bdp-field-input"
                          value={instagramHandle}
                          onChange={(e) => setInstagramHandle(e.target.value)}
                          placeholder="@handle"
                        />
                      </div>
                      <div className="bdp-field-group">
                        <div className="bdp-field-label">website / domain</div>
                        <input
                          className="bdp-field-input"
                          value={domain}
                          onChange={(e) => setDomain(e.target.value)}
                          placeholder="nailsbysofia.co.uk"
                        />
                      </div>
                    </div>

                    <div className="bdp-generate-compact">
                      <div className="bdp-generate-title">Regenerate from your website</div>
                      <div className="bdp-generate-row">
                        <Input
                          type="text"
                          placeholder="www.example.com"
                          value={websiteUrl}
                          onChange={(e) => setWebsiteUrl(e.target.value)}
                          className="bdp-field-input flex-1 min-w-[160px]"
                        />
                        <Button
                          type="button"
                          onClick={() => void handleAISetup()}
                          disabled={aiLoading || (!websiteUrl.trim() && !brandDescription.trim())}
                        >
                          {aiLoading ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Generating…
                            </>
                          ) : (
                            "Analyse my brand"
                          )}
                        </Button>
                      </div>
                      <textarea
                        className="bdp-overview bdp-generate-desc"
                        rows={2}
                        placeholder="Optional: describe your brand if you have no URL…"
                        value={brandDescription}
                        onChange={(e) => setBrandDescription(e.target.value)}
                      />
                    </div>
                  </div>

                  <div data-tour="brand-colours">
                  <div className="bdp-icard">
                    <div className="bdp-icard-label">Logo</div>
                    <div className="bdp-logo-row">
                      {logoUrl ? <img src={logoUrl} alt="Logo" /> : null}
                      <input ref={logoInputRef} type="file" accept="image/*" className="bdp-hidden-input" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} />
                      <Button type="button" variant="outline" size="sm" onClick={() => logoInputRef.current?.click()}>
                        Choose logo
                      </Button>
                      {logoFile ? <span className="bdp-compact">{logoFile.name}</span> : null}
                    </div>
                  </div>

                  <div className="bdp-two-col">
                    <div className="bdp-icard">
                      <div className="bdp-icard-label">Colours</div>
                      <div className="bdp-colours-row">
                        <div className="bdp-colour-item">
                          <label htmlFor="colour-primary" className="bdp-colour-circle" style={{ background: primaryColor }} />
                          <input
                            id="colour-primary"
                            type="color"
                            className="bdp-hidden-input"
                            value={primaryColor}
                            onChange={(e) => setPrimaryColor(e.target.value)}
                          />
                          <div className="bdp-colour-clabel">primary</div>
                          <input
                            className="bdp-colour-chex"
                            value={primaryColor}
                            onChange={(e) => setPrimaryColor(e.target.value)}
                            aria-label="primary hex"
                          />
                        </div>
                        <div className="bdp-colour-item">
                          <label htmlFor="colour-secondary" className="bdp-colour-circle" style={{ background: secondaryColor }} />
                          <input
                            id="colour-secondary"
                            type="color"
                            className="bdp-hidden-input"
                            value={secondaryColor}
                            onChange={(e) => setSecondaryColor(e.target.value)}
                          />
                          <div className="bdp-colour-clabel">secondary</div>
                          <input
                            className="bdp-colour-chex"
                            value={secondaryColor}
                            onChange={(e) => setSecondaryColor(e.target.value)}
                            aria-label="secondary hex"
                          />
                        </div>
                        {accentColor.trim() ? (
                          <div className="bdp-colour-item">
                            <label htmlFor="colour-accent" className="bdp-colour-circle" style={{ background: accentColor }} />
                            <input
                              id="colour-accent"
                              type="color"
                              className="bdp-hidden-input"
                              value={accentColor}
                              onChange={(e) => setAccentColor(e.target.value)}
                            />
                            <div className="bdp-colour-clabel">on-image text</div>
                            <input
                              className="bdp-colour-chex"
                              value={accentColor}
                              onChange={(e) => setAccentColor(e.target.value)}
                              aria-label="on-image text colour hex"
                            />
                            <button type="button" className="bdp-accent-remove" onClick={() => setAccentColor("")}>
                              remove
                            </button>
                          </div>
                        ) : (
                          <div className="bdp-colour-item bdp-colour-item-add">
                            <button type="button" className="bdp-add-accent-btn" onClick={() => setAccentColor("#c8f53c")}>
                              + optional on-image text colour
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="bdp-icard">
                      <div className="bdp-icard-label">Fonts</div>
                      <div className="bdp-fonts-row">
                        <div className="bdp-font-item">
                          <div className="bdp-font-preview" style={{ fontFamily: fontPreference || "DM Sans" }}>
                            Aa
                          </div>
                          <select
                            className="bdp-field-input text-center"
                            value={fontPreference}
                            onChange={(e) => {
                              const v = e.target.value;
                              setFontPreference(v);
                              setFonts((f) => {
                                const n = [...f];
                                n[0] = v;
                                return n;
                              });
                            }}
                          >
                            <option value="">— choose —</option>
                            {GOOGLE_FONTS.map((f) => (
                              <option key={f} value={f}>{f}</option>
                            ))}
                          </select>
                          <div className="bdp-font-name">primary</div>
                        </div>
                        <div className="bdp-font-item">
                          <div className="bdp-font-preview" style={{ fontFamily: fonts[1] || "DM Sans", fontWeight: 300 }}>
                            Aa
                          </div>
                          <select
                            className="bdp-field-input text-center"
                            value={fonts[1] ?? ""}
                            onChange={(e) =>
                              setFonts((f) => {
                                const n = [...f];
                                n[1] = e.target.value;
                                return n;
                              })
                            }
                          >
                            <option value="">— none —</option>
                            {GOOGLE_FONTS.map((f) => (
                              <option key={f} value={f}>{f}</option>
                            ))}
                          </select>
                          <div className="bdp-font-name">secondary</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  </div>

                  <div className="bdp-icard">
                    <div className="bdp-icard-label">Tagline</div>
                    <textarea className="bdp-tagline" rows={3} value={taglineText} onChange={(e) => setTaglineText(e.target.value)} />
                  </div>

                  <div className="bdp-icard">
                    <div className="bdp-icard-label">Brand personality</div>
                    <div className="bdp-personality-group">
                      <div className="bdp-personality-sub-label">Aesthetic</div>
                      <div className="bdp-pills">
                        {AESTHETIC_OPTIONS.map((pill) => {
                          const on = selectedAesthetics.some((x) => x.toLowerCase() === pill.toLowerCase());
                          return (
                            <button
                              key={pill}
                              type="button"
                              className={`bdp-pill ${on ? "on" : "soft"}`}
                              onClick={() =>
                                setSelectedAesthetics((prev) =>
                                  toggleInList(prev, pill, (a, b) => a.toLowerCase() === b.toLowerCase()),
                                )
                              }
                            >
                              {pill}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="bdp-personality-group">
                      <div className="bdp-personality-sub-label">Tone of voice</div>
                      <div className="bdp-pills">
                        {TONE_PILL_OPTIONS.map((pill) => {
                          const on = selectedTonePills.includes(pill);
                          return (
                            <button
                              key={pill}
                              type="button"
                              className={`bdp-pill ${on ? "on" : "soft"}`}
                              onClick={() => setSelectedTonePills((prev) => toggleInList(prev, pill, (a, b) => a === b))}
                            >
                              {pill}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="bdp-icard">
                    <div className="bdp-icard-label">Brand values</div>
                    <div className="bdp-pills">
                      {BRAND_VALUE_OPTIONS.map((pill) => {
                        const on = selectedBrandValues.includes(pill);
                        return (
                          <button
                            key={pill}
                            type="button"
                            className={`bdp-pill ${on ? "on" : "soft"}`}
                            onClick={() => setSelectedBrandValues((prev) => toggleInList(prev, pill, (a, b) => a === b))}
                          >
                            {pill}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bdp-icard">
                    <div className="bdp-icard-label">Business overview</div>
                    <textarea
                      className="bdp-overview"
                      value={overviewSummary}
                      onChange={(e) => setOverviewSummary(e.target.value)}
                      placeholder="Describe your business…"
                    />
                  </div>

                  <div className="bdp-icard">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="bdp-icard-label">Campaign Memory</div>
                        <p className="bdp-style-ref-mini">
                          Services, booking rules, offers, and proof Toggled can reuse when Radar plans campaigns.
                        </p>
                      </div>
                      <Badge variant={memoryStatus === "needs_basics" ? "outline" : "default"}>
                        {memoryStatusText.label}
                      </Badge>
                    </div>
                    <p className="bdp-style-ref-mini">{memoryStatusText.helper}</p>

                    <div className="mt-4 rounded-[var(--radius)] border border-border bg-muted/35 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                            What Toggled will use
                          </div>
                          <p className="mt-1 text-sm leading-5 text-foreground">
                            {campaignMemoryTrust.readyCount} of {campaignMemoryTrust.totalCount} brand signals are ready for generated packs.
                          </p>
                        </div>
                        {campaignMemoryTrust.missing.length > 0 ? (
                          <Badge variant="outline" className="rounded-full">
                            {campaignMemoryTrust.missing.length} missing
                          </Badge>
                        ) : (
                          <Badge className="rounded-full">Generation ready</Badge>
                        )}
                      </div>

                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        {campaignMemoryTrust.signals.map((signal) => (
                          <div
                            key={signal.key}
                            className={`rounded-md border p-3 ${
                              signal.complete
                                ? "border-border bg-background/80"
                                : "border-dashed border-border bg-background/55"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-foreground">{signal.label}</div>
                                <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                                  {signal.value}
                                </p>
                              </div>
                              <span
                                className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                                  signal.complete ? "bg-primary" : "bg-muted-foreground/35"
                                }`}
                                aria-hidden
                              />
                            </div>
                            <p className="mt-2 text-[11px] leading-4 text-muted-foreground">{signal.helper}</p>
                          </div>
                        ))}
                      </div>

                      {campaignMemoryTrust.missing.length > 0 ? (
                        <p className="mt-3 text-xs leading-5 text-muted-foreground">
                          Fill the missing pieces below to make captions, CTAs, and creative style more specific.
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-4 space-y-5">
                      <div>
                        <div className="bdp-icard-label">Booking</div>
                        <div className="bdp-fields-grid">
                          <div className="bdp-field-group full">
                            <div className="bdp-field-label">booking link</div>
                            <input
                              className="bdp-field-input"
                              value={bookingLink}
                              onChange={(e) => setBookingLink(e.target.value)}
                              placeholder="https://..."
                            />
                          </div>
                          <div className="bdp-field-group">
                            <div className="bdp-field-label">booking method</div>
                            <input
                              className="bdp-field-input"
                              value={bookingMethod}
                              onChange={(e) => setBookingMethod(e.target.value)}
                              placeholder="DM, Fresha, website"
                            />
                          </div>
                          <div className="bdp-field-group">
                            <div className="bdp-field-label">default CTA</div>
                            <input
                              className="bdp-field-input"
                              value={defaultCta}
                              onChange={(e) => setDefaultCta(e.target.value)}
                              placeholder="Book via the link in bio"
                            />
                          </div>
                          <div className="bdp-field-group">
                            <div className="bdp-field-label">booking lead time</div>
                            <input
                              className="bdp-field-input"
                              value={bookingLeadTime}
                              onChange={(e) => setBookingLeadTime(e.target.value)}
                              placeholder="same week, 2 weeks ahead"
                            />
                          </div>
                          <div className="bdp-field-group">
                            <div className="bdp-field-label">quiet days / months</div>
                            <input
                              className="bdp-field-input"
                              value={quietPeriods}
                              onChange={(e) => setQuietPeriods(e.target.value)}
                              placeholder="Tuesdays, late August"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <div className="bdp-icard-label">Services</div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setServiceMenu((prev) => [...prev, { name: "", seasonal_tags: [] }])}
                          >
                            Add service
                          </Button>
                        </div>
                        <div className="space-y-3">
                          {(serviceMenu.length ? serviceMenu : [{ name: "", seasonal_tags: [] }]).map((service, index) => (
                            <div key={`${service.name}-${index}`} className="rounded-md border border-border/70 p-3">
                              <div className="bdp-fields-grid">
                                <div className="bdp-field-group">
                                  <div className="bdp-field-label">service</div>
                                  <input
                                    className="bdp-field-input"
                                    value={service.name}
                                    onChange={(e) => {
                                      if (!serviceMenu.length) setServiceMenu([{ ...service, name: e.target.value }]);
                                      else updateServiceMenuItem(index, { name: e.target.value });
                                    }}
                                    placeholder="BIAB refresh"
                                  />
                                </div>
                                <div className="bdp-field-group">
                                  <div className="bdp-field-label">category</div>
                                  <input
                                    className="bdp-field-input"
                                    value={service.category || ""}
                                    onChange={(e) => updateServiceMenuItem(index, { category: e.target.value })}
                                    placeholder="Nails, brows, skin"
                                  />
                                </div>
                                <div className="bdp-field-group">
                                  <div className="bdp-field-label">price from</div>
                                  <input
                                    className="bdp-field-input"
                                    value={service.price_from || ""}
                                    onChange={(e) => updateServiceMenuItem(index, { price_from: e.target.value })}
                                    placeholder="£35"
                                  />
                                </div>
                                <div className="bdp-field-group">
                                  <div className="bdp-field-label">duration</div>
                                  <input
                                    className="bdp-field-input"
                                    value={service.duration || ""}
                                    onChange={(e) => updateServiceMenuItem(index, { duration: e.target.value })}
                                    placeholder="60 mins"
                                  />
                                </div>
                                <div className="bdp-field-group full">
                                  <div className="bdp-field-label">description</div>
                                  <input
                                    className="bdp-field-input"
                                    value={service.description || ""}
                                    onChange={(e) => updateServiceMenuItem(index, { description: e.target.value })}
                                    placeholder="What clients book this for"
                                  />
                                </div>
                                <div className="bdp-field-group">
                                  <div className="bdp-field-label">best for</div>
                                  <input
                                    className="bdp-field-input"
                                    value={service.best_for || ""}
                                    onChange={(e) => updateServiceMenuItem(index, { best_for: e.target.value })}
                                    placeholder="holiday prep, growth, low maintenance"
                                  />
                                </div>
                                <div className="bdp-field-group">
                                  <div className="bdp-field-label">tags</div>
                                  <input
                                    className="bdp-field-input"
                                    value={(service.seasonal_tags || []).join(", ")}
                                    onChange={(e) => updateServiceMenuItem(index, { seasonal_tags: splitMemoryList(e.target.value) })}
                                    placeholder="holiday prep, payday, proof"
                                  />
                                </div>
                              </div>
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(service.priority)}
                                    onChange={(e) => updateServiceMenuItem(index, { priority: e.target.checked })}
                                  />
                                  Priority / most profitable
                                </label>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setServiceMenu((prev) => prev.filter((_, itemIndex) => itemIndex !== index))}
                                >
                                  Remove
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="bdp-icard-label">Current Offer</div>
                        <div className="bdp-fields-grid">
                          <div className="bdp-field-group">
                            <div className="bdp-field-label">offer / priority</div>
                            <input
                              className="bdp-field-input"
                              value={currentOffer}
                              onChange={(e) => setCurrentOffer(e.target.value)}
                              placeholder="£10 off new client sets"
                            />
                          </div>
                          <div className="bdp-field-group">
                            <div className="bdp-field-label">terms</div>
                            <input
                              className="bdp-field-input"
                              value={offerTerms}
                              onChange={(e) => setOfferTerms(e.target.value)}
                              placeholder="New clients only, selected dates"
                            />
                          </div>
                          <div className="bdp-field-group">
                            <div className="bdp-field-label">expiry / deadline</div>
                            <input
                              className="bdp-field-input"
                              value={offerExpiry}
                              onChange={(e) => setOfferExpiry(e.target.value)}
                              placeholder="Ends 30 June"
                            />
                          </div>
                          <div className="bdp-field-group">
                            <div className="bdp-field-label">main content goal</div>
                            <select
                              className="bdp-field-input"
                              value={preferredContentGoal}
                              onChange={(e) => setPreferredContentGoal(e.target.value)}
                            >
                              <option value="">choose a goal</option>
                              {CONTENT_GOAL_OPTIONS.map((goal) => (
                                <option key={goal} value={goal}>
                                  {goal}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <div className="bdp-icard-label">Proof</div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setProofPoints((prev) => [...prev, { title: "", result: "" }])}
                          >
                            Add proof
                          </Button>
                        </div>
                        <div className="space-y-3">
                          {(proofPoints.length ? proofPoints : [{ title: "", result: "" }]).map((point, index) => (
                            <div key={`${point.title}-${index}`} className="rounded-md border border-border/70 p-3">
                              <div className="bdp-fields-grid">
                                <div className="bdp-field-group">
                                  <div className="bdp-field-label">proof title</div>
                                  <input
                                    className="bdp-field-input"
                                    value={point.title}
                                    onChange={(e) => {
                                      if (!proofPoints.length) setProofPoints([{ ...point, title: e.target.value }]);
                                      else updateProofPoint(index, { title: e.target.value });
                                    }}
                                    placeholder="Short nails to BIAB growth"
                                  />
                                </div>
                                <div className="bdp-field-group">
                                  <div className="bdp-field-label">service</div>
                                  <input
                                    className="bdp-field-input"
                                    value={point.service || ""}
                                    onChange={(e) => updateProofPoint(index, { service: e.target.value })}
                                    placeholder="BIAB"
                                  />
                                </div>
                                <div className="bdp-field-group full">
                                  <div className="bdp-field-label">result</div>
                                  <input
                                    className="bdp-field-input"
                                    value={point.result}
                                    onChange={(e) => updateProofPoint(index, { result: e.target.value })}
                                    placeholder="From bitten nails to healthy length in 8 weeks"
                                  />
                                </div>
                                <div className="bdp-field-group full">
                                  <div className="bdp-field-label">notes</div>
                                  <input
                                    className="bdp-field-input"
                                    value={point.notes || ""}
                                    onChange={(e) => updateProofPoint(index, { notes: e.target.value })}
                                    placeholder="Mention consistency, aftercare, or client concern"
                                  />
                                </div>
                              </div>
                              <div className="mt-3 flex justify-end">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setProofPoints((prev) => prev.filter((_, itemIndex) => itemIndex !== index))}
                                >
                                  Remove
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="bdp-icard-label">Content Rules</div>
                        <div className="bdp-fields-grid">
                          <div className="bdp-field-group">
                            <div className="bdp-field-label">must mention</div>
                            <input
                              className="bdp-field-input"
                              value={mustMentionText}
                              onChange={(e) => setMustMentionText(e.target.value)}
                              placeholder="builder gel, patch tests, free parking"
                            />
                          </div>
                          <div className="bdp-field-group">
                            <div className="bdp-field-label">avoid phrases</div>
                            <input
                              className="bdp-field-input"
                              value={avoidPhrasesText}
                              onChange={(e) => setAvoidPhrasesText(e.target.value)}
                              placeholder="beauty prep, don't wait, vibes"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bdp-icard">
                    <div className="bdp-icard-label">Target audience</div>
                    <textarea className="bdp-audience-ta" value={audience} onChange={(e) => setAudience(e.target.value)} />
                  </div>

                  <details className="rounded-[var(--radius)] border border-border bg-card p-4">
                    <summary className="cursor-pointer text-sm font-semibold text-foreground">
                      Brand Identity preview
                    </summary>
                    <div className="mt-4 space-y-4">
                  <div className="bdp-icard">
                    <div className="bdp-icard-label">BrandCard draft</div>
                    <p className="bdp-style-ref-mini">
                      This is the identity draft Toggled will use after confirmation. Photos of your nail work stay as post imagery; references shape style only.
                    </p>
                    {brandIdentityNeedsReferenceUpdate ? (
                      <div className="bdp-brand-update-callout">
                        <div>
                          <div className="bdp-brand-update-title">Style references added</div>
                          <p className="bdp-brand-update-copy">Update your Brand DNA to apply this look to the BrandCard preview before confirming.</p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          disabled={brandLookLoading}
                          onClick={() => void regenerateBrandLook()}
                        >
                          {brandLookLoading ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : null}
                          Update Brand DNA
                        </Button>
                      </div>
                    ) : null}
                    <div className="mt-3 grid gap-3 lg:grid-cols-[0.85fr_1.25fr]">
                      <div className="rounded-[var(--radius)] border border-border bg-muted/40 p-3">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          Style references
                        </div>
                        {brandLookReferenceImages.length > 0 ? (
                          <div className="mt-3 grid grid-cols-3 gap-2">
                            {brandLookReferenceImages.slice(0, 3).map((url, index) => (
                              <div key={`${url}-${index}`} className="overflow-hidden rounded-md border border-border bg-background">
                                <img src={url} alt="" className="aspect-[4/5] w-full object-cover" loading="lazy" />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-3 rounded-md border border-dashed border-border bg-background/70 p-3 text-xs text-muted-foreground">
                            Pin 2-3 style references below so Toggled can learn the visual direction.
                          </div>
                        )}
                        <div className="mt-3 text-[10px] text-muted-foreground">
                          {brandLookReferenceImages.length} pinned style reference{brandLookReferenceImages.length === 1 ? "" : "s"}
                        </div>
                      </div>
                      <div className="rounded-[var(--radius)] border border-border bg-muted/40 p-3">
                        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          BrandCard style direction
                        </div>
                        {brandLookStyleChoices.length > 0 ? (
                          <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            {brandLookStyleChoices.map((style) => (
                              <button
                                key={style.id}
                                type="button"
                                className={[
                                  "flex items-center gap-2 rounded-md border p-2 text-left transition",
                                  style.isActive
                                    ? "border-primary bg-primary/10 text-foreground"
                                    : "border-border bg-background/70 text-muted-foreground hover:border-primary/50 hover:text-foreground",
                                ].join(" ")}
                                onClick={() => void selectBrandLookStyle(style.id)}
                              >
                                {style.referenceUrl ? (
                                  <img src={style.referenceUrl} alt="" className="h-9 w-9 shrink-0 rounded object-cover" loading="lazy" />
                                ) : (
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-muted text-[10px] font-semibold uppercase text-muted-foreground">
                                    Aa
                                  </span>
                                )}
                                <span className="min-w-0">
                                  <span className="flex min-w-0 items-center gap-1.5">
                                    <span className="block truncate text-xs font-semibold">{style.label}</span>
                                    {style.isActive ? (
                                      <Badge variant="secondary" className="shrink-0 rounded-full px-1.5 py-0 text-[9px]">
                                        Selected
                                      </Badge>
                                    ) : null}
                                  </span>
                                  <span className="block truncate text-[10px] capitalize">
                                    {style.source === "brand_defaults" ? "Brand defaults" : "Style reference seed"}
                                  </span>
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : null}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          <Badge variant={brandLookDisplayProfile.referenceConflict === "major" ? "destructive" : "secondary"} className="rounded-full text-[10px]">
                            {brandLookConfidenceLabel}
                          </Badge>
                          {brandLookStyleItems.slice(0, 5).map((item) => (
                            <Badge key={item} variant="outline" className="rounded-full text-[10px] capitalize">
                              {item}
                            </Badge>
                          ))}
                        </div>
                        {brandLookDisplayProfile.referenceConflict === "major" && Array.isArray(brandLookDisplayProfile.referenceDirections) && brandLookDisplayProfile.referenceDirections.length > 0 ? (
                          <div className="mt-3 rounded-md border border-border bg-background/70 p-3">
                            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Choose a direction</div>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {brandLookDisplayProfile.referenceDirections.slice(0, 3).map((direction) => (
                                <Badge key={direction} variant="secondary" className="rounded-full text-[10px]">
                                  {direction}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        ) : null}
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {brandLookSwatches.map((swatch) => (
                            <div key={swatch.label} className="flex items-center gap-2 rounded-md bg-background/70 p-2">
                              <span
                                className="h-7 w-7 shrink-0 rounded-full border border-border"
                                style={{ background: swatch.value }}
                              />
                              <span className="min-w-0">
                                <span className="block text-[10px] text-muted-foreground">{swatch.label}</span>
                                <span className="block truncate font-mono text-[10px] text-foreground">{swatch.value}</span>
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 grid gap-1.5 text-xs text-foreground sm:grid-cols-2">
                          <div className="flex justify-between gap-2"><span className="text-muted-foreground">Look</span><span className="font-medium">{VISUAL_WORLD_LABELS[String(brandLookDisplayProfile.visualWorldId || "")] || "Clean premium"}</span></div>
                          <div className="flex justify-between gap-2"><span className="text-muted-foreground">Match</span><span className="font-medium">{Math.round(Number(brandLookDisplayProfile.visualWorldConfidence || brandLookDisplayProfile.confidence || 0))}%</span></div>
                          <div className="flex justify-between gap-2"><span className="text-muted-foreground">Font</span><span className="font-medium" style={{ fontFamily: String(brandLookDisplayProfile.fontFamily || fontPreference || "Inter") }}>{String(brandLookDisplayProfile.fontFamily || fontPreference || "Inter")}</span></div>
                          <div className="flex justify-between gap-2"><span className="text-muted-foreground">Placement</span><span className="font-medium capitalize">{String(brandLookDisplayProfile.textPlacement || "caption-strip").replace(/-/g, " ")}</span></div>
                          <div className="flex justify-between gap-2"><span className="text-muted-foreground">Image style</span><span className="font-medium capitalize">{String(brandLookDisplayProfile.imageFrameStyle || "soft-card").replace(/-/g, " ")}</span></div>
                          <div className="flex justify-between gap-2"><span className="text-muted-foreground">CTA</span><span className="font-medium capitalize">{String(brandLookDisplayProfile.ctaStyle || "pill").replace(/-/g, " ")}</span></div>
                        </div>
                        {influencingStyleReferenceUrls.length > 0 ? (
                          <div className="mt-3 rounded-md border border-border bg-background/70 p-3">
                            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                              References influencing this draft
                            </div>
                            <div className="mt-2 flex gap-2 overflow-x-auto">
                              {influencingStyleReferenceUrls.map((url, index) => (
                                <img
                                  key={`${url}-${index}`}
                                  src={url}
                                  alt=""
                                  className="h-14 w-14 shrink-0 rounded-md object-cover"
                                  loading="lazy"
                                />
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-3">
                      <div className="mb-3 rounded-[var(--radius)] border border-border bg-muted/40 p-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              {brandIdentityConfirmed ? <CheckCircle2 className="h-4 w-4 text-primary" /> : null}
                              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                                Brand identity
                              </div>
                              <Badge variant={brandIdentityConfirmed ? "default" : "secondary"} className="rounded-full text-[10px]">
                                {brandIdentityStatusLabel}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">{brandIdentityStatusDescription}</p>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            disabled={!proposedBrandCard || brandIdentityConfirming || !hasBrandLookWorkPhoto}
                            onClick={() => void confirmBrandIdentity()}
                          >
                            {brandIdentityConfirming ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : null}
                            {!hasBrandLookWorkPhoto
                              ? "Add nail photo to confirm"
                              : brandIdentityConfirmed
                                ? "Confirm again"
                                : "Confirm brand identity"}
                          </Button>
                        </div>
                        {proposedBrandCard ? (
                          <div className="mt-3 grid gap-2 text-xs text-foreground sm:grid-cols-2 lg:grid-cols-4">
                            <div className="rounded-md bg-background/70 p-2">
                              <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Colours</div>
                              <div className="mt-1 font-mono text-[10px]">
                                {proposedBrandCard.palette.background} / {proposedBrandCard.palette.accent}
                              </div>
                            </div>
                            <div className="rounded-md bg-background/70 p-2">
                              <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Type</div>
                              <div className="mt-1 capitalize">
                                {proposedBrandCard.typography.headingCategory.replace(/-/g, " ")}
                              </div>
                            </div>
                            <div className="rounded-md bg-background/70 p-2">
                              <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Photo look</div>
                              <div className="mt-1 capitalize">
                                {proposedBrandCard.photo.brightness} / {proposedBrandCard.photo.contrast}
                              </div>
                            </div>
                            <div className="rounded-md bg-background/70 p-2">
                              <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Avoid</div>
                              <div className="mt-1 truncate">
                                {Array.isArray(brandCard?.metadata?.avoid) && brandCard.metadata.avoid.length
                                  ? brandCard.metadata.avoid.join(", ")
                                  : splitMemoryList(avoidPhrasesText).slice(0, 2).join(", ") || "None set"}
                              </div>
                            </div>
                          </div>
                        ) : null}
                        <div className="mt-3 grid gap-2 text-xs text-foreground sm:grid-cols-2 lg:grid-cols-4">
                          <div className="rounded-md bg-background/70 p-2">
                            <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Hero pool</div>
                            <div className="mt-1 font-medium">{imageSourceBuckets.nail_work.length} nail photo{imageSourceBuckets.nail_work.length === 1 ? "" : "s"}</div>
                          </div>
                          <div className="rounded-md bg-background/70 p-2">
                            <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Style only</div>
                            <div className="mt-1 font-medium">{activeStyleReferenceCount} active reference{activeStyleReferenceCount === 1 ? "" : "s"}</div>
                          </div>
                          <div className="rounded-md bg-background/70 p-2">
                            <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Brand assets</div>
                            <div className="mt-1 font-medium">{logoAssetCount} logo/asset{logoAssetCount === 1 ? "" : "s"}</div>
                          </div>
                          <div className="rounded-md bg-background/70 p-2">
                            <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Excluded by default</div>
                            <div className="mt-1 font-medium">{imageSourceBuckets.other_business.length} salon image{imageSourceBuckets.other_business.length === 1 ? "" : "s"}</div>
                          </div>
                        </div>
                      </div>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                            Toggled interpretation
                          </div>
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            {hasBrandLookWorkPhoto
                              ? "Using photos of your nail work as content, styled from the BrandCard draft."
                              : "Using neutral demo photos for preview only. Add a nail work photo before confirming Brand Identity."}
                          </p>
                        </div>
                        <div className="flex min-w-[210px] items-center justify-between gap-3 rounded-md border border-border bg-background/70 px-3 py-2">
                          <div>
                            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                              Harmonize images
                            </div>
                            <p className="mt-0.5 text-[10px] text-muted-foreground">
                              Apply the saved brand image treatment.
                            </p>
                          </div>
                          <Switch
                            checked={harmonizeImagesEnabled}
                            onCheckedChange={setHarmonizeImagesEnabled}
                            aria-label="Toggle image harmonization"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {brandLookPreviewLayouts.map(({ label, layout }) => (
                            <Button
                              key={layout.type}
                              type="button"
                              size="sm"
                              variant={brandLookPreviewMode === layout.type ? "default" : "outline"}
                              className="h-7 rounded-full px-3 text-[10px]"
                              onClick={() => setBrandLookPreviewMode(layout.type)}
                            >
                              {label}
                            </Button>
                          ))}
                        </div>
                      </div>
                      {selectedBrandLookPreviewLayout ? (
                        <div className="mx-auto max-w-[420px] overflow-hidden rounded-xl border border-border bg-background shadow-sm">
                          <ScaledToggledTemplateCell
                            layout={selectedBrandLookPreviewLayout.layout}
                            theme={brandLookPreviewTheme}
                            templateProps={brandLookPreviewProps}
                          />
                        </div>
                      ) : null}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={brandIdentityNeedsReferenceUpdate ? "default" : "outline"}
                        disabled={brandLookLoading}
                        onClick={() => void regenerateBrandLook()}
                      >
	                        {brandLookLoading ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : null}
	                        Update Brand DNA
	                      </Button>
                      {[
                        { label: "Softer", nudge: "softer" as const },
                        { label: "Bolder", nudge: "bolder" as const },
                        { label: "Cleaner", nudge: "cleaner" as const },
                        { label: "More premium", nudge: "more_premium" as const },
                      ].map((item) => (
                        <Button
                          key={item.nudge}
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={brandLookLoading}
                          onClick={() => void applyLocalBrandLookNudge(item.nudge)}
                        >
                          {item.label}
                        </Button>
                      ))}
                    </div>
	                    <div className="mt-2 text-[10px] text-muted-foreground">
	                      {styleProfileCache?.visualWorldNotes
	                        ? String(styleProfileCache.visualWorldNotes)
	                        : styleProfileCache?.styleNotes
	                          ? String(styleProfileCache.styleNotes)
	                          : "Add style references, then re-analyse for a sharper BrandCard draft."}
	                    </div>
                  </div>

                  <div className="bdp-icard">
                    <div className="bdp-icard-label">Style references</div>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="bdp-hidden-input"
                      disabled={styleReferenceUploadLoading}
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        void handleStyleReferenceUpload(files);
                        e.currentTarget.value = "";
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={styleReferenceUploadLoading}
                      onClick={(e) => (e.currentTarget.previousElementSibling as HTMLInputElement)?.click()}
                    >
                      Upload style references
                    </Button>
                    <p className="bdp-style-ref-mini">Pin up to 3 examples that feel like your brand. Toggled will use them quietly in the background.</p>
	                    {styleReferenceSourceEntries.length > 0 ? (
	                      <div className="bdp-style-ref-grid">
	                        {styleReferenceSourceEntries.map((entry) => {
                          const activeIndex = styleReferenceActiveUrls.indexOf(entry.url);
                          const isActive = activeIndex >= 0;
                          return (
                            <div key={`${entry.url}-${entry.index}`} className="bdp-style-ref-tile">
                              <img src={entry.url} alt="" />
                              <div className="bdp-sr-actions">
                                <Badge variant={isActive ? "default" : "secondary"} className="text-[9px]">
                                  {isActive ? `Active ${activeIndex + 1}` : "ref"}
                                </Badge>
                                <Button type="button" size="sm" className="h-6 px-1 text-[9px]" onClick={() => void toggleActiveStyleReference(entry.url)}>
                                  <Star className="h-3 w-3" />
                                </Button>
                                {isActive && (
                                  <>
                                    <Button type="button" size="icon" variant="outline" className="h-6 w-6" disabled={activeIndex === 0} onClick={() => void moveActiveStyleReference(entry.url, "up")}>
                                      <ArrowUp className="h-3 w-3" />
                                    </Button>
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="outline"
                                      className="h-6 w-6"
                                      disabled={activeIndex === styleReferenceActiveUrls.length - 1}
                                      onClick={() => void moveActiveStyleReference(entry.url, "down")}
                                    >
                                      <ArrowDown className="h-3 w-3" />
	                                    </Button>
	                                  </>
	                                )}
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  className="h-6 w-6"
                                  aria-label="Remove style reference"
                                  onClick={() => void removeStyleReference(entry.url)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
	                              </div>
	                            </div>
	                          );
                        })}
                      </div>
                    ) : (
                      <p className="bdp-style-ref-mini">None yet.</p>
                    )}
                  </div>
                    </div>
                  </details>
                </div>
              </TabsContent>

              <TabsContent value="images" className="bdp-tab-panel">
                <div className="bdp-tab-panel-inner bdp-images-tab">
                  <section className="bdp-brand-card-preview">
                    <div className="bdp-img-tab-header">
                      <div>
                        <span className="bdp-img-card-title">BrandCard preview</span>
                        <p className="bdp-source-helper">
                          This is the saved identity recipe generation will read. Nail photos are content; references are style.
                        </p>
                      </div>
                      <Badge variant={brandIdentityConfirmed ? "default" : "secondary"} className="rounded-full text-[10px]">
                        {brandIdentityStatusLabel}
                      </Badge>
                    </div>
                    <div className="bdp-brand-card-action-row">
                      <p className="bdp-brand-card-action-copy">
                        Weekly posts use the confirmed BrandCard. After updating from style references, confirm this preview so generation uses the new look.
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        disabled={!proposedBrandCard || brandIdentityConfirming || !hasBrandLookWorkPhoto || brandIdentityNeedsReferenceUpdate}
                        onClick={() => void confirmBrandIdentity()}
                      >
                        {brandIdentityConfirming ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : null}
                        {!hasBrandLookWorkPhoto
                          ? "Add nail photo to confirm"
                          : brandIdentityNeedsReferenceUpdate
                            ? "Update Brand DNA first"
                            : brandIdentityConfirmed
                              ? "Confirm again"
                              : "Use this Brand DNA"}
                      </Button>
                    </div>
                    <div className="bdp-brand-card-grid">
                      {brandCardPreviewRows.map((row) => (
                        <div key={row.label} className="bdp-brand-card-metric">
                          <div className="bdp-brand-card-label">{row.label}</div>
                          <div className="bdp-brand-card-value">{row.value}</div>
                        </div>
                      ))}
                    </div>
                    {brandIdentityNeedsReferenceUpdate ? (
                      <div className="bdp-brand-update-callout compact">
                        <div>
                          <div className="bdp-brand-update-title">Style references added</div>
                          <p className="bdp-brand-update-copy">Update your Brand DNA to apply this look. Style references will shape the BrandCard only, not hero photos.</p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          disabled={brandLookLoading}
                          onClick={() => {
                            setActiveTab("overview");
                            void regenerateBrandLook();
                          }}
                        >
                          {brandLookLoading ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : null}
                          Update Brand DNA
                        </Button>
                      </div>
                    ) : null}
                  </section>

                  {renderImageSourceSection({
                    title: "Photos of your nail work",
                    helper: "Required. These are the real content photos Toggled can use as hero imagery in generated posts.",
                    countLabel: `${imageSourceBuckets.nail_work.length} photo${imageSourceBuckets.nail_work.length === 1 ? "" : "s"}`,
                    entries: imageSourceBuckets.nail_work,
                    uploadLabel: "photos of your nail work",
                    inputRef: nailWorkImagesInputRef,
                    onFiles: (files) => void uploadBrandImageFiles(files, "nail_work"),
                  })}

                  {renderImageSourceSection({
                    title: "Style references",
                    helper: "Optional but recommended. These influence colours, layout, typography, spacing, mood, and photo treatment only.",
	                    countLabel: `${activeStyleReferenceCount} active / ${totalStyleReferenceCount} uploaded`,
	                    entries: styleReferenceSourceEntries,
	                    uploadLabel: "style references",
	                    inputRef: styleReferenceImagesInputRef,
	                    onFiles: (files) => void handleStyleReferenceUpload(files),
	                    onRemove: (entry) => void removeStyleReference(entry.url),
	                  })}

                  {renderImageSourceSection({
                    title: "Logo + brand assets",
                    helper: "Optional. Used as brand elements such as logos or watermarks, never as post hero photos.",
                    countLabel: `${logoAssetCount} asset${logoAssetCount === 1 ? "" : "s"}`,
                    entries: imageSourceBuckets.logo_asset,
                    uploadLabel: "logo + assets",
                    inputRef: logoAssetImagesInputRef,
                    onFiles: (files) => void uploadLogoAssetFiles(files),
                  })}

                  {renderImageSourceSection({
                    title: "Other business / salon images",
                    helper: "Optional. Useful context, but excluded from hero post imagery by default.",
                    countLabel: `${imageSourceBuckets.other_business.length} image${imageSourceBuckets.other_business.length === 1 ? "" : "s"}`,
                    entries: imageSourceBuckets.other_business,
                    uploadLabel: "business images",
                    inputRef: otherBusinessImagesInputRef,
                    onFiles: (files) => void uploadBrandImageFiles(files, "other_business"),
                  })}
                </div>
              </TabsContent>
            </Tabs>

            <div className="bdp-tab-footer">
              <Button type="button" variant="outline" size="sm" className="bdp-reset-btn" onClick={handleReset}>
                Reset Brand DNA
              </Button>
              <Button
                type="button"
                className="bdp-save-btn"
                disabled={loading || aiLoading}
                onClick={() => void handleManualSave()}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className={`bdp-toast ${saveToastVisible ? "show" : ""}`}>✓ brand dna saved</div>
      </div>
    </AppLayout>
  );
}
