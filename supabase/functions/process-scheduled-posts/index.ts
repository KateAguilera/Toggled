import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.84.0';

interface ScheduledPost {
  id: string;
  user_id: string;
  brand_id: string;
  content_type: string;
  generated_content_id: string | null;
  video_content_id: string | null;
  platform: string;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
}

interface Integration {
  platform: string;
  access_token: string;
  refresh_token: string | null;
  expires_at: string | null;
}

// Platform publishing order
const PLATFORM_ORDER = ['Instagram', 'Facebook', 'LinkedIn'];

Deno.serve(async (req) => {
  // Verify this is called by an authorized source (cron job)
  const authHeader = req.headers.get('Authorization');
  const cronSecret = Deno.env.get('CRON_SECRET');
  if (!cronSecret || !authHeader) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Constant-time comparison to prevent timing attacks on the cron secret
  const expected = `Bearer ${cronSecret}`;
  const encoder = new TextEncoder();
  const a = encoder.encode(authHeader);
  const b = encoder.encode(expected);
  if (a.byteLength !== b.byteLength) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
  let mismatch = 0;
  for (let i = 0; i < a.byteLength; i++) {
    mismatch |= a[i] ^ b[i];
  }
  if (mismatch !== 0) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('🚀 Starting scheduled posts processing...');

    const now = new Date();
    const currentDateTime = now.toISOString();
    
    console.log(`📅 Current time: ${currentDateTime}`);

    // Fetch scheduled posts that are due
    const { data: scheduledPosts, error: fetchError } = await supabase
      .from('scheduled_posts')
      .select('*')
      .eq('status', 'scheduled')
      .lte('scheduled_date', now.toISOString().split('T')[0])
      .order('scheduled_date', { ascending: true })
      .order('scheduled_time', { ascending: true });

    if (fetchError) {
      console.error('❌ Error fetching scheduled posts:', fetchError);
      throw fetchError;
    }

    // Filter posts where scheduled_date + scheduled_time <= now
    const dueScheduledPosts = scheduledPosts?.filter(post => {
      const scheduledDateTime = new Date(`${post.scheduled_date}T${post.scheduled_time}:00`);
      return scheduledDateTime <= now;
    }) || [];

    console.log(`📊 Found ${dueScheduledPosts.length} posts due for publishing`);

    if (dueScheduledPosts.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No posts to process', processed: 0 }),
        { headers: { 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    // Group posts by user for efficient integration fetching
    const postsByUser = new Map<string, ScheduledPost[]>();
    dueScheduledPosts.forEach(post => {
      const userPosts = postsByUser.get(post.user_id) || [];
      userPosts.push(post);
      postsByUser.set(post.user_id, userPosts);
    });

    // Sort posts within each user by platform order
    postsByUser.forEach((posts, userId) => {
      posts.sort((a, b) => {
        const aIndex = PLATFORM_ORDER.indexOf(a.platform);
        const bIndex = PLATFORM_ORDER.indexOf(b.platform);
        return aIndex - bIndex;
      });
    });

    const results = [];

    // Process each user's posts
    for (const [userId, userPosts] of postsByUser.entries()) {
      console.log(`👤 Processing ${userPosts.length} posts for user ${userId}`);

      // Fetch user's integrations
      const { data: integrations, error: integrationsError } = await supabase
        .from('user_integrations')
        .select('*')
        .eq('user_id', userId);

      if (integrationsError) {
        console.error(`❌ Error fetching integrations for user ${userId}:`, integrationsError);
        continue;
      }

      // Process each post in platform order
      for (const post of userPosts) {
        const result = await processPost(supabase, post, integrations || []);
        results.push(result);
      }
    }

    const successful = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    console.log(`✅ Processing complete. Successful: ${successful}, Failed: ${failed}`);

    return new Response(
      JSON.stringify({
        message: 'Processing complete',
        processed: dueScheduledPosts.length,
        successful,
        failed,
        results,
      }),
      { headers: { 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('❌ Error in process-scheduled-posts:', error);
    return new Response(
      JSON.stringify({ error: 'Internal processing error' }),
      { headers: { 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

async function processPost(
  supabase: any,
  post: ScheduledPost,
  integrations: Integration[]
): Promise<{ id: string; success: boolean; platform: string; error?: string }> {
  console.log(`📝 Processing post ${post.id} for platform ${post.platform}`);

  try {
    // Find the integration for this platform
    const integration = integrations.find(i => i.platform.toLowerCase() === post.platform.toLowerCase());

    if (!integration) {
      const errorMessage = `No ${post.platform} integration found. Please connect your ${post.platform} account.`;
      console.error(`⚠️ ${errorMessage}`);
      await updatePostStatus(supabase, post.id, 'failed', errorMessage);
      return { id: post.id, success: false, platform: post.platform, error: errorMessage };
    }

    // Check if token is expired
    if (integration.expires_at) {
      const expiresAt = new Date(integration.expires_at);
      const now = new Date();
      
      if (expiresAt <= now) {
        console.log(`🔄 Token expired for ${post.platform}, attempting refresh...`);
        const refreshed = await refreshToken(supabase, integration, post.user_id);
        
        if (!refreshed) {
          const errorMessage = `${post.platform} token expired and refresh failed. Please reconnect your account.`;
          console.error(`❌ ${errorMessage}`);
          await updatePostStatus(supabase, post.id, 'failed', errorMessage);
          return { id: post.id, success: false, platform: post.platform, error: errorMessage };
        }
        
        // Re-fetch the updated integration
        const { data: updatedIntegrations } = await supabase
          .from('user_integrations')
          .select('*')
          .eq('user_id', post.user_id)
          .eq('platform', integration.platform)
          .single();
        
        if (updatedIntegrations) {
          integration.access_token = updatedIntegrations.access_token;
        }
      }
    }

    // Fetch content details
    const content = await fetchContentDetails(supabase, post);
    if (!content) {
      const errorMessage = 'Content not found';
      console.error(`❌ ${errorMessage}`);
      await updatePostStatus(supabase, post.id, 'failed', errorMessage);
      return { id: post.id, success: false, platform: post.platform, error: errorMessage };
    }

    // Fetch brand info
    const { data: brand } = await supabase
      .from('brands')
      .select('*')
      .eq('id', post.brand_id)
      .single();

    // Publish to platform
    const publishResult = await publishToPlatform(
      post.platform,
      integration.access_token,
      content,
      brand
    );

    if (publishResult.success) {
      console.log(`✅ Successfully published post ${post.id} to ${post.platform}`);
      await updatePostStatus(supabase, post.id, 'sent', null);
      return { id: post.id, success: true, platform: post.platform };
    } else {
      // If failed with token error, try refresh and retry once
      if (publishResult.tokenError && integration.refresh_token) {
        console.log(`🔄 Token error detected, attempting refresh and retry...`);
        const refreshed = await refreshToken(supabase, integration, post.user_id);
        
        if (refreshed) {
          // Re-fetch the updated integration
          const { data: updatedIntegrations } = await supabase
            .from('user_integrations')
            .select('*')
            .eq('user_id', post.user_id)
            .eq('platform', integration.platform)
            .single();
          
          if (updatedIntegrations) {
            // Retry publish with new token
            const retryResult = await publishToPlatform(
              post.platform,
              updatedIntegrations.access_token,
              content,
              brand
            );
            
            if (retryResult.success) {
              console.log(`✅ Successfully published post ${post.id} to ${post.platform} after retry`);
              await updatePostStatus(supabase, post.id, 'sent', null);
              return { id: post.id, success: true, platform: post.platform };
            }
          }
        }
      }

      // Final failure
      const errorMessage = publishResult.error || `Failed to publish to ${post.platform}`;
      console.error(`❌ ${errorMessage}`);
      await updatePostStatus(supabase, post.id, 'failed', errorMessage);
      return { id: post.id, success: false, platform: post.platform, error: errorMessage };
    }
  } catch (error: any) {
    console.error(`❌ Error processing post ${post.id}:`, error);
    const errorMessage = error.message || 'Unknown error occurred';
    await updatePostStatus(supabase, post.id, 'failed', errorMessage);
    return { id: post.id, success: false, platform: post.platform, error: errorMessage };
  }
}

async function fetchContentDetails(supabase: any, post: ScheduledPost): Promise<any> {
  if (post.generated_content_id) {
    const { data, error } = await supabase
      .from('generated_content')
      .select('*')
      .eq('id', post.generated_content_id)
      .single();
    
    return error ? null : data;
  } else if (post.video_content_id) {
    const { data, error } = await supabase
      .from('video_content')
      .select('*')
      .eq('id', post.video_content_id)
      .single();
    
    return error ? null : { ...data, isVideo: true };
  }
  
  return null;
}

async function publishToPlatform(
  platform: string,
  accessToken: string,
  content: any,
  brand: any
): Promise<{ success: boolean; tokenError?: boolean; error?: string }> {
  console.log(`🌐 Publishing to ${platform}...`);

  try {
    switch (platform.toLowerCase()) {
      case 'linkedin':
        return await publishToLinkedIn(accessToken, content, brand);
      case 'instagram':
        return await publishToInstagram(accessToken, content, brand);
      case 'facebook':
        return await publishToFacebook(accessToken, content, brand);
      default:
        return { success: false, error: `Unsupported platform: ${platform}` };
    }
  } catch (error: any) {
    console.error(`❌ Error publishing to ${platform}:`, error);
    return { 
      success: false, 
      tokenError: error.message?.includes('token') || error.message?.includes('auth'),
      error: error.message 
    };
  }
}

async function publishToLinkedIn(accessToken: string, content: any, brand: any) {
  console.log('📱 Publishing to LinkedIn...');
  
  // Get user profile first
  const profileResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  if (!profileResponse.ok) {
    const error = await profileResponse.text();
    console.error('LinkedIn profile fetch error:', error);
    return { 
      success: false, 
      tokenError: profileResponse.status === 401,
      error: `Failed to fetch LinkedIn profile: ${error}` 
    };
  }

  const profile = await profileResponse.json();
  const authorUrn = `urn:li:person:${profile.sub}`;

  // Prepare post text
  const postText = content.isVideo 
    ? `${content.ai_hook || ''}\n\n${content.ai_caption || ''}\n\n${content.ai_hashtags || ''}`
    : `${content.headline || ''}\n\n${content.caption || ''}\n\n${content.hashtags || ''}`;

  // Create post
  const postData = {
    author: authorUrn,
    lifecycleState: 'PUBLISHED',
    specificContent: {
      'com.linkedin.ugc.ShareContent': {
        shareCommentary: {
          text: postText,
        },
        shareMediaCategory: 'NONE',
      },
    },
    visibility: {
      'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
    },
  };

  const postResponse = await fetch('https://api.linkedin.com/v2/ugcPosts', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0',
    },
    body: JSON.stringify(postData),
  });

  if (!postResponse.ok) {
    const error = await postResponse.text();
    console.error('LinkedIn post error:', error);
    return { 
      success: false,
      tokenError: postResponse.status === 401,
      error: `Failed to publish to LinkedIn: ${error}` 
    };
  }

  console.log('✅ LinkedIn post published successfully');
  return { success: true };
}

async function publishToInstagram(accessToken: string, content: any, brand: any) {
  console.log('📷 Publishing to Instagram...');
  
  // Instagram API implementation would go here
  // For now, return success for demo purposes
  // In production, this would use Instagram Graph API
  
  console.log('⚠️ Instagram publishing not yet implemented');
  return {
    success: false,
    error: 'Instagram API integration not yet implemented'
  };
}

async function publishToFacebook(accessToken: string, content: any, brand: any) {
  console.log('📘 Publishing to Facebook...');
  
  // Facebook API implementation would go here
  // For now, return success for demo purposes
  // In production, this would use Facebook Graph API
  
  console.log('⚠️ Facebook publishing not yet implemented');
  return {
    success: false,
    error: 'Facebook API integration not yet implemented'
  };
}

async function refreshToken(
  supabase: any,
  integration: Integration,
  userId: string
): Promise<boolean> {
  console.log(`🔄 Attempting to refresh ${integration.platform} token...`);

  if (!integration.refresh_token) {
    console.error('❌ No refresh token available');
    return false;
  }

  try {
    switch (integration.platform.toLowerCase()) {
      case 'linkedin':
        return await refreshLinkedInToken(supabase, integration, userId);
      default:
        console.error(`⚠️ Token refresh not implemented for ${integration.platform}`);
        return false;
    }
  } catch (error: any) {
    console.error(`❌ Error refreshing token:`, error);
    return false;
  }
}

async function refreshLinkedInToken(supabase: any, integration: Integration, userId: string): Promise<boolean> {
  const clientId = Deno.env.get('LINKEDIN_CLIENT_ID');
  const clientSecret = Deno.env.get('LINKEDIN_CLIENT_SECRET');

  if (!clientId || !clientSecret) {
    console.error('❌ LinkedIn credentials not configured');
    return false;
  }

  const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: integration.refresh_token!,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('❌ LinkedIn token refresh failed:', error);
    return false;
  }

  const data = await response.json();

  // Update integration with new tokens
  const expiresAt = new Date(Date.now() + data.expires_in * 1000).toISOString();
  
  const { error: updateError } = await supabase
    .from('user_integrations')
    .update({
      access_token: data.access_token,
      refresh_token: data.refresh_token || integration.refresh_token,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('platform', integration.platform);

  if (updateError) {
    console.error('❌ Error updating integration:', updateError);
    return false;
  }

  console.log('✅ LinkedIn token refreshed successfully');
  return true;
}

async function updatePostStatus(
  supabase: any,
  postId: string,
  status: 'sent' | 'failed',
  errorMessage: string | null
): Promise<void> {
  const updateData: any = { 
    status,
    updated_at: new Date().toISOString(),
  };
  
  if (status === 'sent') {
    updateData.error_message = null;
  } else {
    updateData.error_message = errorMessage;
  }

  const { error } = await supabase
    .from('scheduled_posts')
    .update(updateData)
    .eq('id', postId);

  if (error) {
    console.error(`❌ Error updating post status:`, error);
  }
}
