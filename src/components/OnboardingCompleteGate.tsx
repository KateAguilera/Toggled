import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";

/**
 * Sends users to the onboarding wizard until the current workspace is marked complete.
 */
export function OnboardingCompleteGate({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { currentWorkspace, loading } = useWorkspace();

  if (location.pathname.startsWith("/onboarding/")) {
    return <>{children}</>;
  }

  if (loading) {
    return <BrandedLoadingScreen variant="fullPage" message="Loading workspace…" />;
  }

  if (currentWorkspace && currentWorkspace.onboarding_completed !== true) {
    return <Navigate to={`/onboarding/${currentWorkspace.id}`} replace />;
  }

  return <>{children}</>;
}
