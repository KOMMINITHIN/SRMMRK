-- Fix transactions table RLS for buyer/seller transaction history and creation
-- Run once in Supabase SQL Editor.

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Recreate update policy so completed transactions are locked.
DROP POLICY IF EXISTS "Participants can update transactions" ON public.transactions;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'transactions'
      AND policyname = 'Participants can read transactions'
  ) THEN
    CREATE POLICY "Participants can read transactions"
      ON public.transactions
      FOR SELECT
      TO authenticated
      USING (auth.uid() = buyer_id OR auth.uid() = seller_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'transactions'
      AND policyname = 'Buyers can create own transactions'
  ) THEN
    CREATE POLICY "Buyers can create own transactions"
      ON public.transactions
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = buyer_id AND buyer_id <> seller_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'transactions'
      AND policyname = 'Participants can update transactions'
  ) THEN
    CREATE POLICY "Participants can update transactions"
      ON public.transactions
      FOR UPDATE
      TO authenticated
      USING (
        (auth.uid() = buyer_id OR auth.uid() = seller_id)
        AND status <> 'completed'
      )
      WITH CHECK (
        (auth.uid() = buyer_id OR auth.uid() = seller_id)
        AND status IN ('pending', 'seller_completed', 'completed')
      );
  END IF;
END $$;

-- Verify policies
SELECT policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'transactions'
ORDER BY policyname;
