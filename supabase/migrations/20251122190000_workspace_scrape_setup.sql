-- Ensure workspaces can store the source website
ALTER TABLE public.workspaces
  ADD COLUMN IF NOT EXISTS website_url TEXT;

-- Extend brand_settings with the fields required by the new scraping flow
ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS primary_colour TEXT,
  ADD COLUMN IF NOT EXISTS secondary_colour TEXT,
  ADD COLUMN IF NOT EXISTS font_family TEXT,
  ADD COLUMN IF NOT EXISTS tone_of_voice TEXT,
  ADD COLUMN IF NOT EXISTS about TEXT,
  ADD COLUMN IF NOT EXISTS values TEXT;

-- Keep updated_at in sync when brand_settings rows change
CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_brand_settings_updated_at ON public.brand_settings;
CREATE TRIGGER trg_brand_settings_updated_at
  BEFORE UPDATE ON public.brand_settings
  FOR EACH ROW
  EXECUTE PROCEDURE public.set_updated_at_timestamp();








