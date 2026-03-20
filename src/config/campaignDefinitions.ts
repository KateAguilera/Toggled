import { supabase } from "@/integrations/supabase/client";

export type CampaignDefinitionCategory = "seasonal" | "evergreen" | "promotional";

export interface CampaignDefinitionCreative {
  layout_type: string;
  role: "teaser" | "offer" | "reminder" | "hero" | "closer";
  defaultHeader: string;
  defaultDescription: string;
  defaultCta: string;
  defaultContent?: string;
}

export interface CampaignDefinition {
  id: string;
  title: string;
  description: string;
  category: CampaignDefinitionCategory;
  active_window: string | null;
  priority: number;
  creatives: CampaignDefinitionCreative[];
  ai_prompt: string;
  created_at?: string;
  updated_at?: string;
}

type CampaignDefinitionRow = Omit<CampaignDefinition, "creatives"> & {
  creatives: unknown;
};

function normalizeCampaignDefinition(row: CampaignDefinitionRow): CampaignDefinition {
  return {
    ...row,
    creatives: Array.isArray(row.creatives)
      ? (row.creatives as CampaignDefinitionCreative[])
      : [],
  };
}

/**
 * Format active_window daterange for display (e.g. "Apr 5 – May 5, 2026").
 * Returns null if active_window is null or unparseable.
 */
export function formatActiveWindowLabel(activeWindow: string | null): string | null {
  if (!activeWindow) return null;

  const match = activeWindow.match(/^[\[\(]([^,]*),([^)\]]*)[\)\]]$/);
  if (!match) return null;

  const [, rawStart, rawEnd] = match;
  if (!rawStart || !rawEnd) return null;

  try {
    const start = new Date(`${rawStart}T00:00:00.000Z`);
    const end = new Date(`${rawEnd}T00:00:00.000Z`);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;

    const fmt = (d: Date) =>
      d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return `Best time to post: ${fmt(start)} – ${fmt(end)}`;
  } catch {
    return null;
  }
}

function isCampaignDefinitionActive(activeWindow: string | null, now = new Date()): boolean {
  if (!activeWindow) return true;

  const match = activeWindow.match(/^([\[\(])([^,]*),([^)\]]*)([\)\]])$/);
  if (!match) return true;

  const [, startBoundary, rawStart, rawEnd, endBoundary] = match;
  const start = rawStart ? new Date(`${rawStart}T00:00:00.000Z`) : null;
  const end = rawEnd ? new Date(`${rawEnd}T00:00:00.000Z`) : null;

  if (start) {
    const startsBeforeNow = startBoundary === "[" ? now >= start : now > start;
    if (!startsBeforeNow) return false;
  }

  if (end) {
    const endsAfterNow = endBoundary === "]" ? now <= end : now < end;
    if (!endsAfterNow) return false;
  }

  return true;
}

export async function fetchCampaignDefinitions(): Promise<CampaignDefinition[]> {
  const { data, error } = await supabase
    .from("campaign_definitions")
    .select("id, title, description, category, active_window, priority, creatives, ai_prompt, created_at, updated_at")
    .order("priority", { ascending: false })
    .order("title", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch campaign definitions: ${error.message}`);
  }

  return (data ?? []).map((row) => normalizeCampaignDefinition(row as CampaignDefinitionRow));
}

export async function fetchCampaignDefinitionBySlug(slug: string): Promise<CampaignDefinition | null> {
  const { data, error } = await supabase
    .from("campaign_definitions")
    .select("id, title, description, category, active_window, priority, creatives, ai_prompt, created_at, updated_at")
    .eq("id", slug)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch campaign definition: ${error.message}`);
  }

  return data ? normalizeCampaignDefinition(data as CampaignDefinitionRow) : null;
}
