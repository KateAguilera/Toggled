import { callEdgeFunction } from "@/actions/edgeFunctions";
import { supabase } from "@/integrations/supabase/client";

export interface BrandKit {
  id: string;
  workspace_id: string;
  handle: string | null;
  location_enabled: boolean | null;
  location_text: string | null;
  booking_method: string | null;
  booking_url: string | null;
  services: unknown;
  vibe: string | null;
}

export interface BrandKitPayload {
  handle?: string | null;
  location_enabled?: boolean;
  location_text?: string | null;
  booking_method?: string | null;
  booking_url?: string | null;
  services?: unknown;
  vibe?: string | null;
}

interface UpdateBrandKitResponse {
  success: boolean;
  brandKit: BrandKit | null;
}

export async function updateBrandKit(
  workspaceId: string,
  payload: BrandKitPayload
): Promise<BrandKit | null> {
  try {
    const response = await callEdgeFunction<UpdateBrandKitResponse>("update-brand-kit", {
      workspace_id: workspaceId,
      ...payload,
    });
    return response?.brandKit ?? null;
  } catch (error: any) {
    console.error("updateBrandKit error:", error);
    throw new Error(error.message || "Failed to update brand kit");
  }
}

export async function getBrandKit(workspaceId: string): Promise<BrandKit | null> {
  const { data, error } = await supabase
    .from("brand_kit")
    .select("*")
    .eq("workspace_id", workspaceId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw error;
  }

  return data as BrandKit;
}

