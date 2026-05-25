-- Insert Full Bleed campaign definition
INSERT INTO public.campaign_definitions (
  id, title, description, category, active_window, priority, creatives, ai_prompt
) VALUES (
  'full_bleed',
  'Full Bleed',
  'Single full-canvas image with brand gradient overlay and headline.',
  'evergreen',
  NULL,
  0,
  '[
    {
      "layout_type": "full_bleed_image",
      "role": "teaser",
      "defaultHeader": "Welcome",
      "defaultDescription": "",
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
