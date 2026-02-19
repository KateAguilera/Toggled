-- Repair migration: Recreate brand_assets and brand_voice tables if missing

-- Create brand_assets table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.brand_assets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  logo_url TEXT,
  images TEXT[],
  fonts TEXT[],
  colours TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT brand_assets_workspace_id_key UNIQUE (workspace_id)
);

-- Create brand_voice table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.brand_voice (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  tone TEXT,
  keywords TEXT[],
  bio TEXT,
  audience TEXT,
  competitors TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT brand_voice_workspace_id_key UNIQUE (workspace_id)
);

-- Enable RLS
ALTER TABLE public.brand_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_voice ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist before recreating
DROP POLICY IF EXISTS "Users can view their workspace brand assets" ON public.brand_assets;
DROP POLICY IF EXISTS "Users can insert brand assets for their workspaces" ON public.brand_assets;
DROP POLICY IF EXISTS "Users can update their workspace brand assets" ON public.brand_assets;
DROP POLICY IF EXISTS "Users can delete their workspace brand assets" ON public.brand_assets;

DROP POLICY IF EXISTS "Users can view their workspace brand voice" ON public.brand_voice;
DROP POLICY IF EXISTS "Users can insert brand voice for their workspaces" ON public.brand_voice;
DROP POLICY IF EXISTS "Users can update their workspace brand voice" ON public.brand_voice;
DROP POLICY IF EXISTS "Users can delete their workspace brand voice" ON public.brand_voice;

-- Brand assets policies (using owner_id for consistency with other tables)
CREATE POLICY "Users can view their workspace brand assets"
  ON public.brand_assets FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_assets.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert brand assets for their workspaces"
  ON public.brand_assets FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_assets.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their workspace brand assets"
  ON public.brand_assets FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_assets.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their workspace brand assets"
  ON public.brand_assets FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_assets.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

-- Brand voice policies
CREATE POLICY "Users can view their workspace brand voice"
  ON public.brand_voice FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_voice.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert brand voice for their workspaces"
  ON public.brand_voice FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_voice.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their workspace brand voice"
  ON public.brand_voice FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_voice.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their workspace brand voice"
  ON public.brand_voice FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_voice.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

-- Ensure update_updated_at_column function exists
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Triggers (drop first to avoid duplicates)
DROP TRIGGER IF EXISTS update_brand_assets_updated_at ON public.brand_assets;
DROP TRIGGER IF EXISTS update_brand_voice_updated_at ON public.brand_voice;

CREATE TRIGGER update_brand_assets_updated_at
  BEFORE UPDATE ON public.brand_assets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_brand_voice_updated_at
  BEFORE UPDATE ON public.brand_voice
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

