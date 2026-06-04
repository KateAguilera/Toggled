import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import {
  requireAuth,
  createServiceClient,
  requireCreativeAccess,
  validateUUID,
  errorResponse,
} from '../_shared/auth-utils.ts';
import { renderToggledCreativeDbRow } from '../_dist/toggled-ssr.mjs';

const corsHeaders = getCorsHeaders();

/**
 * Convert a raw style_profile_cache JSON (GeneratedThemeCache) to the
 * BrandOverrides shape that renderToggledCreativeDbRow accepts.
 * Returns null if the cache doesn't look like a valid generated theme.
 */
function cacheToOverrides(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.accentColor !== 'string' || !c.accentColor.startsWith('#')) return null;
  return {
    primaryColor: c.accentColor,
    fontFamily: typeof c.fontFamily === 'string' ? c.fontFamily : undefined,
    backgroundColor: c.backgroundColor,
    textColor: c.textColor,
    mutedTextColor: c.mutedTextColor,
    accentColor: c.accentColor,
    surfaceColor: c.surfaceColor,
    borderColor: c.borderColor,
    heroOverlay: c.heroOverlay,
    promoVariant: c.promoVariant,
    ctaRadiusClass: c.ctaRadiusClass,
    radiusCard: c.radiusCard,
    innerSpacing: c.innerSpacing,
    headingStyle: c.headingStyle,
    imageBrightness: c.imageBrightness,
    imageContrast: c.imageContrast,
    imageSaturation: c.imageSaturation,
  };
}

type PreviewBody = {
  workspaceId?: string;
  toggled_layout_id?: string;
  toggled_theme_id?: string;
  toggled_fields?: unknown;
  business_name?: string;
  instagram_handle?: string | null;
  aspect_ratio?: string;
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const { user } = await requireAuth(req);
    const supabase = createServiceClient();

    const body = (await req.json().catch(() => ({}))) as PreviewBody & { creativeId?: string };
    const creativeId = typeof body.creativeId === 'string' ? body.creativeId.trim() : '';

    if (creativeId) {
      validateUUID(creativeId, 'creativeId');
      const creative = await requireCreativeAccess(supabase, creativeId, user.id);
      const wsId = creative.campaign.workspace_id as string;
      const [settingsResult, assetsResult] = await Promise.all([
        supabase
          .from('brand_settings')
          .select('instagram_handle, business_name, brand_name, primary_colour, secondary_colour, font_family')
          .eq('workspace_id', wsId)
          .maybeSingle(),
        supabase
          .from('brand_assets')
          .select('style_profile_cache')
          .eq('workspace_id', wsId)
          .maybeSingle(),
      ]);
      if (settingsResult.error) {
        console.warn('[render-toggled-creative] brand_settings:', settingsResult.error.message);
      }
      const settings = settingsResult.data;
      const businessName =
        (typeof settings?.business_name === 'string' && settings.business_name.trim()
          ? settings.business_name.trim()
          : '') ||
        (typeof settings?.brand_name === 'string' ? settings.brand_name.trim() : '') ||
        'Brand';
      const aspectOverride =
        typeof body.aspect_ratio === "string" && body.aspect_ratio.trim()
          ? body.aspect_ratio.trim()
          : null;
      // Prefer full generated theme cache; fall back to Phase 1 simple overrides.
      // Always merge fontFamily from brand_settings if the cache was generated before a font was set.
      const cacheOverrides = cacheToOverrides(assetsResult.data?.style_profile_cache);
      const brandFont = typeof settings?.font_family === 'string' && settings.font_family.trim()
        ? settings.font_family.trim() : undefined;
      const brandOverrides = cacheOverrides
        ? { ...cacheOverrides, fontFamily: (cacheOverrides.fontFamily as string | undefined) ?? brandFont }
        : {
            primaryColor: typeof settings?.primary_colour === 'string' && settings.primary_colour.trim()
              ? settings.primary_colour.trim()
              : undefined,
            secondaryColor: typeof settings?.secondary_colour === 'string' && settings.secondary_colour.trim()
              ? settings.secondary_colour.trim()
              : undefined,
            fontFamily: brandFont,
          };
      const html = renderToggledCreativeDbRow({
        ...creative,
        aspect_ratio: aspectOverride ?? (creative as { aspect_ratio?: string | null }).aspect_ratio ?? null,
        instagram_handle: settings?.instagram_handle ?? null,
        business_name: businessName,
        brandOverrides,
      });
      if (!html) {
        return new Response(JSON.stringify({ error: 'Creative is not a Toggled layout' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ html }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const workspaceId = typeof body.workspaceId === 'string' ? body.workspaceId.trim() : '';
    if (!workspaceId) {
      return new Response(JSON.stringify({ error: 'creativeId or workspaceId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    validateUUID(workspaceId, 'workspaceId');

    const { data: ws, error: wsError } = await supabase
      .from('workspaces')
      .select('id, owner_id')
      .eq('id', workspaceId)
      .maybeSingle();
    if (wsError || !ws || ws.owner_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Workspace not found or access denied' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const layout = typeof body.toggled_layout_id === 'string' ? body.toggled_layout_id.trim().toLowerCase() : '';
    const theme = typeof body.toggled_theme_id === 'string' ? body.toggled_theme_id.trim().toLowerCase() : '';
    if (!layout || !theme) {
      return new Response(JSON.stringify({ error: 'toggled_layout_id and toggled_theme_id are required for preview' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const [previewSettingsResult, previewAssetsResult] = await Promise.all([
      supabase
        .from('brand_settings')
        .select('primary_colour, secondary_colour, font_family, instagram_handle, business_name, brand_name')
        .eq('workspace_id', workspaceId)
        .maybeSingle(),
      supabase
        .from('brand_assets')
        .select('style_profile_cache')
        .eq('workspace_id', workspaceId)
        .maybeSingle(),
    ]);
    const previewSettings = previewSettingsResult.data;

    // Prefer full generated theme cache; fall back to Phase 1 simple overrides.
    // Always merge fontFamily from brand_settings if the cache was generated before a font was set.
    const previewCacheOverrides = cacheToOverrides(previewAssetsResult.data?.style_profile_cache);
    const previewBrandFont = typeof previewSettings?.font_family === 'string' && previewSettings.font_family.trim()
      ? previewSettings.font_family.trim() : undefined;
    const previewBrandOverrides = previewCacheOverrides
      ? { ...previewCacheOverrides, fontFamily: (previewCacheOverrides.fontFamily as string | undefined) ?? previewBrandFont }
      : {
          primaryColor: typeof previewSettings?.primary_colour === 'string' && previewSettings.primary_colour.trim()
            ? previewSettings.primary_colour.trim()
            : undefined,
          secondaryColor: typeof previewSettings?.secondary_colour === 'string' && previewSettings.secondary_colour.trim()
            ? previewSettings.secondary_colour.trim()
            : undefined,
          fontFamily: previewBrandFont,
        };
    const previewBusinessName = body.business_name
      || previewSettings?.business_name
      || previewSettings?.brand_name
      || 'Brand';
    const previewInstagramHandle = body.instagram_handle ?? previewSettings?.instagram_handle ?? null;

    const html = renderToggledCreativeDbRow({
      layout_type: `toggled:${layout}:${theme}`,
      toggled_layout_id: layout,
      toggled_theme_id: theme,
      toggled_fields: body.toggled_fields ?? {},
      header_text: null,
      description_text: null,
      cta_text: null,
      intro_text: null,
      content_text: null,
      label_text: null,
      background_image_url: null,
      image_a_url: null,
      image_b_url: null,
      brand_logo_url: null,
      show_header: true,
      show_description: true,
      show_cta: true,
      show_logo: true,
      show_instagram_handle: true,
      instagram_handle: previewInstagramHandle,
      business_name: previewBusinessName,
      brandOverrides: previewBrandOverrides,
    });
    if (!html) {
      return new Response(JSON.stringify({ error: 'Invalid toggled layout or theme' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ html }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    return errorResponse(error, corsHeaders);
  }
});
