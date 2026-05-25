import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  const corsHeaders = getCorsHeaders();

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

    // SECURITY: Extract userId from compound "csrfToken:userId" or raw UUID format.
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    let userId: string;
    if (state.includes(':')) {
      const parts = state.split(':');
      userId = parts[parts.length - 1];
    } else {
      userId = state;
    }

    if (!UUID_REGEX.test(userId)) {
      console.error('Invalid state parameter format (expected UUID):', state);
      const appUrl = Deno.env.get('APP_URL') || 'http://localhost:8080';
      return new Response(null, {
        status: 302,
        headers: {
          'Location': `${appUrl}/settings?integration=error&platform=facebook&message=${encodeURIComponent('Invalid authentication state')}`,
        },
      });
    }

    // Verify the userId from state is a real user
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { data: userCheck, error: userCheckError } = await supabase.auth.admin.getUserById(userId);
    if (userCheckError || !userCheck?.user) {
      console.error('Invalid user ID in OAuth state:', userId);
      const appUrl = Deno.env.get('APP_URL') || 'http://localhost:8080';
      return new Response(null, {
        status: 302,
        headers: {
          'Location': `${appUrl}/settings?integration=error&platform=facebook&message=${encodeURIComponent('Invalid authentication state')}`,
        },
      });
    }

    const appId = Deno.env.get('FACEBOOK_APP_ID');
    const appSecret = Deno.env.get('FACEBOOK_APP_SECRET');
    const redirectUri = `${Deno.env.get('SUPABASE_URL')}/functions/v1/facebook-oauth-callback`;

    if (!appId || !appSecret) {
      throw new Error('Facebook OAuth credentials not configured');
    }

    console.log('Exchanging Facebook code for access token...');

    // Exchange code for access token (use POST body to avoid secret in URL/logs)
    const tokenParams = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: redirectUri,
      code: code,
    });
    const tokenResponse = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: tokenParams.toString(),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Token exchange error:', errorText);
      throw new Error(`Failed to exchange code: ${errorText}`);
    }

    const tokenData = await tokenResponse.json();
    console.log('Token exchange successful');

    // Get long-lived token (use POST body to avoid secret in URL/logs)
    const longLivedParams = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: appId,
      client_secret: appSecret,
      fb_exchange_token: tokenData.access_token,
    });
    const longLivedTokenResponse = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: longLivedParams.toString(),
    });

    if (!longLivedTokenResponse.ok) {
      console.error('Long-lived token exchange failed, using short-lived token');
    }

    const longLivedToken = longLivedTokenResponse.ok 
      ? await longLivedTokenResponse.json()
      : tokenData;

    // Get user profile
    const profileResponse = await fetch('https://graph.facebook.com/v18.0/me?fields=id,name', {
      headers: { 'Authorization': `Bearer ${longLivedToken.access_token}` },
    });
    
    if (!profileResponse.ok) {
      const errorText = await profileResponse.text();
      console.error('Profile fetch error:', errorText);
      throw new Error(`Failed to fetch profile: ${errorText}`);
    }

    const profileData = await profileResponse.json();
    console.log('Profile fetched successfully:', profileData.name);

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
        JSON.stringify({ error: 'Failed to save integration' }),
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
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});



