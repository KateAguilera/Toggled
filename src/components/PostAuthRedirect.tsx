import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { SUBSCRIPTION_GATE_ENABLED } from "@/config/subscriptionGate";
import { useSubscription } from "@/hooks/useSubscription";

/**
 * Landing redirect after sign-in: onboarding first, else workspace home.
 */
export function PostAuthRedirect() {
  const { currentWorkspace, workspaces, loading, refreshWorkspaces } = useWorkspace();
  const { hasAccess, loading: subscriptionLoading } = useSubscription();

  // If loading finished but we still have no workspace, auto-retry once.
  // This handles the race where the workspace was being created in the
  // background while loading was already false.
  useEffect(() => {
    if (!loading && workspaces.length === 0) {
      const timer = setTimeout(() => void refreshWorkspaces(), 1500);
      return () => clearTimeout(timer);
    }
  }, [loading, workspaces.length, refreshWorkspaces]);

  if (loading || (SUBSCRIPTION_GATE_ENABLED && subscriptionLoading) || (!loading && workspaces.length === 0)) {
    return <BrandedLoadingScreen variant="fullPage" message="Setting up your workspace…" />;
  }

  if (currentWorkspace.onboarding_completed !== true) {
    return <Navigate to={`/onboarding/${currentWorkspace.id}`} replace />;
  }

  if (SUBSCRIPTION_GATE_ENABLED && !hasAccess) {
    return <Navigate to="/pricing" replace />;
  }

  return <Navigate to={`/workspaces/${currentWorkspace.id}/home`} replace />;
}
