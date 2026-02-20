-- FIX C3-1: Add WITH CHECK to UPDATE policies on user_integrations and scheduled_posts
-- These two tables were missed by migration 000005 because they use direct user_id
-- ownership instead of the workspace_id subquery pattern.
--
-- Without WITH CHECK, a user could UPDATE the user_id column of their own row to
-- point to another user, effectively transferring ownership of the integration
-- or scheduled post record to someone else.

-- ============================================================
-- user_integrations: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Users can update their own integrations" ON public.user_integrations;
CREATE POLICY "Users can update their own integrations"
  ON public.user_integrations FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
-- ============================================================
-- scheduled_posts: UPDATE needs WITH CHECK
-- ============================================================
DROP POLICY IF EXISTS "Users can update their own scheduled posts" ON public.scheduled_posts;
CREATE POLICY "Users can update their own scheduled posts"
  ON public.scheduled_posts FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
