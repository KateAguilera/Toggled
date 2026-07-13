/**
 * Pure helpers for Toggled layout parsing / text slots (Deno + legacy HTML merge).
 * Hand-authored layout HTML lives in React SSR; keep this file free of HTML string builders.
 */

export type ToggledLayoutId =
  | 'hero'
  | 'split'
  | 'type'
  | 'grid'
  | 'promo'
  | 'quote'
  | 'photo'
  | 'slots'
  | 'treatment'
  | 'proof'
  | 'checklist'
  | 'voucher'
  | 'notice'
  | 'menu';
export type ToggledThemeId = 'studio-minimal' | 'downtown-muse' | 'night-luxe' | 'editorial-luxury';

export type ToggledHtmlSlots = {
  eyebrow: string;
  headline: string;
  subheading: string;
  body: string;
  caption: string;
  cta: string;
  moodboardEyebrow: string;
  moodboardTitle: string;
};

export type CreativeRowPlain = {
  header_text?: string | null;
  description_text?: string | null;
  cta_text?: string | null;
  intro_text?: string | null;
  content_text?: string | null;
  label_text?: string | null;
};

const LAYOUTS: ToggledLayoutId[] = [
  'hero',
  'split',
  'type',
  'grid',
  'promo',
  'quote',
  'photo',
  'slots',
  'treatment',
  'proof',
  'checklist',
  'voucher',
  'notice',
  'menu',
];
const THEMES: ToggledThemeId[] = ['studio-minimal', 'downtown-muse', 'night-luxe', 'editorial-luxury'];

const LEGACY_CAMPAIGN_LAYOUT_TO_TOGGLED: Record<string, string> = {
  announcement: 'toggled:hero:studio-minimal',
  float: 'toggled:hero:downtown-muse',
  'bottom-strip': 'toggled:promo:studio-minimal',
  duo: 'toggled:split:downtown-muse',
  generic_single_image: 'toggled:hero:studio-minimal',
  editorial_single_image: 'toggled:hero:studio-minimal',
  centered_single_image: 'toggled:hero:downtown-muse',
  full_bleed_image: 'toggled:hero:studio-minimal',
  split_colour_panel: 'toggled:hero:studio-minimal',
  promo_card: 'toggled:promo:studio-minimal',
  quote_card: 'toggled:quote:night-luxe',
  generic_side_by_side: 'toggled:split:downtown-muse',
  generic_stacked: 'toggled:promo:downtown-muse',
  three_image_grid: 'toggled:grid:studio-minimal',
  before_after: 'toggled:split:downtown-muse',
  bold_text_only: 'toggled:type:studio-minimal',
};

export function parseToggledLayoutType(layoutType: string): { layout: ToggledLayoutId; theme: ToggledThemeId } | null {
  const m = layoutType.trim().match(/^toggled:([^:]+):([^:]+)$/i);
  if (!m) return null;
  const layout = m[1]!.toLowerCase() as ToggledLayoutId;
  const theme = m[2]!.toLowerCase() as ToggledThemeId;
  if (!LAYOUTS.includes(layout) || !THEMES.includes(theme)) return null;
  return { layout, theme };
}

export function coerceLegacyCampaignLayoutTypeToToggled(layoutType: string): string {
  const raw = typeof layoutType === 'string' ? layoutType.trim() : '';
  if (!raw) return '';
  if (/^toggled:/i.test(raw)) return raw;
  const mapped = LEGACY_CAMPAIGN_LAYOUT_TO_TOGGLED[raw.toLowerCase()];
  return mapped ?? raw;
}

export function parseToggledLayoutIdFromHtml(html: string): ToggledLayoutId | null {
  const m = html.match(/\bdata-toggled-layout\s*=\s*["']?([^"'>\s]+)/i)?.[1]?.toLowerCase();
  if (!m || !LAYOUTS.includes(m as ToggledLayoutId)) return null;
  return m as ToggledLayoutId;
}

/** Map creatives row columns to `data-field` text for legacy Toggled HTML shells. */
export function toggledDataFieldTextMap(layout: ToggledLayoutId, row: CreativeRowPlain): Record<string, string> {
  const headline = String(row.header_text ?? '');
  const sub = String(row.description_text ?? '');
  const cta = String(row.cta_text ?? '');
  const intro = String(row.intro_text ?? '');
  const content = String(row.content_text ?? '');
  const label = String(row.label_text ?? '');
  switch (layout) {
    case 'hero':
      return { badge: intro, headline, subheading: sub, cta };
    case 'split':
      return { eyebrow: intro, headline, body: sub, subheading: '', cta };
    case 'type': {
      const eyebrow = intro;
      const caption = intro ? sub : content;
      return { eyebrow, headline, caption, subheading: '', cta };
    }
    case 'grid':
      return {
        headline: '',
        subheading: '',
        cta,
        moodboardEyebrow: intro,
        moodboardTitle: headline || label,
      };
    case 'promo':
      return { eyebrow: intro, headline, subheading: sub, cta };
    case 'quote':
      return { eyebrow: intro, headline, subheading: sub, cta };
    case 'photo':
    case 'slots':
    case 'treatment':
    case 'proof':
    case 'checklist':
    case 'voucher':
    case 'notice':
    case 'menu':
      return { eyebrow: intro || label, headline, subheading: sub || content, cta };
    default:
      return { headline, subheading: sub, cta };
  }
}

export function slotsFromCampaign(headline: string, subheading: string, cta: string, brandName: string): ToggledHtmlSlots {
  return {
    eyebrow: '',
    headline: headline || 'Your headline',
    subheading: subheading || '',
    body: subheading || '',
    caption: subheading || '',
    cta: cta || 'Learn more',
    moodboardEyebrow: subheading || 'Moodboard',
    moodboardTitle: headline || brandName || 'Moodboard',
  };
}
