-- Remove before_after_test campaign definition
-- before_after is layout-only, not a campaign
DELETE FROM public.campaign_definitions
WHERE id = 'before_after_test';
