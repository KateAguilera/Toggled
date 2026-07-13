/**
 * Toggled feed layouts — contract for deterministic `ai_html` shells used by
 * CreativeEditor (iframe + data-field merge) and `generate-creative-ai`.
 *
 * `layout_type` convention: `toggled:{layout}:{theme}` (e.g. `toggled:hero:studio-minimal`).
 */

export const TOGGLED_LAYOUT_IDS = [
  "hero",
  "split",
  "type",
  "grid",
  "promo",
  "quote",
  "photo",
  "slots",
  "treatment",
  "proof",
  "checklist",
  "voucher",
  "notice",
  "menu",
] as const;
export type ToggledLayoutId = (typeof TOGGLED_LAYOUT_IDS)[number];

export const TOGGLED_THEME_IDS = ["studio-minimal", "downtown-muse", "night-luxe", "editorial-luxury"] as const;
export type ToggledThemeId = (typeof TOGGLED_THEME_IDS)[number];

const LAYOUT_SET = new Set<string>(TOGGLED_LAYOUT_IDS);
const THEME_SET = new Set<string>(TOGGLED_THEME_IDS);

export type ToggledBodyMarkers = {
  layout: ToggledLayoutId;
  theme: ToggledThemeId;
};

/** Plain text merged into `[data-field]` nodes (extends classic headline/subheading/cta). */
export type ToggledPlainTextFields = {
  headline: string;
  subheading: string;
  cta: string;
  eyebrow?: string;
  body?: string;
  caption?: string;
  moodboardEyebrow?: string;
  moodboardTitle?: string;
};

export type ToggledCreativeRowLike = {
  header_text?: string | null;
  description_text?: string | null;
  cta_text?: string | null;
  intro_text?: string | null;
  content_text?: string | null;
  label_text?: string | null;
};

/** Build legacy `layout_type` slug from canonical layout + theme ids. */
export function formatToggledLayoutType(layout: ToggledLayoutId, theme: ToggledThemeId): string {
  return `toggled:${layout}:${theme}`;
}

export function parseToggledLayoutType(layoutType: string | null | undefined): ToggledBodyMarkers | null {
  if (typeof layoutType !== "string") return null;
  const m = layoutType.trim().match(/^toggled:([^:]+):([^:]+)$/i);
  if (!m) return null;
  const layout = m[1]!.toLowerCase();
  const theme = m[2]!.toLowerCase();
  if (!LAYOUT_SET.has(layout) || !THEME_SET.has(theme)) return null;
  return { layout: layout as ToggledLayoutId, theme: theme as ToggledThemeId };
}

export function parseToggledMarkersFromAiHtml(html: string | null | undefined): ToggledBodyMarkers | null {
  if (!html || typeof html !== "string") return null;
  const layout = html.match(/\bdata-toggled-layout\s*=\s*["']?([^"'>\s]+)/i)?.[1]?.toLowerCase();
  const theme = html.match(/\bdata-toggled-theme\s*=\s*["']?([^"'>\s]+)/i)?.[1]?.toLowerCase();
  if (!layout || !theme || !LAYOUT_SET.has(layout) || !THEME_SET.has(theme)) return null;
  return { layout: layout as ToggledLayoutId, theme: theme as ToggledThemeId };
}

export function parseToggledLayoutIdFromHtml(html: string | null | undefined): ToggledLayoutId | null {
  if (!html || typeof html !== "string") return null;
  const layout = html.match(/\bdata-toggled-layout\s*=\s*["']?([^"'>\s]+)/i)?.[1]?.toLowerCase();
  if (!layout || !LAYOUT_SET.has(layout)) return null;
  return layout as ToggledLayoutId;
}

export function aiHtmlIsToggledShell(html: string | null | undefined): boolean {
  return typeof html === "string" && /\bdata-toggled-layout\s*=/i.test(html);
}

/** Map DB columns → data-field plain text merge object per layout (must match `toggled-deno-helpers.ts` in edge). */
export function toggledDataFieldTextMap(layout: ToggledLayoutId, row: ToggledCreativeRowLike): Record<string, string> {
  const headline = String(row.header_text ?? "");
  const sub = String(row.description_text ?? "");
  const cta = String(row.cta_text ?? "");
  const intro = String(row.intro_text ?? "");
  const content = String(row.content_text ?? "");
  const label = String(row.label_text ?? "");
  switch (layout) {
    case "hero":
      return { badge: intro, headline, subheading: sub, cta };
    case "split":
      return { eyebrow: intro, headline, body: sub, subheading: "", cta };
    case "type": {
      const eyebrow = intro;
      const caption = intro ? sub : content;
      return { eyebrow, headline, caption, subheading: "", cta };
    }
    case "grid":
      return {
        headline: "",
        subheading: "",
        cta,
        moodboardEyebrow: intro,
        moodboardTitle: headline || label,
      };
    case "promo":
      return { eyebrow: intro, headline, subheading: sub, cta };
    case "quote":
      return { eyebrow: intro, headline, subheading: sub, cta };
    case "photo":
    case "treatment":
    case "proof":
    case "checklist":
    case "voucher":
    case "notice":
    case "menu":
    case "slots":
      return { eyebrow: intro || label, headline, subheading: sub || content, cta };
    default:
      return { headline, subheading: sub, cta };
  }
}

/** @deprecated Use toggledDataFieldTextMap + parseToggledLayoutIdFromHtml */
export function creativeToToggledPlainTextFields(
  layout: ToggledLayoutId,
  row: ToggledCreativeRowLike,
): ToggledPlainTextFields {
  const m = toggledDataFieldTextMap(layout, row);
  return {
    headline: m.headline ?? "",
    subheading: m.subheading ?? "",
    cta: m.cta ?? "",
    eyebrow: m.eyebrow,
    body: m.body,
    caption: m.caption,
    moodboardEyebrow: m.moodboardEyebrow,
    moodboardTitle: m.moodboardTitle,
  };
}

export function toggledLayoutLabel(layout: ToggledLayoutId): string {
  const labels: Record<ToggledLayoutId, string> = {
    hero: "Hero",
    split: "Editorial split",
    type: "Typography",
    grid: "Moodboard",
    promo: "Promo",
    quote: "Quote",
    photo: "Work photo",
    slots: "Slot board",
    treatment: "Treatment spotlight",
    proof: "Result proof",
    checklist: "Checklist",
    voucher: "Gift voucher",
    notice: "Notice",
    menu: "Service menu",
  };
  return labels[layout];
}

/** Short hints for the Creative Editor side panel (maps to `toggledDataFieldTextMap`). */
export type ToggledEditorSlotHints = {
  headline: string;
  description: string;
  intro: string;
  content: string;
  label: string;
};

export function toggledEditorSlotHints(layout: ToggledLayoutId): ToggledEditorSlotHints {
  const unused = "Unused for this layout (safe to leave empty).";
  switch (layout) {
    case "hero":
      return {
        headline: "Main title on the card.",
        description: "Line under the title (subheading).",
        intro: "Badge label in the top-left pill (e.g. New Drop).",
        content: unused,
        label: unused,
      };
    case "split":
      return {
        headline: "Primary headline in the copy column.",
        description: "Body copy beside the image (not the small eyebrow).",
        intro: "Eyebrow above the headline.",
        content: unused,
        label: unused,
      };
    case "type":
      return {
        headline: "Large typographic title.",
        description: "Fills eyebrow if Intro is empty; otherwise used as caption line.",
        intro: "If set, acts as eyebrow and moves Description to the caption slot.",
        content: "Caption line when Intro is set (see Description).",
        label: unused,
      };
    case "grid":
      return {
        headline: "Moodboard tile title (or use Label as alternate).",
        description: "Moodboard eyebrow with Intro (Intro preferred if both set).",
        intro: "Moodboard eyebrow with Description.",
        content: unused,
        label: "Alternate tile title if Headline is empty.",
      };
    case "promo":
    case "quote":
      return {
        headline: "Main headline.",
        description: "Supporting line under the headline.",
        intro: "Small eyebrow above the headline.",
        content: unused,
        label: unused,
      };
    case "photo":
      return {
        headline: "Short result or service headline.",
        description: "Caption strip under the work photo.",
        intro: "Small label above the headline.",
        content: unused,
        label: unused,
      };
    case "slots":
      return {
        headline: "Slot board title.",
        description: "Appointment slots separated by commas or lines.",
        intro: "Small label above the headline.",
        content: unused,
        label: unused,
      };
    case "treatment":
      return {
        headline: "Treatment name or campaign hook.",
        description: "Three short benefits separated by commas or lines.",
        intro: "Small label above the headline.",
        content: unused,
        label: unused,
      };
    case "proof":
      return {
        headline: "Result or transformation title.",
        description: "Short proof/detail line.",
        intro: "Small label above the headline.",
        content: unused,
        label: unused,
      };
    case "checklist":
      return {
        headline: "Checklist title.",
        description: "Checklist items separated by commas or lines.",
        intro: "Small label above the headline.",
        content: unused,
        label: unused,
      };
    case "voucher":
      return {
        headline: "Voucher headline.",
        description: "Buying or gifting detail.",
        intro: "Small voucher label.",
        content: unused,
        label: unused,
      };
    case "notice":
      return {
        headline: "Clear update headline.",
        description: "Calm supporting explanation.",
        intro: "Small update label.",
        content: unused,
        label: unused,
      };
    case "menu":
      return {
        headline: "Menu title.",
        description: "Services separated by commas or lines.",
        intro: "Small label above the headline.",
        content: unused,
        label: unused,
      };
    default:
      return {
        headline: "Headline.",
        description: "Description.",
        intro: "Intro.",
        content: "Content.",
        label: "Label.",
      };
  }
}

/** Which Header / Description / CTA / Intro editor blocks match on-canvas Toggled template output. */
export type ToggledEditorTextPanelSlots = {
  header: boolean;
  description: boolean;
  cta: boolean;
  intro: boolean;
};

function themeHasHeroBadge(theme: ToggledThemeId): boolean {
  return theme === "downtown-muse" || theme === "night-luxe";
}

export function toggledEditorIntroFieldLabel(
  layout: ToggledLayoutId,
  theme: ToggledThemeId,
): string {
  if (layout === "hero" && themeHasHeroBadge(theme)) return "Badge";
  return "Intro";
}

export function toggledEditorTextPanelSlots(
  layout: ToggledLayoutId,
  theme: ToggledThemeId,
): ToggledEditorTextPanelSlots {
  switch (layout) {
    case "hero":
      return {
        header: true,
        description: theme === "night-luxe",
        cta: false,
        intro: themeHasHeroBadge(theme),
      };
    case "split":
      return { header: true, description: true, cta: false, intro: true };
    case "type":
      return { header: true, description: true, cta: false, intro: true };
    case "grid":
      return { header: true, description: false, cta: false, intro: false };
    case "promo":
      return theme === "studio-minimal"
        ? { header: true, description: false, cta: true, intro: false }
        : { header: true, description: true, cta: true, intro: true };
    case "quote":
      return { header: true, description: theme === "night-luxe", cta: false, intro: false };
    case "photo":
    case "slots":
    case "treatment":
    case "proof":
    case "checklist":
    case "voucher":
    case "notice":
    case "menu":
      return { header: true, description: true, cta: true, intro: true };
    default:
      return { header: true, description: true, cta: true, intro: false };
  }
}
