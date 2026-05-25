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
  'slow_week_filler',
  'Slow Week Filler',
  'Fill last-minute gaps in your diary fast with urgent, reactive content that gets followers booking same-week.',
  'evergreen',
  NULL,
  20,
  'Text takes more visual weight than usual — big, bold, impossible to miss. Images still present and prominent but compositions are tighter and more urgent feeling. Less breathing room than other campaigns. Fast and reactive energy — like something just dropped.',
  '[
    {
      "layout_type": "Single full bleed image. Oversized headline dominates the top two thirds of the canvas in heavy brand font. Slot info or date large and clear in bottom third over a solid brand colour band.",
      "role": "slot_drop",
      "defaultHeader": "just had a cancellation.",
      "defaultDescription": "someone''s luck is about to change.",
      "defaultCta": "grab the slot"
    },
    {
      "layout_type": "Single full bleed image as background. Large contrasting text block floats centre canvas with offer details. High contrast, punchy. Nothing subtle about it.",
      "role": "flash_offer",
      "defaultHeader": "quiet week. your gain.",
      "defaultDescription": "limited slots, limited time. you know what to do.",
      "defaultCta": "book this week"
    },
    {
      "layout_type": "Two images side by side, equal width. Bold availability text sits above both images spanning full width. Days or times listed clearly below in brand font.",
      "role": "availability",
      "defaultHeader": "this week''s open slots.",
      "defaultDescription": "don''t sleep on these.",
      "defaultCta": "claim yours"
    },
    {
      "layout_type": "Single full bleed image. Soft overlay. Results headline large centre canvas. Smaller follow instruction text below. FOMO and social proof in one layout.",
      "role": "results",
      "defaultHeader": "filled in 20 minutes.",
      "defaultDescription": "turn on post notifications so you don''t miss the next one.",
      "defaultCta": "follow for slot drops"
    }
  ]'::jsonb,
  'You are a social-media copywriter for {{brand_name}}.
Tone of voice: {{tone_of_voice}}.
Target audience: {{audience}}.
{{#offer_details}}Offer details: {{offer_details}}.{{/offer_details}}
Write 4 short social media posts for a slow week filler campaign to fill last-minute diary gaps.
For each post return JSON with keys: header (max 8 words, all lowercase, punchy), description (max 15 words, supporting line), cta (max 5 words, action-driven).
Post 1 role = slot_drop (spontaneous cancellation or opening, exciting not desperate).
Post 2 role = flash_offer (limited time offer to drive same-week bookings).
Post 3 role = availability (specific slots available, direct and clear).
Post 4 role = results (filled fast, creates FOMO for next time).
Tone: direct, cheeky, reactive. Like a text from a friend not a corporate announcement.
Return ONLY a JSON array of 4 objects, no markdown fences.'
) ON CONFLICT (id) DO NOTHING;
