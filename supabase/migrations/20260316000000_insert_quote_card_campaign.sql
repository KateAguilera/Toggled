-- Insert Quote Card campaign definition for testing
INSERT INTO public.campaign_definitions (
  id, title, description, category, active_window, priority, creatives, ai_prompt
) VALUES (
  'quote_card_test',
  'Quote Card (Test)',
  'Single quote layout with brand primary background. No image slots.',
  'evergreen',
  NULL,
  0,
  '[
    {
      "layout_type": "quote_card",
      "role": "teaser",
      "defaultHeader": "Your brand voice, beautifully said.",
      "defaultDescription": "— Your Brand",
      "defaultCta": "",
      "defaultContent": ""
    }
  ]'::jsonb,
  'You are a social-media copywriter for {{brand_name}}.
Tone of voice: {{tone_of_voice}}.
Target audience: {{audience}}.

Write 1 short quote-style headline (max 15 words) for an Instagram campaign.
Return JSON with keys: header (the quote), description (attribution, e.g. "— Brand Name").
Return ONLY a JSON array of 1 object.'
)
ON CONFLICT (id) DO NOTHING;
