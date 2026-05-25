/**
 * Typed helpers for creatives.layer_style_overrides (Json).
 * Used for per-SVG-element text colors (element id → hex) without new DB columns.
 */
export type AiHtmlOverridePrefs = {
  /** When true, AI HTML preview/export injects creative `header_color` / `description_color` / `cta_text_color` over Controlled V1 template defaults. */
  userTextColors?: boolean;
};

export type LayerStyleOverridesShape = {
  textColors?: Record<string, string>;
  aiHtml?: AiHtmlOverridePrefs;
};

export function parseLayerStyleOverrides(raw: unknown): LayerStyleOverridesShape {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const o = raw as Record<string, unknown>;
  const textColors = o.textColors;
  let parsedTextColors: Record<string, string> | undefined;
  if (textColors && typeof textColors === 'object' && !Array.isArray(textColors)) {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(textColors)) {
      if (typeof v === 'string' && v.trim()) {
        out[k] = v.trim();
      }
    }
    if (Object.keys(out).length > 0) parsedTextColors = out;
  }

  let aiHtml: AiHtmlOverridePrefs | undefined;
  const aiHtmlRaw = o.aiHtml;
  if (aiHtmlRaw && typeof aiHtmlRaw === 'object' && !Array.isArray(aiHtmlRaw)) {
    const h = aiHtmlRaw as Record<string, unknown>;
    if (h.userTextColors === true) {
      aiHtml = { userTextColors: true };
    }
  }

  return { ...(parsedTextColors ? { textColors: parsedTextColors } : {}), ...(aiHtml ? { aiHtml } : {}) };
}

/** Merge `aiHtml.userTextColors` into `layer_style_overrides` (preserves other keys). */
export function mergeAiHtmlUserTextColorsFlag(
  raw: unknown,
  userTextColors: boolean,
): Record<string, unknown> {
  const base =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? { ...(raw as Record<string, unknown>) }
      : {};
  const prevAi =
    base.aiHtml && typeof base.aiHtml === 'object' && !Array.isArray(base.aiHtml)
      ? { ...(base.aiHtml as Record<string, unknown>) }
      : {};
  return {
    ...base,
    aiHtml: {
      ...prevAi,
      userTextColors,
    },
  };
}

export function mergeLayerStyleTextColor(
  raw: unknown,
  elementId: string,
  color: string,
): Record<string, unknown> {
  const base =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? { ...(raw as Record<string, unknown>) }
      : {};
  const prev = parseLayerStyleOverrides(raw).textColors ?? {};
  return {
    ...base,
    textColors: {
      ...prev,
      [elementId]: color,
    },
  };
}
