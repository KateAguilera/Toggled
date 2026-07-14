-- Insert the "this_weeks_content" campaign definition used by Generate Week feature.
-- 5 creatives spread Mon–Fri; beauty/nail-tech focused layout mix.

INSERT INTO public.campaign_definitions (
  id,
  title,
  description,
  category,
  active_window,
  priority,
  creative_direction,
  creatives,
  ai_prompt
) VALUES (
  'this_weeks_content',
  'This Week''s Content',
  'Five posts for your week — show off your work, fill your diary, and keep followers engaged.',
  'evergreen',
  NULL,
  10,
  'Warm, editorial feel. Images are the hero — let the nail work speak. Copy is short, personal, and confident. Not corporate. Never salesy. Feels like content from a talented friend who happens to be a nail tech.',
  '[
    {
      "layout_type": "toggled:hero:studio-minimal",
      "role": "showcase",
      "defaultHeader": "this week''s looks.",
      "defaultDescription": "fresh off the nail desk.",
      "defaultCta": "book yours",
      "image_slots": 1
    },
    {
      "layout_type": "toggled:split:downtown-muse",
      "role": "offer",
      "defaultHeader": "what we''re running with this week.",
      "defaultDescription": "limited slots — don''t sleep on it.",
      "defaultCta": "grab a slot",
      "image_slots": 1
    },
    {
      "layout_type": "toggled:promo:studio-minimal",
      "role": "urgency",
      "defaultHeader": "slots filling fast.",
      "defaultDescription": "midweek is nearly gone.",
      "defaultCta": "book now",
      "image_slots": 1
    },
    {
      "layout_type": "toggled:grid:studio-minimal",
      "role": "portfolio",
      "defaultHeader": "recent work.",
      "defaultDescription": "every set, personalised to you.",
      "defaultCta": "see more",
      "image_slots": 2
    },
    {
      "layout_type": "toggled:hero:downtown-muse",
      "role": "closer",
      "defaultHeader": "end of week. still a few spots.",
      "defaultDescription": "treat yourself before the weekend.",
      "defaultCta": "book friday",
      "image_slots": 1
    }
  ]'::jsonb,
  'You are a social-media copywriter for {{brand_name}}, a nail tech / nail salon.
Tone of voice: {{tone_of_voice}}.
Target audience: {{audience}}.
{{#offer_details}}This week''s services / features: {{offer_details}}.{{/offer_details}}
{{#campaign_context}}Additional context: {{campaign_context}}.{{/campaign_context}}

Write 5 short Instagram posts for a nail tech''s weekly content plan.
Each post must have: header (max 7 words, all lowercase, punchy and personal), description (max 12 words, conversational), cta (max 4 words, action-driven).

Post 1 role = showcase (show off the work they''re doing this week — proud not braggy).
Post 2 role = offer (spotlight this week''s services or specials with subtle urgency).
Post 3 role = urgency (midweek slot reminder — low key, not desperate).
Post 4 role = portfolio (highlight recent results, invite bookings).
Post 5 role = closer (end-of-week, last chance energy — relaxed and confident).

Tone: feels like a DM from a talented friend, not a corporate ad. Short, real, magnetic.
Return ONLY a JSON array of 5 objects, no markdown fences.'
) ON CONFLICT (id) DO NOTHING;
