-- CYCLE 3 FIX: ideas table UPDATE policy (skip if table doesn't exist)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'ideas') THEN
    EXECUTE 'DROP POLICY IF EXISTS "Users can update their own ideas" ON public.ideas';
    EXECUTE 'CREATE POLICY "Users can update their own ideas" ON public.ideas FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)';
  END IF;
END $$;
