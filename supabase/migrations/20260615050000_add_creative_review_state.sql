-- Review state for generated campaign posts.
-- Captions remain editable on creatives.caption_text; this adds lightweight workflow status.

ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS review_status text NOT NULL DEFAULT 'needs_review',
  ADD COLUMN IF NOT EXISTS caption_edited_at timestamptz;

ALTER TABLE public.creatives
  DROP CONSTRAINT IF EXISTS creatives_review_status_check;

ALTER TABLE public.creatives
  ADD CONSTRAINT creatives_review_status_check
  CHECK (review_status IN ('needs_review', 'approved'));

COMMENT ON COLUMN public.creatives.review_status IS
  'Campaign review workflow status for a generated post.';

COMMENT ON COLUMN public.creatives.caption_edited_at IS
  'Timestamp for the last manual caption edit on the campaign review page.';
