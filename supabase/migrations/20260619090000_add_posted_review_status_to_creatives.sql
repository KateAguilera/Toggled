-- Allow campaign review posts to be marked as manually posted.

ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS posted_at timestamptz;

ALTER TABLE public.creatives
  DROP CONSTRAINT IF EXISTS creatives_review_status_check;

ALTER TABLE public.creatives
  ADD CONSTRAINT creatives_review_status_check
  CHECK (review_status IN ('needs_review', 'approved', 'posted'));

COMMENT ON COLUMN public.creatives.posted_at IS
  'Timestamp for when a user manually marked this generated post as posted.';
