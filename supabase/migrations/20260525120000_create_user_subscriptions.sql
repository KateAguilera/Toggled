-- Stripe subscription state per user (one row per auth user).
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  account_status text NOT NULL DEFAULT 'none'
    CHECK (account_status IN ('none', 'subscribed', 'past_due', 'cancelled')),
  beta_user boolean NOT NULL DEFAULT false,
  stripe_customer_id text,
  stripe_subscription_id text,
  current_period_end timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.user_subscriptions IS 'Per-user Stripe subscription and beta access flags.';
COMMENT ON COLUMN public.user_subscriptions.beta_user IS 'When true, user has full access without an active Stripe subscription (grandfathered beta).';
COMMENT ON COLUMN public.user_subscriptions.account_status IS 'none | subscribed | past_due | cancelled';

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_stripe_customer_id
  ON public.user_subscriptions (stripe_customer_id)
  WHERE stripe_customer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_stripe_subscription_id
  ON public.user_subscriptions (stripe_subscription_id)
  WHERE stripe_subscription_id IS NOT NULL;

ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own subscription" ON public.user_subscriptions;
CREATE POLICY "Users can read own subscription"
  ON public.user_subscriptions
  FOR SELECT
  USING (user_id = auth.uid());

-- Writes are service-role only (Stripe webhooks); no INSERT/UPDATE/DELETE policies for users.

DROP TRIGGER IF EXISTS update_user_subscriptions_updated_at ON public.user_subscriptions;
CREATE TRIGGER update_user_subscriptions_updated_at
  BEFORE UPDATE ON public.user_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Grandfather existing onboarded users as beta users with full access.
INSERT INTO public.user_subscriptions (user_id, beta_user, account_status)
SELECT DISTINCT owner_id, true, 'subscribed'
FROM public.workspaces
WHERE onboarding_completed = true
ON CONFLICT (user_id) DO UPDATE SET beta_user = true;

-- Ensure every existing auth user has a subscription row.
INSERT INTO public.user_subscriptions (user_id, account_status, beta_user)
SELECT id, 'none', false
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- Extend signup trigger to create a subscription row for new users.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');

  INSERT INTO public.user_subscriptions (user_id, account_status, beta_user)
  VALUES (NEW.id, 'none', false)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;
