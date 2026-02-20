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
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state'); // userId
    const error = url.searchParams.get('error');
    const errorDescription = url.searchParams.get('error_description');

    if (error) {
      console.error('OAuth error:', error, errorDescription);
      const appUrl = Deno.env.get('APP_URL') || 'http://localhost:8080';
      return new Response(null, {
        status: 302,
        headers: {
          'Location': `${appUrl}/settings?integration=error&platform=facebook&message=${encodeURIComponent(errorDescription || error)}`,
        },
      });
    }

    if (!code || !state) {
      throw new Error('Missing authorization code or state');
    }

    const userId = state;
    const appId = Deno.env.get('FACEBOOK_APP_ID');
    const appSecret = Deno.env.get('FACEBOOK_APP_SECRET');
    const redirectUri = `${Deno.env.get('SUPABASE_URL')}/functions/v1/facebook-oauth-callback`;

    if (!appId || !appSecret) {
      throw new Error('Facebook OAuth credentials not configured');
    }

    console.log('Exchanging Facebook code for access token...');

    // Exchange code for access token
    const tokenResponse = await fetch(`https://graph.facebook.com/v18.0/oauth/access_token?` +
      `client_id=${appId}&` +
      `client_secret=${appSecret}&` +
      `redirect_uri=${encodeURIComponent(redirectUri)}&` +
      `code=${code}`
    );

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Token exchange error:', errorText);
      throw new Error(`Failed to exchange code: ${errorText}`);
    }

    const tokenData = await tokenResponse.json();
    console.log('Token exchange successful');

    // Get long-lived token
    const longLivedTokenResponse = await fetch(`https://graph.facebook.com/v18.0/oauth/access_token?` +
      `grant_type=fb_exchange_token&` +
      `client_id=${appId}&` +
      `client_secret=${appSecret}&` +
      `fb_exchange_token=${tokenData.access_token}`
    );

    if (!longLivedTokenResponse.ok) {
      console.error('Long-lived token exchange failed, using short-lived token');
    }

    const longLivedToken = longLivedTokenResponse.ok 
      ? await longLivedTokenResponse.json()
      : tokenData;

    // Get user profile
    const profileResponse = await fetch(`https://graph.facebook.com/v18.0/me?fields=id,name&access_token=${longLivedToken.access_token}`);
    
    if (!profileResponse.ok) {
      const errorText = await profileResponse.text();
      console.error('Profile fetch error:', errorText);
      throw new Error(`Failed to fetch profile: ${errorText}`);
    }

    const profileData = await profileResponse.json();
    console.log('Profile fetched successfully:', profileData.name);

    // Store in database
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    // Long-lived tokens expire in 60 days
    const expiresAt = new Date(Date.now() + (longLivedToken.expires_in || 60 * 24 * 60 * 60) * 1000).toISOString();

    const { error: dbError } = await supabase
      .from('user_integrations')
      .upsert({
        user_id: userId,
        platform: 'facebook',
        access_token: longLivedToken.access_token,
        platform_user_id: profileData.id,
        platform_username: profileData.name,
        expires_at: expiresAt,
      }, {
        onConflict: 'user_id,platform'
      });

    if (dbError) {
      console.error('Database error:', dbError);
      return new Response(
        JSON.stringify({ error: 'Failed to save integration', details: dbError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Facebook integration saved successfully');

    // Redirect back to the app
    const appUrl = Deno.env.get('APP_URL') || 'http://localhost:8080';
    
    return new Response(null, {
      status: 302,
      headers: {
        'Location': `${appUrl}/settings?integration=success&platform=facebook`,
      },
    });

  } catch (error) {
    console.error('Unexpected error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});



