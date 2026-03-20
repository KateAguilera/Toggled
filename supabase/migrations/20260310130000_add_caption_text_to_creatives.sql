-- Add per-creative social caption field
-- This stores the AI-generated caption specific to a creative (per image/post),
-- separate from campaign-level social_copy variants.

ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS caption_text text;

COMMENT ON COLUMN public.creatives.caption_text IS 'Per-creative social caption text (e.g., Instagram caption) generated for this specific creative.';

