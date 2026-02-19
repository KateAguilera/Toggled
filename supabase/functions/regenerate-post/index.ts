import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { campaigns as designCampaigns } from "../_shared/designSystem/campaignLibrary.ts";
import { postTypes as designPostTypes } from "../_shared/designSystem/postTypes.ts";
import { layouts as designLayouts } from "../_shared/designSystem/layouts.ts";
import { chooseLayout } from "../_shared/designSystem/chooseLayout.ts";
import { generateSlotValues } from "../_shared/designSystem/generateSlotValues.ts";
import { generateCaption } from "../_shared/designSystem/generateCaption.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const cleanString = (value?: string | null) => (typeof value === "string" ? value.trim() : "");

const deriveLegacyFields = (slotValues: Record<string, string>) => {
  const headerText = slotValues.headline1 || slotValues.headline2 || "";
  const descriptionText = slotValues.primary1 || slotValues.primary2 || "";
  const ctaText = slotValues.cta1 || slotValues.cta2 || "";
  const contentText = slotValues.primary2 || slotValues.badge1 || slotValues.badge2 || "";

  return { headerText, descriptionText, ctaText, contentText };
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization header");

    const supabaseAuth = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json();
    const creativeId = cleanString(body?.creative_id);
    const newLayoutId = cleanString(body?.new_layout_id) || null;
    const newPostTypeId = cleanString(body?.new_post_type_id) || null;
    const preserveUserEdits = body?.preserve_user_edits !== false;

    if (!creativeId) throw new Error("creative_id is required");

    const { data: creative, error: creativeError } = await supabase
      .from("creatives")
      .select("*")
      .eq("id", creativeId)
      .single();

    if (creativeError || !creative) {
      throw new Error(creativeError?.message || "Creative not found");
    }

    const { data: campaign, error: campaignError } = await supabase
      .from("campaigns")
      .select("id, workspace_id, preset_id")
      .eq("id", creative.campaign_id)
      .single();

    if (campaignError || !campaign) {
      throw new Error(campaignError?.message || "Campaign not found");
    }

    const { data: workspace, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id, owner_id")
      .eq("id", campaign.workspace_id)
      .eq("owner_id", user.id)
      .single();

    if (workspaceError || !workspace) {
      throw new Error("Workspace not found or you do not have access");
    }

    const campaignDefinition = designCampaigns.find((item) => item.id === campaign.preset_id);
    if (!campaignDefinition) {
      throw new Error("Design system campaign definition not found for this campaign");
    }

    const { data: brandKit, error: brandKitError } = await supabase
      .from("brand_kit")
      .select("*")
      .eq("workspace_id", campaign.workspace_id)
      .maybeSingle();

    if (brandKitError || !brandKit) {
      throw new Error("Brand kit not found for workspace");
    }

    if (newPostTypeId && !campaignDefinition.postTypeSequence.includes(newPostTypeId)) {
      throw new Error("new_post_type_id is not allowed for this campaign");
    }

    const postTypesById = Object.fromEntries(designPostTypes.map((postType) => [postType.id, postType]));
    const layoutsById = Object.fromEntries(designLayouts.map((layout) => [layout.id, layout]));

    const postTypeId = newPostTypeId || (creative as any).post_type_id;
    if (!postTypeId) {
      throw new Error("post_type_id is missing on creative");
    }

    const postType = postTypesById[postTypeId];
    if (!postType) {
      throw new Error("Post type definition not found");
    }

    if (newLayoutId && !postType.allowedLayoutIds.includes(newLayoutId)) {
      throw new Error("new_layout_id is not allowed for this post type");
    }

    let layoutId = newLayoutId || (creative as any).layout_id;
    if (!layoutId || !postType.allowedLayoutIds.includes(layoutId)) {
      layoutId = chooseLayout(postType.allowedLayoutIds, layoutsById, brandKit.vibe);
    }

    const layout = layoutsById[layoutId];
    if (!layout) {
      throw new Error("Layout definition not found");
    }

    const sequenceIndex = campaignDefinition.postTypeSequence.indexOf(postTypeId);
    const seed = sequenceIndex === -1 ? 0 : sequenceIndex;

    const generatedSlotValues = generateSlotValues(postType.copyTemplates, brandKit, seed);
    const caption = generateCaption(postType.copyTemplates, brandKit, seed);

    let mergedSlotValues = { ...generatedSlotValues };
    if (preserveUserEdits) {
      const existingValues = ((creative as any).slot_values || {}) as Record<string, string>;
      for (const [key, value] of Object.entries(existingValues)) {
        if (typeof value === "string" && value.trim().length > 0) {
          mergedSlotValues[key] = value;
        }
      }
    }

    const { headerText, descriptionText, ctaText, contentText } = deriveLegacyFields(mergedSlotValues);

    const { data: updatedCreative, error: updateError } = await supabase
      .from("creatives")
      .update({
        layout_id: layoutId,
        post_type_id: postTypeId,
        slot_values: mergedSlotValues,
        caption,
        layout_type: layout.renderer.templateId,
        header_text: headerText,
        description_text: descriptionText,
        cta_text: ctaText,
        content_text: contentText,
        show_header: Boolean(headerText),
        show_description: Boolean(descriptionText),
        show_cta: Boolean(ctaText),
        updated_at: new Date().toISOString(),
      })
      .eq("id", creativeId)
      .select()
      .single();

    if (updateError || !updatedCreative) {
      throw new Error(updateError?.message || "Failed to update creative");
    }

    return new Response(
      JSON.stringify({ success: true, creative: updatedCreative }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("regenerate-post error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unexpected error" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

