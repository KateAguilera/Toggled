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

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Parse brand kit JSON to extract brand info
    let brandKit = null;
    let brandColors = brand.colours || 'vibrant colors';
    try {
      if (brand.brand_kit_json) {
        brandKit = JSON.parse(brand.brand_kit_json);
        // Extract colors from brand kit if available
        if (brandKit?.colors) {
          brandColors = Array.isArray(brandKit.colors) 
            ? brandKit.colors.join(', ') 
            : brandKit.colors;
        }
      }
    } catch (e) {
      console.log('Could not parse brand_kit_json:', e);
    }

    const prompt = `You are a professional social media content creator. Generate engaging ${contentType} content based on the following:

Brand: ${brand.brand_name}
${brandKit ? `Brand DNA: ${JSON.stringify(brandKit)}` : ''}
Brand Colors: ${brandColors}
Tone of Voice: ${brand.tone_of_voice || 'Professional and engaging'}

Content Request: ${requestText}

Create content that includes:
1. A compelling headline (5-8 words)
2. A supporting subheadline (10-15 words)
3. An engaging caption (2-3 sentences)
4. 5-10 relevant hashtags
5. A clear call-to-action (CTA)
6. A detailed image prompt for generating visuals. CRITICAL: The image MUST be exactly 1080x1080 pixels (square format) and prominently feature the brand colors: ${brandColors}. Include specific color codes in the prompt.
7. A recommended template style (modern, minimalist, vibrant, professional, playful, bold, elegant, energetic, corporate, or creative)

Return ONLY a JSON object with this exact structure:
{
  "headline": "Your catchy headline here",
  "subheadline": "Your supporting subheadline here",
  "caption": "Your engaging caption here",
  "hashtags": "#hashtag1 #hashtag2 #hashtag3",
  "cta": "Your call to action",
  "imagePrompt": "A 1080x1080 square image with [detailed description incorporating brand colors: ${brandColors}]",
  "recommendedTemplate": "modern"
}`;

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
            content: 'You are an expert social media content creator. Always respond with valid JSON only, without any markdown formatting or code blocks.' 
          },
          { role: 'user', content: prompt }
        ],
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

    // Strip markdown code fences if present (Gemini sometimes wraps JSON in ```json...```)
    let cleanedContent = messageContent.trim();
    if (cleanedContent.startsWith('```json')) {
      cleanedContent = cleanedContent.replace(/^```json\n?/, '').replace(/\n?```$/, '');
    } else if (cleanedContent.startsWith('```')) {
      cleanedContent = cleanedContent.replace(/^```\n?/, '').replace(/\n?```$/, '');
    }
    
    const contentJson = JSON.parse(cleanedContent);
    console.log('Parsed content JSON:', JSON.stringify(contentJson));

    // Find matching template based on recommendedTemplate
    const { data: templates } = await supabase
      .from('static_templates')
      .select('*');
    
    let selectedTemplate = null;
    if (templates && templates.length > 0) {
      const recommendedStyle = contentJson.recommendedTemplate?.toLowerCase() || 'modern';
      selectedTemplate = templates.find(t => 
        t.template_name.toLowerCase().includes(recommendedStyle)
      ) || templates[0];
      console.log('Selected template:', selectedTemplate?.template_name);
    }

    // Generate image using Lovable AI image generation
    let generatedImageUrl = null;
    if (contentType !== 'video') {
      try {
        console.log('Generating image with prompt:', contentJson.imagePrompt);
        const imageResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${lovableApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash-image-preview',
            messages: [
              {
                role: 'user',
                content: contentJson.imagePrompt
              }
            ],
            modalities: ['image', 'text']
          }),
        });

        if (imageResponse.ok) {
          const imageData = await imageResponse.json();
          if (imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url) {
            generatedImageUrl = imageData.choices[0].message.images[0].image_url.url;
            console.log('Image generated successfully');
          }
        } else {
          console.error('Image generation failed:', await imageResponse.text());
        }
      } catch (imageError) {
        console.error('Error generating image:', imageError);
        // Continue without image
      }
    }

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
        image_prompt: contentJson.imagePrompt,
        template_id: selectedTemplate?.id,
        recommended_template_id: selectedTemplate?.id,
        generated_image_url: generatedImageUrl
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