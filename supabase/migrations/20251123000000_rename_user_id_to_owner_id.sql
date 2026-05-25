-- Fix: Rename workspaces.user_id to owner_id before policies reference it
ALTER TABLE public.workspaces RENAME COLUMN user_id TO owner_id;
CREATE INDEX IF NOT EXISTS idx_workspaces_owner_id ON public.workspaces(owner_id);
