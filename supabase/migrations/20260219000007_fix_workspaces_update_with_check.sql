-- FIX C3-7: Add explicit WITH CHECK to workspaces UPDATE policy
-- Fix 5 (20260219000005) added WITH CHECK to 11 workspace-linked tables
-- but missed the workspaces table itself.
-- While PostgreSQL defaults to using USING as WITH CHECK when WITH CHECK
-- is absent (preventing owner_id reassignment), explicit WITH CHECK is
-- best practice for defense-in-depth.

DROP POLICY IF EXISTS "Users can update their own workspaces" ON public.workspaces;
CREATE POLICY "Users can update their own workspaces"
  ON public.workspaces FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);
