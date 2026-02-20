-- Add caption field to scheduled_posts table
-- This stores the social media caption text from Campaign.socialCopy

ALTER TABLE public.scheduled_posts
ADD COLUMN IF NOT EXISTS caption text;

COMMENT ON COLUMN public.scheduled_posts.caption IS 'Social media caption text from Campaign.socialCopy';


