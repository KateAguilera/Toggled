-- Add ai_image_url column to creatives table for AI-generated preview images
ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS ai_image_url text;

COMMENT ON COLUMN public.creatives.ai_image_url IS 'URL of AI-generated image from generate-creative-ai (HCTI render).';
