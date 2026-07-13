/**
 * Shared image classification for brand asset tagging (subject + mood).
 * Used by generate-brand-dna and classify-image-tag edge function.
 */
import { callAnthropicVision } from './anthropic-utils.ts';
import { validateExternalUrl } from './auth-utils.ts';

export const SUBJECT_TAGS = [
  'nail_set',
  'nail_art',
  'nail_closeup',
  'hand_lifestyle',
  'salon_interior',
  'portrait',
  'team_photo',
  'behind_the_scenes',
  'product',
  'product_shelf',
  'reception',
  'context_only',
] as const;

export const MOOD_TAGS = ['minimal', 'bold', 'soft', 'dark'] as const;

export type SubjectTag = (typeof SUBJECT_TAGS)[number];
export type MoodTag = (typeof MOOD_TAGS)[number];

const SUBJECT_SET = new Set<string>(SUBJECT_TAGS);
const MOOD_SET = new Set<string>(MOOD_TAGS);
const SUBJECT_ORDERED_BY_LENGTH = [...SUBJECT_TAGS].sort((a, b) => b.length - a.length);

const DEFAULT_TAGS: [SubjectTag, MoodTag] = ['context_only', 'minimal'];

const CLASSIFY_IMAGE_PROMPT = `You classify nail/beauty brand photos for social campaigns.

Reply with ONLY a JSON array of exactly two strings, nothing else — no markdown, no explanation:
["subject_tag", "mood_tag"]

Subject tags (pick exactly one):
- nail_set — finished set of nails, standard shot
- nail_art — nails with detailed art or design
- nail_closeup — extreme close up, one or two nails
- hand_lifestyle — hand in lifestyle context: flowers, coffee, outfit, outdoors
- salon_interior — workspace, chair, desk, salon environment
- portrait — one person or model is the main subject; nails are not the clear focus
- team_photo — multiple staff/clients/team members are the main subject
- behind_the_scenes — nail tech working or in-process care where hands/nails are clearly visible
- product — one polish, tool, nail product, or packaging item
- product_shelf — product shelf, retail display, polish bottles, tools, gift card, card, phone, or packaging collection
- reception — reception desk, booking desk, treatment table, waiting area, or front-of-salon scene
- context_only — general business, salon, lifestyle, promo, or environment image where nail work is not the clear subject

Mood tags (pick exactly one):
- minimal — clean, neutral, simple
- bold — high contrast, bright, statement
- soft — pastel, light, dreamy
- dark — moody, deep tones, dramatic

Example response:
["nail_art","dark"]`;

function normalizeTagToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/-/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

function extractJsonArray(text: string): unknown | null {
  const trimmed = text.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf('[');
  const end = candidate.lastIndexOf(']');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

function validateSubjectMoodPair(parsed: unknown): [SubjectTag, MoodTag] | null {
  if (!Array.isArray(parsed) || parsed.length < 2) return null;
  const s = normalizeTagToken(String(parsed[0] ?? ''));
  const m = normalizeTagToken(String(parsed[1] ?? ''));
  if (!SUBJECT_SET.has(s) || !MOOD_SET.has(m)) return null;
  return [s as SubjectTag, m as MoodTag];
}

/** Single-token legacy exclusion markers or two-tag pairs from URL guess. */
function heuristicTagsFromUrl(imageUrl: string): string[] {
  const urlLower = imageUrl.toLowerCase();
  if (/style[_-]?reference|moodboard|instagram|ig-post|feed-post/.test(urlLower)) {
    return ['style_reference'];
  }
  if (/logo|wordmark|banner|branding/.test(urlLower)) {
    return ['logo_or_ad'];
  }
  if (/product|polish|bottle|tool/.test(urlLower)) {
    return ['product_shelf', 'minimal'];
  }
  if (/team|staff|group/.test(urlLower)) {
    return ['team_photo', 'soft'];
  }
  if (/reception|desk|booking|front/.test(urlLower)) {
    return ['reception', 'minimal'];
  }
  if (/salon|interior|shop|studio|chair|table/.test(urlLower)) {
    return ['salon_interior', 'minimal'];
  }
  return ['context_only', 'minimal'];
}

function normalizeHeuristicTags(heuristic: string[]): string[] {
  if (heuristic.length === 1) {
    const t = heuristic[0];
    if (t === 'style_reference' || t === 'logo_or_ad') return [t];
    return [...DEFAULT_TAGS];
  }
  if (heuristic.length >= 2) return [heuristic[0]!, heuristic[1]!];
  return [...DEFAULT_TAGS];
}

/**
 * Classify image into [subject, mood] tags (new taxonomy).
 * On vision failure, uses URL heuristics; may return a single legacy exclusion token.
 */
export async function classifyImageTag(imageUrl: string, apiKey: string): Promise<string[]> {
  try {
    validateExternalUrl(imageUrl);

    const response = await callAnthropicVision({
      apiKey,
      model: 'gpt-4o-mini',
      userContent: [
        { type: 'text', text: CLASSIFY_IMAGE_PROMPT },
        { type: 'image', url: imageUrl },
      ],
      maxTokens: 128,
    });

    const parsed = extractJsonArray(response ?? '');
    const pair = validateSubjectMoodPair(parsed);
    if (pair) return [pair[0], pair[1]];

    const rawLine = (response?.trim() ?? '').toLowerCase();
    const normalized = rawLine.replace(/-/g, '_');
    // Recover partial matches from prose (longest subject first avoids substring traps)
    for (const s of SUBJECT_ORDERED_BY_LENGTH) {
      if (normalized.includes(s)) {
        for (const mood of MOOD_TAGS) {
          if (normalized.includes(mood)) return [s, mood];
        }
      }
    }
    const heuristic = heuristicTagsFromUrl(imageUrl);
    return normalizeHeuristicTags(heuristic);
  } catch (err) {
    console.error('[classifyImageTag] error:', err);
    const heuristic = heuristicTagsFromUrl(imageUrl);
    return normalizeHeuristicTags(heuristic);
  }
}
