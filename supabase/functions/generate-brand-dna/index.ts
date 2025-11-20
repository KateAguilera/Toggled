import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { brandId, brandName, logoUrl, colours, toneOfVoice, brandStory, brandImages } = await req.json();
    console.log('Generating Brand DNA for:', brandName);

    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    // Build structured brand data for AI
    const brandData = {
      name: brandName,
      logo: logoUrl || 'Not provided',
      colors: colours || 'Not specified',
      tone: toneOfVoice || 'Not specified',
      story: brandStory || 'Not provided',
      imageCount: brandImages?.length || 0
    };

    const prompt = `You are a world-class brand strategist. Based on the following brand information, create a comprehensive Brand DNA document (2-3 detailed paragraphs) that will serve as the foundation for all future content creation.

Brand Information:
- Brand Name: ${brandData.name}
- Brand Colors: ${brandData.colors}
- Tone of Voice: ${brandData.tone}
- Brand Story: ${brandData.story}
- Visual Assets: ${brandData.imageCount} brand images, ${brandData.logo !== 'Not provided' ? 'logo provided' : 'no logo'}

Your Brand DNA should include:

1. BRAND ESSENCE (First Paragraph):
   - Core brand purpose and mission
   - Unique value proposition
   - Brand personality traits and characteristics
   - Emotional connection points with the audience

2. TARGET AUDIENCE & VOICE (Second Paragraph):
   - Detailed target audience profile
   - Communication style and tone guidelines
   - Language preferences and vocabulary
   - Content themes and messaging pillars

3. CONTENT STRATEGY & VISUAL IDENTITY (Third Paragraph):
   - Content creation approach and style
   - Visual identity guidelines based on provided colors
   - How to maintain brand consistency
   - Key differentiators in the market

Make it specific, actionable, and rich with detail. This Brand DNA will be used to generate all future content, so ensure it captures the essence of ${brandData.name} comprehensively.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-5-mini-2025-08-07',
        messages: [
          { 
            role: 'system', 
            content: 'You are an expert brand strategist who creates comprehensive, detailed brand DNA documents that serve as the foundation for all brand communications.' 
          },
          { role: 'user', content: prompt }
        ],
        max_completion_tokens: 1200,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, errorText);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const brandDNA = data.choices[0].message.content;

    // Update the brand with the generated DNA
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { error: updateError } = await supabase
      .from('brands')
      .update({ brand_kit_json: brandDNA })
      .eq('id', brandId);

    if (updateError) {
      console.error('Error updating brand:', updateError);
      throw updateError;
    }

    console.log('Successfully generated Brand DNA');

    return new Response(
      JSON.stringify({ brandDNA }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in generate-brand-dna:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});