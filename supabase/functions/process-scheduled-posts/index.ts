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

// Platform publishing order (Instagram before Facebook)
const PLATFORM_ORDER = ['Instagram', 'Facebook'];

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
      default:
        console.error(`⚠️ Token refresh not implemented for ${integration.platform}`);
        return false;
    }
  } catch (error: any) {
    console.error(`❌ Error refreshing token:`, error);
    return false;
  }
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
