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

export interface CreateWorkspaceResponse {
  success: boolean;
  message: string;
  workspace: WorkspaceRecord | null;
  brandSettings: BrandSettings | null;
  warnings: string[];
  scraped_images?: { src: string; alt: string }[];
  potential_logos?: string[];
}

export async function createWorkspaceWithScrape(
  payload: CreateWorkspacePayload
): Promise<CreateWorkspaceResponse> {
  try {
    const result = await callEdgeFunction<CreateWorkspaceResponse>(
      "create-workspace-with-scrape",
      payload
    );

    return {
      success: result?.success ?? false,
      message: result?.message ?? "Unknown response from server",
      workspace: result?.workspace ?? null,
      brandSettings: result?.brandSettings ?? null,
      warnings: Array.isArray(result?.warnings) ? result.warnings : [],
      scraped_images: result?.scraped_images ?? [],
      potential_logos: result?.potential_logos ?? [],
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create workspace";
    return {
      success: false,
      message,
      workspace: null,
      brandSettings: null,
      warnings: [],
    };
  }
}
