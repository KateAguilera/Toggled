export const BRAND_LAYOUT_LIBRARY_ROLES = [
  'announcement',
  'promo_availability',
  'image_led_post',
  'educational_tip',
  'testimonial_proof',
  'type_led_statement',
] as const;

export type BrandLayoutRole = typeof BRAND_LAYOUT_LIBRARY_ROLES[number];
export type BrandLayoutMatchType = 'exact' | 'fallback' | 'none';

export type BrandLayoutEntryForGeneration = {
  id: string;
  role: BrandLayoutRole;
  label: string;
  status: 'draft' | 'approved' | 'rejected';
  score?: number;
  spec: Record<string, unknown>;
};

export type BrandLayoutLibraryForGeneration = {
  schemaVersion: 1;
  layouts: BrandLayoutEntryForGeneration[];
};

export type BrandLayoutSelectionContext = {
  creativeRole?: string | null;
  presetIntent?: string | null;
  presetTitle?: string | null;
  layoutType?: string | null;
  hasImages?: boolean;
};

export type BrandLayoutSelection = {
  entry: BrandLayoutEntryForGeneration;
  requestedRole: BrandLayoutRole;
  matchType: Exclude<BrandLayoutMatchType, 'none'>;
};

export type BrandLayoutSelectionOptions = {
  requireExactRoleMatch?: boolean;
};

const TEXT_FIELDS = ['title', 'subtitle', 'eyebrow', 'cta'];
const TEXT_ROLES = ['headline', 'body', 'label', 'cta'];
const ALIGNMENTS = ['left', 'center', 'right'];
const SCALES = ['xs', 'sm', 'md', 'lg', 'xl'];
const BODY_SCALES = ['xs', 'sm', 'md'];
const TONES = ['text', 'muted', 'accent', 'inverse'];
const LAYERS = [0, 1, 2, 3];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isBrandLayoutRole(value: unknown): value is BrandLayoutRole {
  return typeof value === 'string' && (BRAND_LAYOUT_LIBRARY_ROLES as readonly string[]).includes(value);
}

function isArea(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const x = value.x;
  const y = value.y;
  const w = value.w;
  const h = value.h;
  if (![x, y, w, h].every((n) => Number.isInteger(n) && Number(n) >= 1 && Number(n) <= 12)) return false;
  return Number(x) + Number(w) - 1 <= 12 && Number(y) + Number(h) - 1 <= 12;
}

function isLayer(value: unknown): boolean {
  return typeof value === 'number' && LAYERS.includes(value);
}

function isEmphasis(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  const wordOk = value.word === null || typeof value.word === 'string';
  const styleOk = typeof value.style === 'string' && ['none', 'italic', 'accent', 'italic_accent'].includes(value.style);
  return wordOk && styleOk;
}

function isValidSpecBlock(value: unknown): { valid: boolean; hasImage: boolean; hasHeadline: boolean } {
  if (!isRecord(value)) return { valid: false, hasImage: false, hasHeadline: false };
  if (!isString(value.id) || value.id.length > 40 || !isArea(value.area) || !isLayer(value.layer)) {
    return { valid: false, hasImage: false, hasHeadline: false };
  }

  if (value.type === 'image') {
    const valid =
      value.field === 'image' &&
      typeof value.fit === 'string' && ['cover', 'contain'].includes(value.fit) &&
      typeof value.frame === 'string' && ['none', 'thin', 'soft_card', 'circle', 'editorial_crop'].includes(value.frame) &&
      (value.treatment === undefined || (typeof value.treatment === 'string' && ['normal', 'full_bleed', 'floating', 'muted_overlay'].includes(value.treatment)));
    return { valid, hasImage: valid, hasHeadline: false };
  }

  if (value.type === 'text') {
    const valid =
      typeof value.field === 'string' && TEXT_FIELDS.includes(value.field) &&
      typeof value.role === 'string' && TEXT_ROLES.includes(value.role) &&
      typeof value.align === 'string' && ALIGNMENTS.includes(value.align) &&
      typeof value.scale === 'string' && SCALES.includes(value.scale) &&
      typeof value.tone === 'string' && TONES.includes(value.tone) &&
      (value.backdrop === undefined || (typeof value.backdrop === 'string' && ['none', 'wash', 'solid'].includes(value.backdrop))) &&
      isEmphasis(value.emphasis) &&
      (value.fontRole === undefined || (typeof value.fontRole === 'string' && ['display', 'body', 'label'].includes(value.fontRole)));
    return { valid, hasImage: false, hasHeadline: valid && value.field === 'title' && value.role === 'headline' };
  }

  if (value.type === 'text_stack') {
    const items = Array.isArray(value.items) ? value.items : [];
    const valid =
      typeof value.align === 'string' && ALIGNMENTS.includes(value.align) &&
      typeof value.rhythm === 'string' && ['tight', 'editorial', 'airy'].includes(value.rhythm) &&
      items.length >= 2 && items.length <= 4 &&
      items.every((item) => typeof item === 'string' && ['eyebrow', 'headline', 'subtitle', 'cta'].includes(item)) &&
      typeof value.headlineScale === 'string' && SCALES.includes(value.headlineScale) &&
      (value.bodyScale === undefined || (typeof value.bodyScale === 'string' && BODY_SCALES.includes(value.bodyScale))) &&
      (value.tone === undefined || (typeof value.tone === 'string' && TONES.includes(value.tone))) &&
      isEmphasis(value.headlineEmphasis) &&
      (value.divider === undefined || (typeof value.divider === 'string' && ['none', 'above_cta', 'below_subtitle'].includes(value.divider))) &&
      typeof value.ctaTreatment === 'string' && ['integrated', 'label', 'none'].includes(value.ctaTreatment);
    return { valid, hasImage: false, hasHeadline: valid && items.includes('headline') };
  }

  if (value.type === 'brand_mark') {
    return {
      valid: value.field === 'logo' && typeof value.treatment === 'string' && ['quiet', 'normal', 'prominent'].includes(value.treatment),
      hasImage: false,
      hasHeadline: false,
    };
  }

  if (value.type === 'panel') {
    return {
      valid:
        typeof value.tone === 'string' && ['surface', 'accent', 'translucent', 'caption_strip'].includes(value.tone) &&
        typeof value.radius === 'string' && ['none', 'soft', 'rounded'].includes(value.radius),
      hasImage: false,
      hasHeadline: false,
    };
  }

  if (value.type === 'divider') {
    return {
      valid:
        typeof value.id === 'string' && ['divider1', 'divider2'].includes(value.id) &&
        typeof value.style === 'string' && ['hairline', 'short_rule', 'vertical_rule'].includes(value.style) &&
        typeof value.tone === 'string' && ['muted', 'accent'].includes(value.tone),
      hasImage: false,
      hasHeadline: false,
    };
  }

  return { valid: false, hasImage: false, hasHeadline: false };
}

export function isValidToggledLayoutSpecForGeneration(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value)) return false;
  const canvas = isRecord(value.canvas) ? value.canvas : null;
  const blocks = Array.isArray(value.blocks) ? value.blocks : [];
  if (
    value.version !== 1 ||
    value.baseTemplate !== 'promo' ||
    !canvas ||
    canvas.ratio !== '4:5' ||
    typeof canvas.padding !== 'string' ||
    !['none', 'tight', 'normal', 'airy'].includes(canvas.padding) ||
    typeof canvas.background !== 'string' ||
    !['brand_background', 'brand_surface', 'brand_accent'].includes(canvas.background) ||
    (canvas.texture !== undefined && (typeof canvas.texture !== 'string' || !['none', 'soft_paper', 'subtle_grain'].includes(canvas.texture))) ||
    (canvas.overlay !== undefined && (typeof canvas.overlay !== 'string' || !['none', 'top_fade', 'bottom_fade', 'soft_vignette'].includes(canvas.overlay))) ||
    blocks.length < 1 ||
    blocks.length > 10
  ) {
    return false;
  }

  const ids = new Set<string>();
  let hasImage = false;
  let hasHeadline = false;
  for (const block of blocks) {
    const blockResult = isValidSpecBlock(block);
    if (!blockResult.valid || !isRecord(block) || typeof block.id !== 'string' || ids.has(block.id)) return false;
    ids.add(block.id);
    hasImage = hasImage || blockResult.hasImage;
    hasHeadline = hasHeadline || blockResult.hasHeadline;
  }

  return hasImage && hasHeadline;
}

export function parseBrandLayoutLibraryForGeneration(brandCard: unknown): BrandLayoutLibraryForGeneration | null {
  const card = isRecord(brandCard) ? brandCard : null;
  const metadata = isRecord(card?.metadata) ? card.metadata : null;
  const library = isRecord(metadata?.layoutLibrary) ? metadata.layoutLibrary : null;
  if (!library || library.schemaVersion !== 1 || !Array.isArray(library.layouts)) return null;

  const layouts: BrandLayoutEntryForGeneration[] = [];
  for (const rawEntry of library.layouts) {
    if (!isRecord(rawEntry)) continue;
    if (!isString(rawEntry.id) || !isBrandLayoutRole(rawEntry.role) || !isString(rawEntry.label)) continue;
    if (rawEntry.status !== 'approved') continue;
    if (!isValidToggledLayoutSpecForGeneration(rawEntry.spec)) continue;
    layouts.push({
      id: rawEntry.id.trim(),
      role: rawEntry.role,
      label: rawEntry.label.trim(),
      status: 'approved',
      score: typeof rawEntry.score === 'number' && Number.isFinite(rawEntry.score) ? rawEntry.score : undefined,
      spec: rawEntry.spec,
    });
  }

  return { schemaVersion: 1, layouts };
}

function normalizedContextText(context: BrandLayoutSelectionContext): string {
  return [
    context.creativeRole,
    context.presetIntent,
    context.presetTitle,
    context.layoutType,
  ]
    .filter((value): value is string => typeof value === 'string')
    .join(' ')
    .replace(/[_-]+/g, ' ')
    .toLowerCase();
}

export function inferBrandLayoutRole(context: BrandLayoutSelectionContext): BrandLayoutRole {
  const text = normalizedContextText(context);
  if (/\b(testimonial|review|proof|result|results|before after|before\/after|client|case study)\b/.test(text)) {
    return 'testimonial_proof';
  }
  if (/\b(tip|tips|guide|how to|how-to|care|educat|learn|myth|faq|advice)\b/.test(text)) {
    return 'educational_tip';
  }
  if (/\b(quote|statement|manifesto|text only|type led|type-led|bold text)\b/.test(text)) {
    return 'type_led_statement';
  }
  if (/\b(promo|availability|available|offer|booking|book|last call|space|spaces|slot|slots|discount|sale)\b/.test(text)) {
    return 'promo_availability';
  }
  if (/\b(photo|image|portfolio|gallery|work photo|visual|lookbook|moodboard)\b/.test(text) || context.hasImages) {
    return 'image_led_post';
  }
  return 'announcement';
}

const COMPATIBLE_ROLES: Record<BrandLayoutRole, BrandLayoutRole[]> = {
  announcement: ['promo_availability', 'type_led_statement', 'image_led_post'],
  promo_availability: ['announcement', 'image_led_post', 'type_led_statement'],
  image_led_post: ['announcement', 'promo_availability', 'testimonial_proof'],
  educational_tip: ['type_led_statement', 'announcement', 'image_led_post'],
  testimonial_proof: ['image_led_post', 'type_led_statement', 'announcement'],
  type_led_statement: ['announcement', 'educational_tip', 'promo_availability'],
};

function byScoreDesc(a: BrandLayoutEntryForGeneration, b: BrandLayoutEntryForGeneration): number {
  return (b.score ?? 0) - (a.score ?? 0);
}

export function selectBrandLayoutForCreative(
  library: BrandLayoutLibraryForGeneration | null | undefined,
  context: BrandLayoutSelectionContext,
  options: BrandLayoutSelectionOptions = {},
): BrandLayoutSelection | null {
  const layouts = library?.layouts ?? [];
  if (layouts.length === 0) return null;
  const requestedRole = inferBrandLayoutRole(context);
  const exact = layouts.filter((entry) => entry.role === requestedRole).sort(byScoreDesc)[0];
  if (exact) return { entry: exact, requestedRole, matchType: 'exact' };

  if (options.requireExactRoleMatch) return null;

  const compatible = new Set(COMPATIBLE_ROLES[requestedRole]);
  const fallback = layouts.filter((entry) => compatible.has(entry.role)).sort(byScoreDesc)[0];
  if (fallback) return { entry: fallback, requestedRole, matchType: 'fallback' };

  const highest = [...layouts].sort(byScoreDesc)[0];
  return highest ? { entry: highest, requestedRole, matchType: 'fallback' } : null;
}

export function cloneLayoutSpecForGeneration<T>(spec: T): T {
  if (typeof structuredClone === 'function') return structuredClone(spec);
  return JSON.parse(JSON.stringify(spec)) as T;
}

export function withBrandLayoutLibraryFields<TFields extends Record<string, unknown>>(
  fields: TFields,
  selection: BrandLayoutSelection,
): TFields & {
  layoutSpec: Record<string, unknown>;
  layoutLibraryEntryId: string;
  layoutLibraryRole: BrandLayoutRole;
  layoutSpecSource: 'brand_layout_library';
  layoutLibraryMatchType: Exclude<BrandLayoutMatchType, 'none'>;
} {
  return {
    ...fields,
    layoutSpec: cloneLayoutSpecForGeneration(selection.entry.spec),
    layoutLibraryEntryId: selection.entry.id,
    layoutLibraryRole: selection.entry.role,
    layoutSpecSource: 'brand_layout_library',
    layoutLibraryMatchType: selection.matchType,
  };
}
