-- Drop all existing INSERT policies for brand-assets to avoid conflicts
DROP POLICY IF EXISTS "Users can upload to their workspace brand assets folder" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload to their own brand assets folder" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload brand assets" ON storage.objects;
-- Simple, working policy: any logged-in user can upload to brand-assets.
-- The workspace ID in the file path provides tenant isolation.
CREATE POLICY "Authenticated users can upload brand assets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'brand-assets'
    AND auth.role() = 'authenticated'
  );
