-- Parallel multi-tag taxonomy (JSON array of string arrays, aligned with images[i])
ALTER TABLE public.brand_assets
  ADD COLUMN IF NOT EXISTS image_tags_v2 jsonb NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.brand_assets.image_tags_v2 IS
  'JSON array of tag arrays; image_tags_v2[i] corresponds to images[i]. Legacy image_tags text[] retained for fallback.';
