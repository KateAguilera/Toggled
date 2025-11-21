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
    
    console.log('=== Brand DNA Generation Started ===');
    console.log('Workspace ID:', workspace_id);
    console.log('Website URL:', website_url);
    console.log('Brand Description:', brand_description);

    if (!workspace_id) {
      console.error('Missing workspace_id');
      throw new Error('workspace_id is required');
    }

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!lovableApiKey) {
      console.error('LOVABLE_API_KEY not configured');
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    console.log('API Key found, preparing prompt...');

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
      console.error('Missing both website_url and brand_description');
      throw new Error('Either website_url or brand_description is required');
    }

    console.log('Calling Lovable AI API...');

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
            content: 'You are a brand strategist who extracts and generates brand DNA information. Always return valid JSON only, with no markdown formatting or additional text.' 
          },
          { role: 'user', content: prompt }
        ],
      }),
    });

    console.log('AI API response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Lovable AI API error:', response.status, errorText);
      throw new Error(`AI API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;
    
    console.log('AI Response received, length:', aiResponse?.length);
    console.log('AI Response preview:', aiResponse?.substring(0, 200));

    // Parse the JSON response
    let brandData;
    try {
      // Remove markdown code blocks if present
      let jsonStr = aiResponse.trim();
      
      // Remove ```json and ``` markers
      jsonStr = jsonStr.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/\s*```$/, '');
      
      console.log('Cleaned JSON string preview:', jsonStr.substring(0, 200));
      
      brandData = JSON.parse(jsonStr);
      console.log('Successfully parsed brand data:', JSON.stringify(brandData));
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      console.error('Original AI response:', aiResponse);
      const errorMsg = parseError instanceof Error ? parseError.message : String(parseError);
      throw new Error(`Failed to parse AI response as JSON: ${errorMsg}`);
    }

    console.log('Updating database...');

    // Update database with the generated brand DNA
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Upsert brand assets
    console.log('Upserting brand_assets...');
    const { error: assetsError } = await supabase
      .from('brand_assets')
      .upsert({
        workspace_id: workspace_id,
        colours: brandData.colours || [],
        fonts: brandData.fonts || []
      }, { onConflict: 'workspace_id' });

    if (assetsError) {
      console.error('Error updating brand_assets:', assetsError);
      throw new Error(`Database error (brand_assets): ${assetsError.message}`);
    }

    // Upsert brand voice
    console.log('Upserting brand_voice...');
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
      throw new Error(`Database error (brand_voice): ${voiceError.message}`);
    }

    console.log('=== Brand DNA Generation Completed Successfully ===');

    return new Response(
      JSON.stringify(brandData),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('=== Error in generate-brand-dna ===');
    if (error instanceof Error) {
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    } else {
      console.error('Unknown error type:', error);
    }
    
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error instanceof Error ? error.stack : undefined
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
