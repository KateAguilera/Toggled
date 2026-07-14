-- Quality rating for AI-generated campaigns.
-- 1 = good (thumbs up), -1 = bad (thumbs down), NULL = not yet rated.
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS quality_rating smallint
    CHECK (quality_rating IN (-1, 1));
