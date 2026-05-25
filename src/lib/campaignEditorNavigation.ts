import { supabase } from "@/integrations/supabase/client";

export function buildCampaignEditorPath(
  workspaceId: string,
  campaignId: string,
  creativeId: string,
): string {
  return `/workspaces/${workspaceId}/campaigns/${campaignId}/creatives/${creativeId}`;
}

/**
 * Returns the oldest creative id for a campaign, after verifying the campaign belongs to the workspace.
 */
export async function fetchFirstCreativeId(
  campaignId: string,
  workspaceId: string,
): Promise<string | null> {
  const { data: campaignRow, error: campaignError } = await supabase
    .from("campaigns")
    .select("id")
    .eq("id", campaignId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (campaignError) {
    throw new Error(campaignError.message);
  }
  if (!campaignRow) {
    return null;
  }

  const { data: creativeRows, error: creativesError } = await supabase
    .from("creatives")
    .select("id")
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: true })
    .limit(1);

  if (creativesError) {
    throw new Error(creativesError.message);
  }

  const first = creativeRows?.[0];
  return typeof first?.id === "string" ? first.id : null;
}
