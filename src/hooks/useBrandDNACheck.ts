import { useWorkspace } from "@/contexts/WorkspaceContext";

/**
 * Hook to check if Brand DNA exists for the current workspace
 * Returns whether Brand DNA is available (has brand_settings with essential data)
 * 
 * Uses brandSettings from WorkspaceContext instead of making separate DB queries.
 */
export function useBrandDNACheck() {
  const { brandSettings, loading } = useWorkspace();

  // Check if brand settings has any essential data
  const hasBrandDNA = Boolean(
    brandSettings && (
      brandSettings.brand_name ||
      (Array.isArray(brandSettings.colours) && brandSettings.colours.length > 0) ||
      (Array.isArray(brandSettings.values) && brandSettings.values.length > 0) ||
      (brandSettings.tone_of_voice && brandSettings.tone_of_voice.trim().length > 0) ||
      (brandSettings.summary && brandSettings.summary.trim().length > 0)
    )
  );

  return { hasBrandDNA, loading };
}
