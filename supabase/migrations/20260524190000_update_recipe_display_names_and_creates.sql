-- Add creates_label column and update all 14 recipe display names, descriptions,
-- and creates labels. Does not touch any id keys or ai_prompt values.

ALTER TABLE public.campaign_definitions
  ADD COLUMN IF NOT EXISTS creates_label text;

-- EVERGREEN

UPDATE public.campaign_definitions
SET
  title       = 'Build Your Brand',
  description = 'Build trust and introduce your business with ready-to-post content.',
  creates_label = 'introduction, service spotlight, engagement post'
WHERE id = 'business_essentials';

UPDATE public.campaign_definitions
SET
  title       = 'New Client Glow Up',
  description = 'Turn first-time visitors into bookings.',
  creates_label = 'introduction, offer, social proof, CTA'
WHERE id = 'new_client_welcome';

UPDATE public.campaign_definitions
SET
  title       = 'Fill Empty Appointments',
  description = 'Need bookings this week? Generate content designed to fill your diary.',
  creates_label = 'availability, urgency, FOMO, booking push'
WHERE id = 'slow_week_filler';

UPDATE public.campaign_definitions
SET
  title       = 'Show Off Your Work',
  description = 'Turn your best work into content clients save and share.',
  creates_label = 'showcase, details, process, booking CTA'
WHERE id = 'nail_art_showcase';

UPDATE public.campaign_definitions
SET
  title       = 'Launch Something New',
  description = 'Introduce your newest treatment without overthinking what to post.',
  creates_label = 'teaser, reveal, explanation, CTA'
WHERE id = 'new_service_launch';

-- SEASONAL

UPDATE public.campaign_definitions
SET
  title       = '🌸 Spring Refresh',
  description = 'Fresh sets, seasonal energy and new bookings.'
WHERE id = 'spring_refresh';

UPDATE public.campaign_definitions
SET
  title       = '☀️ Summer Starts Here',
  description = 'Holiday-ready content designed for summer demand.'
WHERE id = 'summer_glow';

UPDATE public.campaign_definitions
SET
  title       = '💍 Bridal Bookings',
  description = 'Elegant content designed to attract bridal appointments.',
  creates_label = 'awareness, bridal services, social proof, urgency'
WHERE id = 'wedding_season';

UPDATE public.campaign_definitions
SET
  title       = '✨ September Reset',
  description = 'Fresh season, fresh content.'
WHERE id = 'back_to_school';

UPDATE public.campaign_definitions
SET
  title       = '🍂 Autumn Mood',
  description = 'Cosy trends and seasonal inspiration.'
WHERE id = 'autumn_transition';

UPDATE public.campaign_definitions
SET
  title       = '🎃 Halloween Drop',
  description = 'Limited seasonal sets and spooky demand.'
WHERE id = 'halloween';

UPDATE public.campaign_definitions
SET
  title       = '🎁 Gift Season',
  description = 'Premium gifting without discount energy.'
WHERE id = 'black_friday';

UPDATE public.campaign_definitions
SET
  title       = '🎄 Christmas Bookings',
  description = 'Get your festive diary full.'
WHERE id = 'christmas_glam';

UPDATE public.campaign_definitions
SET
  title       = '✨ Fresh Start',
  description = 'Start the year looking active and in demand.'
WHERE id = 'new_year_reset';
