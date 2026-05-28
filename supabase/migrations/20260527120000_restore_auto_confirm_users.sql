-- Restore auto-confirm on signup (removed when user_subscriptions trigger was added).
-- Aligns with app UX: users sign in immediately without an email verification step.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  UPDATE auth.users
  SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
  WHERE id = NEW.id;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.user_subscriptions (user_id, account_status, beta_user)
  VALUES (NEW.id, 'none', false)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;
