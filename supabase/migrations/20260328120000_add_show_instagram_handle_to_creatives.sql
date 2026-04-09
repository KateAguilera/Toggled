-- Per-creative visibility for Instagram handle on AI HTML creatives
ALTER TABLE public.creatives
ADD COLUMN IF NOT EXISTS show_instagram_handle boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN public.creatives.show_instagram_handle IS 'When false, AI HTML preview/export hides [data-field="instagram"].';
