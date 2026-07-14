import { ReactNode, useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";

/**
 * Redirects to /app when :workspaceId is present but not owned by the current user.
 * Defense in depth alongside RLS (which already blocks cross-tenant data).
 */
export function WorkspaceAccessGate({ children }: { children: ReactNode }) {
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const { workspaces, loading } = useWorkspace();
  const { user } = useAuth();
  const [directAccess, setDirectAccess] = useState<boolean | null>(null);

  const isOwned = Boolean(workspaceId && workspaces.some((workspace) => workspace.id === workspaceId));

  useEffect(() => {
    if (!workspaceId || loading || isOwned || !user?.id) {
      setDirectAccess(null);
      return;
    }

    let cancelled = false;
    setDirectAccess(null);
    void (async () => {
      const { data, error } = await supabase
        .from("workspaces")
        .select("id")
        .eq("id", workspaceId)
        .eq("owner_id", user.id)
        .maybeSingle();
      if (cancelled) return;
      setDirectAccess(!error && Boolean(data?.id));
    })();

    return () => {
      cancelled = true;
    };
  }, [isOwned, loading, user?.id, workspaceId]);

  if (!workspaceId) return <>{children}</>;

  if (loading) {
    return <BrandedLoadingScreen variant="fullPage" message="Loading workspace…" />;
  }

  if (isOwned || directAccess === true) {
    return <>{children}</>;
  }

  if (directAccess === null) {
    return <BrandedLoadingScreen variant="fullPage" message="Loading workspace…" />;
  }

  if (directAccess === false) {
    return <Navigate to="/app" replace />;
  }

  return <BrandedLoadingScreen variant="fullPage" message="Loading workspace…" />;
}
