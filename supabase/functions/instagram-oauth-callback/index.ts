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
          'Location': `${appUrl}/settings?integration=error&platform=instagram&message=${encodeURIComponent(errorDescription || error)}`,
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
          'Location': `${appUrl}/settings?integration=error&platform=instagram&message=${encodeURIComponent('Invalid authentication state')}`,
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
          'Location': `${appUrl}/settings?integration=error&platform=instagram&message=${encodeURIComponent('Invalid authentication state')}`,
        },
      });
    }

    const clientId = Deno.env.get('INSTAGRAM_CLIENT_ID');
    const clientSecret = Deno.env.get('INSTAGRAM_CLIENT_SECRET');
    const redirectUri = `${Deno.env.get('SUPABASE_URL')}/functions/v1/instagram-oauth-callback`;

    if (!clientId || !clientSecret) {
      throw new Error('Instagram OAuth credentials not configured');
    }

    console.log('Exchanging Instagram code for access token...');

    // Exchange code for access token
    // Note: Instagram uses Facebook's OAuth, so this is actually Facebook Graph API
    const tokenResponse = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code: code,
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Token exchange error:', errorText);
      throw new Error(`Failed to exchange code: ${errorText}`);
    }

    const tokenData = await tokenResponse.json();
    console.log('Token exchange successful');

    // Get user profile
    const profileResponse = await fetch('https://graph.instagram.com/me?fields=id,username', {
      headers: { 'Authorization': `Bearer ${tokenData.access_token}` },
    });
    
    if (!profileResponse.ok) {
      const errorText = await profileResponse.text();
      console.error('Profile fetch error:', errorText);
      throw new Error(`Failed to fetch profile: ${errorText}`);
    }

    const profileData = await profileResponse.json();
    console.log('Profile fetched successfully:', profileData.username);

    // Instagram access tokens don't expire in the short-term, but we'll set a long expiry
    const expiresAt = new Date(Date.now() + (60 * 24 * 60 * 60 * 1000)).toISOString(); // 60 days

    const { error: dbError } = await supabase
      .from('user_integrations')
      .upsert({
        user_id: userId,
        platform: 'instagram',
        access_token: tokenData.access_token,
        platform_user_id: profileData.id,
        platform_username: profileData.username,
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

    console.log('Instagram integration saved successfully');

    // Redirect back to the app
    const appUrl = Deno.env.get('APP_URL') || 'http://localhost:8080';
    
    return new Response(null, {
      status: 302,
      headers: {
        'Location': `${appUrl}/settings?integration=success&platform=instagram`,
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



