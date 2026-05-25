-- CYCLE 1 FIX: Legacy tables missing WITH CHECK on UPDATE policies
-- Without WITH CHECK, users can change the user_id column to transfer
-- ownership of rows to arbitrary users.
--
-- Also adds missing DELETE policy for generated_content
-- and missing UPDATE policy for media_assets.

-- ============================================================
-- brands: UPDATE needs WITH CHECK to prevent ownership transfer
-- ============================================================
DROP POLICY IF EXISTS "Users can update their own brands" ON public.brands;
CREATE POLICY "Users can update their own brands"
  ON public.brands FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
-- ============================================================
-- content_requests: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Users can update their own content requests" ON public.content_requests;
CREATE POLICY "Users can update their own content requests"
  ON public.content_requests FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
-- ============================================================
-- video_content: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Users can update their own video content" ON public.video_content;
CREATE POLICY "Users can update their own video content"
  ON public.video_content FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
-- ============================================================
-- generated_content: Add missing DELETE policy (workspace-scoped)
-- ============================================================
CREATE POLICY "Users can delete content in their workspaces"
  ON public.generated_content FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_content.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
-- ============================================================
-- media_assets: Add missing UPDATE policy with WITH CHECK
-- ============================================================
CREATE POLICY "Users can update their own media assets"
  ON public.media_assets FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
