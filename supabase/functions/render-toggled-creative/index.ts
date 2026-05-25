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
      const { data: settings, error: settingsError } = await supabase
        .from('brand_settings')
        .select('instagram_handle, business_name, brand_name')
        .eq('workspace_id', creative.campaign.workspace_id)
        .maybeSingle();
      if (settingsError) {
        console.warn('[render-toggled-creative] brand_settings:', settingsError.message);
      }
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
      const html = renderToggledCreativeDbRow({
        ...creative,
        aspect_ratio: aspectOverride ?? (creative as { aspect_ratio?: string | null }).aspect_ratio ?? null,
        instagram_handle: settings?.instagram_handle ?? null,
        business_name: businessName,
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
      instagram_handle: body.instagram_handle ?? null,
      business_name: typeof body.business_name === 'string' ? body.business_name : 'Brand',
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
