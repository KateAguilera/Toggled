import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { sanitizeUserFacingMessage } from "@/lib/sanitizeUserFacingMessage";
import { supabase } from "@/integrations/supabase/client";
import type { InterpretedContentIdea } from "@/types/interpretContentIdea";
import { interpretToToggledLayoutType } from "@/lib/interpretToToggledLayoutType";
import type { Database } from "@/integrations/supabase/types";

export type CustomPostTone = "promo" | "tips" | "personal";

type BrandSettingsRow = Database["public"]["Tables"]["brand_settings"]["Row"];

type GenerateCreativeAiResponse = {
  success?: boolean;
  html?: string;
  toggled_layout_id?: string;
  toggled_theme_id?: string;
  toggled_fields?: Record<string, unknown>;
  style_profile?: unknown;
  error?: string;
};

function buildBrandProfile(brandSettings: BrandSettingsRow) {
  const preferredText =
    typeof brandSettings.preferred_on_image_text_colour === "string"
      ? brandSettings.preferred_on_image_text_colour.trim()
      : "";
  return {
    name: brandSettings.business_name ?? brandSettings.brand_name,
    primary_color: brandSettings.primary_colour ?? undefined,
    secondary_color: brandSettings.secondary_colour ?? undefined,
    accent_color: brandSettings.primary_colour ?? undefined,
    font_preference: brandSettings.font_family ?? undefined,
    brand_vibe: brandSettings.brand_vibe ?? brandSettings.tone_of_voice ?? undefined,
    tone: brandSettings.tone ?? undefined,
    logo_url: brandSettings.logo_url ?? undefined,
    instagram_handle: brandSettings.instagram_handle ?? undefined,
    ...(preferredText ? { text_color: preferredText } : {}),
  };
}

function toneDirective(tone: CustomPostTone): string {
  switch (tone) {
    case "promo":
      return "Style: promotional, sales-forward tone.\n\n";
    case "tips":
      return "Style: educational tips, helpful expert tone.\n\n";
    case "personal":
      return "Style: warm, personal, behind-the-scenes tone.\n\n";
    default:
      return "";
  }
}

export type CustomPostPhase = "idle" | "interpret" | "persist" | "generate" | "save";

export function useGenerateCustomPostFromIdea() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState<CustomPostPhase>("idle");

  const run = useCallback(
    async (workspaceId: string, idea: string, tone?: CustomPostTone) => {
      const trimmed = idea.trim();
      if (!trimmed) {
        toast({
          title: "Describe your idea",
          description: "Enter what you want to promote or create.",
          variant: "destructive",
        });
        return;
      }

      setLoading(true);
      setPhase("interpret");

      let campaignIdForRollback: string | null = null;

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const session = sessionData.session;
        if (!session) {
          throw new Error("Not authenticated");
        }

        const { data: brandRow, error: brandError } = await supabase
          .from("brand_settings")
          .select("*")
          .eq("workspace_id", workspaceId)
          .maybeSingle();

        if (brandError) {
          throw new Error(`Failed to load brand settings: ${brandError.message}`);
        }
        if (!brandRow) {
          throw new Error("Brand settings not found for this workspace. Complete Brand DNA first.");
        }

        const ideaForModel = tone ? `${toneDirective(tone)}${trimmed}` : trimmed;

        const { data: interpreted, error: interpretError } = await supabase.functions.invoke<InterpretedContentIdea>(
          "interpret-ai-content-idea",
          {
            body: { workspaceId, idea: ideaForModel },
          },
        );

        if (interpretError) {
          throw new Error(interpretError.message || "Failed to interpret your idea");
        }
        if (!interpreted || typeof interpreted.headline !== "string") {
          throw new Error("Invalid response from interpretation service");
        }

        setPhase("persist");

        const campaignTitle =
          interpreted.headline.length > 120 ? `${interpreted.headline.slice(0, 117)}...` : interpreted.headline;

        const { data: campaign, error: campaignInsertError } = await supabase
          .from("campaigns")
          .insert({
            workspace_id: workspaceId,
            title: campaignTitle,
            description: interpreted.subheading || null,
            prompt: trimmed,
            campaign_type: "free-form",
            preset_id: null,
            creative_direction: interpreted.creative_direction || null,
            industry: "general",
            templates_version: "v1",
            social_copy: [],
          })
          .select("id")
          .single();

        if (campaignInsertError || !campaign?.id) {
          throw new Error(campaignInsertError?.message || "Failed to create campaign");
        }
        campaignIdForRollback = campaign.id;

        const toggledLayoutType = interpretToToggledLayoutType(interpreted);

        const { data: creative, error: creativeError } = await supabase
          .from("creatives")
          .insert({
            campaign_id: campaign.id,
            layout_type: toggledLayoutType,
            aspect_ratio: "4:5",
            header_text: interpreted.headline,
            description_text: interpreted.subheading || null,
            cta_text: interpreted.cta_text || null,
            background_source: "ai_generated",
          })
          .select("id")
          .single();

        if (creativeError || !creative?.id) {
          throw new Error(creativeError?.message || "Failed to create creative");
        }

        setPhase("generate");

        const requestBody: Record<string, unknown> = {
          brandProfile: buildBrandProfile(brandRow),
          campaignData: {
            campaign_name: campaignTitle,
            campaign_type: "free-form",
            headline: interpreted.headline,
            subheading: interpreted.subheading || undefined,
            cta_text: interpreted.cta_text || undefined,
          },
          postNumber: 1,
          totalPosts: 1,
          workspaceId,
          layout_type: toggledLayoutType,
          creative_direction: interpreted.creative_direction || undefined,
        };

        const { data: genJson, error: genError } = await supabase.functions.invoke<GenerateCreativeAiResponse>(
          "generate-creative-ai",
          { body: requestBody },
        );

        if (genError) {
          throw new Error(genError.message || "Creative generation request failed");
        }
        if (!genJson || typeof genJson !== "object") {
          throw new Error("No response from creative generator");
        }
        if (!genJson.success || typeof genJson.html !== "string") {
          throw new Error(typeof genJson.error === "string" ? genJson.error : "Creative generation did not return HTML");
        }

        setPhase("save");

        const { error: updateError } = await supabase
          .from("creatives")
          .update({
            ai_html: genJson.html,
            ...(typeof genJson.toggled_layout_id === "string" &&
            genJson.toggled_layout_id.trim() &&
            typeof genJson.toggled_theme_id === "string" &&
            genJson.toggled_theme_id.trim()
              ? {
                  toggled_layout_id: genJson.toggled_layout_id.trim(),
                  toggled_theme_id: genJson.toggled_theme_id.trim(),
                  toggled_fields: (genJson.toggled_fields ?? {}) as Record<string, unknown>,
                }
              : {}),
          })
          .eq("id", creative.id)
          .eq("campaign_id", campaign.id);

        if (updateError) {
          throw new Error(`Failed to save creative: ${updateError.message}`);
        }

        campaignIdForRollback = null;

        toast({
          title: "Creative ready",
          description: "Opening the editor…",
        });

        navigate(`/workspaces/${workspaceId}/campaigns/${campaign.id}/creatives/${creative.id}`);
      } catch (error: unknown) {
        const message = sanitizeUserFacingMessage(
          error instanceof Error ? error.message : "Something went wrong",
        );
        toast({
          title: "Could not create content",
          description: message,
          variant: "destructive",
        });
        if (campaignIdForRollback) {
          const { error: delErr } = await supabase
            .from("campaigns")
            .delete()
            .eq("id", campaignIdForRollback)
            .eq("workspace_id", workspaceId);
          if (delErr) {
            console.error("[useGenerateCustomPostFromIdea] rollback delete campaign failed:", delErr);
          }
        }
      } finally {
        setLoading(false);
        setPhase("idle");
      }
    },
    [navigate, toast],
  );

  return { run, loading, phase };
}
