-- Extend scheduled_posts table to support creatives with platform-specific variants
ALTER TABLE public.scheduled_posts
  ADD COLUMN IF NOT EXISTS creative_id UUID REFERENCES public.creatives(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS platform_variant TEXT,
  ADD COLUMN IF NOT EXISTS resized_image_url TEXT;

-- Make generated_content_id and video_content_id nullable since we now support creatives
ALTER TABLE public.scheduled_posts
  ALTER COLUMN generated_content_id DROP NOT NULL,
  ALTER COLUMN video_content_id DROP NOT NULL;

-- Update content_type CHECK constraint to include 'creative'
ALTER TABLE public.scheduled_posts
  DROP CONSTRAINT IF EXISTS scheduled_posts_content_type_check;

ALTER TABLE public.scheduled_posts
  ADD CONSTRAINT scheduled_posts_content_type_check 
  CHECK (content_type IN ('generated', 'video', 'creative'));

-- Add constraint to ensure at least one content reference is provided
ALTER TABLE public.scheduled_posts
  ADD CONSTRAINT scheduled_posts_content_reference_check
  CHECK (
    (generated_content_id IS NOT NULL)::integer +
    (video_content_id IS NOT NULL)::integer +
    (creative_id IS NOT NULL)::integer = 1
  );

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_creative_id ON public.scheduled_posts(creative_id);

-- Add comments for documentation
COMMENT ON COLUMN public.scheduled_posts.creative_id IS 'Reference to the creative being scheduled';
COMMENT ON COLUMN public.scheduled_posts.platform_variant IS 'Platform-specific size variant (e.g., instagram_square, facebook_link)';
COMMENT ON COLUMN public.scheduled_posts.resized_image_url IS 'URL to the platform-specific resized creative image';



