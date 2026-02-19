import { useEffect, useMemo, useState } from 'react';
import type { RefObject } from 'react';
import { CreativeRenderer } from '@/components/CreativeRenderer/CreativeRenderer';
import { loadPublicTemplateJson, getTemplateOverride, loadAllTemplateOverrides } from '@/campaigns/publicCampaigns';

type RenderFields = Record<string, string | undefined>;

type JsonLayer = Record<string, any>;

type OverlayVariant = {
  layers: JsonLayer[];
};

type PublicTemplateJson = {
  schemaVersion: 1;
  id: string;
  name: string;
  format: 'post' | 'story';
  size: string;
  canvasWidth: number;
  canvasHeight: number;
  defaults?: {
    lockedLayout?: boolean;
    textEditable?: boolean;
  };
  vibe?: {
    id?: string;
    tokens?: Record<string, string>;
  };
  layers: JsonLayer[];
  overlays?: {
    variants: Record<string, OverlayVariant>;
  };
};

function hexToRgbTuple(hex: string): [number, number, number] | null {
  const h = hex.replace('#', '').trim();
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  if (full.length !== 6) return null;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return null;
  return [r, g, b];
}

function applyTokensDeep(value: any, tokens: Record<string, string>): any {
  if (typeof value === 'string') {
    return value.replace(/\{\{\s*([a-zA-Z0-9_.:-]+)\s*\}\}/g, (_m, key) => {
      return tokens[key] ?? `{{${key}}}`;
    });
  }
  if (Array.isArray(value)) return value.map((v) => applyTokensDeep(v, tokens));
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    Object.entries(value).forEach(([k, v]) => {
      out[k] = applyTokensDeep(v, tokens);
    });
    return out;
  }
  return value;
}

function applyLayerDefaults(layer: JsonLayer, defaults?: PublicTemplateJson['defaults']): JsonLayer {
  const next = { ...layer };
  if (typeof next.lockedLayout === 'undefined' && defaults?.lockedLayout !== undefined) {
    next.lockedLayout = defaults.lockedLayout;
  }
  if (typeof next.editable === 'undefined') {
    next.editable = next.type === 'text' ? defaults?.textEditable ?? true : false;
  }
  return next;
}

export function PublicCampaignJsonRenderer({
  className,
  campaignId,
  templateId,
  layoutFile,
  primary,
  fields,
  image,
  image_1,
  image_2,
  image_3,
  overlayPack,
  brandLogoUrl,
  showLogo = false,
  showHeader = true,
  showDescription = true,
  showCta = true,
  showBody = true,
  exportMode = false,
  containerRef,
  onTextEdit,
  textOverrides,
}: {
  className?: string;
  campaignId: string;
  templateId: string;
  layoutFile: string;
  primary: string;
  fields: RenderFields;
  image?: string;
  image_1?: string;
  image_2?: string;
  image_3?: string;
  overlayPack?: string | null;
  brandLogoUrl?: string | null;
  showLogo?: boolean;
  showHeader?: boolean;
  showDescription?: boolean;
  showCta?: boolean;
  showBody?: boolean;
  exportMode?: boolean;
  containerRef?: RefObject<HTMLDivElement>;
  onTextEdit?: (layerId: string, bind: string | null, newText: string) => void;
  textOverrides?: Record<string, string>;
}) {
  const [tpl, setTpl] = useState<PublicTemplateJson | null>(null);
  const [error, setError] = useState<string | null>(null);

  const url = useMemo(() => `/Campaigns/${campaignId}/${layoutFile}`, [campaignId, layoutFile]);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    // Ensure DB overrides are loaded, then load the template
    loadAllTemplateOverrides()
      .then(() => loadPublicTemplateJson<PublicTemplateJson>(url))
      .then((json) => {
        if (cancelled) return;
        // Check if there's a DB override for this template
        const override = getTemplateOverride<PublicTemplateJson>(json.id);
        setTpl(override ?? json);
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message || 'Failed to load JSON template');
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  const effectiveFields = useMemo(
    () => ({
      headline: showHeader ? fields.headline ?? '' : '',
      subheading: showDescription ? fields.subheading ?? '' : '',
      cta: showCta ? fields.cta ?? '' : '',
      text_1: showBody ? fields.text_1 ?? '' : '',
    }),
    [fields, showHeader, showDescription, showCta, showBody],
  );

  const creative = useMemo(
    () => ({
      id: 'public-preview',
      layout_type: `public:${campaignId}:${templateId}`,
      background_image_url: image ?? null,
      header_text: effectiveFields.headline,
      description_text: effectiveFields.subheading,
      cta_text: effectiveFields.cta,
      content_text: effectiveFields.text_1,
      show_header: showHeader,
      show_description: showDescription,
      show_cta: showCta,
      show_logo: showLogo,
      brand_logo_url: brandLogoUrl ?? null,
      cta_bg_color: primary,
      header_color: null,
      description_color: null,
      cta_text_color: null,
      header_font_size: null,
      description_font_size: null,
      cta_font_size: null,
      font_family: null,
      overlay_pack: overlayPack ?? null,
      background_variants: {
        image_1: image_1 ?? null,
        image_2: image_2 ?? null,
        image_3: image_3 ?? null,
      },
    }),
    [
      campaignId,
      templateId,
      image,
      image_1,
      image_2,
      image_3,
      effectiveFields,
      primary,
      showHeader,
      showDescription,
      showCta,
      showLogo,
      brandLogoUrl,
      overlayPack,
    ],
  );

  const resolvedTemplate = useMemo(() => {
    if (!tpl) return null;

    const rgb = hexToRgbTuple(primary);
    const primaryRgb = rgb ? `${rgb[0]},${rgb[1]},${rgb[2]}` : '0,0,0';

    const tokens: Record<string, string> = {
      primary,
      primaryRgb,
      ...(tpl.vibe?.tokens ?? {}),
    };

    const baseLayers = applyTokensDeep(
      tpl.layers.map((layer) => applyLayerDefaults(layer, tpl.defaults)),
      tokens,
    );

    const overlayKey = overlayPack && overlayPack !== 'none' ? overlayPack : null;
    const overlayLayers =
      overlayKey && tpl.overlays?.variants?.[overlayKey]
        ? applyTokensDeep(
            tpl.overlays.variants[overlayKey].layers.map((layer) => applyLayerDefaults(layer, tpl.defaults)),
            tokens,
          )
        : [];

    return {
      id: tpl.id,
      name: tpl.name,
      aspectRatio: tpl.size as any,
      description: '',
      canvasWidth: tpl.canvasWidth,
      canvasHeight: tpl.canvasHeight,
      templateVersion: 'v1',
      layers: [...baseLayers, ...overlayLayers],
    };
  }, [tpl, primary, overlayPack]);

  if (error) {
    return (
      <div className={className} style={{ padding: 12, color: '#b91c1c' }}>
        {error}
      </div>
    );
  }

  if (!resolvedTemplate) {
    return (
      <div className={className} style={{ padding: 12 }}>
        Loading...
      </div>
    );
  }

  const wrapperStyle = exportMode
    ? {
        position: 'fixed',
        left: '-10000px',
        top: 0,
        width: `${resolvedTemplate.canvasWidth}px`,
        height: `${resolvedTemplate.canvasHeight}px`,
        pointerEvents: 'none',
      }
    : { width: 1080, height: 'auto' };

  return (
    <div ref={containerRef} className={className} style={wrapperStyle}>
      <CreativeRenderer
        creative={creative as any}
        template={resolvedTemplate as any}
        brandLogoUrl={brandLogoUrl}
        editable={false}
        scale={1}
        onTextEdit={exportMode ? undefined : onTextEdit}
        textOverrides={textOverrides}
      />
    </div>
  );
}

