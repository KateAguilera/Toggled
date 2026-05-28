import { ReactNode } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";

/**
 * Redirects to /app when :workspaceId is present but not owned by the current user.
 * Defense in depth alongside RLS (which already blocks cross-tenant data).
 */
export function WorkspaceAccessGate({ children }: { children: ReactNode }) {
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const { workspaces, loading } = useWorkspace();

  if (!workspaceId) {
    return <>{children}</>;
  }

  if (loading) {
    return <BrandedLoadingScreen variant="fullPage" message="Loading workspace…" />;
  }

  const isOwned = workspaces.some((workspace) => workspace.id === workspaceId);
  if (!isOwned) {
    return <Navigate to="/app" replace />;
  }

  return <>{children}</>;
}
