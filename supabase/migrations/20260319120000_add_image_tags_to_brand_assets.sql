-- Add image_tags column to brand_assets for Vision-classified image categories
ALTER TABLE public.brand_assets
  ADD COLUMN IF NOT EXISTS image_tags text[] DEFAULT '{}';
