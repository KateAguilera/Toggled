import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, CreditCard, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "@/components/AppLayout";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { ToggledWordmark } from "@/components/ToggledWordmark";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createBillingPortalSession, createCheckoutSession } from "@/actions/edgeFunctions";
import { useSubscription } from "@/hooks/useSubscription";

const FEATURES = [
  "On-brand social posts, ready to publish",
  "Campaign creatives and feed layouts",
  "Brand DNA setup and template library",
  "Content Lab for bulk generation",
  "Export-ready creatives for Instagram",
];

export default function Pricing() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { accountStatus, betaUser, hasAccess, currentPeriodEnd, loading, refetch } =
    useSubscription();
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);

  useEffect(() => {
    const checkout = searchParams.get("checkout");
    if (checkout === "success") {
      toast.success("Subscription activated. Welcome to Toggled Beta!");
      void refetch();
      setSearchParams({}, { replace: true });
    } else if (checkout === "cancelled") {
      toast.message("Checkout cancelled. You can subscribe whenever you're ready.");
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, refetch]);

  const handleSubscribe = async () => {
    setCheckoutLoading(true);
    try {
      const { url } = await createCheckoutSession();
      window.location.href = url;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to start checkout";
      toast.error(message);
      setCheckoutLoading(false);
    }
  };

  const handleManageBilling = async () => {
    setPortalLoading(true);
    try {
      const { url } = await createBillingPortalSession();
      window.location.href = url;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to open billing portal";
      toast.error(message);
      setPortalLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <BrandedLoadingScreen variant="embedded" message="Loading plans…" />
      </AppLayout>
    );
  }

  const statusLabel = betaUser
    ? "Beta access"
    : accountStatus === "subscribed"
      ? "Active subscription"
      : accountStatus === "past_due"
        ? "Payment past due"
        : accountStatus === "cancelled"
          ? "Subscription cancelled"
          : "Not subscribed";

  return (
    <AppLayout>
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-3xl flex-col items-center justify-center gap-8 px-4 py-12">
        <div className="flex flex-col items-center gap-3 text-center">
          <ToggledWordmark size="lg" />
          <h1 className="text-3xl font-bold text-foreground">Toggled Beta</h1>
          <p className="max-w-lg text-muted-foreground">
            Subscribe to unlock the full creative studio — on-brand posts, campaigns, and
            creative tools built for small businesses.
          </p>
        </div>

        <Card className="w-full max-w-md border-border shadow-md">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <CardTitle>Toggled Beta</CardTitle>
            </div>
            <CardDescription>Full access to the Toggled creative platform</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="text-4xl font-bold text-foreground">
                £8.99
                <span className="text-base font-normal text-muted-foreground">/month</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">Billed monthly in GBP</p>
            </div>

            <ul className="space-y-2">
              {FEATURES.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-sm text-foreground">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {feature}
                </li>
              ))}
            </ul>

            <div className="rounded-lg border border-border bg-muted/50 p-3">
              <p className="text-sm font-medium text-foreground">Your status: {statusLabel}</p>
              {currentPeriodEnd && accountStatus === "subscribed" && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Renews on {new Date(currentPeriodEnd).toLocaleDateString()}
                </p>
              )}
              {!hasAccess && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Have a coupon? Enter it at checkout.
                </p>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            {hasAccess ? (
              <>
                {betaUser ? (
                  <p className="w-full text-center text-sm text-muted-foreground">
                    You have beta access — no subscription required right now.
                  </p>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => void handleManageBilling()}
                    disabled={portalLoading}
                  >
                    <CreditCard className="mr-2 h-4 w-4" />
                    {portalLoading ? "Opening portal…" : "Manage subscription"}
                  </Button>
                )}
              </>
            ) : (
              <Button
                className="w-full"
                onClick={() => void handleSubscribe()}
                disabled={checkoutLoading}
              >
                {checkoutLoading ? "Redirecting to checkout…" : "Subscribe now"}
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </AppLayout>
  );
}
