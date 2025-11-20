import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { brandId, ideaId, extraInstructions, userId } = await req.json();
    console.log('Generating content for brand:', brandId, 'idea:', ideaId);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Fetch brand and idea
    const { data: brand } = await supabase
      .from('brands')
      .select('*')
      .eq('id', brandId)
      .single();

    const { data: idea } = await supabase
      .from('post_ideas')
      .select('*')
      .eq('id', ideaId)
      .single();

    if (!brand || !idea) {
      throw new Error('Brand or idea not found');
    }

    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    const prompt = `You are a social media content creator. Generate engaging content based on the following:

Brand: ${brand.brand_name}
Brand Story: ${brand.brand_story || 'Not provided'}
Tone of Voice: ${brand.tone_of_voice || 'Not specified'}
Brand Colors: ${brand.colours || 'Not specified'}
Brand Kit: ${brand.brand_kit_json || 'Not available'}

Content Idea: ${idea.idea_text}
${extraInstructions ? `Additional Instructions: ${extraInstructions}` : ''}

Create content that includes:
1. A compelling headline (5-8 words)
2. A supporting subheadline (10-15 words)
3. A compelling caption (2-3 sentences)
4. 5-10 relevant hashtags
5. A clear call-to-action (CTA)
6. An image prompt suggestion for generating visuals

Return ONLY a JSON object with this exact structure:
{
  "headline": "Your catchy headline here",
  "subheadline": "Your supporting subheadline here",
  "caption": "Your engaging caption here",
  "hashtags": "#hashtag1 #hashtag2 #hashtag3",
  "cta": "Your call to action",
  "imagePrompt": "Detailed description for image generation"
}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-mini-2025-08-07',
        messages: [
          { role: 'system', content: 'You are an expert social media content creator. Always respond with valid JSON only.' },
          { role: 'user', content: prompt }
        ],
        max_completion_tokens: 1000,
        response_format: { type: "json_object" }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, errorText);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const contentJson = JSON.parse(data.choices[0].message.content);

    // Save generated content
    const { data: savedContent, error: saveError } = await supabase
      .from('generated_content')
      .insert({
        user_id: userId,
        brand_id: brandId,
        idea_id: ideaId,
        headline: contentJson.headline || '',
        subheadline: contentJson.subheadline || '',
        caption: contentJson.caption,
        hashtags: contentJson.hashtags,
        cta: contentJson.cta,
        image_prompt: contentJson.imagePrompt
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving content:', saveError);
      throw saveError;
    }

    console.log('Successfully generated and saved content');

    return new Response(
      JSON.stringify({ ...contentJson, id: savedContent.id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in generate-content:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});