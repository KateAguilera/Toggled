-- Add logo visibility control to creatives table
ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS show_logo boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS brand_logo_url text;

-- Add comments for documentation
COMMENT ON COLUMN public.creatives.show_logo IS 'Toggle logo visibility on creative';
COMMENT ON COLUMN public.creatives.brand_logo_url IS 'URL to brand logo image';



