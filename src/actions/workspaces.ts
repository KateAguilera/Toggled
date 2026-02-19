import { callEdgeFunction } from "@/actions/edgeFunctions";
import { BrandSettings } from "@/types/brandDNA";

export interface WorkspaceRecord {
  id: string;
  name: string;
  owner_id: string;
  website_url?: string | null;
  created_at?: string;
}

export interface CreateWorkspacePayload {
  name: string;
  website_url: string;
}

export interface BusinessDataResponse {
  instagram_handle: string | null;
  booking: {
    method: string | null;
    url: string | null;
    phone: string | null;
  };
  services: Array<{ name: string; price: string }>;
  vibe: string | null;
  tagline: string | null;
  brand_values: string[];
  brand_aesthetic: string[];
}

export interface CreateWorkspaceResponse {
  success: boolean;
  message: string;
  workspace: WorkspaceRecord | null;
  brandSettings: BrandSettings | null;
  warnings: string[];
  scraped_images?: { src: string; alt: string }[];
  potential_logos?: string[];
  fonts?: string[];
  business_data?: BusinessDataResponse | null;
}

export async function createWorkspaceWithScrape(
  payload: CreateWorkspacePayload
): Promise<CreateWorkspaceResponse> {
  try {
    console.log("[createWorkspaceWithScrape] Calling edge function with:", payload);
    
    const result = await callEdgeFunction<CreateWorkspaceResponse>(
      "create-workspace-with-scrape",
      payload
    );

    console.log("[createWorkspaceWithScrape] Received result:", result);

    // Ensure we always return the expected structure
    const response = {
      success: result?.success ?? false,
      message: result?.message ?? "Unknown response from server",
      workspace: result?.workspace ?? null,
      brandSettings: result?.brandSettings ?? null,
      warnings: Array.isArray(result?.warnings) ? result.warnings : [],
      scraped_images: result?.scraped_images ?? [],
      potential_logos: result?.potential_logos ?? [],
      fonts: result?.fonts ?? [],
      business_data: result?.business_data ?? null,
    };

    console.log("[createWorkspaceWithScrape] Returning normalized response:", response);
    console.log("[createWorkspaceWithScrape] Images count:", response.scraped_images?.length);
    return response;
  } catch (error: any) {
    // If the edge function throws or returns an error, wrap it in the expected structure
    console.error("[createWorkspaceWithScrape] Caught error:", error);
    const errorResponse = {
      success: false,
      message: error.message || "Failed to create workspace",
      workspace: null,
      brandSettings: null,
      warnings: [],
    };
    console.log("[createWorkspaceWithScrape] Returning error response:", errorResponse);
    return errorResponse;
  }
}

