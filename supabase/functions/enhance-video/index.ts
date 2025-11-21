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
    const { videoContentId, brandId, requestText, userId } = await req.json();
    console.log('Enhancing video:', videoContentId);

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

    // Fetch video content
    const { data: videoContent, error: videoError } = await supabase
      .from('video_content')
      .select('*')
      .eq('id', videoContentId)
      .single();

    if (videoError || !videoContent) {
      throw new Error('Video content not found');
    }

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Parse brand kit
    let brandKit = null;
    let brandColors = brand.colours || 'vibrant colors';
    try {
      if (brand.brand_kit_json) {
        brandKit = JSON.parse(brand.brand_kit_json);
        if (brandKit?.colors) {
          brandColors = Array.isArray(brandKit.colors) 
            ? brandKit.colors.join(', ') 
            : brandKit.colors;
        }
      }
    } catch (e) {
      console.log('Could not parse brand_kit_json:', e);
    }

    // Generate AI enhancements
    const prompt = `You are a professional social media video content creator. Generate engaging video content enhancements based on the following:

Brand: ${brand.brand_name}
${brandKit ? `Brand DNA: ${JSON.stringify(brandKit)}` : ''}
Brand Colors: ${brandColors}
Tone of Voice: ${brand.tone_of_voice || 'Professional and engaging'}

Video Context: ${requestText}

Create enhancements that include:
1. A compelling hook (opening line to grab attention, 5-10 words)
2. An engaging caption (2-3 sentences that describe the video content)
3. 8-12 relevant hashtags
4. A detailed cover image prompt that incorporates the brand colors: ${brandColors}. The image should be 1080x1080 pixels and visually represent the video content.

Return ONLY a JSON object with this exact structure:
{
  "hook": "Your attention-grabbing hook here",
  "caption": "Your engaging caption here",
  "hashtags": "#hashtag1 #hashtag2 #hashtag3",
  "coverImagePrompt": "A 1080x1080 square cover image with [detailed description incorporating brand colors: ${brandColors}]"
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
            content: 'You are an expert social media video content creator. Always respond with valid JSON only, without any markdown formatting or code blocks.' 
          },
          { role: 'user', content: prompt }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const messageContent = data.choices[0].message.content;

    // Strip markdown code fences if present
    let cleanedContent = messageContent.trim();
    if (cleanedContent.startsWith('```json')) {
      cleanedContent = cleanedContent.replace(/^```json\n?/, '').replace(/\n?```$/, '');
    } else if (cleanedContent.startsWith('```')) {
      cleanedContent = cleanedContent.replace(/^```\n?/, '').replace(/\n?```$/, '');
    }

    const contentJson = JSON.parse(cleanedContent);
    console.log('Parsed AI enhancements:', JSON.stringify(contentJson));

    // Generate cover image
    let coverImageUrl = null;
    try {
      console.log('Generating cover image with prompt:', contentJson.coverImagePrompt);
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
              content: contentJson.coverImagePrompt
            }
          ],
          modalities: ['image', 'text']
        }),
      });

      if (imageResponse.ok) {
        const imageData = await imageResponse.json();
        if (imageData.choices?.[0]?.message?.images?.[0]?.image_url?.url) {
          coverImageUrl = imageData.choices[0].message.images[0].image_url.url;
          console.log('Cover image generated successfully');
        }
      }
    } catch (imageError) {
      console.error('Error generating cover image:', imageError);
    }

    // Update video content with AI enhancements
    const { error: updateError } = await supabase
      .from('video_content')
      .update({
        ai_hook: contentJson.hook,
        ai_caption: contentJson.caption,
        ai_hashtags: contentJson.hashtags,
        cover_image_url: coverImageUrl
      })
      .eq('id', videoContentId);

    if (updateError) {
      console.error('Error updating video content:', updateError);
      throw updateError;
    }

    // Save cover image to media assets if generated
    if (coverImageUrl) {
      await supabase
        .from('media_assets')
        .insert({
          user_id: userId,
          file_url: coverImageUrl,
          type: 'image'
        });
    }

    // Save video to media assets
    await supabase
      .from('media_assets')
      .insert({
        user_id: userId,
        file_url: videoContent.file_url,
        type: 'video'
      });

    console.log('Successfully enhanced video');

    return new Response(
      JSON.stringify({ 
        success: true,
        videoContentId,
        ...contentJson
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in enhance-video:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});