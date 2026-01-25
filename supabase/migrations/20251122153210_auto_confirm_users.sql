-- Auto-confirm users on signup to disable email confirmation requirement
-- This function updates the email_confirmed_at field when a new user is created

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Auto-confirm the user's email by setting email_confirmed_at
  -- This must be done in the same transaction as user creation
  UPDATE auth.users
  SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
  WHERE id = NEW.id;
  
  -- Assign default user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;
  
  RETURN NEW;
END;
$$;

-- The trigger already exists from the previous migration (20251120183648),
-- so we just update the function above. The trigger will automatically use the updated function.

