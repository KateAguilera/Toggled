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
    const { brandName, websiteUrl, brandColours, brandTone, brandStory } = await req.json();
    console.log('Generating brand DNA for:', brandName);

    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    const prompt = `You are a brand strategist. Based on the following information, create a comprehensive Brand DNA that captures the essence, voice, and content style of this brand.

Brand Name: ${brandName}
Website: ${websiteUrl || 'Not provided'}
Brand Colours: ${brandColours || 'Not specified'}
Brand Tone: ${brandTone || 'Not specified'}
Brand Story: ${brandStory || 'Not provided'}

Create a 2-3 paragraph Brand DNA that covers:
1. Voice and tone characteristics
2. Brand purpose and values
3. Target audience and their needs
4. Content style and approach

Make it specific, actionable, and unique to this brand.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-mini-2025-08-07',
        messages: [
          { role: 'system', content: 'You are an expert brand strategist who creates compelling brand DNA descriptions.' },
          { role: 'user', content: prompt }
        ],
        max_completion_tokens: 500,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, errorText);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const brandDNA = data.choices[0].message.content;

    console.log('Successfully generated brand DNA');

    return new Response(
      JSON.stringify({ brandDNA }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in generate-brand-dna:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
