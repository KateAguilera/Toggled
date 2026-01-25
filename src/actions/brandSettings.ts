import { callEdgeFunction } from "@/actions/edgeFunctions";
import { BrandSettings } from "@/types/brandDNA";

export interface BrandSettingsPayload {
  brand_name: string;
  tone_of_voice: string | null;
  summary: string | null;
  logo_url: string | null;
  primary_colour: string | null;
  secondary_colour: string | null;
  audience: string | null;
  colours: string[];
  values: string[];
  content_examples?: string[];
}

interface UpdateBrandSettingsResponse {
  success: boolean;
  brandSettings: BrandSettings | null;
}

export async function updateBrandSettings(
  workspaceId: string,
  payload: BrandSettingsPayload
): Promise<BrandSettings | null> {
  try {
    const response = await callEdgeFunction<UpdateBrandSettingsResponse>("update-brand-settings", {
      workspace_id: workspaceId,
      ...payload,
    });

    return response?.brandSettings ?? null;
  } catch (error: any) {
    console.error("updateBrandSettings error:", error);
    // Re-throw so the UI can handle it with toast
    throw new Error(error.message || "Failed to update brand settings");
  }
}


