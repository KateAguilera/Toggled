// Quarantined 2026-06-30: reference-image extraction was removed from default onboarding.
// Enum font classification is retained intact for website assets and a future inspiration step.
import { callAnthropicVision, type AnthropicContentBlock } from './anthropic-utils.ts';
import { FONT_FAMILIES, isBrandCardFontId, type BrandCardFontId } from './brand-card.ts';

export const FONT_CLASSIFIER_MODEL = 'gpt-5.4-nano';
export const FONT_CLASSIFIER_FALLBACK_FONT_ID: BrandCardFontId = 'font_dm_sans';
export const FONT_CLASSIFIER_MIN_CONFIDENCE = 40;

export type FontClassification = {
  headingFontId: BrandCardFontId;
  labelFontId: BrandCardFontId;
  bodyFontId: BrandCardFontId;
  headingConfidence: number;
  labelConfidence: number;
  bodyConfidence: number;
  fallbackUsed: boolean;
  repairedFields: string[];
  perImage?: FontClassification[];
  reconciliationReasons?: {
    headingFontId: string;
    labelFontId: string;
    bodyFontId: string;
  };
};

const FONT_FAMILY_IDS = Object.keys(FONT_FAMILIES);
const FONT_ID_CATEGORY: Record<BrandCardFontId, string> = {
  font_inter: 'clean_sans',
  font_dm_sans: 'clean_sans',
  font_playfair: 'editorial_serif',
  font_bebas: 'condensed_sans',
  font_poppins: 'geometric_sans',
  font_nunito: 'rounded_sans',
  font_cormorant: 'editorial_serif',
  font_montserrat: 'geometric_sans',
  font_oswald: 'condensed_sans',
};
const FONT_SLOT_KEYS = ['headingFontId', 'labelFontId', 'bodyFontId'] as const;
const CONFIDENCE_KEYS = {
  headingFontId: 'headingConfidence',
  labelFontId: 'labelConfidence',
  bodyFontId: 'bodyConfidence',
} as const;

const FONT_NAME_TO_ID: Record<string, BrandCardFontId> = Object.fromEntries(
  Object.entries(FONT_FAMILIES).map(([id, family]) => [normalizeFontName(family), id]),
) as Record<string, BrandCardFontId>;

export const FONT_CLASSIFIER_SYSTEM = `You classify visible typography into Toggled brand-card font enum ids.

Rules:
- Return only raw JSON, with no markdown and no explanation.
- Font fields must contain enum ids only.
- Never output a free-text font family name in any field.
- If the visible typography does not closely match any allowed enum id, use font_dm_sans for that field and set fallbackUsed to true.
- Ignore social UI, carousel counters, repost/source overlays, publication marks, and creator profile labels. Classify the brand's own designed typography only.
- If a heading uses an editorial high-contrast serif, prefer font_playfair unless font_cormorant is visibly closer.
- If labels/body use clean neutral sans typography, prefer font_montserrat for tracked caps and font_dm_sans for sentence/body sans.

Allowed enum ids and reference families:
${Object.entries(FONT_FAMILIES).map(([id, family]) => `- ${id}: ${family}`).join('\n')}`;

export const FONT_CLASSIFIER_USER_PROMPT = `Analyze the visible text in these brand/style reference images.

Return this exact JSON object:
{
  "headingFontId": "one allowed enum id",
  "labelFontId": "one allowed enum id",
  "bodyFontId": "one allowed enum id",
  "headingConfidence": 0,
  "labelConfidence": 0,
  "bodyConfidence": 0,
  "fallbackUsed": false
}

Only use these enum ids:
${FONT_FAMILY_IDS.join(', ')}

Definitions:
- headingFontId: dominant headline/title typography.
- labelFontId: small labels, tracked caps, CTA labels, navigation-style text.
- bodyFontId: paragraph/body/subtitle typography.
- Confidence values are integers from 0 to 100.
- fallbackUsed is true if any font slot had no close match and was set to font_dm_sans.

Return JSON only.`;

function normalizeFontName(value: string): string {
  return value.trim().toLowerCase().replace(/['"]/g, '').replace(/[^a-z0-9]+/g, ' ');
}

function clampConfidence(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function stripMarkdownCodeFences(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function extractJsonObjectCandidate(text: string): string | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  return text.slice(start, end + 1);
}

export function repairFontFamilyId(value: unknown): {
  fontId: BrandCardFontId;
  repaired: boolean;
  fallback: boolean;
} {
  if (isBrandCardFontId(value)) {
    return { fontId: value, repaired: false, fallback: false };
  }

  if (typeof value === 'string') {
    const normalized = normalizeFontName(value);
    const repaired = FONT_NAME_TO_ID[normalized];
    if (repaired) {
      return { fontId: repaired, repaired: true, fallback: false };
    }
  }

  return { fontId: FONT_CLASSIFIER_FALLBACK_FONT_ID, repaired: true, fallback: true };
}

export function normalizeFontClassification(raw: unknown): FontClassification {
  const obj = typeof raw === 'string'
    ? JSON.parse(extractJsonObjectCandidate(stripMarkdownCodeFences(raw)) ?? stripMarkdownCodeFences(raw))
    : raw;

  const record = obj != null && typeof obj === 'object' && !Array.isArray(obj)
    ? obj as Record<string, unknown>
    : {};

  const slots = [
    ['headingFontId', record.headingFontId, clampConfidence(record.headingConfidence)],
    ['labelFontId', record.labelFontId, clampConfidence(record.labelConfidence)],
    ['bodyFontId', record.bodyFontId, clampConfidence(record.bodyConfidence)],
  ] as const;

  const repairedFields: string[] = [];
  let fallbackUsed = record.fallbackUsed === true;
  const repaired = Object.fromEntries(slots.map(([key, value, confidence]) => {
    const result = repairFontFamilyId(value);
    if (result.repaired || confidence < FONT_CLASSIFIER_MIN_CONFIDENCE) repairedFields.push(key);
    if (result.fallback || confidence < FONT_CLASSIFIER_MIN_CONFIDENCE) fallbackUsed = true;
    if (confidence < FONT_CLASSIFIER_MIN_CONFIDENCE) return [key, FONT_CLASSIFIER_FALLBACK_FONT_ID];
    return [key, result.fontId];
  })) as Pick<FontClassification, 'headingFontId' | 'labelFontId' | 'bodyFontId'>;

  return {
    ...repaired,
    headingConfidence: clampConfidence(record.headingConfidence),
    labelConfidence: clampConfidence(record.labelConfidence),
    bodyConfidence: clampConfidence(record.bodyConfidence),
    fallbackUsed,
    repairedFields,
  };
}

function confidenceForSlot(classification: FontClassification, slot: typeof FONT_SLOT_KEYS[number]): number {
  return classification[CONFIDENCE_KEYS[slot]];
}

type FontVote = {
  fontId: BrandCardFontId;
  category: string;
  confidence: number;
};

function strictlyHighestBy<T>(
  items: T[],
  score: (item: T) => number,
): T | null {
  let winner: T | null = null;
  let winnerScore = -Infinity;
  let tied = false;
  for (const item of items) {
    const itemScore = score(item);
    if (itemScore > winnerScore) {
      winner = item;
      winnerScore = itemScore;
      tied = false;
    } else if (itemScore === winnerScore) {
      tied = true;
    }
  }
  return tied ? null : winner;
}

function singleStrongestFallback(votes: FontVote[], reasonPrefix: string): {
  fontId: BrandCardFontId;
  confidence: number;
  fallback: boolean;
  reason: string;
} {
  const strongest = strictlyHighestBy(votes, (vote) => vote.confidence);
  if (strongest) {
    return {
      fontId: strongest.fontId,
      confidence: strongest.confidence,
      fallback: reasonPrefix === 'single_strongest_low_confidence',
      reason: `${reasonPrefix}:${strongest.fontId}:${strongest.confidence}`,
    };
  }

  return {
    fontId: FONT_CLASSIFIER_FALLBACK_FONT_ID,
    confidence: 0,
    fallback: true,
    reason: `tie_no_clear_signal:fallback_${FONT_CLASSIFIER_FALLBACK_FONT_ID}`,
  };
}

function reconcileFontSlot(
  classifications: FontClassification[],
  slot: typeof FONT_SLOT_KEYS[number],
): { fontId: BrandCardFontId; confidence: number; fallback: boolean; reason: string } {
  const votes: FontVote[] = classifications
    .map((classification): FontVote => ({
      fontId: classification[slot],
      category: FONT_ID_CATEGORY[classification[slot]],
      confidence: confidenceForSlot(classification, slot),
    }));
  const valid = votes
    .filter((item) => item.confidence >= FONT_CLASSIFIER_MIN_CONFIDENCE);

  if (!valid.length) {
    if (votes.length) return singleStrongestFallback(votes, 'single_strongest_low_confidence');
    return {
      fontId: FONT_CLASSIFIER_FALLBACK_FONT_ID,
      confidence: 0,
      fallback: true,
      reason: `no_signals:fallback_${FONT_CLASSIFIER_FALLBACK_FONT_ID}`,
    };
  }

  const categoryTotals = new Map<string, { category: string; totalConfidence: number; count: number }>();
  for (const vote of valid) {
    const existing = categoryTotals.get(vote.category) ?? { category: vote.category, totalConfidence: 0, count: 0 };
    existing.totalConfidence += vote.confidence;
    existing.count += 1;
    categoryTotals.set(vote.category, existing);
  }

  const winningCategory = strictlyHighestBy(Array.from(categoryTotals.values()), (item) => item.totalConfidence);
  if (!winningCategory) {
    return singleStrongestFallback(votes, 'single_strongest_after_tie');
  }

  const inCategory = valid.filter((vote) => vote.category === winningCategory.category);
  const fontTotals = new Map<BrandCardFontId, {
    fontId: BrandCardFontId;
    totalConfidence: number;
    count: number;
    maxConfidence: number;
  }>();
  for (const vote of inCategory) {
    const existing = fontTotals.get(vote.fontId) ?? {
      fontId: vote.fontId,
      totalConfidence: 0,
      count: 0,
      maxConfidence: 0,
    };
    existing.totalConfidence += vote.confidence;
    existing.count += 1;
    existing.maxConfidence = Math.max(existing.maxConfidence, vote.confidence);
    fontTotals.set(vote.fontId, existing);
  }

  const selected = Array.from(fontTotals.values())
    .sort((a, b) => (
      b.totalConfidence - a.totalConfidence ||
      b.maxConfidence - a.maxConfidence ||
      a.fontId.localeCompare(b.fontId)
    ))[0];

  if (selected) {
    return {
      fontId: selected.fontId,
      confidence: Math.round(selected.totalConfidence / selected.count),
      fallback: false,
      reason: `weighted_category:${winningCategory.category}:${winningCategory.totalConfidence}_conf:${winningCategory.count}_valid`,
    };
  }

  return {
    fontId: FONT_CLASSIFIER_FALLBACK_FONT_ID,
    confidence: 0,
    fallback: true,
    reason: `no_majority:fallback_${FONT_CLASSIFIER_FALLBACK_FONT_ID}`,
  };
}

export function reconcileFontClassifications(classifications: FontClassification[]): FontClassification {
  if (!classifications.length) {
    return {
      headingFontId: FONT_CLASSIFIER_FALLBACK_FONT_ID,
      labelFontId: FONT_CLASSIFIER_FALLBACK_FONT_ID,
      bodyFontId: FONT_CLASSIFIER_FALLBACK_FONT_ID,
      headingConfidence: 0,
      labelConfidence: 0,
      bodyConfidence: 0,
      fallbackUsed: true,
      repairedFields: ['headingFontId', 'labelFontId', 'bodyFontId'],
      perImage: [],
      reconciliationReasons: {
        headingFontId: 'no_images',
        labelFontId: 'no_images',
        bodyFontId: 'no_images',
      },
    };
  }

  if (classifications.length === 1) {
    return {
      ...classifications[0],
      perImage: classifications,
      reconciliationReasons: {
        headingFontId: 'single_image',
        labelFontId: 'single_image',
        bodyFontId: 'single_image',
      },
    };
  }

  const heading = reconcileFontSlot(classifications, 'headingFontId');
  const label = reconcileFontSlot(classifications, 'labelFontId');
  const body = reconcileFontSlot(classifications, 'bodyFontId');
  const repairedFields = [
    heading.fallback ? 'headingFontId' : '',
    label.fallback ? 'labelFontId' : '',
    body.fallback ? 'bodyFontId' : '',
  ].filter(Boolean);

  return {
    headingFontId: heading.fontId,
    labelFontId: label.fontId,
    bodyFontId: body.fontId,
    headingConfidence: heading.confidence,
    labelConfidence: label.confidence,
    bodyConfidence: body.confidence,
    fallbackUsed: heading.fallback || label.fallback || body.fallback || classifications.some((item) => item.fallbackUsed),
    repairedFields,
    perImage: classifications,
    reconciliationReasons: {
      headingFontId: heading.reason,
      labelFontId: label.reason,
      bodyFontId: body.reason,
    },
  };
}

async function classifySingleFontReferenceImage(params: {
  imageUrl: string;
  apiKey?: string;
}): Promise<FontClassification> {
  const userContent: AnthropicContentBlock[] = [
    { type: 'text', text: FONT_CLASSIFIER_USER_PROMPT },
    { type: 'image', url: params.imageUrl },
  ];

  const raw = await callAnthropicVision({
    system: FONT_CLASSIFIER_SYSTEM,
    userContent,
    maxTokens: 220,
    model: FONT_CLASSIFIER_MODEL,
    apiKey: params.apiKey,
    imageDetail: 'high',
    temperature: 0,
    responseFormat: 'json_object',
  });

  return normalizeFontClassification(raw);
}

export async function classifyFontIdsFromReferenceImages(params: {
  imageUrls: string[];
  apiKey?: string;
}): Promise<FontClassification> {
  const validUrls = params.imageUrls.filter((url) => typeof url === 'string' && url.trim().length > 0);
  if (!validUrls.length) {
    return {
      headingFontId: FONT_CLASSIFIER_FALLBACK_FONT_ID,
      labelFontId: FONT_CLASSIFIER_FALLBACK_FONT_ID,
      bodyFontId: FONT_CLASSIFIER_FALLBACK_FONT_ID,
      headingConfidence: 0,
      labelConfidence: 0,
      bodyConfidence: 0,
      fallbackUsed: true,
      repairedFields: ['headingFontId', 'labelFontId', 'bodyFontId'],
    };
  }

  const perImage = [];
  for (const imageUrl of validUrls) {
    perImage.push(await classifySingleFontReferenceImage({ imageUrl, apiKey: params.apiKey }));
  }

  return reconcileFontClassifications(perImage);
}
