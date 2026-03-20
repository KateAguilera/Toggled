-- Add Brand DNA fields to brand_settings for AI creative generation
ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS brand_vibe TEXT,
  ADD COLUMN IF NOT EXISTS industry TEXT,
  ADD COLUMN IF NOT EXISTS business_name TEXT,
  ADD COLUMN IF NOT EXISTS instagram_handle TEXT,
  ADD COLUMN IF NOT EXISTS location TEXT;

COMMENT ON COLUMN public.brand_settings.brand_vibe IS 'Visual style: clean_minimal, bold_striking, soft_feminine, fun_playful, premium_luxury';
COMMENT ON COLUMN public.brand_settings.industry IS 'Business type: nail_tech, lash_tech, brow_artist, hair_stylist, aesthetician, pmu_artist, other';
COMMENT ON COLUMN public.brand_settings.business_name IS 'Display name on creatives (e.g. B Selfish Nails)';
COMMENT ON COLUMN public.brand_settings.instagram_handle IS 'Instagram handle for creatives (e.g. @bselfish)';
COMMENT ON COLUMN public.brand_settings.location IS 'City/area for copy (e.g. East London)';
