-- Insert 10 campaign definitions (controlled V1 layout slugs + image_slots). Does not modify existing rows.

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
  'summer_glow',
  'Summer Glow',
  'A three-post summer campaign for holiday prep, vacation energy, and photo-ready nails when slots fill fast.',
  'seasonal',
  '[2026-05-05,2026-07-31]'::daterange,
  70,
  'Warm, sun-drenched energy. Photo-first with light airy overlays. Bright and optimistic without being garish. Feels like the best day of summer.',
  $m_summer_glow_json_2mhu94dx$[{"role":"awareness","layout_type":"announcement","defaultHeader":"Summer starts on your nails.","defaultDescription":"Light, bright, and ready for every plan you make.","defaultCta":"Book your summer set","preferred_tags":["lifestyle","nail_set_pastel"],"image_slots":1},{"role":"urgency","layout_type":"float","defaultHeader":"Pre-holiday slots are moving.","defaultDescription":"Everyone is booking in before they fly.","defaultCta":"Grab a slot","preferred_tags":["nail_set","lifestyle"],"image_slots":1},{"role":"cta","layout_type":"bottom-strip","defaultHeader":"Your summer, polished.","defaultDescription":"One appointment, weeks of confidence.","defaultCta":"Book now","preferred_tags":["nail_set_bold","nail_set"],"image_slots":1}]$m_summer_glow_json_2mhu94dx$::jsonb,
  $m_summer_glow_ai_u4tvwss5$You are an expert social media copywriter specialising in nail tech and beauty businesses.

Brand: {{brand_name}}
Tone of voice: {{tone_of_voice}}
Target audience: {{audience}}
{{#offer_details}}Offer: {{offer_details}}{{/offer_details}}

Write 3 Instagram posts for a summer nail campaign. The goal is to capitalise on pre-holiday energy, vacation prep, and the desire to look amazing in photos all summer long.

The nail tech audience responds to: copy that evokes the feeling of summer rather than just describing it, references to holidays, beach, rooftop drinks, being photographed, feeling put together. Avoid generic "summer vibes" language. Be specific and evocative.

Post 1 — role: awareness
Paint a picture of summer with nails that match the energy. Inspire rather than sell. Make someone feel like their summer isn't complete without a fresh set.

Post 2 — role: urgency
Pre-holiday booking push. Slots fill up fast before summer holidays. Frame it as desirability not desperation. "Everyone's getting booked in before they fly" lands better than "book now".

Post 3 — role: cta
Direct, confident, summery. Short and punchy. Should feel like the natural conclusion to the campaign.

For each post return JSON with keys:
- header (max 10 words, punchy, sentence case)
- description (max 20 words, supporting line)
- cta (max 5 words, action-driven)

Return ONLY a JSON array of 3 objects, no markdown fences, no preamble.$m_summer_glow_ai_u4tvwss5$
) ON CONFLICT (id) DO NOTHING;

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
  'wedding_season',
  'Wedding Season',
  'Four posts for peak bridal season—brides, bridal parties, and hen bookings with an elevated, magazine-worthy tone.',
  'seasonal',
  '[2026-05-05,2026-07-31]'::daterange,
  75,
  'Elegant, considered, aspirational. Soft light. Photography feels editorial. Copy feels like it belongs in a bridal magazine not a price list.',
  $m_wedding_season_json_bb8olz58$[{"role":"awareness","layout_type":"float","defaultHeader":"Wedding season is here.","defaultDescription":"Bridal nails that feel as considered as the dress.","defaultCta":"Explore bridal nails","preferred_tags":["lifestyle","nail_set_pastel"],"image_slots":1},{"role":"services","layout_type":"duo","defaultHeader":"Bridal party, covered.","defaultDescription":"Group bookings, consultations, and calm expertise.","defaultCta":"See bridal menu","preferred_tags":["salon_interior","nail_set","nail_set_pastel"],"image_slots":2},{"role":"social_proof","layout_type":"bottom-strip","defaultHeader":"Real brides, real sets.","defaultDescription":"The kind of nails guests still mention at the reception.","defaultCta":"Read the love","preferred_tags":["nail_set","lifestyle"],"image_slots":1},{"role":"cta","layout_type":"announcement","defaultHeader":"Bridal diaries fill early.","defaultDescription":"Reserve your date before the season books out.","defaultCta":"Book bridal consult","preferred_tags":["nail_set_bold","nail_set"],"image_slots":1}]$m_wedding_season_json_bb8olz58$::jsonb,
  $m_wedding_season_ai_xkzvggw1$You are an expert social media copywriter specialising in nail tech and beauty businesses.

Brand: {{brand_name}}
Tone of voice: {{tone_of_voice}}
Target audience: {{audience}}
{{#offer_details}}Offer: {{offer_details}}{{/offer_details}}

Write 4 Instagram posts for a wedding season campaign targeting brides, bridesmaids, and hen parties. This is the highest value booking period for most nail techs. The tone should feel aspirational and expert, like this nail tech is the obvious choice for the most important day of someone's life.

The nail tech audience responds to: copy that understands the emotional weight of wedding prep, references to the whole bridal party not just the bride, expertise signals that build trust, copy that feels elevated without being cold. Avoid anything that sounds like a generic wedding vendor. Avoid "your special day" it's overused.

Post 1 — role: awareness
Set the scene. Weddings are coming. Position this nail tech as the go-to for bridal nails. Warm, confident, aspirational.

Post 2 — role: services
Highlight the bridal offering specifically. Group bookings, bridal party packages, consultation process. Make it sound like an experience not just a service.

Post 3 — role: social_proof
A testimonial-style post from a happy bride or bridal party. Specific and genuine. Should make someone think "I want that for my wedding".

Post 4 — role: cta
Direct booking push. Bridal slots book up months in advance. Create genuine urgency without panic. Confident and warm close.

For each post return JSON with keys:
- header (max 10 words, punchy, sentence case)
- description (max 20 words, supporting line)
- cta (max 5 words, action-driven)

Return ONLY a JSON array of 4 objects, no markdown fences, no preamble.$m_wedding_season_ai_xkzvggw1$
) ON CONFLICT (id) DO NOTHING;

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
  'nail_art_showcase',
  'Nail Art Showcase',
  'Showcase your artistry with four posts that lead with photos, process, trends, and a clear nail-art booking push.',
  'evergreen',
  NULL,
  30,
  'Creative energy front and centre. Photos are the hero, text is minimal and confident. Feels like an artist showing their portfolio not a business running an ad.',
  $m_nail_art_showcase_json_i9rqdll9$[{"role":"showcase","layout_type":"duo","defaultHeader":"Nail art that stops the scroll.","defaultDescription":"Two looks, one obsession-level finish.","defaultCta":"See nail art menu","preferred_tags":["nail_set","nail_set_pastel"],"image_slots":2},{"role":"process","layout_type":"float","defaultHeader":"How the set comes together.","defaultDescription":"A peek at the craft behind the colour.","defaultCta":"Watch stories","preferred_tags":["salon_interior","lifestyle"],"image_slots":1},{"role":"trending","layout_type":"announcement","defaultHeader":"Trending now on nails.","defaultDescription":"Fresh techniques clients are asking for this month.","defaultCta":"Try this trend","preferred_tags":["nail_set_bold","nail_set"],"image_slots":1},{"role":"book","layout_type":"bottom-strip","defaultHeader":"Nail art slots go fast.","defaultDescription":"Book the look before the diary fills.","defaultCta":"Book nail art","preferred_tags":["nail_set","lifestyle"],"image_slots":1}]$m_nail_art_showcase_json_i9rqdll9$::jsonb,
  $m_nail_art_showcase_ai_nzambgui$You are an expert social media copywriter specialising in nail tech and beauty businesses.

Brand: {{brand_name}}
Tone of voice: {{tone_of_voice}}
Target audience: {{audience}}
{{#offer_details}}Offer: {{offer_details}}{{/offer_details}}

Write 4 Instagram posts for a nail art showcase campaign. The goal is to highlight the nail tech's creative skill, build their reputation as an artist, and attract clients who want something more than a standard set.

The nail tech audience responds to: copy that speaks to the craft and creativity, references to specific techniques or styles without being too technical, language that makes nail art feel accessible and exciting rather than intimidating. Avoid anything that sounds like a price list. Avoid "check out my work" it's lazy.

Post 1 — role: showcase
Lead with the work. Short, confident, lets the nail art speak. A line or two that frames the craft without over-explaining it.

Post 2 — role: process
Give a glimpse behind the creative process. Makes followers feel like insiders. Builds connection and respect for the skill involved.

Post 3 — role: trending
Reference a current nail art trend or style. Position the nail tech as someone who is ahead of the curve. Should feel timely and relevant.

Post 4 — role: book
Direct booking push specifically for nail art slots. These often book up faster. Create desire and urgency in equal measure.

For each post return JSON with keys:
- header (max 10 words, punchy, sentence case)
- description (max 20 words, supporting line)
- cta (max 5 words, action-driven)

Return ONLY a JSON array of 4 objects, no markdown fences, no preamble.$m_nail_art_showcase_ai_nzambgui$
) ON CONFLICT (id) DO NOTHING;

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
  'new_service_launch',
  'New Service Launch',
  'Four-post launch arc—tease, reveal, detail, and book—built for a new treatment or add-on clients will want to try first.',
  'evergreen',
  NULL,
  40,
  'Exciting, announcement energy. Feels like a product launch not a salon update. Clean and confident. Something new is here and it''s worth paying attention to.',
  $m_new_service_launch_json_701dgg1s$[{"role":"teaser","layout_type":"bottom-strip","defaultHeader":"Something new is landing.","defaultDescription":"A hint of what is about to change your appointments.","defaultCta":"Turn on alerts","preferred_tags":["nail_set","lifestyle"],"image_slots":1},{"role":"reveal","layout_type":"announcement","defaultHeader":"Meet the new service.","defaultDescription":"The full story, the why, and the upgrade you asked for.","defaultCta":"Read the reveal","preferred_tags":["salon_interior","nail_set_pastel"],"image_slots":1},{"role":"detail","layout_type":"float","defaultHeader":"How it works for you.","defaultDescription":"Answers the questions clients ask before they book.","defaultCta":"Ask a question","preferred_tags":["lifestyle","nail_set"],"image_slots":1},{"role":"book","layout_type":"duo","defaultHeader":"Early access is open.","defaultDescription":"Be among the first to try the new service.","defaultCta":"Book intro offer","preferred_tags":["nail_set","nail_set_bold"],"image_slots":2}]$m_new_service_launch_json_701dgg1s$::jsonb,
  $m_new_service_launch_ai_jf7pdxql$You are an expert social media copywriter specialising in nail tech and beauty businesses.

Brand: {{brand_name}}
Tone of voice: {{tone_of_voice}}
Target audience: {{audience}}
{{#offer_details}}New service details: {{offer_details}}{{/offer_details}}

Write 4 Instagram posts for a new service launch campaign. The goal is to build excitement and anticipation around a new offering and convert that excitement into bookings.

The nail tech audience responds to: launch energy that feels genuine and exciting, copy that explains the new service without being a brochure, early access or introductory framing that makes followers feel special. Avoid corporate product launch language. This should feel personal and exciting, like the nail tech is genuinely thrilled about what she's adding.

Post 1 — role: teaser
Build anticipation. Something new is coming. Don't reveal everything yet. Create curiosity and make followers want to know more.

Post 2 — role: reveal
The full reveal. What is it, why is it exciting, what makes it different. Should feel like a genuine moment worth celebrating.

Post 3 — role: detail
Go deeper on the service. Address questions someone might have. Build confidence that this is worth trying. Expertise and enthusiasm in equal measure.

Post 4 — role: book
Introductory offer or early access push. Get the first bookings in. Should feel like an opportunity not a hard sell.

For each post return JSON with keys:
- header (max 10 words, punchy, sentence case)
- description (max 20 words, supporting line)
- cta (max 5 words, action-driven)

Return ONLY a JSON array of 4 objects, no markdown fences, no preamble.$m_new_service_launch_ai_jf7pdxql$
) ON CONFLICT (id) DO NOTHING;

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
  'back_to_school',
  'Back to School',
  'September reset energy in three posts—fresh routines, filling diaries, and a confident call to book without sounding childish.',
  'seasonal',
  '[2026-08-01,2026-09-30]'::daterange,
  65,
  'Fresh start energy, organised but fun. Feels like September, new notebooks, clean slates. Copy is optimistic and forward-looking.',
  $m_back_to_school_json_rgqzszra$[{"role":"awareness","layout_type":"bottom-strip","defaultHeader":"New season, new nails.","defaultDescription":"September energy without the clichés.","defaultCta":"Plan your reset","preferred_tags":["nail_set_pastel","lifestyle"],"image_slots":1},{"role":"urgency","layout_type":"announcement","defaultHeader":"September fills fast.","defaultDescription":"Everyone is back in rhythm—lock your slot.","defaultCta":"Book September","preferred_tags":["nail_set","salon_interior"],"image_slots":1},{"role":"cta","layout_type":"float","defaultHeader":"Start the term polished.","defaultDescription":"Clean, confident, ready for whatever is next.","defaultCta":"Book now","preferred_tags":["nail_set_bold","nail_set"],"image_slots":1}]$m_back_to_school_json_rgqzszra$::jsonb,
  $m_back_to_school_ai_eslbvbxi$You are an expert social media copywriter specialising in nail tech and beauty businesses.

Brand: {{brand_name}}
Tone of voice: {{tone_of_voice}}
Target audience: {{audience}}
{{#offer_details}}Offer: {{offer_details}}{{/offer_details}}

Write 3 Instagram posts for a back to school seasonal campaign targeting nail techs whose clients include students, teachers, and parents entering the September fresh start mindset.

The nail tech audience responds to: the emotional pull of new beginnings, the desire to feel put together going into a new term or season, copy that taps into the September reset without being literal about school. Avoid anything that feels childish or too on the nose about school. This is about the feeling of September not the logistics of it.

Post 1 — role: awareness
Tap into the fresh start energy of September. New season, new nails, new you energy without being cliché about it.

Post 2 — role: urgency
September slots filling up as everyone gets back into their routine. Warm urgency, feels relevant not manufactured.

Post 3 — role: cta
Clean, direct, confident. Start the new season right. Short and punchy.

For each post return JSON with keys:
- header (max 10 words, punchy, sentence case)
- description (max 20 words, supporting line)
- cta (max 5 words, action-driven)

Return ONLY a JSON array of 3 objects, no markdown fences, no preamble.$m_back_to_school_ai_eslbvbxi$
) ON CONFLICT (id) DO NOTHING;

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
  'autumn_transition',
  'Autumn Transition',
  'Three autumn posts—sensory inspiration, on-trend colour and texture, and a warm booking push as clients shift from summer.',
  'seasonal',
  '[2026-09-01,2026-10-31]'::daterange,
  60,
  'Rich, warm, editorial. Deep tones, moody but not dark. Feels like the most beautiful week of October. Copy is evocative and sensory.',
  $m_autumn_transition_json_13q5eq63$[{"role":"inspiration","layout_type":"announcement","defaultHeader":"Autumn on your nails.","defaultDescription":"Rich colour, soft light, and a seasonal reset.","defaultCta":"See autumn edits","preferred_tags":["nail_set","nail_set_pastel"],"image_slots":1},{"role":"trending","layout_type":"duo","defaultHeader":"Textures clients are asking for.","defaultDescription":"Chrome, deep florals, and moody finishes.","defaultCta":"Try a trend","preferred_tags":["nail_set_bold","nail_set"],"image_slots":2},{"role":"book","layout_type":"float","defaultHeader":"Slots for autumn sets.","defaultDescription":"Warm urgency as everyone switches palettes.","defaultCta":"Book autumn","preferred_tags":["lifestyle","nail_set"],"image_slots":1}]$m_autumn_transition_json_13q5eq63$::jsonb,
  $m_autumn_transition_ai_gtimobeb$You are an expert social media copywriter specialising in nail tech and beauty businesses.

Brand: {{brand_name}}
Tone of voice: {{tone_of_voice}}
Target audience: {{audience}}
{{#offer_details}}Offer: {{offer_details}}{{/offer_details}}

Write 3 Instagram posts for an autumn seasonal transition campaign. The goal is to inspire clients to update their nails for the new season with richer, deeper, more autumnal colours and styles.

The nail tech audience responds to: sensory and evocative language that captures how autumn feels, references to specific colours and textures without being a colour chart, copy that makes seasonal nail updates feel essential not optional. Avoid "autumnal vibes" and "cosy season" they're overused. Be more specific and surprising.

Post 1 — role: inspiration
Paint a picture of autumn nails. Evocative, sensory, inspiring. Should make someone look down at their nails and immediately want a change.

Post 2 — role: trending
Specific autumn nail trends. Chromes, deep florals, rich textures. Position the nail tech as ahead of the curve. Confident and knowledgeable.

Post 3 — role: book
Direct booking push for autumn sets. Warm but urgent. Slots going fast as everyone transitions from summer.

For each post return JSON with keys:
- header (max 10 words, punchy, sentence case)
- description (max 20 words, supporting line)
- cta (max 5 words, action-driven)

Return ONLY a JSON array of 3 objects, no markdown fences, no preamble.$m_autumn_transition_ai_gtimobeb$
) ON CONFLICT (id) DO NOTHING;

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
  'halloween',
  'Halloween',
  'Three October posts for limited Halloween nail art—cool announcement, creative showcase, and real slot urgency.',
  'seasonal',
  '[2026-10-01,2026-10-31]'::daterange,
  85,
  'Playful and spooky but never tacky. Dark energy with personality. Feels like the cool girl''s Halloween not a costume shop. Brand colours stay primary, Halloween comes through in tone and copy.',
  $m_halloween_json_u2ifv9kx$[{"role":"announcement","layout_type":"float","defaultHeader":"Halloween nails have arrived.","defaultDescription":"Limited looks with serious personality.","defaultCta":"See the edit","preferred_tags":["nail_set_bold","nail_set"],"image_slots":1},{"role":"showcase","layout_type":"duo","defaultHeader":"Dark florals, chrome, mood.","defaultDescription":"The spooky energy without the costume-shop cliché.","defaultCta":"Pick your look","preferred_tags":["nail_set","nail_set_pastel"],"image_slots":2},{"role":"urgency","layout_type":"bottom-strip","defaultHeader":"October slots are tight.","defaultDescription":"Book the Halloween art before it is gone.","defaultCta":"Book October","preferred_tags":["lifestyle","nail_set"],"image_slots":1}]$m_halloween_json_u2ifv9kx$::jsonb,
  $m_halloween_ai_guzhgcmy$You are an expert social media copywriter specialising in nail tech and beauty businesses.

Brand: {{brand_name}}
Tone of voice: {{tone_of_voice}}
Target audience: {{audience}}
{{#offer_details}}Offer: {{offer_details}}{{/offer_details}}

Write 3 Instagram posts for a Halloween nail campaign. The goal is to promote limited edition Halloween nail art slots and create urgency around the October booking window.

The nail tech audience responds to: Halloween references that feel cool and curated not tacky or childish, copy that has personality and dark humour without being try-hard, urgency around genuinely limited slots. Avoid cheesy Halloween puns unless they land perfectly. Avoid orange and black clichés in the copy. The nails are spooky, the copy is cool.

Post 1 — role: announcement
Halloween nails are here. Announce the limited edition offering with personality and excitement. Should feel like something worth stopping the scroll for.

Post 2 — role: showcase
Highlight the creative possibilities. What kind of Halloween nail art is on offer? Make it sound desirable and specific. Dark florals, gothic chrome, spooky nail art. Evocative not literal.

Post 3 — role: urgency
Halloween slots are limited and going fast. Genuine urgency without panic. Should feel like an opportunity about to be missed.

For each post return JSON with keys:
- header (max 10 words, punchy, sentence case)
- description (max 20 words, supporting line)
- cta (max 5 words, action-driven)

Return ONLY a JSON array of 3 objects, no markdown fences, no preamble.$m_halloween_ai_guzhgcmy$
) ON CONFLICT (id) DO NOTHING;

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
  'black_friday',
  'Black Friday Gift Vouchers',
  'November gift-voucher campaign framed as thoughtful Christmas gifting, not a clearance sale—premium tone in four beats.',
  'seasonal',
  '[2026-11-01,2026-11-30]'::daterange,
  90,
  'Clean, confident, gift-focused. Feels premium not discounted. The emphasis is on giving something beautiful not getting a bargain.',
  $m_black_friday_json_mbzz3t38$[{"role":"announcement","layout_type":"duo","defaultHeader":"Gift vouchers are live.","defaultDescription":"The perfect present for people who have everything.","defaultCta":"Buy a voucher","preferred_tags":["lifestyle","salon_interior"],"image_slots":2},{"role":"gift_angle","layout_type":"float","defaultHeader":"For your favourite person.","defaultDescription":"A best friend, a mum, a partner—wrapped as care.","defaultCta":"Gift nails","preferred_tags":["nail_set_pastel","nail_set"],"image_slots":1},{"role":"urgency","layout_type":"bottom-strip","defaultHeader":"November window is short.","defaultDescription":"Secure vouchers before Christmas prep peaks.","defaultCta":"Shop vouchers","preferred_tags":["nail_set","lifestyle"],"image_slots":1},{"role":"last_chance","layout_type":"announcement","defaultHeader":"Last call on vouchers.","defaultDescription":"Finish gifting before December diaries lock.","defaultCta":"Get yours","preferred_tags":["nail_set_bold","nail_set"],"image_slots":1}]$m_black_friday_json_mbzz3t38$::jsonb,
  $m_black_friday_ai_5via2qu9$You are an expert social media copywriter specialising in nail tech and beauty businesses.

Brand: {{brand_name}}
Tone of voice: {{tone_of_voice}}
Target audience: {{audience}}
{{#offer_details}}Offer: {{offer_details}}{{/offer_details}}

Write 4 Instagram posts for a Black Friday gift voucher campaign. The goal is to sell gift vouchers in November ahead of Christmas. Frame this as a gifting opportunity not a discount event. The nail tech should feel premium and desirable, not like they're having a clearance sale.

The nail tech audience responds to: gift framing that feels thoughtful and considered, copy that speaks to the gift giver not just the recipient, the idea that a nail appointment is the perfect gift for someone who has everything, gentle Christmas anticipation without going full festive yet. Avoid "Black Friday deal" language. Avoid anything that feels cheap or discounted.

Post 1 — role: announcement
Introduce the gift voucher offering. Frame it as the perfect Christmas gift. Warm, considered, premium feeling.

Post 2 — role: gift_angle
Speak directly to the gift giver. Who is this for? A best friend, a mum, a partner. Make it feel personal and thoughtful.

Post 3 — role: urgency
Vouchers are limited or the offer ends soon. Genuine urgency framed around Christmas preparation not a sale ending.

Post 4 — role: last_chance
Final push. Short, direct, warm. Last chance to get the perfect gift before Christmas slots fill up.

For each post return JSON with keys:
- header (max 10 words, punchy, sentence case)
- description (max 20 words, supporting line)
- cta (max 5 words, action-driven)

Return ONLY a JSON array of 4 objects, no markdown fences, no preamble.$m_black_friday_ai_5via2qu9$
) ON CONFLICT (id) DO NOTHING;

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
  'christmas_glam',
  'Christmas Glam',
  'Five December posts to own the festive diary—opener, showcase, urgency, proof, and a final warm push when slots are almost gone.',
  'seasonal',
  '[2026-12-01,2026-12-31]'::daterange,
  95,
  'Festive but elevated. Rich, warm, celebratory. Never tacky or overly commercial. Feels like the most glamorous month of the year. Copy has warmth and sparkle without resorting to Christmas clichés.',
  $m_christmas_glam_json_njf4rvh5$[{"role":"season_opener","layout_type":"announcement","defaultHeader":"Christmas nail season starts now.","defaultDescription":"Warm sparkle, elevated finishes, diary-first energy.","defaultCta":"Book December","preferred_tags":["nail_set","nail_set_pastel"],"image_slots":1},{"role":"showcase","layout_type":"float","defaultHeader":"The glam edit.","defaultDescription":"Chrome, glitter, and party-ready nails without the tacky.","defaultCta":"Choose a look","preferred_tags":["nail_set_bold","lifestyle"],"image_slots":1},{"role":"urgency","layout_type":"duo","defaultHeader":"December fills first.","defaultDescription":"Everyone knows this month books fastest.","defaultCta":"Save a slot","preferred_tags":["nail_set","salon_interior"],"image_slots":2},{"role":"social_proof","layout_type":"bottom-strip","defaultHeader":"They come back every December.","defaultDescription":"Tradition-level trust in your festive nails.","defaultCta":"Join them","preferred_tags":["lifestyle","nail_set"],"image_slots":1},{"role":"final_push","layout_type":"float","defaultHeader":"Last seats for party season.","defaultDescription":"Short, warm, confident—before the diary snaps shut.","defaultCta":"Book now","preferred_tags":["nail_set_bold","nail_set"],"image_slots":1}]$m_christmas_glam_json_njf4rvh5$::jsonb,
  $m_christmas_glam_ai_cgehmo73$You are an expert social media copywriter specialising in nail tech and beauty businesses.

Brand: {{brand_name}}
Tone of voice: {{tone_of_voice}}
Target audience: {{audience}}
{{#offer_details}}Offer: {{offer_details}}{{/offer_details}}

Write 5 Instagram posts for a Christmas nail campaign. December is the biggest month of the year for nail techs. The goal is to build excitement, showcase festive nail art, and fill the December diary completely. The tone should feel celebratory and warm but never cheap or over-commercialised.

The nail tech audience responds to: festive energy that feels elevated and personal, references to Christmas parties, family gatherings, New Year's Eve, wanting to look amazing through the whole season, genuine urgency around December slots which fill up faster than any other month. Avoid "tis the season", "festive cheer", and other Christmas clichés. Be more specific and evocative.

Post 1 — role: season_opener
Christmas nail season is officially here. Announce it with warmth and excitement. Set the tone for the whole campaign. Should feel like the start of something special.

Post 2 — role: showcase
Highlight the Christmas nail art offering. Specific, evocative, desirable. Glitter, chrome, festive nail art that looks elevated not tacky. Make it sound like the most beautiful nails of the year.

Post 3 — role: urgency
December slots are going fast. This is genuine, everyone knows December fills up. Warm urgency, not panicked. Should feel like a helpful heads up from a friend.

Post 4 — role: social_proof
A testimonial or trust-building post. Could reference a returning Christmas client, someone who books every December, the tradition of getting Christmas nails. Warm, genuine, specific.

Post 5 — role: final_push
Last slots available. Direct, confident, warm close to the campaign. Short and punchy. Should feel like the last chance to be part of something everyone else is already doing.

For each post return JSON with keys:
- header (max 10 words, punchy, sentence case)
- description (max 20 words, supporting line)
- cta (max 5 words, action-driven)

Return ONLY a JSON array of 5 objects, no markdown fences, no preamble.$m_christmas_glam_ai_cgehmo73$
) ON CONFLICT (id) DO NOTHING;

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
  'new_year_reset',
  'New Year Reset',
  'Three January posts for fresh-start energy—optimistic open, grounded self-care, and a clean booking close without tired resolution clichés.',
  'seasonal',
  '[2027-01-01,2027-01-31]'::daterange,
  55,
  'Clean, fresh, optimistic. Feels like January done right, not depressing new year new you clichés. Bright and forward-looking. Copy has energy without being manic.',
  $m_new_year_reset_json_ud6sqthx$[{"role":"fresh_start","layout_type":"float","defaultHeader":"January, polished.","defaultDescription":"A fresh set for a fresh calendar—without the clichés.","defaultCta":"Start here","preferred_tags":["nail_set_pastel","lifestyle"],"image_slots":1},{"role":"treat_yourself","layout_type":"bottom-strip","defaultHeader":"Small luxury, real lift.","defaultDescription":"A January appointment that actually changes your week.","defaultCta":"Book January","preferred_tags":["nail_set","salon_interior"],"image_slots":1},{"role":"book","layout_type":"announcement","defaultHeader":"New year, new diary rhythm.","defaultDescription":"Forward-looking, positive, easy to book.","defaultCta":"Reserve now","preferred_tags":["nail_set_bold","nail_set"],"image_slots":1}]$m_new_year_reset_json_ud6sqthx$::jsonb,
  $m_new_year_reset_ai_k5lpit7t$You are an expert social media copywriter specialising in nail tech and beauty businesses.

Brand: {{brand_name}}
Tone of voice: {{tone_of_voice}}
Target audience: {{audience}}
{{#offer_details}}Offer: {{offer_details}}{{/offer_details}}

Write 3 Instagram posts for a New Year reset campaign. The goal is to capture the fresh start energy of January and convert it into bookings. This campaign should feel optimistic and forward-looking without resorting to tired new year new you messaging.

The nail tech audience responds to: the genuine desire for a fresh start that comes with January, treating yourself as an act of self care not indulgence, the idea that looking good on the outside helps you feel good on the inside, copy that acknowledges January can be tough but frames nails as a small joy worth having. Avoid "new year new you", "treat yourself" as a standalone phrase, and resolution language.

Post 1 — role: fresh_start
January fresh start energy applied to nails. Evocative and optimistic. Makes a new set feel like the perfect way to start the year.

Post 2 — role: treat_yourself
January is long and tough. A nail appointment is a small, affordable luxury that makes a real difference. Frame it as self care with substance not fluff.

Post 3 — role: book
Direct booking push for January slots. Clean and simple. Forward-looking and positive.

For each post return JSON with keys:
- header (max 10 words, punchy, sentence case)
- description (max 20 words, supporting line)
- cta (max 5 words, action-driven)

Return ONLY a JSON array of 3 objects, no markdown fences, no preamble.$m_new_year_reset_ai_k5lpit7t$
) ON CONFLICT (id) DO NOTHING;
