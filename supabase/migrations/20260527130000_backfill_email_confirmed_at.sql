-- Backfill: confirm any users created before auto-confirm trigger was restored.
UPDATE auth.users
SET email_confirmed_at = COALESCE(email_confirmed_at, created_at, NOW())
WHERE email_confirmed_at IS NULL;
