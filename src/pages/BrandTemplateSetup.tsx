import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DOMPurify from "dompurify";
import { AppLayout } from "@/components/AppLayout";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useToast } from "@/hooks/use-toast";
import { AI_HTML_SRCDOC_PURIFY_CONFIG } from "@/lib/ai-html-purify-config";
import { CheckCircle2, Loader2, RefreshCw, Upload, X } from "lucide-react";

type BrandAssetsRow = Database["public"]["Tables"]["brand_assets"]["Row"];
type BrandSettingsRow = Database["public"]["Tables"]["brand_settings"]["Row"];

type SetupStep = "upload" | "generating" | "preview" | "fontFix" | "success";

type GeneratedTemplate = {
  id: string;
  name: string;
  description: string;
  code: string;
};

type GenerateBrandTemplatesResponse = {
  success?: boolean;
  brandTemplateSet?: {
    id: string;
    workspace_id: string;
    templates: GeneratedTemplate[];
    created_at: string;
  };
};

async function extractEdgeFunctionErrorMessage(error: unknown): Promise<string> {
  if (error instanceof Error) {
    const maybeContext = (error as { context?: unknown }).context;
    if (maybeContext instanceof Response) {
      try {
        const body = await maybeContext.clone().json();
        if (body && typeof body === "object") {
          const errorMessage =
            "error" in body && typeof (body as { error?: unknown }).error === "string"
              ? (body as { error: string }).error
              : null;
          if (errorMessage) return errorMessage;
        }
      } catch {
        // Ignore JSON parse errors and fall through.
      }

      try {
        const rawText = (await maybeContext.clone().text()).trim();
        if (rawText) return rawText;
      } catch {
        // Ignore text read errors and fall through.
      }
    }

    return error.message;
  }

  return "Template generation failed";
}

const FONT_OPTIONS = [
  "Bebas Neue",
  "Montserrat",
  "Playfair Display",
  "Poppins",
  "Raleway",
  "Cormorant",
  "DM Sans",
  "Inter",
  "Lora",
] as const;

const SUPPORTED_REFERENCE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function getStyleReferenceUrls(images: string[], tags: string[]): string[] {
  return images.filter((url, index) => (tags[index] ?? "lifestyle") === "style_reference" && !!url);
}

function normalizeActiveStyleReferences(active: string[], styleRefs: string[]): string[] {
  const styleSet = new Set(styleRefs);
  const deduped = active.filter((url, index) => styleSet.has(url) && active.indexOf(url) === index);
  return deduped.slice(0, 3);
}

function fillPreviewTemplateHtml(
  templateHtml: string,
  heroUrl: string | null,
  logoUrl: string | null,
): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(templateHtml, "text/html");
  const placeholders: Record<string, string> = {
    headline: "Your Headline",
    subheading: "Subheading goes here",
    cta: "Book now",
  };

  Object.entries(placeholders).forEach(([field, value]) => {
    const nodes = doc.querySelectorAll(`[data-field="${field}"]`);
    nodes.forEach((node) => {
      node.textContent = value;
    });
  });

  const applyImageField = (field: "hero" | "logo", url: string | null) => {
    if (!url) return;
    const nodes = doc.querySelectorAll(`[data-field="${field}"]`);
    nodes.forEach((node) => {
      if (node instanceof HTMLImageElement) {
        node.src = url;
        node.alt = field;
        return;
      }

      if (node instanceof HTMLElement) {
        node.style.backgroundImage = `url("${url}")`;
        node.style.backgroundSize = "cover";
        node.style.backgroundPosition = "center";
        node.style.backgroundRepeat = "no-repeat";
      }
    });
  };

  applyImageField("hero", heroUrl);
  applyImageField("logo", logoUrl);

  return doc.documentElement.outerHTML;
}

export default function BrandTemplateSetup() {
  const { workspaceId: routeWorkspaceId } = useParams<{ workspaceId: string }>();
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id ?? routeWorkspaceId ?? "";
  const { toast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<SetupStep>("upload");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [brandAssets, setBrandAssets] = useState<BrandAssetsRow | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [selectedReferenceUrls, setSelectedReferenceUrls] = useState<string[]>([]);
  const [generatedTemplates, setGeneratedTemplates] = useState<GeneratedTemplate[]>([]);
  const [selectedFont, setSelectedFont] = useState<string>("");
  const [showFontSamples, setShowFontSamples] = useState(false);
  const [styleRefColumnMissingWarned, setStyleRefColumnMissingWarned] = useState(false);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const loadSetupData = async () => {
      if (!workspaceId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const [{ data: assetsData, error: assetsError }, { data: settingsData, error: settingsError }] =
          await Promise.all([
            supabase.from("brand_assets").select("*").eq("workspace_id", workspaceId).maybeSingle(),
            supabase.from("brand_settings").select("*").eq("workspace_id", workspaceId).maybeSingle(),
          ]);

        if (assetsError) throw assetsError;
        if (settingsError) throw settingsError;

        const assets = assetsData as BrandAssetsRow | null;
        const settings = settingsData as BrandSettingsRow | null;

        setBrandAssets(assets);
        const images = assets?.images ?? [];
        const tags = assets?.image_tags ?? [];
        const styleRefs = getStyleReferenceUrls(images, tags);
        setSelectedReferenceUrls(styleRefs.slice(0, 5));
        setLogoUrl(assets?.logo_url ?? settings?.logo_url ?? null);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to load setup data";
        toast({
          title: "Error",
          description: message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadSetupData();
  }, [workspaceId, toast]);

  useEffect(() => {
    if (step !== "fontFix") return;

    const addedLinks: HTMLLinkElement[] = [];
    FONT_OPTIONS.forEach((font) => {
      const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}:wght@400;600;700&display=swap`;
      if (document.querySelector(`link[href="${href}"]`)) return;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      document.head.appendChild(link);
      addedLinks.push(link);
    });

    return () => {
      addedLinks.forEach((link) => link.remove());
    };
  }, [step]);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const upsertBrandAssetsSafe = async (
    payload: Database["public"]["Tables"]["brand_assets"]["Update"],
  ): Promise<{ error: Error | null; activePersisted: boolean }> => {
    const initial = await supabase
      .from("brand_assets")
      .upsert(
        {
          workspace_id: workspaceId,
          ...payload,
        },
        { onConflict: "workspace_id" },
      );

    if (!initial.error) {
      return { error: null, activePersisted: true };
    }

    const message = initial.error.message?.toLowerCase?.() ?? "";
    if (!message.includes("style_reference_active_urls")) {
      return { error: new Error(initial.error.message), activePersisted: false };
    }

    const fallbackPayload = {
      workspace_id: workspaceId,
      ...payload,
    } as Record<string, unknown>;
    delete fallbackPayload.style_reference_active_urls;

    const retry = await supabase.from("brand_assets").upsert(fallbackPayload, { onConflict: "workspace_id" });
    if (retry.error) {
      return { error: new Error(retry.error.message), activePersisted: false };
    }

    if (!styleRefColumnMissingWarned) {
      toast({
        title: "Style refs migration pending",
        description: "style_reference_active_urls is missing. Pinning works temporarily but won't persist yet.",
        variant: "destructive",
      });
      setStyleRefColumnMissingWarned(true);
    }

    return { error: null, activePersisted: false };
  };

  const handleUploadStyleReferences = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!workspaceId || files.length === 0) return;

    const unsupported = files.filter(
      (file) => file.type && !SUPPORTED_REFERENCE_MIME_TYPES.has(file.type.toLowerCase()),
    );
    if (unsupported.length > 0) {
      toast({
        title: "Unsupported file type",
        description:
          "Please upload JPG, PNG, WEBP, or GIF images only for template references.",
        variant: "destructive",
      });
      e.target.value = "";
      return;
    }

    const remainingSlots = Math.max(0, 5 - selectedReferenceUrls.length);
    if (remainingSlots === 0) {
      toast({
        title: "Maximum reached",
        description: "You can select up to 5 reference images.",
        variant: "destructive",
      });
      e.target.value = "";
      return;
    }

    const filesToUpload = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      toast({
        title: "Some files were skipped",
        description: `Only ${remainingSlots} more image${remainingSlots === 1 ? "" : "s"} can be added.`,
      });
    }

    try {
      setUploading(true);
      const uploadedUrls: string[] = [];

      for (const file of filesToUpload) {
        const extension = file.name.split(".").pop() ?? "jpg";
        const fileName = `${workspaceId}/style-references/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

        const { error: uploadError } = await supabase.storage.from("brand-assets").upload(fileName, file, {
          upsert: false,
        });
        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from("brand-assets").getPublicUrl(fileName);
        if (data?.publicUrl) {
          uploadedUrls.push(data.publicUrl);
        }
      }

      if (uploadedUrls.length === 0) {
        throw new Error("No images were uploaded.");
      }

      const baseImages = [...(brandAssets?.images ?? [])];
      const baseTags = [...(brandAssets?.image_tags ?? [])];
      while (baseTags.length < baseImages.length) baseTags.push("lifestyle");
      const rawV2 = brandAssets?.image_tags_v2;
      const parsedV2Rows = Array.isArray(rawV2)
        ? rawV2.map((row) =>
            Array.isArray(row)
              ? row.filter((x): x is string => typeof x === "string")
              : [],
          )
        : null;
      const baseTagsV2: string[][] = baseImages.map((_, i) => {
        if (parsedV2Rows?.[i]?.length) return [...parsedV2Rows[i]!];
        return [baseTags[i] ?? "lifestyle"];
      });

      const nextImages = [...baseImages, ...uploadedUrls];
      const nextTags = [...baseTags, ...uploadedUrls.map(() => "style_reference")];
      const nextTagsV2 = [...baseTagsV2, ...uploadedUrls.map(() => ["style_reference"])];
      const styleRefs = getStyleReferenceUrls(nextImages, nextTags);
      const nextActive = normalizeActiveStyleReferences(
        [...(brandAssets?.style_reference_active_urls ?? []), ...uploadedUrls],
        styleRefs,
      );

      const { error: updateError } = await upsertBrandAssetsSafe({
        images: nextImages,
        image_tags: nextTags,
        image_tags_v2: nextTagsV2,
        style_reference_active_urls: nextActive,
      });
      if (updateError) throw updateError;

      setBrandAssets((prev) => ({
        ...(prev ?? {
          id: "",
          workspace_id: workspaceId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          colours: null,
          fonts: null,
          images: [],
          image_tags: [],
          image_tags_v2: [],
          logo_url: null,
          style_profile_cache: null,
          style_profile_cache_updated_at: null,
          style_reference_active_urls: [],
        }),
        images: nextImages,
        image_tags: nextTags,
        image_tags_v2: nextTagsV2,
        style_reference_active_urls: nextActive,
      }));

      setSelectedReferenceUrls((prev) => [...new Set([...prev, ...uploadedUrls])].slice(0, 5));

      toast({
        title: "Uploaded",
        description: `${uploadedUrls.length} style reference image${uploadedUrls.length === 1 ? "" : "s"} added.`,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to upload style references";
      toast({
        title: "Upload failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const generateTemplates = async (fontOverride?: string) => {
    if (!workspaceId) return;
    if (selectedReferenceUrls.length < 3) {
      toast({
        title: "More references needed",
        description: "Please upload at least 3 images before generating templates.",
        variant: "destructive",
      });
      return;
    }

    try {
      setGenerating(true);
      setStep("generating");

      const { data, error } = await supabase.functions.invoke("generate-brand-templates", {
        body: {
          workspace_id: workspaceId,
          reference_image_urls: selectedReferenceUrls.slice(0, 5),
          ...(fontOverride ? { font_override: fontOverride } : {}),
        },
      });

      if (error) throw error;

      const response = data as GenerateBrandTemplatesResponse | null;
      const templates = response?.brandTemplateSet?.templates;
      if (!Array.isArray(templates) || templates.length === 0) {
        throw new Error("No templates were returned by generate-brand-templates.");
      }

      setGeneratedTemplates(templates);
      setStep("preview");
    } catch (error: unknown) {
      const message = await extractEdgeFunctionErrorMessage(error);
      toast({
        title: "Generation failed",
        description: message,
        variant: "destructive",
      });
      setStep(fontOverride ? "fontFix" : "upload");
    } finally {
      setGenerating(false);
    }
  };

  const previewHtmlByTemplateId = useMemo(() => {
    const map = new Map<string, string>();
    generatedTemplates.forEach((template, index) => {
      const heroUrl = selectedReferenceUrls[index] ?? selectedReferenceUrls[0] ?? null;
      map.set(template.id, fillPreviewTemplateHtml(template.code, heroUrl, logoUrl));
    });
    return map;
  }, [generatedTemplates, selectedReferenceUrls, logoUrl]);

  const handleConfirmTemplates = () => {
    if (!workspaceId) return;
    setStep("success");
    toast({
      title: "Your templates are ready!",
      description: "Redirecting to recipe generation...",
    });

    redirectTimerRef.current = window.setTimeout(() => {
      navigate(`/workspaces/${workspaceId}/home`);
    }, 1200);
  };

  if (loading) {
    return (
      <AppLayout>
        <BrandedLoadingScreen variant="embedded" className="min-h-[60vh]" />
      </AppLayout>
    );
  }

  if (!workspaceId) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-2xl py-8">
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              Select a workspace to set up brand templates.
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl space-y-6 py-6">
        <div>
          <h1 className="text-3xl font-bold">Brand Template Setup</h1>
          <p className="text-muted-foreground">
            Upload 3-5 of your best Instagram posts and we will generate reusable brand templates.
          </p>
        </div>

        {(step === "upload" || step === "generating") && (
          <Card>
            <CardHeader>
              <CardTitle>Upload 3-5 of your best Instagram posts</CardTitle>
              <CardDescription>
                We tag these as style references in your brand assets and use them for template generation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="style-reference-upload">Style reference images</Label>
                <Input
                  id="style-reference-upload"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleUploadStyleReferences}
                  disabled={uploading || generating}
                />
                <p className="text-xs text-muted-foreground">
                  Selected {selectedReferenceUrls.length}/5. You need at least 3 images to generate templates.
                </p>
              </div>

              {selectedReferenceUrls.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                  {selectedReferenceUrls.map((url, index) => (
                    <div key={url} className="relative overflow-hidden rounded-lg border bg-muted">
                      <img
                        src={url}
                        alt={`Style reference ${index + 1}`}
                        className="h-32 w-full object-cover"
                      />
                      <Button
                        variant="secondary"
                        size="icon"
                        className="absolute right-2 top-2 h-6 w-6"
                        onClick={() =>
                          setSelectedReferenceUrls((prev) => prev.filter((entry) => entry !== url))
                        }
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <Button
                onClick={() => generateTemplates()}
                disabled={generating || uploading || selectedReferenceUrls.length < 3}
                className="w-full sm:w-auto"
              >
                {generating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing your brand style...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Generate Templates
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {step === "preview" && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Do these match your brand style?</CardTitle>
                <CardDescription>Review all generated templates before continuing.</CardDescription>
              </CardHeader>
            </Card>

            <div className="flex gap-4 overflow-x-auto pb-2">
              {generatedTemplates.map((template, index) => (
                <Card key={template.id} className="min-w-[300px] max-w-[320px] flex-shrink-0 overflow-hidden">
                  <div className="relative w-full border-b bg-muted/40" style={{ paddingTop: "125%" }}>
                    <div
                      className="absolute left-0 top-0"
                      style={{
                        transform: "scale(0.3)",
                        transformOrigin: "top left",
                        width: "1080px",
                        height: "1350px",
                      }}
                    >
                      <iframe
                        title={`Template preview - ${template.name}`}
                        srcDoc={DOMPurify.sanitize(
                          previewHtmlByTemplateId.get(template.id) ?? template.code,
                          AI_HTML_SRCDOC_PURIFY_CONFIG,
                        )}
                        sandbox="allow-same-origin"
                        className="block"
                        style={{ width: "1080px", height: "1350px", border: "none" }}
                      />
                    </div>
                  </div>
                  <CardContent className="space-y-1 p-4">
                    <p className="font-semibold">{template.name}</p>
                    <p className="text-sm text-muted-foreground">{template.description}</p>
                    {selectedReferenceUrls.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Previewing with reference image {Math.min(index + 1, selectedReferenceUrls.length)}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button onClick={handleConfirmTemplates}>Yes, perfect!</Button>
              <Button variant="outline" onClick={() => setStep("fontFix")}>
                The font is wrong
              </Button>
            </div>
          </>
        )}

        {step === "fontFix" && (
          <Card>
            <CardHeader>
              <CardTitle>Choose the correct font</CardTitle>
              <CardDescription>
                Pick the font that best matches your Instagram style, then regenerate templates.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Font</Label>
                <Select
                  onValueChange={(value) => {
                    if (value === "i_dont_know") {
                      setShowFontSamples(true);
                      setSelectedFont("");
                      return;
                    }
                    setShowFontSamples(false);
                    setSelectedFont(value);
                  }}
                >
                  <SelectTrigger className="w-full sm:w-[280px]">
                    <SelectValue placeholder="Select a font" />
                  </SelectTrigger>
                  <SelectContent>
                    {FONT_OPTIONS.map((font) => (
                      <SelectItem key={font} value={font}>
                        {font}
                      </SelectItem>
                    ))}
                    <SelectItem value="i_dont_know">I don't know</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {showFontSamples && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {FONT_OPTIONS.map((font) => (
                    <button
                      key={font}
                      onClick={() => setSelectedFont(font)}
                      className={`rounded-lg border p-3 text-left transition-colors ${
                        selectedFont === font ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                      }`}
                      type="button"
                    >
                      <p className="text-xs text-muted-foreground">{font}</p>
                      <p style={{ fontFamily: `"${font}", sans-serif` }} className="mt-1 text-xl">
                        Brand Style Sample
                      </p>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  onClick={() => generateTemplates(selectedFont)}
                  disabled={!selectedFont || generating}
                >
                  {generating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analyzing your brand style...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Regenerate with correct font
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={() => setStep("preview")} disabled={generating}>
                  Back to previews
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === "success" && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <CheckCircle2 className="h-10 w-10 text-accent" />
              <h2 className="text-2xl font-semibold">Your templates are ready!</h2>
              <p className="text-muted-foreground">Redirecting to recipe generation...</p>
              <Button onClick={() => navigate(`/workspaces/${workspaceId}/home`)}>Go to Recipes now</Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
