-- FIX: Storage bucket policies allow cross-user file access (IDOR vulnerability)
-- All storage bucket write/delete policies only check authentication status,
-- not file ownership. This allows any authenticated user to modify/delete
-- any other user's files.

-- ============================================================
-- brand-assets bucket: Scope upload/update/delete to user's folder
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can upload brand assets" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own brand assets" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own brand assets" ON storage.objects;
CREATE POLICY "Users can upload to their own brand assets folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'brand-assets'
    AND auth.uid() IS NOT NULL
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "Users can update their own brand assets"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'brand-assets'
    AND auth.uid() IS NOT NULL
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "Users can delete their own brand assets"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'brand-assets'
    AND auth.uid() IS NOT NULL
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
-- ============================================================
-- generated-content bucket: Scope upload/delete to user's folder
-- ============================================================
DROP POLICY IF EXISTS "Users can upload to their workspace folders" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete from their workspace folders" ON storage.objects;
CREATE POLICY "Users can upload to their workspace folders"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'generated-content'
    AND auth.role() = 'authenticated'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "Users can delete from their workspace folders"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'generated-content'
    AND auth.role() = 'authenticated'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
-- ============================================================
-- creative-assets bucket: Scope upload/update/delete to user's folder
-- ============================================================
DROP POLICY IF EXISTS "Authenticated users can upload creative assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update creative assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete creative assets" ON storage.objects;
CREATE POLICY "Authenticated users can upload creative assets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'creative-assets'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "Authenticated users can update creative assets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'creative-assets'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "Authenticated users can delete creative assets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'creative-assets'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
-- ============================================================
-- videos bucket: Fix conflicting SELECT policies
-- Remove the overly permissive "Videos are publicly accessible" policy
-- that overrides the folder-scoped policy
-- ============================================================
DROP POLICY IF EXISTS "Videos are publicly accessible" ON storage.objects;
-- Note: "Users can view their own videos" policy remains (scoped to user folder)
-- Note: "Users can upload their own videos" policy remains (already scoped to user folder);
