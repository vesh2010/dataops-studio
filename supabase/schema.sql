-- DataOps Studio: Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Applied to project dataops-studio (and idempotent for manual SQL Editor re-runs).

-- 1. User progress table (1 JSONB snapshot per authenticated user)
CREATE TABLE IF NOT EXISTS public.user_progress (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  state jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

-- 2. Keep updated_at current automatically on inserts/updates (immutable search_path)
CREATE OR REPLACE FUNCTION public.touch_user_progress_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_progress_updated_at ON public.user_progress;
CREATE TRIGGER trg_user_progress_updated_at
  BEFORE INSERT OR UPDATE ON public.user_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_user_progress_updated_at();

-- 3. Strict Row-Level Security & least-privilege table grants
REVOKE ALL ON TABLE public.user_progress FROM PUBLIC, anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE public.user_progress FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_progress TO authenticated, service_role;

ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users select own progress" ON public.user_progress;
CREATE POLICY "Users select own progress"
  ON public.user_progress FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users insert own progress" ON public.user_progress;
CREATE POLICY "Users insert own progress"
  ON public.user_progress FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users update own progress" ON public.user_progress;
CREATE POLICY "Users update own progress"
  ON public.user_progress FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users delete own progress" ON public.user_progress;
CREATE POLICY "Users delete own progress"
  ON public.user_progress FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- 4. Optional SQL fallback for GDPR account deletion (primary path uses supabase/functions/delete-account Edge Function)
CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  uid uuid := (select auth.uid());
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  DELETE FROM auth.users WHERE id = uid;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;
