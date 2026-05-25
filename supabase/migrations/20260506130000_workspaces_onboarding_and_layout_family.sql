-- Onboarding gate per workspace (existing rows skip wizard via backfill).
-- layout_family: explicit V1 template family from onboarding / settings (cool-girl | editorial-minimal | bold-promo).

ALTER TABLE public.workspaces
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean;

UPDATE public.workspaces
SET onboarding_completed = true
WHERE onboarding_completed IS NULL;

ALTER TABLE public.workspaces
  ALTER COLUMN onboarding_completed SET DEFAULT false;

ALTER TABLE public.workspaces
  ALTER COLUMN onboarding_completed SET NOT NULL;

ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS layout_family text;

COMMENT ON COLUMN public.workspaces.onboarding_completed IS 'When false, user is redirected to /onboarding/:workspaceId until completed.';
COMMENT ON COLUMN public.brand_settings.layout_family IS 'V1 layout family: cool-girl | editorial-minimal | bold-promo';
