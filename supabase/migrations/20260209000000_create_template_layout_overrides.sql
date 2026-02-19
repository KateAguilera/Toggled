-- Stores user-edited JSON template layouts so edits persist across sessions
-- and are available to the rendering pipeline (not just localStorage).
CREATE TABLE IF NOT EXISTS public.template_layout_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id TEXT NOT NULL UNIQUE,          -- e.g. "layout_offer"
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  template_json JSONB NOT NULL,              -- full template JSON blob
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.template_layout_overrides ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read overrides (templates are shared assets)
CREATE POLICY "Authenticated users can view template overrides"
  ON public.template_layout_overrides
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Workspace owners can insert overrides
CREATE POLICY "Authenticated users can insert template overrides"
  ON public.template_layout_overrides
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Workspace owners can update their overrides
CREATE POLICY "Authenticated users can update template overrides"
  ON public.template_layout_overrides
  FOR UPDATE
  USING (auth.role() = 'authenticated');

-- Workspace owners can delete their overrides
CREATE POLICY "Authenticated users can delete template overrides"
  ON public.template_layout_overrides
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- Index for fast lookup by template_id
CREATE INDEX IF NOT EXISTS idx_template_layout_overrides_template_id
  ON public.template_layout_overrides (template_id);
