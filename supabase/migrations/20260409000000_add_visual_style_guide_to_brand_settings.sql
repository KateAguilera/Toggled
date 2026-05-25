ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS visual_style_guide TEXT,
  ADD COLUMN IF NOT EXISTS style_reference_urls TEXT[] DEFAULT '{}';
