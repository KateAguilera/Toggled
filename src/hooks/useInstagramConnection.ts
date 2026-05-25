import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Checks whether the current user has a connected Instagram integration.
 * Uses the get_user_integrations_safe() RPC (no direct SELECT on user_integrations
 * is needed, and the RLS SELECT policy was intentionally removed in favour of this RPC).
 */
export function useInstagramConnection() {
  const { user } = useAuth();
  const [isInstagramConnected, setIsInstagramConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!user?.id) {
        setIsInstagramConnected(false);
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase.rpc("get_user_integrations_safe");
        if (cancelled) return;
        if (error) {
          setIsInstagramConnected(false);
          return;
        }
        const connected = (data ?? []).some(
          (i: { platform: string }) =>
            typeof i?.platform === "string" &&
            i.platform.toLowerCase() === "instagram"
        );
        setIsInstagramConnected(connected);
      } catch {
        if (!cancelled) setIsInstagramConnected(false);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  return { isInstagramConnected, loading };
}
