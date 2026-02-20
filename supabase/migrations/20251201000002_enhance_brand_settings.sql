-- Enhance brand_settings table for Pomelli-style Business DNA
-- Add new fields for brand images library, fonts, tagline, values, and domain

ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS tagline text,
  ADD COLUMN IF NOT EXISTS brand_values jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS brand_images jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS fonts jsonb DEFAULT '["Inter"]'::jsonb,
  ADD COLUMN IF NOT EXISTS domain text;

-- Add comment to document the brand_images field
COMMENT ON COLUMN public.brand_settings.brand_images IS 'Array of image URLs that represent the brand. These are first-class assets that can be used directly as creative backgrounds or as style references for AI generation.';

COMMENT ON COLUMN public.brand_settings.fonts IS 'Array of font family names used in the brand. Default is ["Inter"]. Used in creative templates.';

COMMENT ON COLUMN public.brand_settings.brand_values IS 'Array of brand value strings (e.g., ["Persistence", "Respect", "Ownership"]). Used in copy generation.';




