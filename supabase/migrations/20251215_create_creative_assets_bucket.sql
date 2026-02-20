-- Create the creative-assets storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'creative-assets',
  'creative-assets',
  true,
  52428800, -- 50MB limit
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Set up RLS policies for creative-assets bucket
-- Allow authenticated users to upload files
CREATE POLICY IF NOT EXISTS "Authenticated users can upload creative assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'creative-assets');

-- Allow authenticated users to update their files
CREATE POLICY IF NOT EXISTS "Authenticated users can update creative assets"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'creative-assets');

-- Allow authenticated users to delete their files
CREATE POLICY IF NOT EXISTS "Authenticated users can delete creative assets"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'creative-assets');

-- Allow public read access to all files in creative-assets
CREATE POLICY IF NOT EXISTS "Public can read creative assets"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'creative-assets');

-- Allow service role full access (for edge functions)
CREATE POLICY IF NOT EXISTS "Service role has full access to creative assets"
ON storage.objects FOR ALL
TO service_role
USING (bucket_id = 'creative-assets')
WITH CHECK (bucket_id = 'creative-assets');

