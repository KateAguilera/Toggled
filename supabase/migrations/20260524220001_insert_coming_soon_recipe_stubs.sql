-- Insert 6 "coming soon" recipe stubs. These are not yet fully built;
-- the far-future active_window keeps them permanently locked in the UI
-- until a future migration replaces the window and adds real content.

INSERT INTO public.campaign_definitions (
  id,
  title,
  description,
  category,
  active_window,
  priority,
  creatives,
  ai_prompt
) VALUES
(
  'rebook_existing_clients',
  'Rebook Existing Clients',
  'Bring back past clients with content that reminds them why they loved you.',
  'evergreen',
  '[2030-01-01,2030-12-31]'::daterange,
  10,
  '[]'::jsonb,
  'Coming soon.'
),
(
  'this_weeks_content',
  'This Week''s Content',
  'A quick set of posts to keep your feed active and your audience engaged this week.',
  'evergreen',
  '[2030-01-01,2030-12-31]'::daterange,
  10,
  '[]'::jsonb,
  'Coming soon.'
),
(
  'best_sellers',
  'Best Sellers',
  'Shine a spotlight on the treatments your clients keep coming back for.',
  'evergreen',
  '[2030-01-01,2030-12-31]'::daterange,
  10,
  '[]'::jsonb,
  'Coming soon.'
),
(
  'last_minute_availability',
  'Last Minute Availability',
  'Turn gaps in your diary into bookings with urgency-driven content.',
  'evergreen',
  '[2030-01-01,2030-12-31]'::daterange,
  10,
  '[]'::jsonb,
  'Coming soon.'
),
(
  'trend_pack',
  'Trend Pack',
  'Stay relevant with content built around the looks and styles everyone is talking about.',
  'evergreen',
  '[2030-01-01,2030-12-31]'::daterange,
  10,
  '[]'::jsonb,
  'Coming soon.'
),
(
  'become_more_premium',
  'Become More Premium',
  'Elevate your brand perception and attract higher-value clients.',
  'evergreen',
  '[2030-01-01,2030-12-31]'::daterange,
  10,
  '[]'::jsonb,
  'Coming soon.'
);
