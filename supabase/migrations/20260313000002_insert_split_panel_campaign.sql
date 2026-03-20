-- Insert Split Panel campaign definition
INSERT INTO public.campaign_definitions (
  id, title, description, category, active_window, priority, creatives, ai_prompt
) VALUES (
  'split_panel',
  'Split Panel',
  '50/50 split: brand colour left, image right. Headline and logo on left.',
  'evergreen',
  NULL,
  0,
  '[
    {
      "layout_type": "split_colour_panel",
      "role": "teaser",
      "defaultHeader": "Welcome",
      "defaultDescription": "Discover what we offer.",
      "defaultCta": "",
      "defaultContent": ""
    }
  ]'::jsonb,
  'You are a social-media copywriter for {{brand_name}}.
Tone of voice: {{tone_of_voice}}.
Target audience: {{audience}}.
{{#offer_details}}Offer details: {{offer_details}}.{{/offer_details}}

Write 1 short social media post for an Instagram campaign.
Return JSON with keys: header (max 8 words, punchy headline), description (max 15 words, supporting line).
Return ONLY a JSON array of 1 object.'
)
ON CONFLICT (id) DO NOTHING;
