import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { AppLayout } from "@/components/AppLayout";
import { useToast } from "@/hooks/use-toast";
import { buildCampaignEditorPath, fetchFirstCreativeId } from "@/lib/campaignEditorNavigation";

/**
 * Legacy URL: /workspaces/:workspaceId/campaigns/:campaignId
 * Redirects to the first creative in the editor (or home if none / error).
 */
export default function CampaignEditorRedirect() {
  const { workspaceId, campaignId } = useParams<{ workspaceId: string; campaignId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!workspaceId || !campaignId) {
        toast({
          title: "Invalid link",
          description: "That recipe URL is incomplete.",
          variant: "destructive",
        });
        navigate("/app", { replace: true });
        return;
      }

      try {
        const creativeId = await fetchFirstCreativeId(campaignId, workspaceId);
        if (cancelled) return;
        if (creativeId) {
          navigate(buildCampaignEditorPath(workspaceId, campaignId, creativeId), { replace: true });
          return;
        }
        toast({
          title: "No posts yet",
          description: "This recipe has no creatives to open yet.",
          variant: "destructive",
        });
        navigate(`/workspaces/${workspaceId}/home`, { replace: true });
      } catch (error: unknown) {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : "Something went wrong";
        toast({
          title: "Could not open recipe",
          description: message,
          variant: "destructive",
        });
        navigate(`/workspaces/${workspaceId}/home`, { replace: true });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [workspaceId, campaignId, navigate, toast]);

  return (
    <AppLayout>
      <BrandedLoadingScreen variant="embedded" className="min-h-[40vh]" />
    </AppLayout>
  );
}
