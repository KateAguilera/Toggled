import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { brandDNA, brandTone, ideaText, extraInstructions } = await req.json();
    console.log('Generating content for idea:', ideaText);

    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    const prompt = `You are a social media content creator. Generate engaging content based on the following:

Brand DNA: ${brandDNA}
Brand Tone: ${brandTone}
Content Idea: ${ideaText}
${extraInstructions ? `Additional Instructions: ${extraInstructions}` : ''}

Create content that includes:
1. A compelling caption (2-3 sentences)
2. 5-10 relevant hashtags
3. A clear call-to-action (CTA)
4. An image prompt suggestion for generating visuals

Return ONLY a JSON object with this exact structure:
{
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
        max_completion_tokens: 800,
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

    console.log('Successfully generated content');

    return new Response(
      JSON.stringify(contentJson),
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
