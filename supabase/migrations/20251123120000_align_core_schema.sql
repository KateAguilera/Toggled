-- Align brand_settings columns with current product requirements
ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS summary TEXT;

UPDATE public.brand_settings
SET summary = COALESCE(summary, about)
WHERE about IS NOT NULL
  AND (summary IS NULL OR summary = '');

ALTER TABLE public.brand_settings
  ADD COLUMN IF NOT EXISTS colours JSONB DEFAULT '[]'::jsonb;

UPDATE public.brand_settings
SET colours = to_jsonb(colors)
WHERE colors IS NOT NULL
  AND (colours IS NULL OR jsonb_typeof(colours) IS DISTINCT FROM 'array');

ALTER TABLE public.brand_settings
  ALTER COLUMN colours SET DEFAULT '[]'::jsonb;

ALTER TABLE public.brand_settings
  ALTER COLUMN "values" TYPE JSONB USING
    CASE
      WHEN "values" IS NULL OR TRIM("values") = '' THEN '[]'::jsonb
      WHEN ("values")::text LIKE '[%' THEN ("values")::jsonb
      ELSE to_jsonb(string_to_array(("values")::text, ','))
    END;

ALTER TABLE public.brand_settings
  ALTER COLUMN "values" SET DEFAULT '[]'::jsonb;

-- Generated content now stores structured inputs/outputs
ALTER TABLE public.generated_content
  ADD COLUMN IF NOT EXISTS type TEXT,
  ADD COLUMN IF NOT EXISTS input JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS output JSONB DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_generated_content_workspace_type
  ON public.generated_content (workspace_id, type);

-- Generated images table used by the image lab
CREATE TABLE IF NOT EXISTS public.generated_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  image_url TEXT,
  provider TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.generated_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace owners can view generated images"
  ON public.generated_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.workspaces
      WHERE workspaces.id = generated_images.workspace_id
        AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Workspace owners can insert generated images"
  ON public.generated_images FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.workspaces
      WHERE workspaces.id = generated_images.workspace_id
        AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Workspace owners can update generated images"
  ON public.generated_images FOR UPDATE
  USING (
    EXISTS (
      SELECT 1
      FROM public.workspaces
      WHERE workspaces.id = generated_images.workspace_id
        AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Workspace owners can delete generated images"
  ON public.generated_images FOR DELETE
  USING (
    EXISTS (
      SELECT 1
      FROM public.workspaces
      WHERE workspaces.id = generated_images.workspace_id
        AND workspaces.owner_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_generated_images_workspace_id
  ON public.generated_images (workspace_id, created_at DESC);

