import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  const corsHeaders = getCorsHeaders();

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

    // Get LinkedIn integration
    const { data: integration } = await supabase
      .from('user_integrations')
      .select('*')
      .eq('user_id', user.id)
      .eq('platform', 'linkedin')
      .single();

    if (!integration) {
      return new Response(
        JSON.stringify({ 
          connected: false,
          message: 'LinkedIn not connected' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if token is expired
    const expiresAt = new Date(integration.expires_at);
    const now = new Date();
    if (expiresAt < now) {
      return new Response(
        JSON.stringify({ 
          connected: false,
          expired: true,
          message: 'LinkedIn token expired. Please reconnect.' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Fetching LinkedIn analytics...');

    // Fetch user profile info for follower count
    const profileResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: {
        'Authorization': `Bearer ${integration.access_token}`,
      },
    });

    if (!profileResponse.ok) {
      const errorText = await profileResponse.text();
      console.error('Profile fetch failed:', errorText);
      throw new Error('Failed to fetch LinkedIn profile');
    }

    const profileData = await profileResponse.json();

    // Try to get organization/person URN for analytics
    // Note: Full analytics require Marketing API access which most apps won't have
    // We'll return what we can access
    
    const analytics = {
      connected: true,
      profile: {
        name: profileData.name || 'N/A',
        email: profileData.email,
        picture: profileData.picture || null,
      },
      // Note: These would require LinkedIn Marketing API access
      // Most basic OAuth apps cannot access these endpoints
      metrics: {
        followers: 'N/A',
        impressions: 'N/A',
        reactions: 'N/A',
        engagementRate: 'N/A',
      },
      message: 'Basic profile data available. Full analytics require LinkedIn Marketing API access.',
      limitedAccess: true
    };

    console.log('LinkedIn analytics fetched successfully');

    return new Response(
      JSON.stringify(analytics),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error fetching LinkedIn analytics:', error);

    // SECURITY: Only expose safe, expected error messages to the client
    const safeMessages = [
      'Missing authorization header',
      'Not authenticated',
      'Failed to fetch LinkedIn profile',
    ];
    const rawMessage = error instanceof Error ? error.message : '';
    const errorMessage = safeMessages.includes(rawMessage) ? rawMessage : 'An error occurred. Please try again.';

    return new Response(
      JSON.stringify({
        error: errorMessage,
        connected: false
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
