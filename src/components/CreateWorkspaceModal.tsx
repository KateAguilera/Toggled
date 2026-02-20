import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { BrandSettings } from "@/types/brandDNA";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { createWorkspaceWithScrape, WorkspaceRecord } from "@/actions/workspaces";

interface CreateWorkspaceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Step = "form" | "processing" | "result";

type ResultStatus = "success" | "warning" | "error" | null;

export function CreateWorkspaceModal({ open, onOpenChange }: CreateWorkspaceModalProps) {
  const { refreshWorkspaces, selectWorkspace } = useWorkspace();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>("form");
  const [loading, setLoading] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [resultStatus, setResultStatus] = useState<ResultStatus>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [scrapedBrandSettings, setScrapedBrandSettings] = useState<BrandSettings | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [createdWorkspaceId, setCreatedWorkspaceId] = useState<string | null>(null);
  const [scrapedImages, setScrapedImages] = useState<{ src: string; alt: string }[]>([]);

  const resetForm = () => {
    setStep("form");
    setWorkspaceName("");
    setWebsiteUrl("");
    setResultStatus(null);
    setResultMessage(null);
    setScrapedBrandSettings(null);
    setWarnings([]);
    setLoading(false);
    setCreatedWorkspaceId(null);
    setScrapedImages([]);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm();
    }
    onOpenChange(newOpen);
  };

  const handleSubmit = async () => {
    if (!workspaceName.trim()) {
      toast({ title: "Error", description: "Workspace name is required", variant: "destructive" });
      return;
    }

    if (!websiteUrl.trim()) {
      toast({ title: "Error", description: "Website URL is required", variant: "destructive" });
      return;
    }

    setLoading(true);
    setStep("processing");
    setWarnings([]);
    setResultStatus(null);
    setResultMessage(null);

    try {
      console.log("[CreateWorkspaceModal] Submitting workspace creation:", {
        name: workspaceName.trim(),
        website_url: websiteUrl.trim(),
      });

      const result = await createWorkspaceWithScrape({
        name: workspaceName.trim(),
        website_url: websiteUrl.trim(),
      });

      console.log("[CreateWorkspaceModal] Received result:", result);
      console.log("[CreateWorkspaceModal] result.success:", result.success);
      console.log("[CreateWorkspaceModal] result.workspace:", result.workspace);
      console.log("[CreateWorkspaceModal] result.message:", result.message);
      console.log("[CreateWorkspaceModal] result.scraped_images:", result.scraped_images);
      console.log("[CreateWorkspaceModal] result.scraped_images length:", result.scraped_images?.length);

      // Check if the operation succeeded
      if (!result.success || !result.workspace) {
        console.error("[CreateWorkspaceModal] Creation failed or no workspace returned");
        setResultStatus("error");
        setResultMessage(result.message || "Could not create workspace");
        setWarnings(result.warnings || []);
        toast({ title: "Error", description: result.message || "Could not create workspace", variant: "destructive" });
        return;
      }

      console.log("[CreateWorkspaceModal] Creation successful, processing workspace...");

      // Success - workspace created
      await refreshWorkspaces();
      selectWorkspace(result.workspace);
      setCreatedWorkspaceId(result.workspace.id);

      const warningList = result.warnings || [];
      setWarnings(warningList);
      setScrapedBrandSettings(result.brandSettings ?? null);
      
      // Store scraped images - always try to set them
      const images = result.scraped_images || [];
      console.log("[CreateWorkspaceModal] Setting scraped images, count:", images.length);
      setScrapedImages(images);
      
      if (images.length === 0) {
        console.warn("[CreateWorkspaceModal] No images received from scrape!");
      }

      const scrapeIssue = warningList.some((warning) =>
        warning.toLowerCase().includes("scrap"),
      );

      const warningMessage = scrapeIssue
        ? "Workspace created but scraping failed."
        : "Workspace created, but brand details need attention.";

      if (!scrapeIssue && warningList.length === 0) {
        setResultStatus("success");
        setResultMessage(result.message || "Workspace created and Brand DNA drafted.");
        toast({ title: "Success", description: "Workspace created" });
      } else {
        setResultStatus("warning");
        setResultMessage(result.message || warningMessage);
        toast({ title: "Warning", description: warningMessage });
      }
    } catch (err: any) {
      // This should only catch unexpected errors (network issues, etc.)
      console.error("Unexpected error creating workspace:", err);
      setResultStatus("error");
      setResultMessage(err.message || "An unexpected error occurred");
      toast({ title: "Error", description: err.message || "An unexpected error occurred", variant: "destructive" });
    } finally {
      setLoading(false);
      setStep("result");
    }
  };

  const handleCreateAnother = () => {
    resetForm();
    setStep("form");
  };

  const handleGoToBrandDNA = () => {
    handleOpenChange(false);
    if (createdWorkspaceId) {
      // Pass scraped images to Brand DNA page via navigation state
      navigate(`/workspaces/${createdWorkspaceId}/brand-dna`, {
        state: { scrapedImages }
      });
    } else {
      navigate("/brand-dna", {
        state: { scrapedImages }
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {step === "form" && "Create New Workspace"}
            {step === "processing" && "Analyzing your brand"}
            {step === "result" && "Workspace status"}
          </DialogTitle>
          <DialogDescription>
            {step === "form" && "Enter a workspace name and website. We will scrape brand details on the server."}
            {step === "processing" && "Hold tight — we’re scraping your site and drafting Brand DNA."}
            {step === "result" && "Here’s what we found. You can jump into Brand DNA to fine-tune anything."}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {step === "form" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="workspace-name">Workspace Name *</Label>
                <Input
                  id="workspace-name"
                  placeholder="e.g. Acme Inc."
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="workspace-url">Website URL *</Label>
                <Input
                  id="workspace-url"
                  placeholder="https://example.com"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  We’ll scrape this URL server-side to capture your logo, tone, and key messaging.
                </p>
              </div>
            </div>
          )}

          {step === "processing" && (
            <div className="flex flex-col items-center justify-center py-10 space-y-4">
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping" />
                <div className="bg-primary/10 p-4 rounded-full relative">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              </div>
              <p className="text-sm font-medium text-center animate-pulse">
                Scraping {websiteUrl}...
                <br />
                <span className="text-xs text-muted-foreground font-normal">
                  Extracting logos, colors, tone of voice, and audience insights.
                </span>
              </p>
            </div>
          )}

          {step === "result" && (
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
              {resultStatus === "success" && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertTitle>Workspace created</AlertTitle>
                  <AlertDescription>{resultMessage}</AlertDescription>
                </Alert>
              )}

              {resultStatus === "error" && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>We couldn’t finish the setup</AlertTitle>
                  <AlertDescription>{resultMessage || "Something went wrong. Please try again."}</AlertDescription>
                </Alert>
              )}

              {resultStatus === "warning" && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Workspace created with warnings</AlertTitle>
                  <AlertDescription>{resultMessage}</AlertDescription>
                </Alert>
              )}

              {warnings.length > 0 && (
                <Alert variant="default">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Heads up</AlertTitle>
                  <AlertDescription>
                    {warnings.map((warning, index) => (
                      <p key={index} className="text-xs">
                        {warning}
                      </p>
                    ))}
                  </AlertDescription>
                </Alert>
              )}

              {scrapedBrandSettings && (
                <div className="space-y-4">
                  {scrapedBrandSettings.logo_url && (
                    <div className="flex items-center justify-center">
                      <img
                        src={scrapedBrandSettings.logo_url}
                        alt="Brand logo preview"
                        className="max-h-16 object-contain"
                      />
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    {scrapedBrandSettings.primary_colour && (
                      <div className="rounded-lg border p-3">
                        <p className="text-xs text-muted-foreground mb-1">Primary colour</p>
                        <div className="flex items-center gap-3">
                          <div
                            className="h-8 w-8 rounded-full border"
                            style={{ backgroundColor: scrapedBrandSettings.primary_colour }}
                          />
                          <span className="text-sm font-medium">
                            {scrapedBrandSettings.primary_colour}
                          </span>
                        </div>
                      </div>
                    )}
                    {scrapedBrandSettings.secondary_colour && (
                      <div className="rounded-lg border p-3">
                        <p className="text-xs text-muted-foreground mb-1">Secondary colour</p>
                        <div className="flex items-center gap-3">
                          <div
                            className="h-8 w-8 rounded-full border"
                            style={{ backgroundColor: scrapedBrandSettings.secondary_colour }}
                          />
                          <span className="text-sm font-medium">
                            {scrapedBrandSettings.secondary_colour}
                          </span>
                        </div>
                      </div>
                    )}
                    {(scrapedBrandSettings.tone_of_voice || scrapedBrandSettings.tone) && (
                      <div className="rounded-lg border p-3 sm:col-span-2">
                        <p className="text-xs text-muted-foreground mb-1">Tone of voice</p>
                        <p className="text-sm font-medium">
                          {scrapedBrandSettings.tone_of_voice || scrapedBrandSettings.tone}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">About</p>
                    <p className="text-sm leading-relaxed">
                      {scrapedBrandSettings.summary ||
                        scrapedBrandSettings.about ||
                        "We saved your workspace. Open Brand DNA to flesh out the story."}
                    </p>
                  </div>

                  {scrapedBrandSettings.values && scrapedBrandSettings.values.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Core Values</p>
                      <div className="flex flex-wrap gap-2">
                        {scrapedBrandSettings.values.map((value, index) => (
                          <span key={index} className="px-3 py-1 rounded-full bg-muted text-xs font-medium">
                            {value}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {scrapedBrandSettings.colours && scrapedBrandSettings.colours.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Palette</p>
                      <div className="flex flex-wrap gap-3">
                        {scrapedBrandSettings.colours.slice(0, 5).map((color, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full border" style={{ backgroundColor: color }} />
                            <span className="text-xs font-medium">{color}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {scrapedBrandSettings.audience && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Audience</p>
                      <p className="text-sm">{scrapedBrandSettings.audience}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Scraped Images Gallery */}
              {scrapedImages.length > 0 && (
                <div className="space-y-3 mt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">
                      Website Images ({scrapedImages.length})
                    </p>
                  </div>
                  <div className="grid grid-cols-4 gap-2 max-h-[200px] overflow-y-auto rounded-lg border p-2">
                    {scrapedImages.slice(0, 20).map((image, index) => (
                      <div
                        key={index}
                        className="aspect-square rounded-md overflow-hidden bg-muted cursor-pointer hover:ring-2 hover:ring-primary transition-all"
                        title={image.alt || `Image ${index + 1}`}
                      >
                        <img
                          src={image.src}
                          alt={image.alt || `Scraped image ${index + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    These images will be available in Brand DNA for use in your campaigns.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          {step === "form" && (
            <Button onClick={handleSubmit} disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create workspace
            </Button>
          )}

          {step === "result" && (
            <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-between">
              <Button variant="outline" onClick={handleCreateAnother}>
                Create another
              </Button>
              <Button onClick={handleGoToBrandDNA} disabled={resultStatus !== "success"}>
                Go to Brand DNA
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
