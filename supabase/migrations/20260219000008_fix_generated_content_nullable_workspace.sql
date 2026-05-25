-- FIX C3-8: generated_content.workspace_id is nullable, causing orphaned rows
-- Rows with NULL workspace_id become permanently invisible via RLS.
-- Backfill any NULL workspace_ids from brand_id -> brands -> workspaces mapping,
-- then add NOT NULL constraint.

-- Step 1: Backfill NULL workspace_ids where possible from brand -> workspace mapping
UPDATE public.generated_content gc
SET workspace_id = (
  SELECT w.id
  FROM public.brands b
  JOIN public.workspaces w ON w.owner_id = b.user_id AND w.name = b.brand_name
  WHERE b.id = gc.brand_id
  LIMIT 1
)
WHERE gc.workspace_id IS NULL
  AND gc.brand_id IS NOT NULL;
-- Step 2: For any remaining NULLs (where brand mapping failed), try to find
-- a workspace owned by the same user
UPDATE public.generated_content gc
SET workspace_id = (
  SELECT w.id
  FROM public.workspaces w
  WHERE w.owner_id = gc.user_id
  ORDER BY w.created_at ASC
  LIMIT 1
)
WHERE gc.workspace_id IS NULL
  AND gc.user_id IS NOT NULL;
-- Step 3: Delete any remaining orphans that can't be associated with a workspace
DELETE FROM public.generated_content
WHERE workspace_id IS NULL;
-- Step 4: Add NOT NULL constraint
ALTER TABLE public.generated_content
  ALTER COLUMN workspace_id SET NOT NULL;
