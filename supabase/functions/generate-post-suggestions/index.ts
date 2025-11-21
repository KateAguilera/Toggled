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
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Not authenticated');
    }

    const { workspace_id } = await req.json();
    
    if (!workspace_id) {
      throw new Error('workspace_id is required');
    }

    console.log('Generating post suggestions for workspace:', workspace_id);

    // Get brand DNA
    const { data: brandVoice } = await supabase
      .from('brand_voice')
      .select('*')
      .eq('workspace_id', workspace_id)
      .single();

    const { data: brandAssets } = await supabase
      .from('brand_assets')
      .select('*')
      .eq('workspace_id', workspace_id)
      .single();

    // Get recent post performance (if any)
    const { data: recentPosts } = await supabase
      .from('generated_content')
      .select('caption, headline')
      .eq('workspace_id', workspace_id)
      .order('created_at', { ascending: false })
      .limit(5);

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Build prompt based on brand DNA
    const prompt = `You are a LinkedIn content strategist. Generate 3 engaging LinkedIn post ideas.

Brand Information:
${brandVoice ? `
- Tone: ${brandVoice.tone || 'Professional'}
- Bio: ${brandVoice.bio || 'N/A'}
- Keywords: ${brandVoice.keywords?.join(', ') || 'N/A'}
- Target Audience: ${brandVoice.audience || 'N/A'}
` : 'No brand information available - suggest general professional content.'}

${recentPosts && recentPosts.length > 0 ? `
Recent Posts (for context):
${recentPosts.map(p => `- ${p.headline}: ${p.caption?.substring(0, 100)}`).join('\n')}
` : ''}

Generate 3 diverse post ideas that:
1. Match the brand's tone and target audience
2. Are timely and engaging
3. Include clear hook/value proposition
4. Are different from recent posts

Return ONLY valid JSON in this exact format:
{
  "suggestions": [
    {
      "title": "Post idea title",
      "description": "2-3 sentence description of the post",
      "hook": "Attention-grabbing first line",
      "category": "Industry Insight" | "How-To Guide" | "Personal Story" | "Thought Leadership" | "Behind the Scenes"
    }
  ]
}`;

    console.log('Calling Lovable AI for suggestions...');

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You are a LinkedIn content strategist who generates engaging post ideas based on brand voice.' },
          { role: 'user', content: prompt }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
      throw new Error(`AI API request failed: ${response.status}`);
    }

    const aiData = await response.json();
    const aiResponse = aiData.choices[0]?.message?.content;

    if (!aiResponse) {
      throw new Error('No response from AI');
    }

    console.log('AI response received, parsing...');

    // Clean and parse JSON response
    let cleanedResponse = aiResponse.trim();
    if (cleanedResponse.startsWith('```json')) {
      cleanedResponse = cleanedResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    } else if (cleanedResponse.startsWith('```')) {
      cleanedResponse = cleanedResponse.replace(/```\n?/g, '');
    }
    cleanedResponse = cleanedResponse.trim();

    const suggestions = JSON.parse(cleanedResponse);

    console.log('Post suggestions generated successfully:', suggestions.suggestions.length);

    return new Response(
      JSON.stringify(suggestions),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error generating post suggestions:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
