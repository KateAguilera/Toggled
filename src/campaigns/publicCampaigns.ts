import type { PublicCampaignDefinition } from '@/types/publicCampaign';
import { supabase } from '@/integrations/supabase/client';

/**
 * Simple registry for now (explicit allowlist).
 * Later we can add a manifest file under /public/Campaigns/manifest.json.
 */
export const PUBLIC_CAMPAIGN_IDS = ['new-client-starter', 'design-system'] as const;
export type PublicCampaignId = (typeof PUBLIC_CAMPAIGN_IDS)[number];

const templateSvgCache = new Map<string, string>();
const templateSvgInflight = new Map<string, Promise<string>>();

const templateJsonCache = new Map<string, unknown>();
const templateJsonInflight = new Map<string, Promise<unknown>>();

/** In-memory cache for DB overrides so we don't query every render */
const templateOverrideCache = new Map<string, unknown>();
let templateOverridesLoaded = false;

export function listPublicCampaignIds(): PublicCampaignId[] {
  return [...PUBLIC_CAMPAIGN_IDS];
}

/**
 * Clear all in-memory template caches so the next load fetches fresh data
 * from disk / DB. Call this when mounting the design-system preview page
 * to ensure file changes on disk are always picked up.
 */
export function clearAllTemplateCaches(): void {
  templateJsonCache.clear();
  templateOverrideCache.clear();
  templateOverridesLoaded = false;
}

export async function loadPublicCampaignDefinition(
  id: PublicCampaignId | string,
): Promise<PublicCampaignDefinition> {
  const res = await fetch(`/Campaigns/${id}/campaign.json`, { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`Failed to load campaign.json for ${id} (HTTP ${res.status})`);
  }
  return (await res.json()) as PublicCampaignDefinition;
}

export async function loadPublicTemplateSvg(url: string): Promise<string> {
  const cached = templateSvgCache.get(url);
  if (cached) return cached;

  const inflight = templateSvgInflight.get(url);
  if (inflight) return inflight;

  const request = fetch(url)
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to load SVG (HTTP ${res.status})`);
      }
      const text = await res.text();
      templateSvgCache.set(url, text);
      return text;
    })
    .finally(() => {
      templateSvgInflight.delete(url);
    });

  templateSvgInflight.set(url, request);
  return request;
}

/**
 * Load all template overrides from the DB into the in-memory cache.
 * Called once lazily — subsequent calls are no-ops.
 */
export async function loadAllTemplateOverrides(): Promise<void> {
  if (templateOverridesLoaded) return;
  try {
    const { data, error } = await (supabase as any)
      .from('template_layout_overrides')
      .select('template_id, template_json');
    if (error) {
      console.warn('[publicCampaigns] Failed to load template overrides:', error.message);
      return;
    }
    if (data && Array.isArray(data)) {
      for (const row of data) {
        templateOverrideCache.set(row.template_id, row.template_json);
      }
    }
    templateOverridesLoaded = true;
  } catch (e) {
    console.warn('[publicCampaigns] Failed to load template overrides:', e);
  }
}

/**
 * Get a single template override from the in-memory cache (must call
 * loadAllTemplateOverrides first for the cache to be populated).
 */
export function getTemplateOverride<T = unknown>(templateId: string): T | null {
  const cached = templateOverrideCache.get(templateId);
  return cached ? (cached as T) : null;
}

/**
 * Update the in-memory override cache after a save so subsequent renders
 * see the latest version without re-fetching from the DB.
 */
export function setTemplateOverrideCache(templateId: string, json: unknown): void {
  templateOverrideCache.set(templateId, json);
  // Also bust the static-file JSON cache so loadPublicTemplateJson
  // will pick up the override next time.
  for (const [url] of templateJsonCache) {
    // Remove any cached entry whose URL contains this template's id
    // (e.g. /Campaigns/design-system/templates/layout_offer.template.json)
    if (url.includes(templateId)) {
      templateJsonCache.delete(url);
    }
  }
}

export async function loadPublicTemplateJson<T = unknown>(url: string): Promise<T> {
  const cached = templateJsonCache.get(url);
  if (cached) return cached as T;

  const inflight = templateJsonInflight.get(url);
  if (inflight) return inflight as Promise<T>;

  const request = fetch(url, { cache: 'no-cache' })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to load template JSON (HTTP ${res.status})`);
      }
      const json = (await res.json()) as T;
      templateJsonCache.set(url, json);
      return json;
    })
    .finally(() => {
      templateJsonInflight.delete(url);
    });

  templateJsonInflight.set(url, request);
  return request;
}

export function prefetchPublicTemplateSvgs(urls: string[]) {
  const uniqueUrls = Array.from(new Set(urls)).filter(Boolean);
  if (uniqueUrls.length === 0) return;
  uniqueUrls.forEach((url) => {
    if (templateSvgCache.has(url) || templateSvgInflight.has(url)) return;
    loadPublicTemplateSvg(url).catch(() => {
      // Ignore prefetch errors; on-demand load will handle retries.
    });
  });
}


