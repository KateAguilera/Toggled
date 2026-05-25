import { supabase } from "@/integrations/supabase/client";
import { BrandSettings } from "@/types/brandDNA";

export interface WorkspaceRecord {
  id: string;
  name: string;
  owner_id: string;
  website_url?: string | null;
  created_at?: string;
  /** Present on full workspace rows; omitted in some API shapes — treat missing as not completed. */
  onboarding_completed?: boolean;
}

export interface CreateWorkspacePayload {
  name: string;
  /** When omitted or empty, workspace is created without scraping (onboarding will collect brand details). */
  website_url?: string;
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
    const { data, error } = await supabase.functions.invoke(
      "create-workspace-with-scrape",
      { body: payload }
    );

    if (error) {
      return {
        success: false,
        message: error.message || "Edge function call failed",
        workspace: null,
        brandSettings: null,
        warnings: [],
      };
    }

    const result = data as CreateWorkspaceResponse | null;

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
