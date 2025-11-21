import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.84.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Starting scheduled posts processing...');

    // Get current date and time
    const now = new Date();
    const currentDate = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const currentTime = now.toTimeString().split(' ')[0].substring(0, 5); // HH:MM

    console.log(`Current date: ${currentDate}, Current time: ${currentTime}`);

    // Fetch scheduled posts that are due
    const { data: scheduledPosts, error: fetchError } = await supabase
      .from('scheduled_posts')
      .select('*')
      .eq('status', 'scheduled')
      .or(`scheduled_date.lt.${currentDate},and(scheduled_date.eq.${currentDate},scheduled_time.lte.${currentTime})`);

    if (fetchError) {
      console.error('Error fetching scheduled posts:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${scheduledPosts?.length || 0} posts to process`);

    if (!scheduledPosts || scheduledPosts.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No posts to process', processed: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    // Process each scheduled post
    const results = await Promise.all(
      scheduledPosts.map(async (post: ScheduledPost) => {
        console.log(`Processing post ${post.id} for platform ${post.platform}`);

        try {
          // Mock the posting process
          // In a real implementation, this would integrate with social media APIs
          const success = Math.random() > 0.1; // 90% success rate for demo

          if (success) {
            // Update status to sent
            const { error: updateError } = await supabase
              .from('scheduled_posts')
              .update({
                status: 'sent',
                error_message: null,
              })
              .eq('id', post.id);

            if (updateError) {
              console.error(`Error updating post ${post.id}:`, updateError);
              return { id: post.id, success: false, error: updateError.message };
            }

            console.log(`Post ${post.id} sent successfully to ${post.platform}`);
            return { id: post.id, success: true, platform: post.platform };
          } else {
            // Simulate failure
            const errorMessage = `Failed to post to ${post.platform}. Connection timeout.`;
            
            const { error: updateError } = await supabase
              .from('scheduled_posts')
              .update({
                status: 'failed',
                error_message: errorMessage,
              })
              .eq('id', post.id);

            if (updateError) {
              console.error(`Error updating failed post ${post.id}:`, updateError);
            }

            console.log(`Post ${post.id} failed: ${errorMessage}`);
            return { id: post.id, success: false, error: errorMessage };
          }
        } catch (error: any) {
          console.error(`Error processing post ${post.id}:`, error);
          
          // Update with error status
          await supabase
            .from('scheduled_posts')
            .update({
              status: 'failed',
              error_message: error.message || 'Unknown error occurred',
            })
            .eq('id', post.id);

          return { id: post.id, success: false, error: error.message };
        }
      })
    );

    const successful = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    console.log(`Processing complete. Successful: ${successful}, Failed: ${failed}`);

    return new Response(
      JSON.stringify({
        message: 'Processing complete',
        processed: scheduledPosts.length,
        successful,
        failed,
        results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error in process-scheduled-posts:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
