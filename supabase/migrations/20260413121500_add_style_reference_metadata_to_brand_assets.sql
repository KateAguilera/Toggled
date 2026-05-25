-- Add style reference metadata fields to brand_assets.
ALTER TABLE public.brand_assets
  ADD COLUMN IF NOT EXISTS style_reference_active_urls text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS style_profile_cache jsonb,
  ADD COLUMN IF NOT EXISTS style_profile_cache_updated_at timestamptz;

COMMENT ON COLUMN public.brand_assets.style_reference_active_urls IS
  'Ordered list of up to 3 active style reference image URLs.';
COMMENT ON COLUMN public.brand_assets.style_profile_cache IS
  'Cached derived style profile JSON from reference image analysis.';
COMMENT ON COLUMN public.brand_assets.style_profile_cache_updated_at IS
  'Timestamp of when style_profile_cache was last refreshed.';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'brand_assets_style_reference_active_urls_max3'
  ) THEN
    ALTER TABLE public.brand_assets
      ADD CONSTRAINT brand_assets_style_reference_active_urls_max3
      CHECK (COALESCE(array_length(style_reference_active_urls, 1), 0) <= 3);
  END IF;
END $$;
