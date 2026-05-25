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
import { Loader2, AlertCircle } from "lucide-react";
import { ToggledWordmark } from "@/components/ToggledWordmark";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { createWorkspaceWithScrape } from "@/actions/workspaces";

interface CreateWorkspaceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Step = "form" | "processing" | "result";

export function CreateWorkspaceModal({ open, onOpenChange }: CreateWorkspaceModalProps) {
  const { refreshWorkspaces, selectWorkspace } = useWorkspace();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>("form");
  const [loading, setLoading] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  const resetForm = () => {
    setStep("form");
    setWorkspaceName("");
    setResultMessage(null);
    setWarnings([]);
    setLoading(false);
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

    setLoading(true);
    setStep("processing");
    setWarnings([]);
    setResultMessage(null);

    try {
      const result = await createWorkspaceWithScrape({
        name: workspaceName.trim(),
      });

      if (!result.workspace) {
        setResultMessage(result.message || "Could not create workspace");
        setWarnings(result.warnings || []);
        toast({
          title: "Error",
          description: result.message || "Could not create workspace",
          variant: "destructive",
        });
        setStep("result");
        return;
      }

      const newWorkspace = {
        id: result.workspace.id,
        name: result.workspace.name,
        owner_id: result.workspace.owner_id,
        website_url: result.workspace.website_url ?? null,
        created_at: result.workspace.created_at ?? "",
        onboarding_completed: result.workspace.onboarding_completed === true,
      };

      // Select + merge into list first so /onboarding can resolve the workspace on first paint.
      selectWorkspace(newWorkspace);
      await refreshWorkspaces();
      // Re-apply selection after refresh (fetch may replace list; keeps current workspace + onboarding flag correct).
      selectWorkspace(newWorkspace);

      const warningList = result.warnings || [];
      if (warningList.length > 0) {
        toast({
          title: "Workspace created",
          description: warningList[0] ?? "Finish setup in the onboarding wizard.",
        });
      } else {
        toast({ title: "Workspace created", description: "Continue in the setup wizard." });
      }

      navigate(`/onboarding/${result.workspace.id}`, { replace: true });
      onOpenChange(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      setResultMessage(message);
      toast({ title: "Error", description: message, variant: "destructive" });
      setStep("result");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {step === "form" && "Create New Workspace"}
            {step === "processing" && "Creating workspace"}
            {step === "result" && "Couldn’t create workspace"}
          </DialogTitle>
          <DialogDescription>
            {step === "form" && "Choose a name for this workspace. You’ll set up your brand in the next steps."}
            {step === "processing" && "Creating your workspace…"}
            {step === "result" && "Fix the issue below or try again."}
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
            </div>
          )}

          {step === "processing" && (
            <div className="flex flex-col items-center justify-center space-y-4 py-10">
              <ToggledWordmark size="md" />
              <div className="relative">
                <div className="absolute inset-0 animate-ping rounded-full bg-accent/20" />
                <div className="relative rounded-full bg-accent/10 p-4">
                  <Loader2 className="h-8 w-8 animate-spin text-accent" />
                </div>
              </div>
              <p className="animate-pulse text-center text-sm font-medium">
                Setting things up…
                <br />
                <span className="text-xs font-normal text-muted-foreground">
                  You’ll add your website and brand details in onboarding.
                </span>
              </p>
            </div>
          )}

          {step === "result" && (
            <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>We couldn’t finish the setup</AlertTitle>
                <AlertDescription>{resultMessage || "Something went wrong. Please try again."}</AlertDescription>
              </Alert>

              {warnings.length > 0 && (
                <Alert variant="default">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Details</AlertTitle>
                  <AlertDescription>
                    {warnings.map((warning, index) => (
                      <p key={index} className="text-xs">
                        {warning}
                      </p>
                    ))}
                  </AlertDescription>
                </Alert>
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
              <Button
                variant="outline"
                onClick={() => {
                  resetForm();
                  setStep("form");
                }}
              >
                Try again
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
