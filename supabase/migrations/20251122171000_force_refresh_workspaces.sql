-- Force schema cache refresh by altering the table
ALTER TABLE public.workspaces ADD COLUMN IF NOT EXISTS _schema_cache_refresh text;
ALTER TABLE public.workspaces DROP COLUMN IF EXISTS _schema_cache_refresh;
NOTIFY pgrst, 'reload schema';

