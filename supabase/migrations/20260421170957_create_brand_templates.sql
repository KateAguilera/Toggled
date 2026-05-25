-- Create brand_templates table for storing per-workspace HTML template sets.

CREATE TABLE IF NOT EXISTS public.brand_templates (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  templates    jsonb NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_brand_templates_workspace_id
  ON public.brand_templates(workspace_id);

ALTER TABLE public.brand_templates ENABLE ROW LEVEL SECURITY;

-- RLS: workspace owner access + service role (server-side) access
DROP POLICY IF EXISTS "workspace owner can select brand_templates" ON public.brand_templates;
CREATE POLICY "workspace owner can select brand_templates"
  ON public.brand_templates
  FOR SELECT
  USING (
    auth.role() = 'service_role'
    OR EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_templates.workspace_id
        AND workspaces.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "workspace owner can insert brand_templates" ON public.brand_templates;
CREATE POLICY "workspace owner can insert brand_templates"
  ON public.brand_templates
  FOR INSERT
  WITH CHECK (
    auth.role() = 'service_role'
    OR EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_templates.workspace_id
        AND workspaces.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "workspace owner can update brand_templates" ON public.brand_templates;
CREATE POLICY "workspace owner can update brand_templates"
  ON public.brand_templates
  FOR UPDATE
  USING (
    auth.role() = 'service_role'
    OR EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_templates.workspace_id
        AND workspaces.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.role() = 'service_role'
    OR EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_templates.workspace_id
        AND workspaces.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "workspace owner can delete brand_templates" ON public.brand_templates;
CREATE POLICY "workspace owner can delete brand_templates"
  ON public.brand_templates
  FOR DELETE
  USING (
    auth.role() = 'service_role'
    OR EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_templates.workspace_id
        AND workspaces.owner_id = auth.uid()
    )
  );

