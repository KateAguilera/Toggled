-- Insert Before/After campaign definition for testing
INSERT INTO public.campaign_definitions (
  id, title, description, category, active_window, priority, creatives, ai_prompt
) VALUES (
  'before_after_test',
  'Before / After (Test)',
  'Two image slots side by side. Before (left) and After (right) with centre divider and headline.',
  'evergreen',
  NULL,
  0,
  '[
    {
      "layout_type": "before_after",
      "role": "teaser",
      "defaultHeader": "The transformation speaks for itself.",
      "defaultDescription": "",
      "defaultCta": "",
      "defaultContent": ""
    }
  ]'::jsonb,
  'You are a social-media copywriter for {{brand_name}}.
Tone of voice: {{tone_of_voice}}.
Target audience: {{audience}}.

Write 1 short headline (max 10 words) for a before/after transformation post.
Return JSON with keys: header (the headline), description (empty).
Return ONLY a JSON array of 1 object.'
)
ON CONFLICT (id) DO NOTHING;
