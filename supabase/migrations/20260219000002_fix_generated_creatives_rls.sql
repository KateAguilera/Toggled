-- FIX: Replace generated_creatives RLS policies that reference non-existent workspace_members table
-- The workspace_members table was never created. All 4 RLS policies on generated_creatives
-- reference it, causing ALL access to be blocked with an error.
-- Replace with the standard workspace ownership pattern used by all other tables.

DROP POLICY IF EXISTS "Users can view their workspace creatives" ON public.generated_creatives;
DROP POLICY IF EXISTS "Users can insert their workspace creatives" ON public.generated_creatives;
DROP POLICY IF EXISTS "Users can update their workspace creatives" ON public.generated_creatives;
DROP POLICY IF EXISTS "Users can delete their workspace creatives" ON public.generated_creatives;
CREATE POLICY "Users can view their workspace creatives"
  ON public.generated_creatives FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
CREATE POLICY "Users can insert their workspace creatives"
  ON public.generated_creatives FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
CREATE POLICY "Users can update their workspace creatives"
  ON public.generated_creatives FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
CREATE POLICY "Users can delete their workspace creatives"
  ON public.generated_creatives FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_creatives.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
