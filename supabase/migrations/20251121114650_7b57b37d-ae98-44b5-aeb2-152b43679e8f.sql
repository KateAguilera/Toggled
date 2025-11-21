-- Drop the existing SELECT policy that exposes tokens to users
DROP POLICY IF EXISTS "Users can view their own integrations" ON public.user_integrations;

-- Create a secure function that returns only safe integration data (no tokens)
CREATE OR REPLACE FUNCTION public.get_user_integrations_safe()
RETURNS TABLE (
  id uuid,
  platform text,
  platform_user_id text,
  platform_username text,
  expires_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    id,
    platform,
    platform_user_id,
    platform_username,
    expires_at,
    created_at,
    updated_at
  FROM public.user_integrations
  WHERE user_id = auth.uid();
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_user_integrations_safe() TO authenticated;

-- Keep other policies (INSERT, UPDATE, DELETE) unchanged as they don't expose tokens in responses
-- Edge functions use service_role which bypasses RLS and can access tokens

COMMENT ON FUNCTION public.get_user_integrations_safe() IS 'Returns user integration data without exposing access tokens. Client apps must use this function instead of direct SELECT queries.';