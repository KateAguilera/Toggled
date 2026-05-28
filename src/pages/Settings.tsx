import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  User,
  Mail,
  Building,
  Moon,
  Sun,
  Monitor,
  Settings as SettingsIcon,
  Link as LinkIcon,
  CreditCard,
} from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { BrandedLoadingScreen } from "@/components/BrandedLoadingScreen";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { createBillingPortalSession, createCheckoutSession } from "@/actions/edgeFunctions";
import { useSubscription } from "@/hooks/useSubscription";
import { SUBSCRIPTION_GATE_ENABLED } from "@/config/subscriptionGate";

export default function Settings() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { accountStatus, betaUser, hasAccess, currentPeriodEnd, loading: subscriptionLoading } =
    useSubscription();
  const [loading, setLoading] = useState(true);
  const [billingLoading, setBillingLoading] = useState(false);

  useEffect(() => {
    setLoading(false);
  }, []);

  const handleBillingAction = async () => {
    setBillingLoading(true);
    try {
      if (hasAccess && !betaUser) {
        const { url } = await createBillingPortalSession();
        window.location.href = url;
        return;
      }
      const { url } = await createCheckoutSession();
      window.location.href = url;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Billing action failed";
      toast.error(message);
      setBillingLoading(false);
    }
  };

  const billingStatusLabel = betaUser
    ? "Beta access (complimentary)"
    : accountStatus === "subscribed"
      ? "Active — £8.99/month"
      : accountStatus === "past_due"
        ? "Payment past due"
        : accountStatus === "cancelled"
          ? "Cancelled"
          : "Not subscribed";

  if (loading || subscriptionLoading) {
    return (
      <AppLayout>
        <BrandedLoadingScreen variant="embedded" message="Loading settings…" />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex h-full">
        <aside className="w-64 border-r bg-card/50 p-6 space-y-6">
          <div className="mb-6 flex items-center gap-2">
            <SettingsIcon className="h-5 w-5" />
            <h2 className="text-lg font-semibold">Settings</h2>
          </div>

          <nav className="space-y-1">
            <a href="#integrations" className="block rounded-lg px-3 py-2 transition-colors hover:bg-muted">
              <div className="flex items-center gap-2">
                <LinkIcon className="h-4 w-4" />
                <span className="text-sm font-medium">Integrations</span>
              </div>
            </a>
            {SUBSCRIPTION_GATE_ENABLED ? (
              <a href="#billing" className="block rounded-lg px-3 py-2 transition-colors hover:bg-muted">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  <span className="text-sm font-medium">Billing</span>
                </div>
              </a>
            ) : null}
            <a href="#account" className="block rounded-lg px-3 py-2 transition-colors hover:bg-muted">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4" />
                <span className="text-sm font-medium">Account</span>
              </div>
            </a>
            <a href="#workspace" className="block rounded-lg px-3 py-2 transition-colors hover:bg-muted">
              <div className="flex items-center gap-2">
                <Building className="h-4 w-4" />
                <span className="text-sm font-medium">Workspace</span>
              </div>
            </a>
            <a href="#appearance" className="block rounded-lg px-3 py-2 transition-colors hover:bg-muted">
              <div className="flex items-center gap-2">
                <Monitor className="h-4 w-4" />
                <span className="text-sm font-medium">Appearance</span>
              </div>
            </a>
          </nav>
        </aside>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-4xl space-y-8 p-8">
            <div>
              <h1 className="mb-2 text-3xl font-bold text-foreground">Settings</h1>
              <p className="text-muted-foreground">Manage your account and application preferences</p>
            </div>

            <Separator />

            <section id="integrations" className="scroll-mt-8">
              <div className="mb-6">
                <h2 className="mb-2 text-2xl font-semibold">Integrations</h2>
                <p className="text-muted-foreground">Connect social accounts for scheduling and publishing</p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Social accounts</CardTitle>
                  <CardDescription>Instagram scheduling is coming soon. Calendar and queue infrastructure is already in the app.</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">You&apos;ll connect Instagram here when publishing is enabled.</p>
                </CardContent>
              </Card>
            </section>

            <Separator />

            {SUBSCRIPTION_GATE_ENABLED ? (
              <>
                <Separator />

                <section id="billing" className="scroll-mt-8">
                  <div className="mb-6">
                    <h2 className="mb-2 text-2xl font-semibold">Billing</h2>
                    <p className="text-muted-foreground">Manage your Toggled Beta subscription</p>
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle>Toggled Beta</CardTitle>
                      <CardDescription>{billingStatusLabel}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {currentPeriodEnd && accountStatus === "subscribed" && !betaUser && (
                        <p className="text-sm text-muted-foreground">
                          Next billing date: {new Date(currentPeriodEnd).toLocaleDateString()}
                        </p>
                      )}
                      {betaUser ? (
                        <p className="text-sm text-muted-foreground">
                          You have complimentary beta access. We&apos;ll notify you before billing is
                          required.
                        </p>
                      ) : hasAccess ? (
                        <Button
                          variant="outline"
                          onClick={() => void handleBillingAction()}
                          disabled={billingLoading}
                        >
                          {billingLoading ? "Opening portal…" : "Manage subscription"}
                        </Button>
                      ) : (
                        <>
                          <p className="text-sm text-muted-foreground">
                            Subscribe for £8.99/month to unlock the full app. Coupon codes can be applied
                            at checkout.
                          </p>
                          <Button onClick={() => void handleBillingAction()} disabled={billingLoading}>
                            {billingLoading ? "Redirecting…" : "Subscribe now"}
                          </Button>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </section>

                <Separator />
              </>
            ) : null}

            <section id="account" className="scroll-mt-8">
              <div className="mb-6">
                <h2 className="mb-2 text-2xl font-semibold">Account Settings</h2>
                <p className="text-muted-foreground">Manage your account information</p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Profile Information</CardTitle>
                  <CardDescription>Your account details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="email" className="mb-2 flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      Email Address
                    </Label>
                    <Input id="email" type="email" value={user?.email || ""} disabled className="bg-muted" />
                    <p className="mt-1 text-xs text-muted-foreground">Your email cannot be changed</p>
                  </div>
                </CardContent>
              </Card>
            </section>

            <Separator />

            <section id="workspace" className="scroll-mt-8">
              <div className="mb-6">
                <h2 className="mb-2 text-2xl font-semibold">Workspace Settings</h2>
                <p className="text-muted-foreground">Manage your workspace preferences</p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Workspace Configuration</CardTitle>
                  <CardDescription>Configure workspace settings and preferences</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">Workspace management features coming soon</p>
                </CardContent>
              </Card>
            </section>

            <Separator />

            <section id="appearance" className="scroll-mt-8">
              <div className="mb-6">
                <h2 className="mb-2 text-2xl font-semibold">Appearance</h2>
                <p className="text-muted-foreground">Customize how the application looks</p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Theme</CardTitle>
                  <CardDescription>Select your preferred color theme</CardDescription>
                </CardHeader>
                <CardContent>
                  <RadioGroup value={theme} onValueChange={setTheme}>
                    <div className="space-y-3">
                      <Label
                        htmlFor="light"
                        className="flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-colors hover:bg-muted/50"
                      >
                        <div className="flex items-center gap-3">
                          <RadioGroupItem value="light" id="light" />
                          <Sun className="h-5 w-5" />
                          <div>
                            <p className="font-medium">Light</p>
                            <p className="text-sm text-muted-foreground">Bright and clean interface</p>
                          </div>
                        </div>
                      </Label>

                      <Label
                        htmlFor="dark"
                        className="flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-colors hover:bg-muted/50"
                      >
                        <div className="flex items-center gap-3">
                          <RadioGroupItem value="dark" id="dark" />
                          <Moon className="h-5 w-5" />
                          <div>
                            <p className="font-medium">Dark</p>
                            <p className="text-sm text-muted-foreground">Easy on the eyes</p>
                          </div>
                        </div>
                      </Label>

                      <Label
                        htmlFor="system"
                        className="flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-colors hover:bg-muted/50"
                      >
                        <div className="flex items-center gap-3">
                          <RadioGroupItem value="system" id="system" />
                          <Monitor className="h-5 w-5" />
                          <div>
                            <p className="font-medium">System</p>
                            <p className="text-sm text-muted-foreground">Use system preference</p>
                          </div>
                        </div>
                      </Label>
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>
            </section>
          </div>
        </main>
      </div>
    </AppLayout>
  );
}
