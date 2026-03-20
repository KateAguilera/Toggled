-- Insert Promo Card campaign definition
INSERT INTO public.campaign_definitions (
  id, title, description, category, active_window, priority, creatives, ai_prompt
) VALUES (
  'promo_card',
  'Promo Card',
  'Full-canvas image with dark overlay, brand gradient at bottom, headline, subheading, and CTA pill badge.',
  'evergreen',
  NULL,
  0,
  '[
    {
      "layout_type": "promo_card",
      "role": "teaser",
      "defaultHeader": "Limited Time Offer",
      "defaultDescription": "Don''t miss out on this special deal.",
      "defaultCta": "Shop Now",
      "defaultContent": ""
    }
  ]'::jsonb,
  'You are a social-media copywriter for {{brand_name}}.
Tone of voice: {{tone_of_voice}}.
Target audience: {{audience}}.
{{#offer_details}}Offer details: {{offer_details}}.{{/offer_details}}

Write 1 short social media post for an Instagram campaign.
Return JSON with keys: header (max 8 words, punchy headline), description (max 15 words, supporting line), cta (max 3 words, call to action).
Return ONLY a JSON array of 1 object.'
)
ON CONFLICT (id) DO NOTHING;
