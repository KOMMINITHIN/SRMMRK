-- Seed categories and allow frontend to read them under RLS.
-- Run once in Supabase SQL Editor as project admin.

-- 1) Seed default categories
INSERT INTO public.categories (name) VALUES
('Electronics'),
('Books'),
('Furniture'),
('Clothing'),
('Other')
ON CONFLICT (name) DO NOTHING;

-- 2) Enable RLS (safe if already enabled)
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- 3) Allow authenticated users to read categories
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'categories'
      AND policyname = 'Authenticated users can read categories'
  ) THEN
    CREATE POLICY "Authenticated users can read categories"
      ON public.categories
      FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

-- 4) Optional: allow anon read if your app ever needs public browsing without login
-- DO $$
-- BEGIN
--   IF NOT EXISTS (
--     SELECT 1
--     FROM pg_policies
--     WHERE schemaname = 'public'
--       AND tablename = 'categories'
--       AND policyname = 'Anon can read categories'
--   ) THEN
--     CREATE POLICY "Anon can read categories"
--       ON public.categories
--       FOR SELECT
--       TO anon
--       USING (true);
--   END IF;
-- END $$;

-- 5) Verify
SELECT id, name FROM public.categories ORDER BY name;
