-- Fix: allow authenticated users to create and manage their own listings
-- Run this in Supabase SQL Editor once.

ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'listings'
      AND policyname = 'Anyone can view listings'
  ) THEN
    CREATE POLICY "Anyone can view listings"
      ON public.listings
      FOR SELECT
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'listings'
      AND policyname = 'Authenticated users can insert own listings'
  ) THEN
    CREATE POLICY "Authenticated users can insert own listings"
      ON public.listings
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'listings'
      AND policyname = 'Users can update own listings'
  ) THEN
    CREATE POLICY "Users can update own listings"
      ON public.listings
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'listings'
      AND policyname = 'Users can delete own listings'
  ) THEN
    CREATE POLICY "Users can delete own listings"
      ON public.listings
      FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- Verify policies
SELECT policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'listings'
ORDER BY policyname;
