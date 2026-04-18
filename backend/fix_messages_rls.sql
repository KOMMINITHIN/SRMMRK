-- Fix messages table RLS so chat works for buyer/seller pairs
-- Run once in Supabase SQL Editor.

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'messages'
      AND policyname = 'Participants can read messages'
  ) THEN
    CREATE POLICY "Participants can read messages"
      ON public.messages
      FOR SELECT
      TO authenticated
      USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'messages'
      AND policyname = 'Authenticated users can send messages as sender'
  ) THEN
    CREATE POLICY "Authenticated users can send messages as sender"
      ON public.messages
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = sender_id);
  END IF;
END $$;

-- Verify policies
SELECT policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'messages'
ORDER BY policyname;
