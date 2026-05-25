import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { useSubscription } from "@/hooks/useSubscription";

const BYPASS_PREFIXES = ["/pricing", "/onboarding/", "/settings"];

function isBypassPath(pathname: string): boolean {
  return BYPASS_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix),
  );
}

/**
 * Redirects users without an active subscription (or beta access) to /pricing.
 */
export function SubscriptionGate({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { hasAccess, loading } = useSubscription();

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
