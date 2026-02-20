CREATE TABLE IF NOT EXISTS public.generated_creatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  headline text,
  subheadline text,
  body_copy text,
  cta_text text,
  layout_json jsonb NOT NULL,
  background_image_url text,
  post_type text,
  aspect_ratio text DEFAULT '4:5',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_generated_creatives_workspace ON public.generated_creatives(workspace_id);
CREATE INDEX IF NOT EXISTS idx_generated_creatives_created ON public.generated_creatives(created_at DESC);

ALTER TABLE public.generated_creatives ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their workspace creatives"
  ON public.generated_creatives FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.workspaces WHERE workspaces.id = generated_creatives.workspace_id AND workspaces.owner_id = auth.uid()));

CREATE POLICY "Users can insert their workspace creatives"
  ON public.generated_creatives FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.workspaces WHERE workspaces.id = generated_creatives.workspace_id AND workspaces.owner_id = auth.uid()));

CREATE POLICY "Users can update their workspace creatives"
  ON public.generated_creatives FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.workspaces WHERE workspaces.id = generated_creatives.workspace_id AND workspaces.owner_id = auth.uid()));

CREATE POLICY "Users can delete their workspace creatives"
  ON public.generated_creatives FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.workspaces WHERE workspaces.id = generated_creatives.workspace_id AND workspaces.owner_id = auth.uid()));
