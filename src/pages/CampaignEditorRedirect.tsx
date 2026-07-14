import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Copy, Download, Edit3, ImagePlus, Loader2, Save, Send } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { CreativeAiHtmlThumb } from "@/components/CreativeAiHtmlThumb";
import { ExportProgressPanel, type ExportProgressStatus } from "@/components/ExportProgressPanel";
import { Button } from "@/components/ui/button";
import { useWorkspaceRouteSync } from "@/hooks/useWorkspaceRouteSync";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import {
  runCreativeExportJob,
  type ExportJobPhase,
} from "@/lib/runCreativeExportJob";
import { buildCampaignEditorPath } from "@/lib/campaignEditorNavigation";
import { syncToggledFieldsFromCreative } from "@/lib/toggledFields";
import { cn } from "@/lib/utils";
import {
  buildPackDisplayDetails,
  captionForCreative,
  captionStatusLabel,
  packProgress,
  photoUrlForCreativeReview,
  postRoleLabel,
  reviewStatusClassName,
  reviewStatusForCreative,
  reviewStatusLabel,
  suggestedPostDay,
} from "@/lib/campaignReview";

type Campaign = Database["public"]["Tables"]["campaigns"]["Row"] & {
  campaign_context?: string | null;
  offer_details?: string | null;
};
type Creative = Database["public"]["Tables"]["creatives"]["Row"];

type ExportJobState = {
  current: number;
  total: number;
  status: ExportProgressStatus;
  phase?: ExportJobPhase;
  message?: string;
};

type PostDraft = {
  header_text: string;
  description_text: string;
  cta_text: string;
  background_image_url: string;
  background_image_url_touched: boolean;
};

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

function postLabel(creative: Creative, index: number): string {
  return creative.header_text?.trim() || creative.caption_text?.trim()?.slice(0, 64) || `Post ${index + 1}`;
}

function syncCampaignReviewToggledFields(creative: Creative): Json | null {
  const synced = syncToggledFieldsFromCreative(creative);
  return synced ? (synced as Json) : null;
}

function canonicalRenderUpdate(toggledFields: Json | null): { toggled_fields?: Json; ai_html: null } {
  // Invalidate the derived HTML whenever canonical fields change. The same
  // render-toggled-creative path then rebuilds the cache used by review/export.
  return toggledFields ? { toggled_fields: toggledFields, ai_html: null } : { ai_html: null };
}

/**
 * Campaign Review Mode.
 *
 * Legacy URL `/workspaces/:workspaceId/campaigns/:campaignId` used to redirect
 * to the first creative editor. It now becomes the calm post-generation review
 * surface; the full editor is still one click away per post.
 */
export default function CampaignEditorRedirect() {
  const { workspaceId, campaignId } = useParams<{ workspaceId: string; campaignId: string }>();
  useWorkspaceRouteSync(workspaceId);
  const navigate = useNavigate();
  const { toast } = useToast();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [creatives, setCreatives] = useState<Creative[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportJob, setExportJob] = useState<ExportJobState | null>(null);
  const [captionDrafts, setCaptionDrafts] = useState<Record<string, string>>({});
  const [postDrafts, setPostDrafts] = useState<Record<string, PostDraft>>({});
  const [savingCaption, setSavingCaption] = useState(false);
  const [savingPostEdits, setSavingPostEdits] = useState(false);
  const [replacingImage, setReplacingImage] = useState(false);
  const [approvingPost, setApprovingPost] = useState(false);
  const [postingPost, setPostingPost] = useState(false);
  const replaceImageInputRef = useRef<HTMLInputElement>(null);

  const selectedCreative = useMemo(
    () => creatives.find((creative) => creative.id === selectedId) ?? creatives[0] ?? null,
    [creatives, selectedId],
  );

  const selectedIndex = selectedCreative
    ? Math.max(0, creatives.findIndex((creative) => creative.id === selectedCreative.id))
    : 0;

  const creativeWithDraft = useCallback(
    (creative: Creative): Creative => {
      const draft = postDrafts[creative.id];
      if (!draft) return creative;

      const photoUrlChanged =
        draft.background_image_url_touched &&
        draft.background_image_url.trim() !== photoUrlForCreativeReview(creative);
      const draftIsDirty =
        draft.header_text.trim() !== (creative.header_text ?? "").trim() ||
        draft.description_text.trim() !== (creative.description_text ?? "").trim() ||
        draft.cta_text.trim() !== (creative.cta_text ?? "").trim() ||
        photoUrlChanged;

      return {
        ...creative,
        header_text: draft.header_text,
        description_text: draft.description_text,
        cta_text: draft.cta_text,
        background_image_url: photoUrlChanged
          ? draft.background_image_url || null
          : creative.background_image_url,
        image_a_url: photoUrlChanged
          ? draft.background_image_url || creative.image_a_url
          : creative.image_a_url,
        ai_image_url: draftIsDirty ? null : creative.ai_image_url,
      };
    },
    [postDrafts],
  );

  const selectedPreviewCreative = selectedCreative ? creativeWithDraft(selectedCreative) : null;

  useEffect(() => {
    let cancelled = false;

    async function loadCampaignReview() {
      if (!workspaceId || !campaignId) {
        toast({
          title: "Invalid link",
          description: "That campaign URL is incomplete.",
          variant: "destructive",
        });
        navigate("/app", { replace: true });
        return;
      }

      setLoading(true);
      try {
        const loadCampaign = async () =>
          supabase
            .from("campaigns")
            .select("*")
            .eq("id", campaignId)
            .eq("workspace_id", workspaceId)
            .maybeSingle();

        let { data: campaignData, error: campaignError } = await loadCampaign();
        if (!campaignError && !campaignData) {
          await wait(700);
          const retry = await loadCampaign();
          campaignData = retry.data;
          campaignError = retry.error;
        }
        if (campaignError) throw new Error(campaignError.message);
        if (!campaignData) throw new Error("Campaign not found.");

        const { data: creativeData, error: creativeError } = await supabase
          .from("creatives")
          .select("*")
          .eq("campaign_id", campaignId)
          .order("created_at", { ascending: true });
        if (creativeError) throw new Error(creativeError.message);

        if (cancelled) return;
        const rows = (creativeData ?? []) as Creative[];
        setCampaign(campaignData as Campaign);
        setCreatives(rows);
        setCaptionDrafts((current) => {
          const next: Record<string, string> = {};
          for (const row of rows) {
            next[row.id] = current[row.id] ?? captionForCreative(row);
          }
          return next;
        });
        setPostDrafts((current) => {
          const next: Record<string, PostDraft> = {};
          for (const row of rows) {
            next[row.id] = current[row.id] ?? {
              header_text: row.header_text ?? "",
              description_text: row.description_text ?? "",
              cta_text: row.cta_text ?? "",
              background_image_url: row.background_image_url ?? "",
              background_image_url_touched: false,
            };
          }
          return next;
        });
        setSelectedId((current) => current ?? rows[0]?.id ?? null);
      } catch (error: unknown) {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : "Could not load campaign.";
        toast({
          title: "Could not open campaign",
          description: message,
          variant: "destructive",
        });
        navigate(`/workspaces/${workspaceId}/home`, { replace: true });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadCampaignReview();

    return () => {
      cancelled = true;
    };
  }, [campaignId, navigate, toast, workspaceId]);

  const startExport = useCallback(
    (ids: string[], includeCaptionFiles = false) => {
      if (!campaign || exportJob?.status === "running") {
        if (exportJob?.status === "running") {
          toast({
            title: "Export in progress",
            description: "Please wait for the current export to finish.",
          });
        }
        return;
      }

      const creativesById = new Map(
        creatives.map((creative) => [
          creative.id,
          {
            ...creativeWithDraft(creative),
            caption_text: captionDrafts[creative.id] ?? creative.caption_text,
          },
        ] as const),
      );
      setExportJob({
        current: 0,
        total: ids.length,
        status: "running",
        phase: "exporting",
      });

      void runCreativeExportJob({
        ids,
        creativesById,
        campaignTitle: campaign.title,
        includeCaptionFiles,
        onProgress: (current, total, phase) => {
          setExportJob((previous) =>
            previous
              ? {
                  ...previous,
                  current,
                  total,
                  phase: phase ?? "exporting",
                }
              : null,
          );
        },
        onCreativeExported: (id, imageUrl) => {
          setCreatives((previous) =>
            previous.map((creative) =>
              creative.id === id ? { ...creative, ai_image_url: imageUrl } : creative,
            ),
          );
        },
      }).then((result) => {
        if (result.downloadFilename) {
          const partialNote = result.failedCount > 0 ? ` (${result.failedCount} failed)` : "";
          setExportJob({
            current: ids.length,
            total: ids.length,
            status: "success",
            message:
              result.successCount === 1
                ? `Downloaded ${result.downloadFilename}`
                : `Downloaded ${result.downloadFilename}${partialNote}`,
          });
          return;
        }

        setExportJob({
          current: ids.length,
          total: ids.length,
          status: "error",
          message: result.errorMessage ?? "Could not export posts.",
        });
      });
    },
    [campaign, captionDrafts, creativeWithDraft, creatives, exportJob?.status, toast],
  );

  const updateSelectedDraft = useCallback((patch: Partial<PostDraft>) => {
    if (!selectedCreative) return;
    setPostDrafts((previous) => ({
      ...previous,
      [selectedCreative.id]: {
        header_text: previous[selectedCreative.id]?.header_text ?? selectedCreative.header_text ?? "",
        description_text: previous[selectedCreative.id]?.description_text ?? selectedCreative.description_text ?? "",
        cta_text: previous[selectedCreative.id]?.cta_text ?? selectedCreative.cta_text ?? "",
        background_image_url:
          previous[selectedCreative.id]?.background_image_url ?? selectedCreative.background_image_url ?? "",
        background_image_url_touched:
          previous[selectedCreative.id]?.background_image_url_touched ?? false,
        ...patch,
      },
    }));
  }, [selectedCreative]);

  const rememberWorkPhoto = useCallback(async (photoUrl: string) => {
    if (!workspaceId || !photoUrl) return;

    const { data: existing, error: existingError } = await supabase
      .from("brand_assets")
      .select("images, image_tags, image_tags_v2")
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    if (existingError) {
      console.warn("[CampaignReview] brand_assets read failed:", existingError.message);
      return;
    }

    const previousImages: string[] = Array.isArray(existing?.images) ? existing.images as string[] : [];
    if (previousImages.includes(photoUrl)) return;

    const previousTags: string[] = Array.isArray(existing?.image_tags) ? existing.image_tags as string[] : [];
    const previousTagsV2: unknown[] = Array.isArray(existing?.image_tags_v2)
      ? existing.image_tags_v2 as unknown[]
      : [];

    const { error } = await supabase.from("brand_assets").upsert(
      {
        workspace_id: workspaceId,
        images: [...previousImages, photoUrl],
        image_tags: [...previousTags, "recent_work"],
        image_tags_v2: [...previousTagsV2, ["recent_work", "nail_set"]],
      },
      { onConflict: "workspace_id" },
    );

    if (error) {
      console.warn("[CampaignReview] brand_assets upsert failed:", error.message);
    }
  }, [workspaceId]);

  const refreshCanonicalAiHtml = useCallback(async (creativeId: string): Promise<string | null> => {
    const { data, error } = await supabase.functions.invoke<{ html?: string }>("render-toggled-creative", {
      body: { creativeId },
    });
    if (error) {
      console.warn("[CampaignReview] render-toggled-creative refresh failed:", error.message);
      return null;
    }
    return typeof data?.html === "string" && data.html.trim() ? data.html : null;
  }, []);

  const saveSelectedPostEdits = useCallback(async () => {
    if (!selectedCreative) return;
    const draft = postDrafts[selectedCreative.id];
    if (!draft) return;

    try {
      setSavingPostEdits(true);
      const nextImageUrl = draft.background_image_url.trim() || null;
      const update = {
        header_text: draft.header_text.trim() || null,
        description_text: draft.description_text.trim() || null,
        cta_text: draft.cta_text.trim() || null,
        background_image_url: nextImageUrl,
        image_a_url: nextImageUrl ?? selectedCreative.image_a_url,
        ai_image_url: null,
      };
      const updatedCreative = { ...selectedCreative, ...update };
      const toggledFields = syncCampaignReviewToggledFields(updatedCreative);
      const { error } = await supabase
        .from("creatives")
        .update({
          ...update,
          ...canonicalRenderUpdate(toggledFields),
        })
        .eq("id", selectedCreative.id)
        .eq("campaign_id", selectedCreative.campaign_id);
      if (error) throw new Error(error.message);

      const refreshedHtml = await refreshCanonicalAiHtml(selectedCreative.id);
      const refreshedUpdate = refreshedHtml ? { ai_html: refreshedHtml } : null;
      if (refreshedUpdate) {
        const { error: htmlError } = await supabase
          .from("creatives")
          .update(refreshedUpdate)
          .eq("id", selectedCreative.id)
          .eq("campaign_id", selectedCreative.campaign_id);
        if (htmlError) console.warn("[CampaignReview] ai_html refresh save failed:", htmlError.message);
      }

      setCreatives((previous) =>
        previous.map((creative) =>
          creative.id === selectedCreative.id
            ? {
                ...creative,
                ...update,
                toggled_fields: toggledFields,
                ai_html: refreshedHtml,
              }
            : creative,
        ),
      );
      toast({ title: "Post saved", description: "The preview text and image are updated." });
    } catch (error: unknown) {
      toast({
        title: "Could not save post",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingPostEdits(false);
    }
  }, [postDrafts, refreshCanonicalAiHtml, selectedCreative, toast]);

  const replaceSelectedImage = useCallback(async (file: File | null) => {
    if (!file || !selectedCreative || !workspaceId) return;

    try {
      setReplacingImage(true);
      const ext = file.name.split(".").pop() || "jpg";
      const fileName = `${workspaceId}/review-replacements/${selectedCreative.id}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("brand-assets")
        .upload(fileName, file, { upsert: false });
      if (uploadError) throw new Error(uploadError.message);

      const { data: publicUrlData } = supabase.storage.from("brand-assets").getPublicUrl(fileName);
      const photoUrl = publicUrlData.publicUrl;
      if (!photoUrl) throw new Error("Could not prepare your photo URL.");

      updateSelectedDraft({ background_image_url: photoUrl, background_image_url_touched: true });
      const update = { background_image_url: photoUrl, image_a_url: photoUrl, ai_image_url: null };
      const updatedCreative = { ...selectedCreative, ...update };
      const toggledFields = syncCampaignReviewToggledFields(updatedCreative);
      const { error } = await supabase
        .from("creatives")
        .update({
          ...update,
          ...canonicalRenderUpdate(toggledFields),
        })
        .eq("id", selectedCreative.id)
        .eq("campaign_id", selectedCreative.campaign_id);
      if (error) throw new Error(error.message);

      const refreshedHtml = await refreshCanonicalAiHtml(selectedCreative.id);
      if (refreshedHtml) {
        const { error: htmlError } = await supabase
          .from("creatives")
          .update({ ai_html: refreshedHtml })
          .eq("id", selectedCreative.id)
          .eq("campaign_id", selectedCreative.campaign_id);
        if (htmlError) console.warn("[CampaignReview] ai_html refresh save failed:", htmlError.message);
      }

      setCreatives((previous) =>
        previous.map((creative) =>
          creative.id === selectedCreative.id
            ? {
                ...creative,
                ...update,
                toggled_fields: toggledFields,
                ai_html: refreshedHtml,
              }
            : creative,
        ),
      );
      await rememberWorkPhoto(photoUrl);
      toast({ title: "Photo replaced", description: "This post now uses your uploaded work photo." });
    } catch (error: unknown) {
      toast({
        title: "Could not replace photo",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setReplacingImage(false);
      if (replaceImageInputRef.current) replaceImageInputRef.current.value = "";
    }
  }, [refreshCanonicalAiHtml, rememberWorkPhoto, selectedCreative, toast, updateSelectedDraft, workspaceId]);

  const saveSelectedCaption = useCallback(async () => {
    if (!selectedCreative || !workspaceId) return;
    const nextCaption = (captionDrafts[selectedCreative.id] ?? "").trim();
    try {
      setSavingCaption(true);
      const editedAt = new Date().toISOString();
      const updatedCreative = {
        ...selectedCreative,
        caption_text: nextCaption || null,
        caption_edited_at: editedAt,
        ai_html: null,
      };
      const toggledFields = syncCampaignReviewToggledFields(updatedCreative);
      const { error } = await supabase
        .from("creatives")
        .update({
          caption_text: nextCaption || null,
          caption_edited_at: editedAt,
          ...canonicalRenderUpdate(toggledFields),
        })
        .eq("id", selectedCreative.id)
        .eq("campaign_id", selectedCreative.campaign_id);
      if (error) throw new Error(error.message);

      const refreshedHtml = await refreshCanonicalAiHtml(selectedCreative.id);
      if (refreshedHtml) {
        const { error: htmlError } = await supabase
          .from("creatives")
          .update({ ai_html: refreshedHtml })
          .eq("id", selectedCreative.id)
          .eq("campaign_id", selectedCreative.campaign_id);
        if (htmlError) console.warn("[CampaignReview] ai_html refresh save failed:", htmlError.message);
      }

      setCreatives((previous) =>
        previous.map((creative) =>
          creative.id === selectedCreative.id
            ? {
                ...creative,
                caption_text: nextCaption || null,
                caption_edited_at: editedAt,
                toggled_fields: toggledFields,
                ai_html: refreshedHtml,
              }
            : creative,
        ),
      );
      toast({ title: "Caption saved", description: "This post caption is ready for review." });
    } catch (error: unknown) {
      toast({
        title: "Could not save caption",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingCaption(false);
    }
  }, [captionDrafts, refreshCanonicalAiHtml, selectedCreative, toast, workspaceId]);

  const approveSelectedPost = useCallback(async () => {
    if (!selectedCreative) return;
    try {
      setApprovingPost(true);
      const { error } = await supabase
        .from("creatives")
        .update({ review_status: "approved" })
        .eq("id", selectedCreative.id)
        .eq("campaign_id", selectedCreative.campaign_id);
      if (error) throw new Error(error.message);
      setCreatives((previous) =>
        previous.map((creative) =>
          creative.id === selectedCreative.id ? { ...creative, review_status: "approved" } : creative,
        ),
      );
      toast({ title: "Post approved", description: "Marked ready for delivery." });
    } catch (error: unknown) {
      toast({
        title: "Could not approve post",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setApprovingPost(false);
    }
  }, [selectedCreative, toast]);

  const markSelectedPosted = useCallback(async () => {
    if (!selectedCreative) return;
    try {
      setPostingPost(true);
      const postedAt = new Date().toISOString();
      const { error } = await supabase
        .from("creatives")
        .update({ review_status: "posted", posted_at: postedAt })
        .eq("id", selectedCreative.id)
        .eq("campaign_id", selectedCreative.campaign_id);
      if (error) {
        const message = error.message.toLowerCase();
        if (message.includes("posted_at") || message.includes("schema cache")) {
          const fallback = await supabase
            .from("creatives")
            .update({ review_status: "posted" })
            .eq("id", selectedCreative.id)
            .eq("campaign_id", selectedCreative.campaign_id);
          if (fallback.error) throw new Error(fallback.error.message);
        } else {
          throw new Error(error.message);
        }
      }
      setCreatives((previous) =>
        previous.map((creative) =>
          creative.id === selectedCreative.id
            ? { ...creative, review_status: "posted", posted_at: postedAt }
            : creative,
        ),
      );
      toast({ title: "Post marked as posted", description: "Nice. This post is now tracked as delivered." });
    } catch (error: unknown) {
      toast({
        title: "Could not mark posted",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPostingPost(false);
    }
  }, [selectedCreative, toast]);

  const copyCaption = useCallback(async () => {
    if (!selectedCreative) return;
    const caption = captionDrafts[selectedCreative.id] ?? captionForCreative(selectedCreative);
    if (!caption) {
      toast({ title: "No caption", description: "This post does not have caption copy yet." });
      return;
    }
    try {
      await navigator.clipboard.writeText(caption);
      toast({ title: "Caption copied", description: "Paste it into Instagram when you're ready." });
    } catch {
      toast({
        title: "Copy failed",
        description: "Your browser blocked clipboard access. Select the caption and copy it manually.",
        variant: "destructive",
      });
    }
  }, [captionDrafts, selectedCreative, toast]);

  if (loading) {
    return (
      <AppLayout>
        <BrandedLoadingScreen variant="embedded" className="min-h-[40vh]" />
      </AppLayout>
    );
  }

  if (!campaign) return null;

  const caption = selectedCreative ? captionDrafts[selectedCreative.id] ?? captionForCreative(selectedCreative) : "";
  const savedCaption = selectedCreative ? captionForCreative(selectedCreative) : "";
  const captionDirty = selectedCreative ? caption.trim() !== savedCaption.trim() : false;
  const postDraft = selectedCreative ? postDrafts[selectedCreative.id] : null;
  const postDirty = selectedCreative && postDraft
    ? postDraft.header_text.trim() !== (selectedCreative.header_text ?? "").trim() ||
      postDraft.description_text.trim() !== (selectedCreative.description_text ?? "").trim() ||
      postDraft.cta_text.trim() !== (selectedCreative.cta_text ?? "").trim() ||
      (postDraft.background_image_url_touched &&
        postDraft.background_image_url.trim() !== photoUrlForCreativeReview(selectedCreative))
    : false;
  const selectedReviewStatus = selectedCreative ? reviewStatusForCreative(selectedCreative) : "needs_review";
  const progress = packProgress(creatives);
  const packDisplay = buildPackDisplayDetails(campaign, {
    postCount: creatives.length,
    captionCount: progress.captions,
  });
  const selectedSuggestedDay = selectedCreative ? suggestedPostDay(campaign, selectedIndex, creatives.length) : "";
  const selectedPostedAt =
    selectedCreative?.posted_at
      ? new Date(selectedCreative.posted_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })
      : "";
  const editPath =
    workspaceId && campaignId && selectedCreative
      ? buildCampaignEditorPath(workspaceId, campaignId, selectedCreative.id)
      : "";
  return (
    <AppLayout mainPadding={false}>
      <div className="relative left-1/2 flex min-h-0 w-screen max-w-[100vw] min-w-0 flex-1 -translate-x-1/2 flex-col overflow-x-hidden bg-[#DDDCDD] dark:bg-[#1e1c2a]">
        <div className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col px-5 py-6 sm:px-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                className="gap-2 px-0 text-muted-foreground hover:text-foreground"
                onClick={() => navigate(`/workspaces/${workspaceId}/home`)}
              >
                <ArrowLeft className="h-4 w-4" />
                Home
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="px-0 text-muted-foreground hover:text-foreground"
                onClick={() => navigate(`/workspaces/${workspaceId}/campaigns`)}
              >
                Campaigns
              </Button>
            </div>
            <Button
              type="button"
              className="gap-2 rounded-full bg-accent text-accent-foreground hover:bg-accent/90"
              disabled={creatives.length === 0 || exportJob?.status === "running"}
              onClick={() => startExport(creatives.map((creative) => creative.id), true)}
            >
              {exportJob?.status === "running" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Download full pack
            </Button>
          </div>

          <header className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">
              Campaign Review
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
              {packDisplay.title}
            </h1>
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              {packDisplay.createdAtLabel ? `Created ${packDisplay.createdAtLabel}` : "Saved pack"}
              {` · ${packDisplay.countsLabel}`}
            </p>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              {packDisplay.summaryLabel && packDisplay.summary ? (
                <span className="font-semibold text-foreground">{packDisplay.summaryLabel}: </span>
              ) : null}
              {packDisplay.summary || `${creatives.length} Instagram posts are ready to review, export, or edit.`}
            </p>
            {packDisplay.goal || packDisplay.focus ? (
              <div className="mt-3 flex max-w-3xl flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
                {packDisplay.goal ? (
                  <p><span className="font-semibold text-foreground">Goal:</span> {packDisplay.goal}</p>
                ) : null}
                {packDisplay.focus ? (
                  <p><span className="font-semibold text-foreground">Focus:</span> {packDisplay.focus}</p>
                ) : null}
              </div>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-foreground">
                {progress.ready}/{progress.total} ready
              </span>
              <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-foreground">
                {progress.posted}/{progress.total} posted
              </span>
              <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-foreground">
                {progress.captions} caption{progress.captions === 1 ? "" : "s"}
              </span>
            </div>
          </header>

          {creatives.length === 0 ? (
            <div className="rounded-[var(--radius)] border border-border bg-card p-8 text-center">
              <p className="text-sm font-medium text-foreground">No posts yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                This campaign exists, but no creatives were generated. Generate it again from Home, or open Campaign recipes and start a fresh pack.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button type="button" variant="outline" onClick={() => navigate(`/workspaces/${workspaceId}/home`)}>
                  Back to Home
                </Button>
                <Button type="button" onClick={() => navigate(`/workspaces/${workspaceId}/campaigns`)}>
                  Open Campaign recipes
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
              <main className="min-w-0 rounded-[var(--radius)] border border-border bg-card p-4 shadow-[var(--shadow-md)]">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      {selectedSuggestedDay} · Post {selectedIndex + 1} of {creatives.length}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-foreground">
                        {selectedCreative ? postLabel(selectedCreative, selectedIndex) : "Post"}
                      </h2>
                      {selectedCreative ? (
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-xs font-semibold",
                            reviewStatusClassName(selectedReviewStatus),
                          )}
                        >
                          {reviewStatusLabel(selectedReviewStatus)}
                        </span>
                      ) : null}
                      {selectedPostedAt ? (
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                          Posted {selectedPostedAt}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {selectedPreviewCreative ? (
                  <div className="flex justify-center rounded-[var(--radius)] bg-muted/45 p-4 sm:p-8">
                    <div className="h-[450px] w-[360px] max-w-full overflow-hidden rounded-[10px] shadow-[var(--shadow-md)]">
                      <CreativeAiHtmlThumb
                        creative={selectedPreviewCreative}
                        displayWidth={360}
                        displayHeight={450}
                        className="h-full w-full rounded-[10px]"
                      />
                    </div>
                  </div>
                ) : null}

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                  {creatives.map((creative, index) => {
                    const selected = creative.id === selectedCreative?.id;
                    const status = reviewStatusForCreative(creative);
                    return (
                      <button
                        key={creative.id}
                        type="button"
                        className={cn(
                          "rounded-[var(--radius)] border bg-background p-2 text-left transition",
                          selected
                            ? "border-accent ring-2 ring-accent/35"
                            : "border-border hover:border-accent/60",
                        )}
                        onClick={() => setSelectedId(creative.id)}
                      >
                        <div className="h-[120px] w-full overflow-hidden rounded-sm bg-muted">
                          <CreativeAiHtmlThumb
                            creative={creativeWithDraft(creative)}
                            displayWidth={96}
                            displayHeight={120}
                            className="h-full w-full rounded-sm"
                          />
                        </div>
                        <span className="mt-2 block truncate text-xs font-medium text-foreground">
                          {suggestedPostDay(campaign, index, creatives.length)}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                          {postRoleLabel(creative, index)}
                        </span>
                        <span
                          className={cn(
                            "mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            reviewStatusClassName(status),
                          )}
                        >
                          {reviewStatusLabel(status)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </main>

              <aside className="min-w-0 space-y-4">
                <section className="rounded-[var(--radius)] border border-border bg-card p-4 shadow-[var(--shadow-md)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                      post checklist
                    </p>
                    <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                      {progress.ready}/{progress.total} ready
                    </span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {creatives.map((creative, index) => {
                      const status = reviewStatusForCreative(creative);
                      const selected = creative.id === selectedCreative?.id;
                      return (
                        <button
                          key={`check-${creative.id}`}
                          type="button"
                          className={cn(
                            "w-full rounded-[var(--radius)] border p-3 text-left transition",
                            selected ? "border-accent bg-accent/10" : "border-border bg-muted/40 hover:bg-muted",
                          )}
                          onClick={() => setSelectedId(creative.id)}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                                {suggestedPostDay(campaign, index, creatives.length)}
                              </p>
                              <p className="mt-1 truncate text-sm font-semibold text-foreground">
                                {postRoleLabel(creative, index)}
                              </p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {captionStatusLabel(creative)}
                              </p>
                            </div>
                            <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold", reviewStatusClassName(status))}>
                              {reviewStatusLabel(status)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="min-w-0 rounded-[var(--radius)] border border-border bg-card p-5 shadow-[var(--shadow-md)]">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                    edit post
                  </p>
                  <div className="mt-3 space-y-3">
                    <label className="block">
                      <span className="text-xs font-semibold text-muted-foreground">Headline</span>
                      <input
                        className="mt-1 w-full rounded-[var(--radius)] border border-border bg-muted px-3 py-2 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
                        value={postDraft?.header_text ?? ""}
                        onChange={(event) => updateSelectedDraft({ header_text: event.target.value })}
                        disabled={!selectedCreative || savingPostEdits}
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-muted-foreground">Body</span>
                      <textarea
                        className="mt-1 min-h-[96px] w-full resize-y rounded-[var(--radius)] border border-border bg-muted px-3 py-2 text-sm leading-5 text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
                        value={postDraft?.description_text ?? ""}
                        onChange={(event) => updateSelectedDraft({ description_text: event.target.value })}
                        disabled={!selectedCreative || savingPostEdits}
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-muted-foreground">CTA</span>
                      <input
                        className="mt-1 w-full rounded-[var(--radius)] border border-border bg-muted px-3 py-2 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
                        value={postDraft?.cta_text ?? ""}
                        onChange={(event) => updateSelectedDraft({ cta_text: event.target.value })}
                        disabled={!selectedCreative || savingPostEdits}
                      />
                    </label>
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground">Photo</span>
                      <div className="mt-1 flex gap-2">
                        <input
                          className="min-w-0 flex-1 rounded-[var(--radius)] border border-border bg-muted px-3 py-2 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
                          value={
                            postDraft?.background_image_url_touched
                              ? postDraft.background_image_url
                              : selectedCreative
                                ? photoUrlForCreativeReview(selectedCreative)
                                : ""
                          }
                          onChange={(event) => updateSelectedDraft({
                            background_image_url: event.target.value,
                            background_image_url_touched: true,
                          })}
                          placeholder="Paste an image URL or upload a photo"
                          disabled={!selectedCreative || savingPostEdits || replacingImage}
                        />
                        <input
                          ref={replaceImageInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(event) => void replaceSelectedImage(event.target.files?.[0] ?? null)}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="shrink-0 rounded-full"
                          disabled={!selectedCreative || replacingImage}
                          onClick={() => replaceImageInputRef.current?.click()}
                          aria-label="Upload replacement photo"
                        >
                          {replacingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant={postDirty ? "default" : "outline"}
                      className="w-full gap-2 rounded-full"
                      disabled={!selectedCreative || !postDirty || savingPostEdits}
                      onClick={() => void saveSelectedPostEdits()}
                    >
                      {savingPostEdits ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      Save post edits
                    </Button>
                  </div>
                </section>

                <section className="min-w-0 rounded-[var(--radius)] border border-border bg-card p-5 shadow-[var(--shadow-md)]">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                  caption
                </p>
                <textarea
                  className="mt-3 min-h-[260px] w-full resize-y rounded-[var(--radius)] border border-border bg-muted p-4 text-sm leading-6 text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
                  value={caption}
                  onChange={(event) => {
                    if (!selectedCreative) return;
                    setCaptionDrafts((previous) => ({
                      ...previous,
                      [selectedCreative.id]: event.target.value,
                    }));
                  }}
                  placeholder="No caption has been generated for this post yet."
                  disabled={!selectedCreative || savingCaption}
                />
                <div className="mt-4 grid gap-2">
                  <Button
                    type="button"
                    variant={captionDirty ? "default" : "outline"}
                    className="gap-2 rounded-full"
                    onClick={() => void saveSelectedCaption()}
                    disabled={!selectedCreative || !captionDirty || savingCaption}
                  >
                    {savingCaption ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save caption
                  </Button>
                  <Button
                    type="button"
                    variant={selectedReviewStatus === "approved" ? "outline" : "default"}
                    className="gap-2 rounded-full"
                    onClick={() => void approveSelectedPost()}
                    disabled={!selectedCreative || approvingPost || selectedReviewStatus !== "needs_review"}
                  >
                    {approvingPost ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    {selectedReviewStatus === "needs_review" ? "Approve post" : reviewStatusLabel(selectedReviewStatus)}
                  </Button>
                  <Button
                    type="button"
                    variant={selectedReviewStatus === "posted" ? "outline" : "default"}
                    className="gap-2 rounded-full"
                    onClick={() => void markSelectedPosted()}
                    disabled={!selectedCreative || postingPost || selectedReviewStatus !== "approved"}
                  >
                    {postingPost ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    {selectedReviewStatus === "posted" ? "Posted" : "Mark as posted"}
                  </Button>
                  <Button
                    type="button"
                    className="gap-2 rounded-full"
                    onClick={() => selectedCreative && startExport([selectedCreative.id])}
                    disabled={!selectedCreative || exportJob?.status === "running"}
                  >
                    <Download className="h-4 w-4" />
                    Download post
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-2 rounded-full"
                    onClick={() => void copyCaption()}
                    disabled={!selectedCreative || !caption}
                  >
                    <Copy className="h-4 w-4" />
                    Copy caption
                  </Button>
                  {editPath ? (
                    <Button asChild variant="ghost" className="gap-2 rounded-full">
                      <Link to={editPath}>
                        <Edit3 className="h-4 w-4" />
                        Advanced editor
                      </Link>
                    </Button>
                  ) : null}
                </div>
                </section>
              </aside>
            </div>
          )}
        </div>
      </div>

      <ExportProgressPanel
        visible={exportJob != null}
        current={exportJob?.current ?? 0}
        total={exportJob?.total ?? 0}
        status={exportJob?.status ?? "running"}
        phase={exportJob?.phase}
        message={exportJob?.message}
        onDismiss={() => setExportJob(null)}
      />
    </AppLayout>
  );
}
