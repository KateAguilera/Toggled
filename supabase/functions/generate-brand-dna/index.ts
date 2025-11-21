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
    const { workspace_id, website_url, brand_description } = await req.json();
    
    console.log('Generating Brand DNA for workspace:', workspace_id);

    if (!workspace_id) {
      throw new Error('workspace_id is required');
    }

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Create prompt based on what user provided
    let prompt = '';
    if (website_url) {
      prompt = `Analyze the brand at ${website_url} and extract the following information in JSON format:
{
  "colours": ["color1", "color2", "color3"],
  "fonts": ["font1", "font2"],
  "tone": "description of tone and voice",
  "bio": "short brand description",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"]
}

Extract:
- colours: Main brand colors (hex codes or color names)
- fonts: Font families used
- tone: Brand's tone of voice and communication style
- bio: A concise brand description (2-3 sentences)
- keywords: 5 key words that define the brand

Return only valid JSON, no additional text.`;
    } else if (brand_description) {
      prompt = `Based on this brand description: "${brand_description}", generate brand DNA information in JSON format:
{
  "colours": ["color1", "color2", "color3"],
  "fonts": ["font1", "font2"],
  "tone": "description of tone and voice",
  "bio": "enhanced brand description",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"]
}

Create:
- colours: Suggest 3-5 brand colors that would fit this brand
- fonts: Suggest 2-3 font families that match the brand's personality
- tone: Define the brand's tone of voice and communication style
- bio: Expand the description into a compelling 2-3 sentence brand bio
- keywords: Extract or create 5 key words that define the brand

Return only valid JSON, no additional text.`;
    } else {
      throw new Error('Either website_url or brand_description is required');
    }

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { 
            role: 'system', 
            content: 'You are a brand strategist who extracts and generates brand DNA information. Always return valid JSON only.' 
          },
          { role: 'user', content: prompt }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Lovable AI API error:', response.status, errorText);
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;
    
    console.log('AI Response:', aiResponse);

    // Parse the JSON response
    let brandData;
    try {
      // Remove markdown code blocks if present
      const jsonStr = aiResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      brandData = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('Failed to parse AI response:', aiResponse);
      throw new Error('Failed to parse AI response as JSON');
    }

    // Update database with the generated brand DNA
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Upsert brand assets
    const { error: assetsError } = await supabase
      .from('brand_assets')
      .upsert({
        workspace_id: workspace_id,
        colours: brandData.colours || [],
        fonts: brandData.fonts || []
      }, { onConflict: 'workspace_id' });

    if (assetsError) {
      console.error('Error updating brand_assets:', assetsError);
      throw assetsError;
    }

    // Upsert brand voice
    const { error: voiceError } = await supabase
      .from('brand_voice')
      .upsert({
        workspace_id: workspace_id,
        tone: brandData.tone || null,
        bio: brandData.bio || null,
        keywords: brandData.keywords || []
      }, { onConflict: 'workspace_id' });

    if (voiceError) {
      console.error('Error updating brand_voice:', voiceError);
      throw voiceError;
    }

    console.log('Successfully generated and saved Brand DNA');

    return new Response(
      JSON.stringify(brandData),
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
