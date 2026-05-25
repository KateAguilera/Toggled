-- CYCLE 2 FIX: Cleanup duplicate DELETE policy on generated_content
-- and add missing storage bucket policies for videos bucket

-- ============================================================
-- generated_content: Remove duplicate DELETE policy
-- Migration 20260219000010 created "Users can delete content in their workspaces"
-- but "Users can delete content from their workspaces" already existed from 20251124200000
-- ============================================================
DROP POLICY IF EXISTS "Users can delete content in their workspaces" ON public.generated_content;
-- Keep "Users can delete content from their workspaces" (the original)

-- ============================================================
-- videos bucket: Add missing UPDATE and DELETE policies
-- Users currently cannot update or delete their own videos
-- ============================================================
CREATE POLICY "Users can update their own videos"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'videos'
    AND auth.uid() IS NOT NULL
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "Users can delete their own videos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'videos'
    AND auth.uid() IS NOT NULL
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
