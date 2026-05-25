import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const { loading: workspaceLoading } = useWorkspace();

  if (authLoading) {
    return <BrandedLoadingScreen variant="fullPage" message="Loading…" />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (workspaceLoading) {
    return <BrandedLoadingScreen variant="fullPage" message="Loading workspace…" />;
  }

  return <>{children}</>;
}
