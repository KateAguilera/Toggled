-- The existing upload policy requires the first folder to match auth.uid(),
-- but uploads use workspace_id as the first folder. This migration replaces
-- the policy with one that checks workspace ownership instead.

DROP POLICY IF EXISTS "Users can upload to their own brand assets folder" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload brand assets" ON storage.objects;
CREATE POLICY "Users can upload to their workspace brand assets folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'brand-assets'
    AND auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id::text = (storage.foldername(name))[1]
      AND workspaces.owner_id = auth.uid()
    )
  );
-- Also fix the UPDATE policy for the same reason
DROP POLICY IF EXISTS "Users can update their own brand assets" ON storage.objects;
CREATE POLICY "Users can update their workspace brand assets"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'brand-assets'
    AND auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id::text = (storage.foldername(name))[1]
      AND workspaces.owner_id = auth.uid()
    )
  );
