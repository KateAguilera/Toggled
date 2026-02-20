# Toggled — Agent Instructions

This is a social media content creation platform built with React, TypeScript, Vite, and Supabase.

## Key Architecture
- Multi-tenant via `workspace_id` on all tables
- Auth via Supabase Auth
- RLS policies use `workspaces.owner_id` (NOT `user_id`, NOT `workspace_members`)
- Edge functions in `supabase/functions/`

## Database
- Migrations live in `supabase/migrations/`
- They auto-deploy to Supabase via GitHub Actions when pushed to `main`
- See `.cursor/rules/supabase-migrations.mdc` for migration syntax rules

## Common Mistakes to Avoid
1. `CREATE POLICY IF NOT EXISTS` is NOT valid Postgres SQL
2. The `workspace_members` table does not exist — don't reference it
3. `workspaces.user_id` was renamed to `workspaces.owner_id` — always use `owner_id`
4. Don't create new git branches without being asked
