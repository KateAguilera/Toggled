import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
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
  injectAiHtmlEditorStyles,
} from '../_shared/inject-ai-html-editor-styles.ts';

const corsHeaders = getCorsHeaders();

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

    const aiHtml = creative.ai_html;
    if (!aiHtml || typeof aiHtml !== 'string') {
      throw new Error('Creative has no ai_html to export. Generate the AI preview first.');
    }

    const mergedHero = applyHeroImageToAiHtml(aiHtml, creative.background_image_url);
    const htmlForExport = injectAiHtmlEditorStyles(
      mergedHero,
      creativeRowToAiHtmlStylePrefs(creative),
    );

    const hctiUserId = Deno.env.get('HCTI_USER_ID') ?? Deno.env.get('HCTI_ID');
    const hctiApiKey = Deno.env.get('HCTI_API_KEY');

    if (!hctiUserId || !hctiApiKey) {
      throw new Error('HCTI_USER_ID and HCTI_API_KEY must be configured');
    }

    const basicAuth = btoa(`${hctiUserId}:${hctiApiKey}`);

    const hctiResponse = await fetch('https://hcti.io/v1/image', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        html: htmlForExport,
        viewport_width: 1080,
        viewport_height: 1350,
      }),
    });

    if (!hctiResponse.ok) {
      const errText = await hctiResponse.text();
      console.error('HCTI API error:', hctiResponse.status, errText);
      throw new Error(`Image export failed: ${hctiResponse.status}`);
    }

    const hctiData = await hctiResponse.json();
    const imageUrl = hctiData.url;

    if (!imageUrl) {
      throw new Error('No image URL returned from HCTI');
    }

    const { error: updateError } = await supabase
      .from('creatives')
      .update({ ai_image_url: imageUrl })
      .eq('id', creativeId);

    if (updateError) {
      console.error('Failed to update ai_image_url:', updateError);
      // Still return the imageUrl - the export succeeded
    }

    return new Response(
      JSON.stringify({ success: true, imageUrl }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: unknown) {
    console.error('export-creative-ai-png error:', err);
    return errorResponse(err, corsHeaders, 400);
  }
});
