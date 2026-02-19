import { useState, useEffect } from "react";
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
import { Loader2, CheckCircle, AlertCircle, Sparkles, Link2 } from "lucide-react";
import { BrandSettings } from "@/types/brandDNA";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { createWorkspaceWithScrape, WorkspaceRecord } from "@/actions/workspaces";

// Processing step configuration
const PROCESSING_STEPS = [
  { id: 'connect', label: 'Connecting to website', duration: 2000 },
  { id: 'fonts', label: 'Picking brand fonts', duration: 3000 },
  { id: 'colors', label: 'Extracting color palette', duration: 2500 },
  { id: 'images', label: 'Pulling images from your website', duration: 4000 },
  { id: 'voice', label: 'Analyzing brand voice', duration: 3000 },
  { id: 'services', label: 'Finding services & pricing', duration: 2000 },
  { id: 'finalize', label: 'Finalizing your Business DNA', duration: 2000 },
];

interface BusinessData {
  instagram_handle: string | null;
  booking: {
    method: string | null;
    url: string | null;
    phone: string | null;
  };
  services: Array<{ name: string; price: string }>;
  vibe: string | null;
  tagline: string | null;
  brand_values: string[];
  brand_aesthetic: string[];
}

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
  
  // New state for enhanced processing UI
  const [processingStepIndex, setProcessingStepIndex] = useState(0);
  const [scrapedFonts, setScrapedFonts] = useState<string[]>([]);
  const [businessData, setBusinessData] = useState<BusinessData | null>(null);
  
  // Animate through processing steps
  useEffect(() => {
    if (step !== 'processing') {
      setProcessingStepIndex(0);
      return;
    }
    
    const stepDurations = PROCESSING_STEPS.map(s => s.duration);
    let currentIndex = 0;
    
    const advanceStep = () => {
      if (currentIndex < PROCESSING_STEPS.length - 1) {
        currentIndex++;
        setProcessingStepIndex(currentIndex);
        setTimeout(advanceStep, stepDurations[currentIndex]);
      }
    };
    
    const timeout = setTimeout(advanceStep, stepDurations[0]);
    return () => clearTimeout(timeout);
  }, [step]);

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
    setProcessingStepIndex(0);
    setScrapedFonts([]);
    setBusinessData(null);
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
      
      // Store fonts
      const fonts = result.fonts || [];
      console.log("[CreateWorkspaceModal] Setting fonts:", fonts);
      setScrapedFonts(fonts);
      
      // Store business data
      const bData = result.business_data || null;
      console.log("[CreateWorkspaceModal] Setting business data:", bData);
      setBusinessData(bData);
      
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
      // Navigate to the Pomelli-style Business DNA Summary page
      navigate(`/workspaces/${createdWorkspaceId}/business-dna`, {
        state: { scrapedImages, fonts: scrapedFonts, businessData }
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
            <div className="flex flex-col items-center py-6 space-y-6">
              {/* Header */}
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-serif italic text-foreground">
                  Generating your Business DNA
                </h2>
                <p className="text-sm text-muted-foreground">
                  We're researching and analyzing your business.
                  <br />
                  It will take several minutes. Feel free to come back later.
                </p>
              </div>
              
              {/* Current step indicator */}
              <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-primary/10 border border-primary/20">
                <Sparkles className="h-5 w-5 text-primary animate-pulse" />
                <span className="text-sm font-medium text-foreground">
                  {PROCESSING_STEPS[processingStepIndex]?.label || 'Processing...'}
                </span>
              </div>
              
              {/* Website preview card */}
              <div className="w-full max-w-md rounded-2xl overflow-hidden border border-border/50 shadow-lg bg-card">
                <div className="aspect-[16/10] bg-muted relative">
                  <iframe
                    src={websiteUrl}
                    className="w-full h-full border-0 pointer-events-none"
                    title="Website preview"
                    sandbox="allow-same-origin"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
                </div>
                <div className="p-4 flex items-center gap-3 bg-card border-t border-border/30">
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-primary truncate">{websiteUrl}</span>
                </div>
              </div>
              
              {/* Time estimate */}
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">About 2-4 minutes left</span>
              </div>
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
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Colors</p>
                      <div className="flex flex-wrap gap-3">
                        {scrapedBrandSettings.colours.slice(0, 5).map((color, index) => (
                          <div key={index} className="flex flex-col items-center gap-1">
                            <div className="h-12 w-12 rounded-full border shadow-sm" style={{ backgroundColor: color }} />
                            <span className="text-xs text-muted-foreground">{color}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Fonts section */}
                  {scrapedFonts.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Fonts</p>
                      <div className="flex flex-wrap gap-4">
                        {scrapedFonts.slice(0, 3).map((font, index) => (
                          <div key={index} className="rounded-lg border p-3 bg-muted/30">
                            <p className="text-2xl font-bold" style={{ fontFamily: font }}>Aa</p>
                            <p className="text-xs text-muted-foreground mt-1">{font}</p>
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

                  {/* Business Data sections */}
                  {businessData?.tagline && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Tagline</p>
                      <p className="text-sm italic text-primary">{businessData.tagline}</p>
                    </div>
                  )}

                  {businessData?.brand_values && businessData.brand_values.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Brand Values</p>
                      <div className="flex flex-wrap gap-2">
                        {businessData.brand_values.map((value, index) => (
                          <span key={index} className="px-3 py-1 rounded-full bg-muted text-xs font-medium">
                            {value}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {businessData?.brand_aesthetic && businessData.brand_aesthetic.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Brand Aesthetic</p>
                      <div className="flex flex-wrap gap-2">
                        {businessData.brand_aesthetic.map((item, index) => (
                          <span key={index} className="px-3 py-1 rounded-full border text-xs font-medium">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {businessData?.vibe && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Vibe</p>
                      <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium capitalize">
                        {businessData.vibe}
                      </span>
                    </div>
                  )}

                  {businessData?.instagram_handle && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Instagram</p>
                      <p className="text-sm font-medium text-primary">{businessData.instagram_handle}</p>
                    </div>
                  )}

                  {businessData?.booking?.method && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Booking</p>
                      <p className="text-sm">
                        <span className="capitalize">{businessData.booking.method}</span>
                        {businessData.booking.url && (
                          <span className="text-muted-foreground ml-2">• {businessData.booking.url}</span>
                        )}
                      </p>
                    </div>
                  )}

                  {businessData?.services && businessData.services.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">
                        Services ({businessData.services.length})
                      </p>
                      <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                        {businessData.services.slice(0, 8).map((service, index) => (
                          <div key={index} className="flex justify-between text-xs p-2 rounded bg-muted/30">
                            <span className="truncate">{service.name}</span>
                            <span className="font-medium text-primary ml-2">{service.price}</span>
                          </div>
                        ))}
                      </div>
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
            <Button onClick={handleSubmit} disabled={loading} className="w-full sm:w-auto">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create workspace
            </Button>
          )}

          {step === "processing" && (
            <p className="text-xs text-muted-foreground text-center w-full">
              You can close this modal and come back later. Your workspace is being created.
            </p>
          )}

          {step === "result" && (
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
              <p className="text-sm text-muted-foreground">
                Next we'll use your Business DNA to generate social media campaigns
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleCreateAnother}>
                  Create another
                </Button>
                <Button 
                  onClick={handleGoToBrandDNA} 
                  disabled={resultStatus === "error"}
                  className="bg-primary/90 hover:bg-primary"
                >
                  Looks good
                </Button>
              </div>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
