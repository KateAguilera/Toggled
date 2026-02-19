import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { CalendarDays, Heart, Loader2, Sparkles } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { getBrandKit } from "@/actions/brandKit";
import { useToast } from "@/hooks/use-toast";
import { useImageLibrary } from "@/hooks/useImageLibrary";
import { WEEKLY_PHOTO_FIRST_V1 } from "@/config/weeklyPacks";

interface DesignCampaign {
  id: string;
  title: string;
  description: string;
  postTypeSequence: string[];
}

interface DesignPostType {
  id: string;
  title: string;
  allowedLayoutIds: string[];
}

interface DesignLayout {
  id: string;
  renderer?: {
    templateId?: string;
  };
}

type ImageAssignment = {
  image?: string;
  image_1?: string;
  image_2?: string;
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { currentWorkspace } = useWorkspace();
  const { toast } = useToast();
  const [generatingCampaignId, setGeneratingCampaignId] = useState<string | null>(null);
  const [designCampaigns, setDesignCampaigns] = useState<DesignCampaign[]>([]);
  const [designPostTypesById, setDesignPostTypesById] = useState<Record<string, DesignPostType>>({});
  const [designLayoutsById, setDesignLayoutsById] = useState<Record<string, DesignLayout>>({});
  const [manifestLoading, setManifestLoading] = useState(false);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [brandKitMissing, setBrandKitMissing] = useState<string[]>([]);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<DesignCampaign | null>(null);
  const [imageMode, setImageMode] = useState<"auto" | "manual">("auto");
  const [imageAssignments, setImageAssignments] = useState<Record<number, ImageAssignment>>({});
  const { images: imageLibrary, loading: imageLibraryLoading, error: imageLibraryError } = useImageLibrary();

  useEffect(() => {
    try {
      if (!currentWorkspace?.id) return;
      loadManifest();
      loadBrandKitStatus();
    } catch (error) {
      console.error("Dashboard init error:", error);
    }
  }, [currentWorkspace?.id]);

  const loadManifest = async () => {
    if (!currentWorkspace?.id) return;

    try {
      setManifestLoading(true);
      setManifestError(null);
      const { data: payload, error } = await supabase.functions.invoke("design-system-manifest", {
        body: {},
      });
      if (error) {
        throw new Error(error.message || "Failed to load design system manifest");
      }
      const campaignIds = new Set([
        "bookings-booster",
        "cancellation-rescue",
        "new-client-week",
        "valentines",
      ]);
      const campaignsFromManifest = (payload?.campaigns || []).filter((c: DesignCampaign) =>
        campaignIds.has(c.id)
      );
      setDesignCampaigns(campaignsFromManifest);
      const postTypes = payload?.postTypes || [];
      const layouts = payload?.layouts || [];
      setDesignPostTypesById(
        Object.fromEntries(postTypes.map((postType: DesignPostType) => [postType.id, postType])),
      );
      setDesignLayoutsById(
        Object.fromEntries(layouts.map((layout: DesignLayout) => [layout.id, layout])),
      );
    } catch (error: any) {
      console.error("Error loading design-system-manifest:", error);
      setManifestError(error.message || "Failed to load campaign library");
    } finally {
      setManifestLoading(false);
    }
  };

  const loadBrandKitStatus = async () => {
    if (!currentWorkspace?.id) return;
    try {
      const brandKit = await getBrandKit(currentWorkspace.id);
      const missing: string[] = [];

      if (!brandKit?.handle?.trim()) {
        missing.push("handle");
      }

      if (!brandKit?.booking_method?.trim() || !brandKit?.booking_url?.trim()) {
        missing.push("booking method/link");
      }

      const services = brandKit?.services;
      const hasServices = Array.isArray(services)
        ? services.length > 0
        : services && typeof services === "object"
          ? Object.keys(services as Record<string, unknown>).length > 0
          : false;

      if (!hasServices) {
        missing.push("services");
      }

      if (!brandKit?.vibe?.trim()) {
        missing.push("vibe");
      }

      setBrandKitMissing(missing);
    } catch (error) {
      console.error("Error loading brand kit:", error);
      setBrandKitMissing(["handle", "booking method/link", "services", "vibe"]);
    }
  };

  const handleGenerateDesignCampaign = async (
    campaignId: string,
    title: string,
    options?: {
      imageMode?: "auto" | "manual";
      availableImageUrls?: string[];
      imageAssignments?: Record<number, ImageAssignment>;
    },
  ) => {
    if (!currentWorkspace?.id) return;

    if (brandKitMissing.length > 0) {
      toast({
        title: "Complete Brand Kit",
        description: "Please finish your Brand Kit before generating campaigns.",
        variant: "destructive",
      });
      navigate(`/workspaces/${currentWorkspace.id}/brand-dna`);
      return;
    }

    try {
      setGeneratingCampaignId(campaignId);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      toast({
        title: "Generating campaign",
        description: `Creating ${title} with 7 creatives...`,
      });

      const debugImages = import.meta.env.DEV;
      const { data: result, error } = await supabase.functions.invoke("generate-campaign", {
        body: {
          workspaceId: currentWorkspace.id,
          type: "design-system",
          campaignId,
          imageMode: options?.imageMode,
          availableImageUrls: options?.availableImageUrls,
          imageAssignments: options?.imageAssignments,
          debugImages,
        },
      });

      if (error) {
        throw new Error(error.message || "Failed to generate campaign");
      }

      if (!result) {
        throw new Error("No response returned from generate-campaign");
      }

      if (result?.image_debug) {
        console.log("[Dashboard] Image debug payload:", result.image_debug);
      }

      toast({
        title: "Campaign generated!",
        description: `Created ${result.creatives?.length || 0} creatives`,
      });

      const firstCreativeId = result.creatives?.[0]?.id;
      if (firstCreativeId) {
        navigate(`/workspaces/${currentWorkspace.id}/campaigns/${result.campaign.id}/creatives/${firstCreativeId}`);
      } else {
        navigate(`/workspaces/${currentWorkspace.id}/campaigns/${result.campaign.id}`);
      }
    } catch (error: any) {
      console.error("Error generating campaign:", error);
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate campaign",
        variant: "destructive",
      });
    } finally {
      setGeneratingCampaignId(null);
    }
  };

  const brandKitReady = brandKitMissing.length === 0;
  const orderedCampaignIds = ["bookings-booster", "cancellation-rescue", "new-client-week", "valentines"];
  const orderedCampaigns = orderedCampaignIds
    .map((id) => designCampaigns.find((c) => c.id === id))
    .filter((c): c is DesignCampaign => Boolean(c));
  const valentinesCampaign = orderedCampaigns.find((c) => c.id === "valentines");

  const isProofPostType = (postTypeId: string) => {
    const postType = designPostTypesById[postTypeId];
    if (!postType) return false;
    return postType.allowedLayoutIds.includes("feed_before_after_split");
  };

  const openImagePicker = (campaign: DesignCampaign) => {
    setSelectedCampaign(campaign);
    setImageMode("auto");
    setImageAssignments({});
    setImagePickerOpen(true);
  };

  const updateAssignment = (index: number, slot: keyof ImageAssignment, url: string | null) => {
    setImageAssignments((prev) => ({
      ...prev,
      [index]: {
        ...prev[index],
        [slot]: url || undefined,
      },
    }));
  };

  const handleConfirmGenerate = async () => {
    if (!selectedCampaign) return;
    const availableImageUrls = imageLibrary || [];
    const assignments = imageMode === "manual" ? imageAssignments : undefined;
    await handleGenerateDesignCampaign(selectedCampaign.id, selectedCampaign.title, {
      imageMode,
      availableImageUrls,
      imageAssignments: assignments,
    });
    setImagePickerOpen(false);
  };

  // -------------------------------------------------------------------
  // Weekly Pack generation
  // -------------------------------------------------------------------
  const [generatingWeeklyPack, setGeneratingWeeklyPack] = useState(false);

  const handleGenerateWeeklyPack = async () => {
    if (!currentWorkspace?.id) return;

    if (brandKitMissing.length > 0) {
      toast({
        title: "Complete Brand Kit",
        description: "Please finish your Brand Kit before generating a weekly pack.",
        variant: "destructive",
      });
      navigate(`/workspaces/${currentWorkspace.id}/brand-dna`);
      return;
    }

    try {
      setGeneratingWeeklyPack(true);

      toast({
        title: "Generating week",
        description: `Creating ${WEEKLY_PHOTO_FIRST_V1.slots.length} posts from Weekly Pack...`,
      });

      const { data: result, error } = await supabase.functions.invoke("generate-campaign", {
        body: {
          workspaceId: currentWorkspace.id,
          type: "weekly-pack",
          packId: WEEKLY_PHOTO_FIRST_V1.id,
          availableImageUrls: imageLibrary || [],
        },
      });

      if (error) {
        // Prefer the actual error message from the function body over the generic supabase-js wrapper
        const serverMsg = (result as any)?.error;
        throw new Error(serverMsg || error.message || "Failed to generate weekly pack");
      }

      if (!result) {
        throw new Error("No response returned from generate-campaign");
      }

      toast({
        title: "Week generated!",
        description: `Created ${result.creatives?.length || 0} creatives`,
      });

      const firstCreativeId = result.creatives?.[0]?.id;
      if (firstCreativeId) {
        navigate(`/workspaces/${currentWorkspace.id}/campaigns/${result.campaign.id}/creatives/${firstCreativeId}`);
      } else {
        navigate(`/workspaces/${currentWorkspace.id}/campaigns/${result.campaign.id}`);
      }
    } catch (error: any) {
      console.error("Error generating weekly pack:", error);
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate weekly pack",
        variant: "destructive",
      });
    } finally {
      setGeneratingWeeklyPack(false);
    }
  };

  return (
    <AppLayout>
      <PageShell className="space-y-8 animate-fade-in">
        <div>
          <h1 className="text-2xl font-heading font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Generate a full week of posts from your Brand Kit.
          </p>
        </div>

        {/* Coming up + This week */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-pink-200 bg-pink-50/40">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-pink-500" />
                Coming up (Valentines)
              </CardTitle>
              <CardDescription>
                Seasonal campaign ready for Valentine’s week.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {valentinesCampaign?.description || "Generate a seasonal set of 7 posts."}
              </p>
              <Button
                onClick={() => valentinesCampaign && openImagePicker(valentinesCampaign)}
                disabled={!valentinesCampaign || !brandKitReady || generatingCampaignId === "valentines"}
                className="gap-2"
              >
                {generatingCampaignId === "valentines" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Valentines
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-primary" />
                Weekly Pack
              </CardTitle>
              <CardDescription>
                Generate a full week: 5 feed posts + 2 stories.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {WEEKLY_PHOTO_FIRST_V1.slots.length} posts aligned to your Brand Kit.
                Swap layouts per slot after generating.
              </p>
              <Button
                onClick={handleGenerateWeeklyPack}
                disabled={!brandKitReady || generatingWeeklyPack}
                className="gap-2"
              >
                {generatingWeeklyPack ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Week
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Brand Kit gate */}
        {!brandKitReady && (
          <Card className="border-warning/40 bg-warning/10">
            <CardHeader>
              <CardTitle>Complete Brand Kit to generate campaigns</CardTitle>
              <CardDescription>
                Missing: {brandKitMissing.join(", ")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => navigate(`/workspaces/${currentWorkspace?.id}/brand-dna`)}>
                Complete Brand Kit
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Design System Campaigns */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>Design System Campaigns</CardTitle>
                <CardDescription>Generate a 7-post campaign using the V1 design system.</CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/design-system-preview')}
              >
                Preview JSON
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {manifestLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : manifestError ? (
              <div className="text-sm text-destructive">{manifestError}</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {orderedCampaigns.map((campaign) => (
                  <Card key={campaign.id} className="border-muted/40">
                    <CardContent className="pt-6 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h3 className="font-semibold">{campaign.title}</h3>
                          <p className="text-sm text-muted-foreground">{campaign.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">
                          {campaign.postTypeSequence.length} posts
                        </p>
                        <Button
                          onClick={() => openImagePicker(campaign)}
                          disabled={!brandKitReady || generatingCampaignId === campaign.id}
                          className="gap-2"
                        >
                          {generatingCampaignId === campaign.id ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-4 w-4" />
                              Generate
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={imagePickerOpen} onOpenChange={setImagePickerOpen}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Choose images for this campaign</DialogTitle>
              <DialogDescription>
                Pick images per post, or let the platform auto-pick from your library.
              </DialogDescription>
            </DialogHeader>

            <div className="flex gap-2">
              <Button
                type="button"
                variant={imageMode === "auto" ? "default" : "outline"}
                onClick={() => setImageMode("auto")}
              >
                Auto-pick images
              </Button>
              <Button
                type="button"
                variant={imageMode === "manual" ? "default" : "outline"}
                onClick={() => setImageMode("manual")}
              >
                Pick per post
              </Button>
            </div>

            {imageLibraryLoading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading image library...
              </div>
            )}

            {imageLibraryError && (
              <div className="text-sm text-destructive">{imageLibraryError}</div>
            )}

            {imageMode === "auto" && (
              <div className="text-sm text-muted-foreground">
                We’ll randomly assign images from your library across the 7 posts.
              </div>
            )}

            {imageMode === "manual" && selectedCampaign && (
              <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
                {selectedCampaign.postTypeSequence.map((postTypeId, index) => {
                  const postType = designPostTypesById[postTypeId];
                  const needsBeforeAfter = isProofPostType(postTypeId);
                  const assignment = imageAssignments[index] || {};
                  const imageOptions = imageLibrary.slice(0, 60);

                  const renderPicker = (slot: keyof ImageAssignment, label: string) => (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">{label}</Label>
                        {assignment[slot] && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => updateAssignment(index, slot, null)}
                          >
                            Clear
                          </Button>
                        )}
                      </div>
                      {assignment[slot] && (
                        <img
                          src={assignment[slot]}
                          alt="Selected"
                          className="h-24 w-full object-cover rounded border"
                        />
                      )}
                      <div className="grid grid-cols-4 gap-2 max-h-36 overflow-y-auto">
                        {imageOptions.map((url) => (
                          <button
                            key={`${index}-${slot}-${url}`}
                            type="button"
                            onClick={() => updateAssignment(index, slot, url)}
                            className={`rounded border overflow-hidden ${
                              assignment[slot] === url ? "ring-2 ring-primary" : "hover:border-primary"
                            }`}
                          >
                            <img src={url} alt="Option" className="h-16 w-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  );

                  return (
                    <div key={`${postTypeId}-${index}`} className="space-y-3">
                      <div className="text-sm font-semibold">
                        {index + 1}. {postType?.title || postTypeId}
                      </div>
                      {needsBeforeAfter ? (
                        <div className="grid gap-4 md:grid-cols-2">
                          {renderPicker("image_1", "Before image")}
                          {renderPicker("image_2", "After image")}
                        </div>
                      ) : (
                        renderPicker("image", "Image")
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setImagePickerOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmGenerate}
                disabled={!selectedCampaign || !brandKitReady || generatingCampaignId === selectedCampaign?.id}
                className="gap-2"
              >
                {generatingCampaignId === selectedCampaign?.id ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate campaign
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PageShell>
    </AppLayout>
  );
}
