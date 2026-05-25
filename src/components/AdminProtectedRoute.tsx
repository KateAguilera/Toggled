import { ReactNode, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";

type GateState = "checking" | "allowed" | "denied";

/**
 * Auth-only gate for /admin. Does not wait on workspace context.
 * Server verifies ADMIN_EMAIL via admin-api ping.
 */
export function AdminProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [gate, setGate] = useState<GateState>("checking");

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setGate("denied");
      return;
    }

    let cancelled = false;
    (async () => {
      const { error } = await supabase.functions.invoke("admin-api", {
        body: { action: "ping" },
      });
      if (cancelled) return;
      if (error) {
        setGate("denied");
        return;
      }
      setGate("allowed");
    })();

    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  if (authLoading || gate === "checking") {
    return <BrandedLoadingScreen variant="fullPage" message="Verifying access…" />;
  }

  if (!user || gate === "denied") {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}
