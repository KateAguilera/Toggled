/**
 * Social Copy Utilities
 * 
 * Helpers for managing social copy with backwards compatibility for v1 campaigns
 */

import type { SocialCopy } from "@/types/campaign";
import type { Database } from "@/integrations/supabase/types";

type Campaign = Database['public']['Tables']['campaigns']['Row'];

/**
 * Get social copy from a campaign with backwards compatibility
 * Returns an empty array for v1 campaigns that don't have social_copy
 */
export function getSocialCopyFromCampaign(campaign: Campaign): SocialCopy[] {
  if (!campaign.social_copy) {
    return [];
  }

  try {
    const parsed = campaign.social_copy as any;
    if (Array.isArray(parsed)) {
      return parsed as SocialCopy[];
    }
    return [];
  } catch (error) {
    console.error("Error parsing social_copy:", error);
    return [];
  }
}

/**
 * Create default social copy for a campaign that doesn't have it
 * Useful for migrating v1 campaigns to v2
 */
export function createDefaultSocialCopy(
  campaignTitle: string,
  campaignDescription: string = ""
): SocialCopy[] {
  return [
    {
      id: crypto.randomUUID(),
      platform: 'instagram',
      variant: 'short',
      text: `${campaignTitle}\n\n${campaignDescription}\n\n#campaign`,
    },
    {
      id: crypto.randomUUID(),
      platform: 'facebook',
      variant: 'long',
      text: `${campaignTitle}\n\n${campaignDescription}`,
    },
    {
      id: crypto.randomUUID(),
      platform: 'linkedin',
      variant: 'standard',
      text: `${campaignTitle}\n\n${campaignDescription}`,
    },
  ];
}

/**
 * Check if a campaign has social copy configured
 */
export function hasSocialCopy(campaign: Campaign): boolean {
  const socialCopy = getSocialCopyFromCampaign(campaign);
  return socialCopy.length > 0;
}


