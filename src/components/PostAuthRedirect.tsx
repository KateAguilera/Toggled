import { Navigate } from "react-router-dom";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { ToggledWordmark } from "@/components/ToggledWordmark";
import { SUBSCRIPTION_GATE_ENABLED } from "@/config/subscriptionGate";
import { useSubscription } from "@/hooks/useSubscription";

/**
 * Landing redirect after sign-in: onboarding first, else workspace home.
 */
export function PostAuthRedirect() {
  const { currentWorkspace, workspaces, loading } = useWorkspace();
  const { hasAccess, loading: subscriptionLoading } = useSubscription();

  if (loading || (SUBSCRIPTION_GATE_ENABLED && subscriptionLoading)) {
    return <BrandedLoadingScreen variant="fullPage" message="Loading workspace…" />;
  }

  if (workspaces.length === 0 || !currentWorkspace) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4">
        <ToggledWordmark size="lg" />
        <p className="text-center text-sm text-muted-foreground">
          No workspace found. Try refreshing the page.
        </p>
      </div>
    );
  }

  if (currentWorkspace.onboarding_completed !== true) {
    return <Navigate to={`/onboarding/${currentWorkspace.id}`} replace />;
  }

  if (SUBSCRIPTION_GATE_ENABLED && !hasAccess) {
    return <Navigate to="/pricing" replace />;
  }

  return <Navigate to={`/workspaces/${currentWorkspace.id}/home`} replace />;
}
