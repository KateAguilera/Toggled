-- Add content_text column to creatives table for grid cells and supplementary text
ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS content_text text;

COMMENT ON COLUMN public.creatives.content_text IS 'Additional content field for grid cells and supplementary text';



