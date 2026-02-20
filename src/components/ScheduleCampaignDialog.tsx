import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { Calendar, Clock, Instagram, Facebook, Linkedin, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import {
  scheduleCampaign,
  getIntegrationStatus,
} from "@/actions/scheduling";
import type { Platform, VariantType, IntegrationStatus } from "@/types/scheduling";
import { PLATFORM_VARIANTS } from "@/types/scheduling";

interface ScheduleCampaignDialogProps {
  open: boolean;
  onClose: () => void;
  campaignId: string;
  campaignTitle: string;
  creativesCount: number;
}

type Step = 1 | 2 | 3 | 4;

interface PlatformSelection {
  platform: Platform;
  selected: boolean;
  variants: Set<VariantType>;
}

const PLATFORM_ICONS = {
  instagram: Instagram,
  facebook: Facebook,
  linkedin: Linkedin,
};

const PLATFORM_LABELS = {
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
};

export default function ScheduleCampaignDialog({
  open,
  onClose,
  campaignId,
  campaignTitle,
  creativesCount,
}: ScheduleCampaignDialogProps) {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const { toast } = useToast();

  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);

  // Platform selections
  const [platformSelections, setPlatformSelections] = useState<PlatformSelection[]>([
    { platform: "instagram", selected: false, variants: new Set(["portrait"]) },
    { platform: "facebook", selected: false, variants: new Set(["square"]) },
    { platform: "linkedin", selected: false, variants: new Set(["standard"]) },
  ]);

  // Date and time
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("12:00");

  // Results
  const [scheduling, setScheduling] = useState(false);
  const [scheduleProgress, setScheduleProgress] = useState(0);
  const [scheduleResults, setScheduleResults] = useState<{
    scheduled: number;
    failed: number;
    errors: string[];
  } | null>(null);

  // Load integrations on mount
  useEffect(() => {
    if (open && user) {
      loadIntegrations();
      // Set default date to today
      const today = new Date().toISOString().split("T")[0];
      setScheduledDate(today);
    }
  }, [open, user]);

  const loadIntegrations = async () => {
    if (!user) return;
    const status = await getIntegrationStatus(user.id);
    setIntegrations(status);
  };

  const handlePlatformToggle = (platform: Platform) => {
    setPlatformSelections((prev) =>
      prev.map((p) =>
        p.platform === platform ? { ...p, selected: !p.selected } : p
      )
    );
  };

  const handleVariantToggle = (platform: Platform, variant: VariantType) => {
    setPlatformSelections((prev) =>
      prev.map((p) => {
        if (p.platform === platform) {
          const newVariants = new Set(p.variants);
          if (newVariants.has(variant)) {
            newVariants.delete(variant);
          } else {
            newVariants.add(variant);
          }
          return { ...p, variants: newVariants };
        }
        return p;
      })
    );
  };

  const handleNext = () => {
    if (step === 1) {
      // Check if at least one platform is selected
      const hasSelection = platformSelections.some((p) => p.selected);
      if (!hasSelection) {
        toast({
          title: "No platforms selected",
          description: "Please select at least one platform",
          variant: "destructive",
        });
        return;
      }

      // Check if selected platforms are connected
      const selectedPlatforms = platformSelections.filter((p) => p.selected);
      const disconnected = selectedPlatforms.filter(
        (p) => !integrations.find((i) => i.platform === p.platform)?.connected
      );
      
      if (disconnected.length > 0) {
        toast({
          title: "Platforms not connected",
          description: `Please connect ${disconnected.map((p) => PLATFORM_LABELS[p.platform]).join(", ")} in Settings before scheduling`,
          variant: "destructive",
        });
        return;
      }
    }

    if (step === 2) {
      // Check if variants are selected for each platform
      const invalidSelections = platformSelections.filter(
        (p) => p.selected && p.variants.size === 0
      );
      if (invalidSelections.length > 0) {
        toast({
          title: "No variants selected",
          description: "Please select at least one size variant for each platform",
          variant: "destructive",
        });
        return;
      }
    }

    if (step === 3) {
      if (!scheduledDate || !scheduledTime) {
        toast({
          title: "Date/time required",
          description: "Please select a date and time to schedule",
          variant: "destructive",
        });
        return;
      }
    }

    setStep((prev) => Math.min(prev + 1, 4) as Step);
  };

  const handleBack = () => {
    setStep((prev) => Math.max(prev - 1, 1) as Step);
  };

  const handleSchedule = async () => {
    if (!user || !currentWorkspace) return;

    setScheduling(true);
    setScheduleProgress(0);

    try {
      const selectedPlatforms = platformSelections
        .filter((p) => p.selected)
        .map((p) => ({
          platform: p.platform,
          variants: Array.from(p.variants) as VariantType[],
        }));

      const result = await scheduleCampaign(
        {
          campaignId,
          platforms: selectedPlatforms,
          scheduledDate,
          scheduledTime,
        },
        user.id,
        currentWorkspace.id
      );

      setScheduleProgress(100);
      setScheduleResults(result);

      if (result.success) {
        toast({
          title: "Campaign scheduled!",
          description: `${result.scheduled} creatives scheduled successfully`,
        });
      } else {
        toast({
          title: "Scheduling completed with errors",
          description: `${result.scheduled} succeeded, ${result.failed} failed`,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error("Error scheduling campaign:", error);
      toast({
        title: "Scheduling failed",
        description: error.message || "Failed to schedule campaign",
        variant: "destructive",
      });
    } finally {
      setScheduling(false);
    }
  };

  const handleClose = () => {
    setStep(1);
    setScheduleResults(null);
    setScheduleProgress(0);
    onClose();
  };

  const selectedPlatformsCount = platformSelections.filter((p) => p.selected).length;
  const totalVariants = platformSelections
    .filter((p) => p.selected)
    .reduce((sum, p) => sum + p.variants.size, 0);
  const totalPosts = creativesCount * totalVariants;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Schedule Campaign</DialogTitle>
          <DialogDescription>
            Schedule "{campaignTitle}" to social media platforms
          </DialogDescription>
        </DialogHeader>

        {/* Progress indicator */}
        <div className="flex items-center gap-2 mb-6">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={`h-2 flex-1 rounded-full ${
                s <= step ? "bg-primary" : "bg-muted"
              }`}
            />
          ))}
        </div>

        {/* Step 1: Select Platforms */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="font-semibold">Select Platforms</h3>
            <div className="space-y-3">
              {platformSelections.map((platform) => {
                const Icon = PLATFORM_ICONS[platform.platform];
                const integration = integrations.find(
                  (i) => i.platform === platform.platform
                );
                const isConnected = integration?.connected || false;

                return (
                  <div
                    key={platform.platform}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={platform.selected}
                        onCheckedChange={() => handlePlatformToggle(platform.platform)}
                        disabled={!isConnected}
                      />
                      <Icon className="h-5 w-5" />
                      <div>
                        <p className="font-medium">
                          {PLATFORM_LABELS[platform.platform]}
                        </p>
                        {isConnected ? (
                          <p className="text-sm text-muted-foreground">
                            Connected as {integration?.username}
                          </p>
                        ) : (
                          <p className="text-sm text-destructive">
                            Not connected - Go to Settings to connect
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Select Variants */}
        {step === 2 && (
          <div className="space-y-4">
            <h3 className="font-semibold">Select Size Variants</h3>
            {platformSelections
              .filter((p) => p.selected)
              .map((platform) => (
                <div key={platform.platform} className="space-y-2">
                  <Label className="flex items-center gap-2">
                    {(() => {
                      const Icon = PLATFORM_ICONS[platform.platform];
                      return <Icon className="h-4 w-4" />;
                    })()}
                    {PLATFORM_LABELS[platform.platform]}
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {PLATFORM_VARIANTS[platform.platform].map((variant) => (
                      <div
                        key={variant.variantType}
                        className={`p-3 border rounded cursor-pointer ${
                          platform.variants.has(variant.variantType)
                            ? "border-primary bg-primary/5"
                            : "border-border"
                        }`}
                        onClick={() =>
                          handleVariantToggle(platform.platform, variant.variantType)
                        }
                      >
                        <p className="font-medium text-sm">{variant.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {variant.size.width}x{variant.size.height}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* Step 3: Date and Time */}
        {step === 3 && (
          <div className="space-y-4">
            <h3 className="font-semibold">Schedule Date & Time</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="date" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Date
                </Label>
                <Input
                  id="date"
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="time" className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Time
                </Label>
                <Input
                  id="time"
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review & Confirm */}
        {step === 4 && (
          <div className="space-y-4">
            <h3 className="font-semibold">Review & Confirm</h3>
            
            {!scheduling && !scheduleResults && (
              <>
                <Alert>
                  <AlertDescription>
                    <div className="space-y-2">
                      <p>
                        <strong>{creativesCount}</strong> creatives will be resized and
                        scheduled to:
                      </p>
                      <ul className="list-disc list-inside space-y-1">
                        {platformSelections
                          .filter((p) => p.selected)
                          .map((p) => (
                            <li key={p.platform}>
                              <strong>{PLATFORM_LABELS[p.platform]}</strong>:{" "}
                              {Array.from(p.variants).join(", ")}
                            </li>
                          ))}
                      </ul>
                      <p>
                        <strong>Total posts:</strong> {totalPosts}
                      </p>
                      <p>
                        <strong>Scheduled for:</strong> {scheduledDate} at{" "}
                        {scheduledTime}
                      </p>
                    </div>
                  </AlertDescription>
                </Alert>
              </>
            )}

            {scheduling && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Scheduling campaign...</span>
                </div>
                <Progress value={scheduleProgress} />
              </div>
            )}

            {scheduleResults && (
              <div className="space-y-3">
                {scheduleResults.success ? (
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>
                      Successfully scheduled {scheduleResults.scheduled} posts!
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Scheduled {scheduleResults.scheduled} posts, {scheduleResults.failed}{" "}
                      failed.
                      {scheduleResults.errors.length > 0 && (
                        <details className="mt-2">
                          <summary className="cursor-pointer">View errors</summary>
                          <ul className="mt-2 text-xs space-y-1">
                            {scheduleResults.errors.map((error, i) => (
                              <li key={i}>{error}</li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          {step > 1 && !scheduling && !scheduleResults && (
            <Button variant="outline" onClick={handleBack}>
              Back
            </Button>
          )}
          {step < 4 && (
            <Button onClick={handleNext}>
              Next
            </Button>
          )}
          {step === 4 && !scheduling && !scheduleResults && (
            <Button onClick={handleSchedule}>
              Schedule Campaign
            </Button>
          )}
          {scheduleResults && (
            <Button onClick={handleClose}>
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}



