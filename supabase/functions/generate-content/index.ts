import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let contentRequestId: string | undefined;
  
  try {
    const requestBody = await req.json();
    contentRequestId = requestBody.contentRequestId;
    const { brandId, requestText, contentType, userId } = requestBody;
    console.log('Generating content for request:', contentRequestId);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Fetch brand with kit
    const { data: brand, error: brandError } = await supabase
      .from('brands')
      .select('*')
      .eq('id', brandId)
      .single();

    if (brandError || !brand) {
      throw new Error('Brand not found');
    }

    // Update request status to processing
    await supabase
      .from('content_requests')
      .update({ status: 'processing' })
      .eq('id', contentRequestId);

    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    const prompt = `You are a professional social media content creator. Generate engaging ${contentType} content based on the following:

Brand: ${brand.brand_name}
Brand DNA: ${brand.brand_kit_json || 'Not available'}
Brand Colors: ${brand.colours || 'Not specified'}
Tone of Voice: ${brand.tone_of_voice || 'Not specified'}

Content Request: ${requestText}

Create content that includes:
1. A compelling headline (5-8 words)
2. A supporting subheadline (10-15 words)
3. An engaging caption (2-3 sentences)
4. 5-10 relevant hashtags
5. A clear call-to-action (CTA)
6. A detailed image prompt for generating visuals
7. A recommended template style (modern, minimalist, vibrant, professional, or playful)

Return ONLY a JSON object with this exact structure:
{
  "headline": "Your catchy headline here",
  "subheadline": "Your supporting subheadline here",
  "caption": "Your engaging caption here",
  "hashtags": "#hashtag1 #hashtag2 #hashtag3",
  "cta": "Your call to action",
  "imagePrompt": "Detailed description for image generation",
  "recommendedTemplate": "modern"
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
          { 
            role: 'system', 
            content: 'You are an expert social media content creator. Always respond with valid JSON only.' 
          },
          { role: 'user', content: prompt }
        ],
        max_completion_tokens: 1000,
        response_format: { type: "json_object" }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, errorText);
      throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('OpenAI response received:', JSON.stringify(data));
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message || !data.choices[0].message.content) {
      console.error('Invalid OpenAI response structure:', data);
      throw new Error('Invalid response from OpenAI API');
    }

    const messageContent = data.choices[0].message.content;
    console.log('Message content:', messageContent);
    
    if (!messageContent || messageContent.trim() === '') {
      throw new Error('Empty content from OpenAI API');
    }

    const contentJson = JSON.parse(messageContent);

    // Save generated content
    const { data: savedContent, error: saveError } = await supabase
      .from('generated_content')
      .insert({
        user_id: userId,
        brand_id: brandId,
        content_request_id: contentRequestId,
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

    // Update request status to completed
    await supabase
      .from('content_requests')
      .update({ status: 'completed' })
      .eq('id', contentRequestId);

    console.log('Successfully generated and saved content');

    return new Response(
      JSON.stringify({ 
        ...contentJson, 
        contentId: savedContent.id,
        recommendedTemplate: contentJson.recommendedTemplate 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in generate-content:', error);
    
    // Update request status to failed if we have the ID
    if (contentRequestId) {
      try {
        const supabase = createClient(
          Deno.env.get('SUPABASE_URL') ?? '',
          Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );
        await supabase
          .from('content_requests')
          .update({ status: 'failed' })
          .eq('id', contentRequestId);
      } catch (e) {
        console.error('Failed to update request status:', e);
      }
    }

    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});