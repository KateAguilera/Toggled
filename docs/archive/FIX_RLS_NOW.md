# Fix RLS Policies - Run This SQL NOW

## The Problem
The Row Level Security (RLS) policies are blocking content generation because they're checking for a `user_id` column that no longer exists.

## The Fix - Run This SQL

### Option 1: Via Supabase Dashboard (Recommended)

1. Go to: https://supabase.com/dashboard/project/ohxzpsqckibbmajgpbkk/sql/new
2. **Paste this SQL** and click **RUN**:

```sql
-- Fix RLS policies for generated_content table

-- Drop old policies
DROP POLICY IF EXISTS "Users can view their own generated content" ON public.generated_content;
DROP POLICY IF EXISTS "Users can insert their own generated content" ON public.generated_content;
DROP POLICY IF EXISTS "Admins can view all generated content" ON public.generated_content;

-- Create new policies based on workspace ownership
CREATE POLICY "Users can view content from their workspaces"
  ON public.generated_content FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_content.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert content to their workspaces"
  ON public.generated_content FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_content.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update content in their workspaces"
  ON public.generated_content FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_content.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete content from their workspaces"
  ON public.generated_content FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE workspaces.id = generated_content.workspace_id
      AND workspaces.owner_id = auth.uid()
    )
  );
```

3. You should see "Success. No rows returned"
4. **Now test content generation again!**

### Option 2: Via Command Line (if option 1 doesn't work)

```bash
cd "/Users/kateaguilera/Toggled Cursor 1.0/brand-spark-ai-51"

# Save SQL to a temp file
cat > /tmp/fix_rls.sql << 'EOF'
DROP POLICY IF EXISTS "Users can view their own generated content" ON public.generated_content;
DROP POLICY IF EXISTS "Users can insert their own generated content" ON public.generated_content;
DROP POLICY IF EXISTS "Admins can view all generated content" ON public.generated_content;

CREATE POLICY "Users can view content from their workspaces"
  ON public.generated_content FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.workspaces WHERE workspaces.id = generated_content.workspace_id AND workspaces.owner_id = auth.uid()));

CREATE POLICY "Users can insert content to their workspaces"
  ON public.generated_content FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.workspaces WHERE workspaces.id = generated_content.workspace_id AND workspaces.owner_id = auth.uid()));

CREATE POLICY "Users can update content in their workspaces"
  ON public.generated_content FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.workspaces WHERE workspaces.id = generated_content.workspace_id AND workspaces.owner_id = auth.uid()));

CREATE POLICY "Users can delete content from their workspaces"
  ON public.generated_content FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.workspaces WHERE workspaces.id = generated_content.workspace_id AND workspaces.owner_id = auth.uid()));
EOF

# Execute it
psql "postgresql://postgres:[your-password]@db.ohxzpsqckibbmajgpbkk.supabase.co:5432/postgres" -f /tmp/fix_rls.sql
```

## What This Does

**Old policies (broken):**
- Checked: `auth.uid() = user_id`
- Problem: `user_id` column doesn't exist anymore

**New policies (working):**
- Check: User owns the workspace that the content belongs to
- Uses: `workspace_id` → `workspaces.owner_id` = `auth.uid()`

## After Running SQL

1. Wait 5 seconds
2. Refresh your browser page
3. Go to Content Lab
4. Click "Generate"
5. **It should work now!** ✅

## Verification

After running the SQL, you can verify it worked by running this query in Supabase SQL Editor:

```sql
SELECT 
  policyname, 
  tablename,
  cmd
FROM pg_policies 
WHERE tablename = 'generated_content';
```

You should see 4 new policies:
- Users can view content from their workspaces (SELECT)
- Users can insert content to their workspaces (INSERT)
- Users can update content in their workspaces (UPDATE)
- Users can delete content from their workspaces (DELETE)

---

**Use Option 1 (Supabase Dashboard SQL Editor) - it's the fastest!**

