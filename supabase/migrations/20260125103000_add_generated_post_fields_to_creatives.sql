-- Extend creatives to store GeneratedPost fields (backwards compatible)
ALTER TABLE public.creatives
  ADD COLUMN IF NOT EXISTS layout_id TEXT,
  ADD COLUMN IF NOT EXISTS post_type_id TEXT,
  ADD COLUMN IF NOT EXISTS slot_values JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS caption TEXT,
  ADD COLUMN IF NOT EXISTS image_assignments JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS overlay_pack TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft';

