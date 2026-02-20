-- FIX C2-7: scheduled_posts.status CHECK constraint incompatible with edge function
-- The process-scheduled-posts edge function uses 'scheduled' and 'sent' status values
-- but the CHECK constraint only allows ('pending', 'published', 'failed').
-- Add the missing status values to the CHECK constraint.

ALTER TABLE public.scheduled_posts
  DROP CONSTRAINT IF EXISTS scheduled_posts_status_check;
ALTER TABLE public.scheduled_posts
  ADD CONSTRAINT scheduled_posts_status_check
  CHECK (status IN ('pending', 'scheduled', 'published', 'sent', 'failed'));
