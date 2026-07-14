ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS harmonize_images_enabled boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.brand_settings.harmonize_images_enabled IS
  'When true, Toggled renderers may apply brand-derived image filter and subtle tint harmonization to campaign images.';
