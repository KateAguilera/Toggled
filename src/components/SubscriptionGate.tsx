import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { SUBSCRIPTION_GATE_ENABLED } from "@/config/subscriptionGate";
import { useSubscription } from "@/hooks/useSubscription";

const BYPASS_PREFIXES = ["/onboarding/", "/settings"];

function isBypassPath(pathname: string): boolean {
  return BYPASS_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix),
  );
}

/**
 * Redirects users without an active subscription (or beta access) to /pricing.
 * Bypassed entirely when SUBSCRIPTION_GATE_ENABLED is false (beta period).
 */
export function SubscriptionGate({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { hasAccess, loading } = useSubscription();

  if (!SUBSCRIPTION_GATE_ENABLED) {
    return <>{children}</>;
  }

  if (isBypassPath(location.pathname)) {
    return <>{children}</>;
  }

  if (loading) {
    return <BrandedLoadingScreen variant="fullPage" message="Checking subscription…" />;
  }

  if (!hasAccess) {
    return <Navigate to="/pricing" replace />;
  }

  return <>{children}</>;
}
