-- Fix RLS policies for generated_content table
-- The new schema uses workspace_id instead of user_id

-- Drop old policies
DROP POLICY IF EXISTS "Users can view their own generated content" ON public.generated_content;
DROP POLICY IF EXISTS "Users can insert their own generated content" ON public.generated_content;
DROP POLICY IF EXISTS "Admins can view all generated content" ON public.generated_content;

-- Create new policies based on workspace ownership
CREATE POLICY "Users can view content from their workspaces"
  ON public.generated_content FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_content.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert content to their workspaces"
  ON public.generated_content FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_content.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update content in their workspaces"
  ON public.generated_content FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_content.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete content from their workspaces"
  ON public.generated_content FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_content.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

