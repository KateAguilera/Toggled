-- Add example_images column to brand_settings for style reference images
ALTER TABLE public.brand_settings 
ADD COLUMN IF NOT EXISTS example_images TEXT[] DEFAULT '{}';

COMMENT ON COLUMN public.brand_settings.example_images IS 'URLs of user-uploaded style reference images for AI generation';
