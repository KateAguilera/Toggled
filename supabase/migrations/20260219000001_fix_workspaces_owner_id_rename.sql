-- FIX: Rename workspaces.user_id to owner_id
-- The column was renamed outside migrations at some point. All application code,
-- edge functions, and 30+ RLS policies reference owner_id, but the migration
-- that creates the table (20251121123015) uses user_id.
-- This migration ensures the column is renamed for reproducibility.

-- Only rename if the column is still called user_id
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'workspaces'
      AND column_name = 'user_id'
  ) THEN
    ALTER TABLE public.workspaces RENAME COLUMN user_id TO owner_id;
    RAISE NOTICE 'Renamed workspaces.user_id to owner_id';
  ELSE
    RAISE NOTICE 'workspaces.owner_id already exists, skipping rename';
  END IF;
END $$;
-- Add FK constraint if missing (the original CREATE TABLE had no REFERENCES)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'workspaces'
      AND constraint_type = 'FOREIGN KEY'
      AND constraint_name = 'workspaces_owner_id_fkey'
  ) THEN
    ALTER TABLE public.workspaces
      ADD CONSTRAINT workspaces_owner_id_fkey
      FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
    RAISE NOTICE 'Added FK constraint workspaces_owner_id_fkey';
  END IF;
END $$;
-- Create index on owner_id for RLS subquery performance
CREATE INDEX IF NOT EXISTS idx_workspaces_owner_id ON public.workspaces(owner_id);
-- Fix workspaces own RLS policies to use owner_id
DROP POLICY IF EXISTS "Users can view their own workspaces" ON public.workspaces;
DROP POLICY IF EXISTS "Users can insert their own workspaces" ON public.workspaces;
DROP POLICY IF EXISTS "Users can update their own workspaces" ON public.workspaces;
DROP POLICY IF EXISTS "Users can delete their own workspaces" ON public.workspaces;
CREATE POLICY "Users can view their own workspaces"
  ON public.workspaces FOR SELECT
  USING (auth.uid() = owner_id);
CREATE POLICY "Users can insert their own workspaces"
  ON public.workspaces FOR INSERT
  WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users can update their own workspaces"
  ON public.workspaces FOR UPDATE
  USING (auth.uid() = owner_id);
CREATE POLICY "Users can delete their own workspaces"
  ON public.workspaces FOR DELETE
  USING (auth.uid() = owner_id);
-- Fix brand_assets RLS policies to use owner_id
DROP POLICY IF EXISTS "Users can view their workspace brand assets" ON public.brand_assets;
DROP POLICY IF EXISTS "Users can insert brand assets for their workspaces" ON public.brand_assets;
DROP POLICY IF EXISTS "Users can update their workspace brand assets" ON public.brand_assets;
DROP POLICY IF EXISTS "Users can delete their workspace brand assets" ON public.brand_assets;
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
-- Fix brand_voice RLS policies to use owner_id
DROP POLICY IF EXISTS "Users can view their workspace brand voice" ON public.brand_voice;
DROP POLICY IF EXISTS "Users can insert brand voice for their workspaces" ON public.brand_voice;
DROP POLICY IF EXISTS "Users can update their workspace brand voice" ON public.brand_voice;
DROP POLICY IF EXISTS "Users can delete their workspace brand voice" ON public.brand_voice;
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
-- Fix brand_dna RLS policies to use owner_id
DROP POLICY IF EXISTS "Users can view brand dna for their workspaces" ON public.brand_dna;
DROP POLICY IF EXISTS "Users can insert brand dna for their workspaces" ON public.brand_dna;
DROP POLICY IF EXISTS "Users can update brand dna for their workspaces" ON public.brand_dna;
DROP POLICY IF EXISTS "Users can delete brand dna for their workspaces" ON public.brand_dna;
CREATE POLICY "Users can view brand dna for their workspaces"
  ON public.brand_dna FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_dna.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
CREATE POLICY "Users can insert brand dna for their workspaces"
  ON public.brand_dna FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_dna.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
CREATE POLICY "Users can update brand dna for their workspaces"
  ON public.brand_dna FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_dna.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
CREATE POLICY "Users can delete brand dna for their workspaces"
  ON public.brand_dna FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = brand_dna.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
