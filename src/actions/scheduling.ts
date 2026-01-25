import { callEdgeFunction } from "@/actions/edgeFunctions";
import { supabase } from "@/integrations/supabase/client";
import type {
  ResizeCreativeRequest,
  ResizeCreativeResponse,
  ScheduleRequest,
  ScheduleResponse,
  ScheduleCampaignRequest,
  IntegrationStatus,
  Platform,
} from "@/types/scheduling";
import type { SocialCopy } from "@/types/campaign";

/**
 * Resize a creative for a specific platform variant
 */
export async function resizeCreativeForPlatform(
  request: ResizeCreativeRequest
): Promise<ResizeCreativeResponse> {
  try {
    const result = await callEdgeFunction<ResizeCreativeResponse>(
      "resize-creative",
      request
    );
    return result;
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to resize creative",
    };
  }
}

/**
 * Schedule a creative to be posted to a platform
 */
export async function scheduleCreativeToPlatform(
  request: ScheduleRequest,
  userId: string,
  workspaceId: string
): Promise<ScheduleResponse> {
  try {
    // First, resize the creative if needed
    const resizeResult = await resizeCreativeForPlatform({
      creativeId: request.creativeId,
      platform: request.platform,
      variantType: request.variantType,
    });

    if (!resizeResult.success || !resizeResult.variant) {
      return {
        success: false,
        error: resizeResult.error || "Failed to resize creative",
      };
    }

    // Parse date and time
    const scheduledDateTime = new Date(`${request.scheduledDate}T${request.scheduledTime}`);
    const scheduledDate = request.scheduledDate;
    const scheduledTime = request.scheduledTime;

    // Create scheduled post entry
    const { data, error } = await supabase
      .from("scheduled_posts")
      .insert({
        user_id: userId,
        brand_id: workspaceId,
        content_type: "creative",
        creative_id: request.creativeId,
        platform: request.platform,
        platform_variant: `${request.platform}_${request.variantType}`,
        resized_image_url: resizeResult.variant.image_url,
        scheduled_date: scheduledDate,
        scheduled_time: scheduledTime,
        status: "pending",
      })
      .select()
      .single();

    if (error) throw error;

    return {
      success: true,
      scheduledPostId: data.id,
    };
  } catch (error: any) {
    console.error("Error scheduling creative:", error);
    return {
      success: false,
      error: error.message || "Failed to schedule creative",
    };
  }
}

/**
 * Schedule an entire campaign with multiple creatives to multiple platforms
 */
export async function scheduleCampaign(
  request: ScheduleCampaignRequest,
  userId: string,
  workspaceId: string
): Promise<{ success: boolean; scheduled: number; failed: number; errors: string[] }> {
  try {
    // Fetch campaign with social copy
    const { data: campaign, error: campaignError } = await supabase
      .from("campaigns")
      .select("*")
      .eq("id", request.campaignId)
      .single();

    if (campaignError) throw campaignError;

    // Parse social copy from JSONB
    const socialCopyArray = (campaign?.social_copy as any[]) || [];

    // Fetch all creatives in the campaign
    const { data: creatives, error: creativesError } = await supabase
      .from("creatives")
      .select("*")
      .eq("campaign_id", request.campaignId);

    if (creativesError) throw creativesError;
    if (!creatives || creatives.length === 0) {
      return {
        success: false,
        scheduled: 0,
        failed: 0,
        errors: ["No creatives found in campaign"],
      };
    }

    const errors: string[] = [];
    let scheduled = 0;
    let failed = 0;

    // Schedule each creative to each platform variant
    for (const creative of creatives) {
      for (const platformConfig of request.platforms) {
        // Find social copy for this platform
        const socialCopy = socialCopyArray.find(
          (copy: any) => copy.platform === platformConfig.platform
        );
        const caption = socialCopy?.text || "";

        for (const variantType of platformConfig.variants) {
          // Resize creative
          const resizeResult = await callEdgeFunction("resize-creative", {
            creativeId: creative.id,
            platform: platformConfig.platform,
            variantType,
          });

          if (!resizeResult.success || !resizeResult.variant) {
            failed++;
            errors.push(
              `Failed to resize creative ${creative.id} for ${platformConfig.platform} (${variantType})`
            );
            continue;
          }

          // Create scheduled post with caption
          const { error: insertError } = await supabase
            .from("scheduled_posts")
            .insert({
              user_id: userId,
              workspace_id: workspaceId,
              generated_content_id: creative.id,
              platform: platformConfig.platform,
              scheduled_date: request.scheduledDate,
              scheduled_time: request.scheduledTime,
              caption: caption,
              status: "pending",
            });

          if (insertError) {
            failed++;
            errors.push(
              `Failed to schedule creative ${creative.id} to ${platformConfig.platform} (${variantType}): ${insertError.message}`
            );
          } else {
            scheduled++;
          }
        }
      }
    }

    return {
      success: failed === 0,
      scheduled,
      failed,
      errors,
    };
  } catch (error: any) {
    console.error("Error scheduling campaign:", error);
    return {
      success: false,
      scheduled: 0,
      failed: 0,
      errors: [error.message || "Failed to schedule campaign"],
    };
  }
}

/**
 * Get integration status for all platforms
 */
export async function getIntegrationStatus(
  userId: string
): Promise<IntegrationStatus[]> {
  try {
    const { data: integrations, error } = await supabase
      .from("user_integrations")
      .select("*")
      .eq("user_id", userId);

    if (error) throw error;

    const platforms: Platform[] = ["instagram", "facebook", "linkedin"];
    
    return platforms.map((platform) => {
      const integration = integrations?.find((i) => i.platform === platform);
      return {
        platform,
        connected: !!integration,
        username: integration?.platform_username || undefined,
        expiresAt: integration?.expires_at || undefined,
      };
    });
  } catch (error) {
    console.error("Error fetching integrations:", error);
    return [];
  }
}

/**
 * Get scheduled posts for a creative
 */
export async function getScheduledPostsForCreative(creativeId: string) {
  try {
    const { data, error } = await supabase
      .from("scheduled_posts")
      .select("*")
      .eq("creative_id", creativeId)
      .order("scheduled_date", { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("Error fetching scheduled posts:", error);
    return [];
  }
}

/**
 * Cancel a scheduled post
 */
export async function cancelScheduledPost(postId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("scheduled_posts")
      .delete()
      .eq("id", postId)
      .eq("status", "pending"); // Only allow canceling pending posts

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error canceling scheduled post:", error);
    return false;
  }
}

