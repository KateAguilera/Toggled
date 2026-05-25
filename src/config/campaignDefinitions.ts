import { supabase } from "@/integrations/supabase/client";

export type CampaignDefinitionCategory = "seasonal" | "evergreen" | "promotional";

export interface CampaignDefinitionCreative {
  layout_type: string;
  /** Preset-defined role label (stored in DB JSON; not limited to a fixed union). */
  role: string;
  defaultHeader: string;
  defaultDescription: string;
  defaultCta: string;
  defaultContent?: string;
  /** Optional image tag order for this creative; overrides campaign-title tag ordering in generate-campaign. */
  preferred_tags?: string[];
  /**
   * When set to 1 or 2, generate-campaign picks that many images from the pool without parsing `layout_type`.
   * 1 → `background_image_url` only; 2 → `image_a_url` + `image_b_url`.
   */
  image_slots?: 1 | 2;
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
  creative_direction?: string | null;
  creates_label?: string | null;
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

/** True when `active_window` includes `now` (inclusive/exclusive per bracket semantics). */
export function isCampaignDefinitionActive(activeWindow: string | null, now = new Date()): boolean {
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

/**
 * True when the definition window has a start date in the future (campaign not yet “live”).
 * Expired windows (end before now) return false.
 */
export function isCampaignDefinitionUpcoming(activeWindow: string | null, now = new Date()): boolean {
  if (!activeWindow) return false;

  const match = activeWindow.match(/^([\[\(])([^,]*),([^)\]]*)([\)\]])$/);
  if (!match) return false;

  const [, startBoundary, rawStart] = match;
  const rawStartTrim = rawStart?.trim() ?? "";
  if (!rawStartTrim) return false;

  const start = new Date(`${rawStartTrim}T00:00:00.000Z`);
  if (isNaN(start.getTime())) return false;

  const startsBeforeNow = startBoundary === "[" ? now >= start : now > start;
  if (!startsBeforeNow) return true;

  // Window has started — "upcoming" only before start; treat active or expired as not upcoming.
  return false;
}

/** Short range like "Jun — Aug" for card footers; null if unparseable. */
export function formatActiveWindowRangeShort(activeWindow: string | null): string | null {
  if (!activeWindow) return null;
  const match = activeWindow.match(/^[\[\(]([^,]*),([^)\]]*)[\)\]]$/);
  if (!match) return null;
  const [, rawStart, rawEnd] = match;
  if (!rawStart?.trim() || !rawEnd?.trim()) return null;
  try {
    const start = new Date(`${rawStart.trim()}T00:00:00.000Z`);
    const end = new Date(`${rawEnd.trim()}T00:00:00.000Z`);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;
    const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short" }).toLowerCase();
    return `${fmt(start)} — ${fmt(end)}`;
  } catch {
    return null;
  }
}

export async function fetchCampaignDefinitions(): Promise<CampaignDefinition[]> {
  const { data, error } = await supabase
    .from("campaign_definitions")
    .select("id, title, description, category, active_window, priority, creatives, ai_prompt, creative_direction, creates_label, created_at, updated_at")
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
    .select("id, title, description, category, active_window, priority, creatives, ai_prompt, creative_direction, creates_label, created_at, updated_at")
    .eq("id", slug)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch campaign definition: ${error.message}`);
  }

  return data ? normalizeCampaignDefinition(data as CampaignDefinitionRow) : null;
}
