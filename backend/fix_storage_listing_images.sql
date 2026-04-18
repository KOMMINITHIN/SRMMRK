-- Fix storage permissions for listing images
-- Run once in Supabase SQL Editor.

-- 1) Ensure bucket exists and is public
INSERT INTO storage.buckets (id, name, public)
VALUES ('listing-images', 'listing-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2) Allow authenticated users to upload into their own folder: <uid>/...
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Users can upload own listing images'
  ) THEN
    CREATE POLICY "Users can upload own listing images"
      ON storage.objects
      FOR INSERT
      TO authenticated
      WITH CHECK (
        bucket_id = 'listing-images'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Users can update own listing images'
  ) THEN
    CREATE POLICY "Users can update own listing images"
      ON storage.objects
      FOR UPDATE
      TO authenticated
      USING (
        bucket_id = 'listing-images'
        AND owner = auth.uid()
      )
      WITH CHECK (
        bucket_id = 'listing-images'
        AND owner = auth.uid()
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Users can delete own listing images'
  ) THEN
    CREATE POLICY "Users can delete own listing images"
      ON storage.objects
      FOR DELETE
      TO authenticated
      USING (
        bucket_id = 'listing-images'
        AND owner = auth.uid()
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Public can read listing images'
  ) THEN
    CREATE POLICY "Public can read listing images"
      ON storage.objects
      FOR SELECT
      TO public
      USING (bucket_id = 'listing-images');
  END IF;
END $$;

-- 3) Verify policies for this bucket
SELECT policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname ILIKE '%listing images%'
ORDER BY policyname;
