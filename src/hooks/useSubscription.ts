import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { SUBSCRIPTION_GATE_ENABLED } from "@/config/subscriptionGate";

export type AccountStatus = "none" | "subscribed" | "past_due" | "cancelled";

export type SubscriptionState = {
  accountStatus: AccountStatus;
  betaUser: boolean;
  hasAccess: boolean;
  currentPeriodEnd: string | null;
  loading: boolean;
  refetch: () => Promise<void>;
};

function normalizeAccountStatus(value: string | null | undefined): AccountStatus {
  if (
    value === "subscribed" ||
    value === "past_due" ||
    value === "cancelled" ||
    value === "none"
  ) {
    return value;
  }
  return "none";
}

export function useSubscription(): SubscriptionState {
  const { user } = useAuth();
  const [accountStatus, setAccountStatus] = useState<AccountStatus>("none");
  const [betaUser, setBetaUser] = useState(false);
  const [currentPeriodEnd, setCurrentPeriodEnd] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    if (!user) {
      setAccountStatus("none");
      setBetaUser(false);
      setCurrentPeriodEnd(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from("user_subscriptions")
      .select("account_status, beta_user, current_period_end")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Failed to load subscription:", error.message);
      setAccountStatus("none");
      setBetaUser(false);
      setCurrentPeriodEnd(null);
    } else if (data) {
      setAccountStatus(normalizeAccountStatus(data.account_status));
      setBetaUser(data.beta_user === true);
      setCurrentPeriodEnd(data.current_period_end ?? null);
    } else {
      setAccountStatus("none");
      setBetaUser(false);
      setCurrentPeriodEnd(null);
    }

    setLoading(false);
  }, [user]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const hasAccess =
    !SUBSCRIPTION_GATE_ENABLED || betaUser || accountStatus === "subscribed";

  return {
    accountStatus,
    betaUser,
    hasAccess,
    currentPeriodEnd,
    loading,
    refetch,
  };
}
