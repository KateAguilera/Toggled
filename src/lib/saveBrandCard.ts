import type { SupabaseClient } from "@supabase/supabase-js";
import type { Json } from "@/integrations/supabase/types";
import type { BrandCard } from "@/lib/brandCard";

type BrandCardInputSource = "style_preset" | "website" | "manual" | "user_confirmed" | "user_edit";
type BrandCardDatabaseSource =
  | "legacy_style_profile_cache"
  | "brand_settings_fallback"
  | "safe_defaults"
  | "user_confirmed"
  | "user_edit";

function resolveBrandCardDatabaseSource(source: BrandCardInputSource): BrandCardDatabaseSource {
  if (source === "user_edit") return "user_edit";
  if (source === "user_confirmed") return "user_confirmed";
  return "user_confirmed";
}

export async function saveCanonicalBrandCard(
  supabase: SupabaseClient,
  params: {
    workspaceId: string;
    card: BrandCard;
    confirmedAt: string | null;
    source: BrandCardInputSource;
  },
): Promise<{ error: Error | null }> {
  const updatedAt = new Date().toISOString();
  const databaseSource = resolveBrandCardDatabaseSource(params.source);
  const card = {
    ...params.card,
    timestamps: {
      ...params.card.timestamps,
      updatedAt,
      confirmedAt: params.confirmedAt,
    },
    metadata: {
      ...params.card.metadata,
      confirmed: Boolean(params.confirmedAt),
      confirmedAt: params.confirmedAt,
      updatedAt,
      source: params.card.metadata.source ?? params.source,
      sourceKind: params.source,
      brandCardSourceColumn: databaseSource,
    },
  };

  const { error } = await supabase.from("brand_assets").upsert(
    {
      workspace_id: params.workspaceId,
      brand_card: card as unknown as Json,
      brand_card_confirmed_at: params.confirmedAt,
      brand_card_derived_at: updatedAt,
      brand_card_source: databaseSource,
    },
    { onConflict: "workspace_id" },
  );

  return { error: error ? new Error(error.message) : null };
}
