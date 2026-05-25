import { z } from "zod";
import {
  TOGGLED_LAYOUT_IDS,
  TOGGLED_THEME_IDS,
  type ToggledLayoutId,
  type ToggledThemeId,
  parseToggledLayoutType,
  toggledDataFieldTextMap,
  type ToggledCreativeRowLike,
} from "@/lib/toggledLayoutRegistry";
import { downtownMuse, nightLuxe, studioMinimal } from "@/themes";
import type { Theme } from "@/types/theme";

const TOGGLED_THEME_BY_ID: Record<ToggledThemeId, Theme> = {
  "studio-minimal": studioMinimal,
  "downtown-muse": downtownMuse,
  "night-luxe": nightLuxe,
};

export function defaultHeroBadgeLabel(themeId: ToggledThemeId): string | undefined {
  return TOGGLED_THEME_BY_ID[themeId]?.heroBadge?.label;
}
export type ToggledCampaignTextSlots = {
  eyebrow: string;
  headline: string;
  subheading: string;
  body: string;
  caption: string;
  cta: string;
  moodboardEyebrow: string;
  moodboardTitle: string;
};

export const toggledFieldsV1Schema = z.object({
  title: z.string().optional(),
  subtitle: z.string().optional(),
  eyebrow: z.string().optional(),
  cta: z.string().optional(),
  meta: z.string().optional(),
  image: z.string().nullable().optional(),
  images: z.array(z.string()).optional(),
  logoUrl: z.string().nullable().optional(),
  instagramHandle: z.string().optional(),
  showHeader: z.boolean().optional(),
  showDescription: z.boolean().optional(),
  showCta: z.boolean().optional(),
  showLogo: z.boolean().optional(),
  showInstagramHandle: z.boolean().optional(),
});

export type ToggledFieldsV1 = z.infer<typeof toggledFieldsV1Schema>;

export type CreativeRowForToggled = ToggledCreativeRowLike & {
  layout_type?: string | null;
  toggled_layout_id?: string | null;
  toggled_theme_id?: string | null;
  toggled_fields?: unknown;
  background_image_url?: string | null;
  image_a_url?: string | null;
  image_b_url?: string | null;
  brand_logo_url?: string | null;
  /** Brand @handle (not persisted on creatives); passed at render time from brand_settings */
  instagram_handle?: string | null;
  show_header?: boolean | null;
  show_description?: boolean | null;
  show_cta?: boolean | null;
  show_logo?: boolean | null;
  show_instagram_handle?: boolean | null;
};

function firstImageUrl(...candidates: Array<string | null | undefined>): string {
  for (const c of candidates) {
    const t = typeof c === "string" ? c.trim() : "";
    if (t) return t;
  }
  return "";
}

function normalizeHandle(v: string | null | undefined): string | undefined {
  const t = typeof v === "string" ? v.trim().replace(/^@/, "") : "";
  return t || undefined;
}

function isToggledLayoutId(v: string): v is ToggledLayoutId {
  return (TOGGLED_LAYOUT_IDS as readonly string[]).includes(v);
}

function isToggledThemeId(v: string): v is ToggledThemeId {
  return (TOGGLED_THEME_IDS as readonly string[]).includes(v);
}

/** Resolve layout + theme from canonical columns or legacy `layout_type` slug. */
export function resolveToggledMarkers(row: CreativeRowForToggled): { layout: ToggledLayoutId; theme: ToggledThemeId } | null {
  const tl = typeof row.toggled_layout_id === "string" ? row.toggled_layout_id.trim().toLowerCase() : "";
  const tt = typeof row.toggled_theme_id === "string" ? row.toggled_theme_id.trim().toLowerCase() : "";
  if (tl && tt && isToggledLayoutId(tl) && isToggledThemeId(tt)) {
    return { layout: tl, theme: tt };
  }
  return parseToggledLayoutType(row.layout_type ?? "");
}

/**
 * True when this creative uses the Toggled SSR/HTML pipeline (layout + theme can be read from
 * `toggled_layout_id` / `toggled_theme_id` **or** parsed from `layout_type` like `toggled:hero:studio-minimal`).
 * Do not require canonical columns only — older rows may have the slug without backfilled ids.
 */
export function creativeIsToggledCanonical(row: CreativeRowForToggled): boolean {
  return resolveToggledMarkers(row) !== null;
}

/** Build canonical fields from DB text/image columns (baseline when `toggled_fields` is empty or partial). */
export function buildToggledFieldsFromCreativeRow(layout: ToggledLayoutId, row: CreativeRowForToggled): ToggledFieldsV1 {
  const m = toggledDataFieldTextMap(layout, row);
  const bg = firstImageUrl(row.background_image_url, row.image_a_url);
  const a = firstImageUrl(row.image_a_url, row.background_image_url);
  const b = firstImageUrl(row.image_b_url, row.image_a_url, row.background_image_url);
  const baseVisibility: Pick<
    ToggledFieldsV1,
    "showHeader" | "showDescription" | "showCta" | "showLogo" | "showInstagramHandle"
  > = {
    showHeader: row.show_header !== false,
    showDescription: row.show_description !== false,
    showCta: row.show_cta !== false,
    showLogo: row.show_logo !== false,
    showInstagramHandle: row.show_instagram_handle !== false,
  };

  switch (layout) {
    case "hero":
      return {
        ...baseVisibility,
        eyebrow: m.eyebrow ?? "",
        title: m.headline ?? "",
        subtitle: m.subheading ?? "",
        cta: m.cta ?? "",
        image: bg || a,
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? undefined : normalizeHandle(row.instagram_handle),
      };
    case "split":
      return {
        ...baseVisibility,
        eyebrow: m.eyebrow ?? "",
        title: m.headline ?? "",
        subtitle: m.body ?? m.subheading ?? "",
        image: bg || a,
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? undefined : normalizeHandle(row.instagram_handle),
      };
    case "type":
      return {
        ...baseVisibility,
        eyebrow: m.eyebrow ?? "",
        title: m.headline ?? "",
        subtitle: m.caption ?? "",
        image: bg || a,
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? undefined : normalizeHandle(row.instagram_handle),
      };
    case "grid":
      return {
        ...baseVisibility,
        eyebrow: m.moodboardEyebrow ?? "",
        title: m.moodboardTitle ?? "",
        cta: m.cta ?? "",
        image: bg || a,
        images: [a || bg, b || a || bg, bg || a].filter(Boolean),
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? undefined : normalizeHandle(row.instagram_handle),
      };
    case "promo":
      return {
        ...baseVisibility,
        eyebrow: m.eyebrow ?? "",
        title: m.headline ?? "",
        subtitle: m.subheading ?? "",
        cta: m.cta ?? "",
        image: bg || a,
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? undefined : normalizeHandle(row.instagram_handle),
      };
    case "quote":
      return {
        ...baseVisibility,
        eyebrow: m.eyebrow ?? "",
        title: m.headline ?? "",
        subtitle: m.subheading ?? "",
        image: bg || a,
        logoUrl: row.brand_logo_url ?? null,
        instagramHandle: row.show_instagram_handle === false ? undefined : normalizeHandle(row.instagram_handle),
      };
    default:
      return { ...baseVisibility, title: m.headline ?? "", subtitle: m.subheading ?? "", image: bg };
  }
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

/** Merge persisted JSON with column-derived defaults (persisted wins). */
export function mergeToggledFieldsFromCreative(row: CreativeRowForToggled): ToggledFieldsV1 | null {
  const markers = resolveToggledMarkers(row);
  if (!markers) return null;
  const base = buildToggledFieldsFromCreativeRow(markers.layout, row);
  const parsed = toggledFieldsV1Schema.partial().safeParse(row.toggled_fields);
  if (!parsed.success) return withHeroBadgeDefault(base, markers);
  const merged = { ...base, ...stripUndefined(parsed.data as Record<string, unknown>) } as ToggledFieldsV1;
  return withHeroBadgeDefault(merged, markers);
}

function withHeroBadgeDefault(
  fields: ToggledFieldsV1,
  markers: { layout: ToggledLayoutId; theme: ToggledThemeId },
): ToggledFieldsV1 {
  if (markers.layout !== "hero" || fields.eyebrow?.trim()) return fields;
  const label = defaultHeroBadgeLabel(markers.theme);
  return label ? { ...fields, eyebrow: label } : fields;
}

/** Map one-off campaign slots + image picks into canonical fields (generate-creative-ai preview). */
export function toggledCampaignSlotsToFields(
  layout: ToggledLayoutId,
  slots: ToggledCampaignTextSlots,
  images: { hero: string; imageA: string; imageB: string },
  extras: { logoUrl?: string | null; instagramHandle?: string },
): ToggledFieldsV1 {
  const hero = firstImageUrl(images.hero, images.imageA, images.imageB);
  const imgA = firstImageUrl(images.imageA, images.hero, images.imageB);
  const imgB = firstImageUrl(images.imageB, images.imageA, images.hero);
  const ig = typeof extras.instagramHandle === "string" ? extras.instagramHandle.trim().replace(/^@/, "") : "";

  switch (layout) {
    case "hero":
      return {
        eyebrow: slots.eyebrow,
        title: slots.headline,
        subtitle: slots.subheading,
        cta: slots.cta,
        image: hero,
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showCta: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig),
      };
    case "split":
      return {
        eyebrow: slots.eyebrow,
        title: slots.headline,
        subtitle: slots.body || slots.subheading,
        image: hero,
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig),
      };
    case "type":
      return {
        eyebrow: slots.eyebrow || slots.subheading,
        title: slots.headline,
        subtitle: slots.caption || slots.subheading,
        image: hero,
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig),
      };
    case "grid":
      return {
        eyebrow: slots.moodboardEyebrow,
        title: slots.moodboardTitle,
        cta: slots.cta,
        image: hero,
        images: [imgA || hero, imgB || imgA || hero, hero],
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showCta: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig),
      };
    case "promo":
      return {
        eyebrow: slots.eyebrow,
        title: slots.headline,
        subtitle: slots.subheading,
        cta: slots.cta,
        image: hero,
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showCta: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig),
      };
    case "quote":
      return {
        eyebrow: slots.eyebrow,
        title: slots.headline,
        subtitle: slots.subheading,
        image: hero,
        logoUrl: extras.logoUrl ?? null,
        instagramHandle: ig,
        showHeader: true,
        showDescription: true,
        showLogo: true,
        showInstagramHandle: Boolean(ig),
      };
    default:
      return { title: slots.headline, subtitle: slots.subheading, image: hero };
  }
}
