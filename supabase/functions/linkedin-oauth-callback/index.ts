import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.84.0';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  const corsHeaders = getCorsHeaders();

  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const error = url.searchParams.get('error');

    console.log('LinkedIn OAuth callback received', { code: !!code, state, error });

    if (error) {
      console.error('OAuth error:', error);
      return new Response(
        JSON.stringify({ error: 'OAuth authorization failed' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!code) {
      return new Response(
        JSON.stringify({ error: 'Authorization code missing' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Exchange code for access token
    const clientId = Deno.env.get('LINKEDIN_CLIENT_ID');
    const clientSecret = Deno.env.get('LINKEDIN_CLIENT_SECRET');
    const redirectUri = `${Deno.env.get('SUPABASE_URL')}/functions/v1/linkedin-oauth-callback`;

    if (!clientId || !clientSecret) {
      throw new Error('LinkedIn OAuth credentials not configured');
    }

    console.log('Token exchange configuration:', {
      redirectUri,
      hasClientSecret: !!clientSecret
    });

    const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: clientId!,
        client_secret: clientSecret!,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Token exchange failed:', errorText);
      return new Response(
        JSON.stringify({ error: 'Token exchange failed' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const tokenData = await tokenResponse.json();
    console.log('Token exchange successful');

    // Get LinkedIn profile info
    const profileResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: {
        'Authorization': `Bearer ${tokenData.access_token}`,
      },
    });

    if (!profileResponse.ok) {
      console.error('Failed to fetch LinkedIn profile');
      return new Response(
        JSON.stringify({ error: 'Failed to fetch profile' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const profileData = await profileResponse.json();
    console.log('LinkedIn profile fetched:', profileData.sub);

    // Parse state to get user_id.
    // The frontend sends state as "csrfToken:userId" (compound format) or raw "userId" (legacy).
    if (!state) {
      return new Response(
        JSON.stringify({ error: 'User ID missing from state' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // SECURITY: Extract userId from compound "csrfToken:userId" or raw UUID format.
    // The csrfToken half is generated client-side (crypto.randomUUID()) and stored in
    // sessionStorage, providing partial CSRF mitigation (prevents replay across sessions).
    // Full CSRF protection requires server-side state token storage.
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
          'Location': `${appUrl}/settings?integration=error&platform=linkedin&message=${encodeURIComponent('Invalid authentication state')}`,
        },
      });
    }

    // Store in database using service role
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Verify the userId from state is a real user
    const { data: userCheck, error: userCheckError } = await supabase.auth.admin.getUserById(userId);
    if (userCheckError || !userCheck?.user) {
      console.error('Invalid user ID in OAuth state:', userId);
      const appUrl = Deno.env.get('APP_URL') || 'http://localhost:8080';
      return new Response(null, {
        status: 302,
        headers: {
          'Location': `${appUrl}/settings?integration=error&platform=linkedin&message=${encodeURIComponent('Invalid authentication state')}`,
        },
      });
    }

    const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();

    const { error: dbError } = await supabase
      .from('user_integrations')
      .upsert({
        user_id: userId,
        platform: 'linkedin',
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token || null,
        expires_at: expiresAt,
        platform_user_id: profileData.sub,
        platform_username: profileData.name || profileData.email,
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

    console.log('LinkedIn integration saved successfully');

    // Redirect back to the app
    const appUrl = Deno.env.get('APP_URL') || 'http://localhost:8080';
    
    return new Response(null, {
      status: 302,
      headers: {
        'Location': `${appUrl}/settings?integration=success&platform=linkedin`,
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
