import type { PublicCampaignDefinition } from '@/types/publicCampaign';

/**
 * Simple registry for now (explicit allowlist).
 * Later we can add a manifest file under /public/Campaigns/manifest.json.
 */
export const PUBLIC_CAMPAIGN_IDS = ['new-client-starter'] as const;
export type PublicCampaignId = (typeof PUBLIC_CAMPAIGN_IDS)[number];

const templateSvgCache = new Map<string, string>();
const templateSvgInflight = new Map<string, Promise<string>>();

export function listPublicCampaignIds(): PublicCampaignId[] {
  return [...PUBLIC_CAMPAIGN_IDS];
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


