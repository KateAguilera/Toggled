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
    const { brandId, brandName, logoUrl, brandColours, toneOfVoice, brandStory } = await req.json();
    console.log('Generating brand kit for:', brandName);

    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    const prompt = `You are a brand strategist. Based on the following information, create a comprehensive Brand Kit JSON that captures the essence, voice, and content style of this brand.

Brand Name: ${brandName}
Logo URL: ${logoUrl || 'Not provided'}
Brand Colours: ${brandColours || 'Not specified'}
Tone of Voice: ${toneOfVoice || 'Not specified'}
Brand Story: ${brandStory || 'Not provided'}

Create a detailed brand kit covering:
1. Voice and tone characteristics
2. Brand purpose and values
3. Target audience and their needs
4. Content style and approach
5. Visual identity guidelines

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
          { role: 'system', content: 'You are an expert brand strategist who creates compelling brand kit descriptions.' },
          { role: 'user', content: prompt }
        ],
        max_completion_tokens: 800,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, errorText);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const brandKitJson = data.choices[0].message.content;

    // Update the brand with the generated kit
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { error: updateError } = await supabase
      .from('brands')
      .update({ brand_kit_json: brandKitJson })
      .eq('id', brandId);

    if (updateError) {
      console.error('Error updating brand:', updateError);
      throw updateError;
    }

    console.log('Successfully generated brand kit');

    return new Response(
      JSON.stringify({ brandKitJson }),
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