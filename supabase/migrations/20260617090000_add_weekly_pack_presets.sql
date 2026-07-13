-- Add focused weekly pack presets for the guided Generate Week flow.
-- The existing this_weeks_content preset remains the 5-post weekly pack.

INSERT INTO public.campaign_definitions (
  id,
  title,
  description,
  category,
  active_window,
  priority,
  creative_direction,
  creates_label,
  intent_key,
  intent_label,
  best_for,
  planning_questions,
  example_outcome,
  creatives,
  ai_prompt
) VALUES
(
  'weekly_content_3',
  '3-Post Weekly Pack',
  'A simple weekly pack for nail techs: booking, proof, and one trust-building post.',
  'evergreen',
  NULL,
  88,
  'Calm, polished weekly content. One clear booking post, one proof-led recent set, and one education or trend post. Designs should feel ready to post, not like generic marketing templates.',
  'booking post, recent set showcase, education or trend post',
  'fill_empty_slots',
  'Build this week',
  'Nail techs who want a lighter posting week while still covering bookings, proof, and trust.',
  '[{"label":"What is the main goal this week?","placeholder":"e.g. Fill Thursday slots, promote BIAB infills, show recent chrome sets"},{"label":"Any services, dates, or details to include?","placeholder":"e.g. BIAB from GBP 42, Saturday morning availability, book via link in bio"}]'::jsonb,
  'Three balanced posts with captions: one booking prompt, one proof post, and one education or trend post.',
  $json$[
    {"role":"booking_post","layout_type":"toggled:hero:studio-minimal","defaultHeader":"This week has space","defaultDescription":"A clear booking prompt for the right appointment.","defaultCta":"Book a slot","preferred_tags":["salon_interior","nail_set","hand_lifestyle"],"image_slots":1},
    {"role":"recent_set_showcase","layout_type":"toggled:split:downtown-muse","defaultHeader":"Recent set worth saving","defaultDescription":"Turn fresh work into proof clients can picture on themselves.","defaultCta":"Book similar","preferred_tags":["nail_art","nail_closeup","nail_set"],"image_slots":2},
    {"role":"education_or_trend","layout_type":"toggled:type:night-luxe","defaultHeader":"A little nail note","defaultDescription":"A helpful tip, trend, or trust-building reminder.","defaultCta":"Save this","preferred_tags":["minimal","soft","nail_set"],"image_slots":1}
  ]$json$::jsonb,
  $prompt$You are writing a 3-post weekly Instagram content pack for {{brand_name}}, a nail tech or nail salon.
Tone: {{tone_of_voice}}
Audience: {{audience}}
{{#campaign_context}}Weekly plan context:
{{campaign_context}}{{/campaign_context}}
{{#offer_details}}Owner details:
{{offer_details}}{{/offer_details}}

Write 3 posts that match these roles:
1. booking_post: a clear, specific reason to book this week.
2. recent_set_showcase: proof-led copy around recent nail work, results, or client desire.
3. education_or_trend: an aftercare, prep, policy, service value, or trend post that builds trust.

Rules:
- Use nail-tech language naturally: BIAB, infill, gel, nail art, aftercare, diary, slots, set.
- Use owner details when provided, but do not invent prices, discounts, dates, or availability.
- Keep headers short, specific, and ready for on-design text.
- Avoid generic filler: elevate your look, stops the scroll, vibes, unlock your potential, don't wait.
- Do not imply direct Instagram scheduling.

Return ONLY a JSON array of 3 objects with keys: header, description, cta.$prompt$
),
(
  'weekly_content_4',
  '4-Post Weekly Pack',
  'A balanced weekly pack for nail techs: booking, proof, seasonal/trend, and education/trust.',
  'evergreen',
  NULL,
  90,
  'Balanced weekly nail content with one booking CTA, one photo-led proof post, one timely trend or seasonal angle, and one education or trust-builder. Keep it practical, polished, and easy to export.',
  'booking post, proof post, trend or seasonal post, education or trust post',
  'fill_empty_slots',
  'Build this week',
  'Nail techs who want the default weekly rhythm: enough content to stay visible without daily posting.',
  '[{"label":"What is the main goal this week?","placeholder":"e.g. Fill quiet slots, push BIAB, look more premium, educate clients"},{"label":"What should Toggled mention?","placeholder":"e.g. Open slots, a recent set, holiday prep, booking link, aftercare note"}]'::jsonb,
  'Four balanced posts with captions and suggested roles for a full weekly Instagram pack.',
  $json$[
    {"role":"booking_post","layout_type":"toggled:hero:night-luxe","defaultHeader":"Your next set is waiting","defaultDescription":"Make this week easy to book.","defaultCta":"Book now","preferred_tags":["salon_interior","nail_set","hand_lifestyle"],"image_slots":1},
    {"role":"proof_post","layout_type":"toggled:split:studio-minimal","defaultHeader":"Proof from the desk","defaultDescription":"A recent result that shows the finish clients can expect.","defaultCta":"Book similar","preferred_tags":["nail_art","nail_closeup","nail_set"],"image_slots":2},
    {"role":"trend_or_seasonal","layout_type":"toggled:grid:downtown-muse","defaultHeader":"What clients are asking for","defaultDescription":"A timely colour, trend, or seasonal booking angle.","defaultCta":"Save inspo","preferred_tags":["nail_art","bold","hand_lifestyle"],"image_slots":2},
    {"role":"education_or_trust","layout_type":"toggled:type:studio-minimal","defaultHeader":"Before you book","defaultDescription":"Helpful guidance that makes the appointment feel easy.","defaultCta":"Read this","preferred_tags":["minimal","salon_interior","soft"],"image_slots":1}
  ]$json$::jsonb,
  $prompt$You are writing a 4-post weekly Instagram content pack for {{brand_name}}, a nail tech or nail salon.
Tone: {{tone_of_voice}}
Audience: {{audience}}
{{#campaign_context}}Weekly plan context:
{{campaign_context}}{{/campaign_context}}
{{#offer_details}}Owner details:
{{offer_details}}{{/offer_details}}

Write 4 posts that match these roles:
1. booking_post: one clear booking or availability post.
2. proof_post: one proof-led recent set, review, result, or transformation post.
3. trend_or_seasonal: one timely trend, colour, event, or seasonal nail idea.
4. education_or_trust: one aftercare, prep, policy, service value, or process post.

Rules:
- Use nail-tech language naturally: BIAB, infill, gel, nail art, aftercare, diary, slots, set.
- Use owner details when provided, but do not invent prices, discounts, dates, or availability.
- Keep headers short, specific, and ready for on-design text.
- Make CTAs practical: book via link, DM to book, save this, book similar, message to book.
- Avoid generic filler: elevate your look, stops the scroll, vibes, unlock your potential, don't wait.
- Do not imply direct Instagram scheduling.

Return ONLY a JSON array of 4 objects with keys: header, description, cta.$prompt$
)
ON CONFLICT (id) DO NOTHING;
