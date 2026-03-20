-- Re-insert Image Grid campaign definition for three_image_grid layout testing
INSERT INTO public.campaign_definitions (
  id, title, description, category, active_window, priority, creatives, ai_prompt
) VALUES (
  'image_grid',
  'Image Grid',
  'Three-image grid: large left, two stacked right. Headline overlay.',
  'evergreen',
  NULL,
  0,
  '[
    {
      "layout_type": "three_image_grid",
      "role": "teaser",
      "defaultHeader": "Our Collection",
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
