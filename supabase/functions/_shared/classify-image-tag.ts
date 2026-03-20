/**
 * Shared image classification logic for brand asset tagging.
 * Used by generate-brand-dna and classify-image-tag edge function.
 */
import { callAnthropicVision } from './anthropic-utils.ts';
import { validateExternalUrl } from './auth-utils.ts';

const VALID_IMAGE_TAGS = new Set([
  'nail_set', 'nail_set_pastel', 'nail_set_dark', 'nail_set_bold',
  'salon_interior', 'lifestyle', 'product', 'logo_or_ad',
]);

const CLASSIFY_IMAGE_PROMPT = `Classify this image into exactly ONE of these tags. Reply with only the tag, nothing else.

- nail_set — close-up of nails on a hand
- nail_set_pastel — close-up of nails, light/pastel colours
- nail_set_dark — close-up of nails, dark/moody colours
- nail_set_bold — close-up of nails, bright/bold colours
- salon_interior — inside of a nail or beauty salon
- lifestyle — atmospheric, editorial, hands/people without nail focus
- product — polish bottles, tools, accessories
- logo_or_ad — logos, banners, ads, third-party branding`;

export async function classifyImageTag(imageUrl: string, anthropicApiKey: string): Promise<string> {
  try {
    validateExternalUrl(imageUrl);

    const response = await callAnthropicVision({
      apiKey: anthropicApiKey,
      userContent: [
        { type: 'text', text: CLASSIFY_IMAGE_PROMPT },
        { type: 'image', url: imageUrl },
      ],
      maxTokens: 64,
    });

    const raw = (response?.trim() ?? '').toLowerCase();
    // Normalize: hyphens to underscores, " or " to "_or_" so "logo-or-ad" and "logo or ad" match
    const normalized = raw.replace(/-/g, '_').replace(/\s+or\s+/g, '_or_');
    const firstWord = raw.split(/[\s,.:]+/)[0] ?? '';
    const tag = firstWord.replace(/[^a-z0-9_]/g, '');

    if (VALID_IMAGE_TAGS.has(tag)) return tag;
    // Check normalized string for tags (handles "logo-or-ad" -> "logo_or_ad")
    if (normalized.includes('nail_set_pastel')) return 'nail_set_pastel';
    if (normalized.includes('nail_set_dark')) return 'nail_set_dark';
    if (normalized.includes('nail_set_bold')) return 'nail_set_bold';
    if (normalized.includes('nail_set')) return 'nail_set';
    if (normalized.includes('salon_interior')) return 'salon_interior';
    if (normalized.includes('logo_or_ad')) return 'logo_or_ad';
    if (normalized.includes('product')) return 'product';
    if (normalized.includes('lifestyle')) return 'lifestyle';
    return 'lifestyle';
  } catch (err) {
    console.error('[classifyImageTag] error:', err);
    // When Vision fails (e.g. URL not fetchable by Anthropic), infer from URL path
    const urlLower = imageUrl.toLowerCase();
    if (/logo|wordmark|banner|branding/.test(urlLower)) return 'logo_or_ad';
    if (/product|polish|bottle|tool/.test(urlLower)) return 'product';
    if (/salon|interior|shop/.test(urlLower)) return 'salon_interior';
    return 'lifestyle';
  }
}
