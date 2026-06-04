import { useState, useEffect, useRef, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceRouteSync } from "@/hooks/useWorkspaceRouteSync";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { ArrowDown, ArrowUp, Loader2, Star } from "lucide-react";
import { useParams } from "react-router-dom";
import type { Json } from "@/integrations/supabase/types";
import { LayoutFamilyPreview } from "@/components/preview/LayoutFamilyPreview";
import { layoutFamilyToThemeId } from "@/themes";
import { useFirstRunTourActiveStep } from "@/contexts/FirstRunTourContext";
import { getEdgeFunctionInvokeError } from "@/actions/edgeFunctions";
import { deferBrandImageTagging } from "@/lib/deferBrandImageTagging";
import { sanitizeUserFacingMessage } from "@/lib/sanitizeUserFacingMessage";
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
  const [styleReferenceUploadLoading, setStyleReferenceUploadLoading] = useState(false);
  const [styleRefColumnMissingWarned, setStyleRefColumnMissingWarned] = useState(false);
  const [colours, setColours] = useState<string[]>([""]);
  const [fonts, setFonts] = useState<string[]>(["", ""]);
  const [tone, setTone] = useState("");
  const [bio, setBio] = useState("");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [audience, setAudience] = useState("");
  const [competitors, setCompetitors] = useState<string[]>([""]);

  const [websiteUrl, setWebsiteUrl] = useState("");
  const [brandDescription, setBrandDescription] = useState("");

  const [saveToastVisible, setSaveToastVisible] = useState(false);
  const saveToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const brandImagesInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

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
      toast({ title: "Style references uploaded", description: `${uploadedUrls.length} image(s) added.` });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to upload style reference images";
      toast({ title: "Upload failed", description: message, variant: "destructive" });
    } finally {
      setStyleReferenceUploadLoading(false);
    }
  };

  const uploadBrandImageFiles = async (files: File[]) => {
    if (!currentWorkspace || files.length === 0) return;
    let nextUrls = [...existingImages];
    let nextTags = [...existingImageTags];
    let nextV2 = [...existingImageTagsV2];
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
        let tags: string[] = ["hand_lifestyle", "minimal"];
        try {
          const { data: classifyData } = await supabase.functions.invoke("classify-image-tag", {
            body: { imageUrl: publicUrl },
          });
          if (classifyData?.tags && Array.isArray(classifyData.tags)) tags = classifyData.tags as string[];
        } catch {
          // keep default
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
      toast({ title: "Images uploaded", description: `${files.length} file(s) added to your brand library.` });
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

      let finalImageUrls = [...existingImages];
      let finalImageTags = [...existingImageTags];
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

      const { error: settingsError } = await supabase.from("brand_settings").upsert(
        {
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
        },
        { onConflict: "workspace_id" },
      );
      if (settingsError) throw settingsError;

      await refreshWorkspaces();
      setLogoFile(null);
      setImageFiles([]);
      setStyleReferenceActiveUrls(normalizedActiveStyleRefs);
      await loadExistingData();
      showSavedToast();
      toast({ title: "Saved", description: "Brand DNA updated." });

      // Fire-and-forget: regenerate the brand theme cache in the background.
      // No await — the user is not blocked while AI generation runs (~5s).
      void supabase.functions
        .invoke("generate-brand-theme", {
          body: { workspaceId: currentWorkspace.id },
        })
        .then(({ error }) => {
          if (error) {
            toast({
              title: "Theme generation failed",
              description: "Your brand settings were saved, but the visual theme couldn't be refreshed. Try saving again.",
              variant: "destructive",
            });
          } else {
            toast({
              title: "Visual theme updated",
              description: "Your brand colours and font have been applied to the template engine.",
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

  const styleReferenceEntries = existingImages
    .map((url, index) => ({ url, index, tag: existingImageTags[index] ?? "lifestyle" }))
    .filter((e) => e.tag === "style_reference");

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
                    <div className="bdp-icard-label">Target audience</div>
                    <textarea className="bdp-audience-ta" value={audience} onChange={(e) => setAudience(e.target.value)} />
                  </div>

                  <div className="bdp-icard">
                    <div className="bdp-icard-label">Layout family</div>
                    <div className="bdp-layout-grid">
                      {LAYOUT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`bdp-layout-card ${layoutFamily === opt.id ? "on" : ""}`}
                          onClick={() => {
                            setLayoutFamily(opt.id);
                            setBrandVibe(layoutFamilyToBrandVibe(opt.id));
                          }}
                        >
                          <LayoutFamilyPreview themeId={layoutFamilyToThemeId(opt.id)} />
                          <div className="bdp-layout-name">{opt.label}</div>
                        </button>
                      ))}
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
                    <p className="bdp-style-ref-mini">Pin up to 3 active references for your creatives.</p>
                    {styleReferenceEntries.length > 0 ? (
                      <div className="bdp-style-ref-grid">
                        {styleReferenceEntries.map((entry) => {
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
              </TabsContent>

              <TabsContent value="images" className="bdp-tab-panel">
                <div className="bdp-tab-panel-inner bdp-images-tab">
                  <div className="bdp-img-tab-header">
                    <span className="bdp-img-card-title">Brand images</span>
                    <span className="bdp-img-count">{existingImages.length} photos</span>
                  </div>
                  <input
                    ref={brandImagesInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="bdp-hidden-input"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      void uploadBrandImageFiles(files);
                      e.currentTarget.value = "";
                    }}
                  />
                  <div className="bdp-img-grid">
                    <button type="button" className="bdp-upload-tile" onClick={() => brandImagesInputRef.current?.click()}>
                      <span className="bdp-upload-icon">↑</span>
                      <span className="bdp-upload-label">
                        Upload
                        <br />
                        Images
                      </span>
                    </button>
                    {existingImages.map((url, i) => (
                      <div
                        key={`${url}-${i}`}
                        className="bdp-img-tile sq"
                        style={{ backgroundImage: `url(${JSON.stringify(url)})` }}
                        role="img"
                        aria-label={`Brand image ${i + 1}`}
                      />
                    ))}
                  </div>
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
