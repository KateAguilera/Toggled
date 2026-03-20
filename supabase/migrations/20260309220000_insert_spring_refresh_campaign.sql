-- Insert Spring Refresh campaign definition
INSERT INTO public.campaign_definitions (
  id, title, description, category, active_window, priority, creatives, ai_prompt
) VALUES (
  'spring_refresh',
  'spring refresh',
  'A 3-post seasonal campaign for the spring reset — fresh sets, pastel palettes, and filling April slots.',
  'seasonal',
  '[2026-04-15, 2026-05-05]',
  80,
  '[
    {
      "layout_type": "generic_stacked",
      "role": "awareness",
      "defaultHeader": "new season. new nails.",
      "defaultDescription": "the spring edit is here",
      "defaultCta": "book your spring set",
      "defaultContent": ""
    },
    {
      "layout_type": "generic_side_by_side",
      "role": "urgency",
      "defaultHeader": "april is filling fast.",
      "defaultDescription": "here''s what we''re loving right now",
      "defaultCta": "claim your april slot",
      "defaultContent": ""
    },
    {
      "layout_type": "generic_single_image",
      "role": "last_chance",
      "defaultHeader": "last few spring slots.",
      "defaultDescription": "don''t head into may on winter nails",
      "defaultCta": "book before they''re gone",
      "defaultContent": ""
    }
  ]'::jsonb,
  'You are a social-media copywriter for {{brand_name}}.
Tone of voice: {{tone_of_voice}}.
Target audience: {{audience}}.
{{offer_details}}
Write 3 short social media posts for a spring seasonal nail campaign.
For each post return JSON with keys: header (max 8 words, punchy headline), description (max 15 words, supporting line).
Post 1 role = awareness (inspire the spring season reset, fresh colours, new beginning).
Post 2 role = urgency (gentle urgency around filling April slots, exciting not pushy).
Post 3 role = last_chance (direct final nudge, slots nearly gone, short and clean).
Tone: fresh, optimistic, clean editorial. Never pushy or salesy.
Return ONLY a JSON array of 3 objects, no markdown fences.'
);
