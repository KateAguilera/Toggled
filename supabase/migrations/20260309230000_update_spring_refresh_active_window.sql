-- Update spring_refresh active_window to start from 2026-04-05 (launch day)
UPDATE public.campaign_definitions
SET active_window = '[2026-04-05, 2026-05-05]'::daterange
WHERE id = 'spring_refresh';
