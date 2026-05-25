import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import {
  requireAuth,
  createServiceClient,
  requireCreativeAccess,
  validateUUID,
  errorResponse,
} from '../_shared/auth-utils.ts';
import { applyHeroImageToAiHtml } from '../_shared/apply-hero-to-ai-html.ts';
import {
  creativeRowToAiHtmlStylePrefs,
  creativeUsesInjectedAiHtmlTextColors,
  injectAiHtmlEditorStyles,
} from '../_shared/inject-ai-html-editor-styles.ts';
import { applyAiHtmlDataFieldPlainText } from '../_shared/apply-ai-html-plain-text-fields.ts';
import { renderToggledCreativeDbRow } from '../_dist/toggled-ssr.mjs';
import {
  parseCreativeAspectFormat,
  creativeAspectDimensions,
} from '../_shared/creative-format.ts';

const corsHeaders = getCorsHeaders();

function toggledCanonicalCreative(c: {
  toggled_layout_id?: string | null;
  toggled_theme_id?: string | null;
  layout_type?: string | null;
}): boolean {
  if (typeof c.toggled_layout_id === 'string' && c.toggled_layout_id.trim() && typeof c.toggled_theme_id === 'string' && c.toggled_theme_id.trim()) {
    return true;
  }
  return /^toggled:/i.test(String(c.layout_type ?? ''));
}

/** Binary-safe base64 for large PNGs (chunked to avoid max call stack / arg limits). */
function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunk = 8192;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, Math.min(i + chunk, bytes.length));
    binary += String.fromCharCode.apply(null, slice as unknown as number[]);
  }
  return btoa(binary);
}

function isAllowedHctiImageUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return false;
    return u.hostname === 'hcti.io' || u.hostname.endsWith('.hcti.io');
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const { user } = await requireAuth(req);
    const supabase = createServiceClient();

    const body = await req.json().catch(() => ({}));
    const creativeId = body?.creativeId;

    if (!creativeId) {
      throw new Error('creativeId is required');
    }
    validateUUID(creativeId, 'creativeId');

    const creative = await requireCreativeAccess(supabase, creativeId, user.id);

    let aiHtml: string | null = typeof creative.ai_html === 'string' ? creative.ai_html : null;

    if (toggledCanonicalCreative(creative)) {
      const workspaceId = creative.campaign?.workspace_id as string | undefined;
      if (workspaceId) {
        const { data: settings } = await supabase
          .from('brand_settings')
          .select('instagram_handle, business_name, brand_name')
          .eq('workspace_id', workspaceId)
          .maybeSingle();
        const businessName =
          (typeof settings?.business_name === 'string' && settings.business_name.trim()
            ? settings.business_name.trim()
            : '') ||
          (typeof settings?.brand_name === 'string' ? settings.brand_name.trim() : '') ||
          'Brand';
        const refreshed = renderToggledCreativeDbRow({
          ...creative,
          instagram_handle: settings?.instagram_handle ?? null,
          business_name: businessName,
        });
        if (refreshed) {
          aiHtml = refreshed;
        }
      }
    }

    if (!aiHtml || typeof aiHtml !== 'string') {
      throw new Error('Creative has no ai_html to export. Generate the AI preview first.');
    }

    const mergedHero = applyHeroImageToAiHtml(aiHtml, creative.background_image_url);
    const withEditorStyles = injectAiHtmlEditorStyles(
      mergedHero,
      creativeRowToAiHtmlStylePrefs(creative),
      {
        headline: creative.header_color,
        subheading: creative.description_color,
        cta: creative.cta_text_color,
      },
      {
        applyTextColorInjects:
          creativeUsesInjectedAiHtmlTextColors(creative) && !/\bdata-toggled-ssr\s*=/i.test(mergedHero),
      },
    );
    const htmlForExport = applyAiHtmlDataFieldPlainText(withEditorStyles, {
      header_text: creative.header_text,
      description_text: creative.description_text,
      cta_text: creative.cta_text,
      intro_text: creative.intro_text,
      content_text: creative.content_text,
      label_text: creative.label_text,
    });

    const hctiUserId = Deno.env.get('HCTI_USER_ID') ?? Deno.env.get('HCTI_ID');
    const hctiApiKey = Deno.env.get('HCTI_API_KEY');

    if (!hctiUserId || !hctiApiKey) {
      throw new Error('HCTI_USER_ID and HCTI_API_KEY must be configured');
    }

    const basicAuth = btoa(`${hctiUserId}:${hctiApiKey}`);

    const exportFormat = parseCreativeAspectFormat(
      (creative as { aspect_ratio?: string | null }).aspect_ratio,
    );
    const { width: viewport_width, height: viewport_height } =
      creativeAspectDimensions(exportFormat);

    const hctiResponse = await fetch('https://hcti.io/v1/image', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        html: htmlForExport,
        viewport_width,
        viewport_height,
      }),
    });

    if (!hctiResponse.ok) {
      const errText = await hctiResponse.text();
      console.error('HCTI API error:', hctiResponse.status, errText);
      throw new Error(`Image export failed: ${hctiResponse.status}`);
    }

    const hctiData = await hctiResponse.json();
    const imageUrl = hctiData.url;

    if (!imageUrl || typeof imageUrl !== 'string') {
      throw new Error('No image URL returned from HCTI');
    }

    if (!isAllowedHctiImageUrl(imageUrl)) {
      throw new Error('Unexpected image URL host from export service');
    }

    const pngRes = await fetch(imageUrl);
    if (!pngRes.ok) {
      const t = await pngRes.text();
      console.error('HCTI image fetch error:', pngRes.status, t.slice(0, 500));
      throw new Error(`Failed to download rendered PNG (${pngRes.status})`);
    }
    const pngBytes = new Uint8Array(await pngRes.arrayBuffer());
    const imagePngBase64 = uint8ArrayToBase64(pngBytes);

    const { error: updateError } = await supabase
      .from('creatives')
      .update({ ai_image_url: imageUrl })
      .eq('id', creativeId);

    if (updateError) {
      console.error('Failed to update ai_image_url:', updateError);
      // Still return the imageUrl - the export succeeded
    }

    return new Response(
      JSON.stringify({ success: true, imageUrl, imagePngBase64 }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: unknown) {
    console.error('export-creative-ai-png error:', err);
    return errorResponse(err, corsHeaders, 400);
  }
});
