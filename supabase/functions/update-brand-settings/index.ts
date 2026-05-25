import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';

const corsHeaders = getCorsHeaders();

const cleanString = (value?: string | null) => (typeof value === 'string' ? value.trim() : '');
const toArray = (value: unknown) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((entry) => cleanString(entry)).filter(Boolean);
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
  return [];
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing authorization header');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const body = await req.json();
    const workspaceId = cleanString(body?.workspace_id);
    if (!workspaceId) throw new Error('workspace_id is required');

    const { data: workspace, error: workspaceError } = await supabase
      .from('workspaces')
      .select('id, owner_id, name')
      .eq('id', workspaceId)
      .eq('owner_id', user.id)
      .single();

    if (workspaceError || !workspace) {
      throw new Error('Workspace not found or you do not have access');
    }

    const colours = toArray(body?.colours);
    const values = toArray(body?.values);
    const contentExamples = toArray(body?.content_examples);
    const exampleImages = toArray(body?.example_images);

    console.log('[update-brand-settings] Received example_images:', body?.example_images);
    console.log('[update-brand-settings] Processed exampleImages:', exampleImages);

    const payload = {
      workspace_id: workspaceId,
      brand_name: cleanString(body?.brand_name) || workspace.name,
      tone_of_voice: cleanString(body?.tone_of_voice) || null,
      summary: cleanString(body?.summary) || null,
      logo_url: cleanString(body?.logo_url) || null,
      audience: cleanString(body?.audience) || null,
      primary_colour: cleanString(body?.primary_colour) || null,
      secondary_colour: cleanString(body?.secondary_colour) || null,
      preferred_on_image_text_colour: cleanString(body?.preferred_on_image_text_colour) || null,
      font_family: cleanString(body?.font_family) || null,
      brand_vibe: cleanString(body?.brand_vibe) || null,
      industry: cleanString(body?.industry) || null,
      business_name: cleanString(body?.business_name) || null,
      instagram_handle: cleanString(body?.instagram_handle) || null,
      location: cleanString(body?.location) || null,
      colours,
      values,
      content_examples: contentExamples,
      example_images: exampleImages,
    };
    
    console.log('[update-brand-settings] Final payload example_images:', payload.example_images);

    const { data: brandSettings, error } = await supabase
      .from('brand_settings')
      .upsert(payload, { onConflict: 'workspace_id' })
      .select()
      .single();

    if (error) {
      throw new Error(error.message || 'Failed to update brand settings');
    }

    return new Response(
      JSON.stringify({ success: true, brandSettings }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('update-brand-settings error:', error);

    // SECURITY: Only expose safe, expected error messages to the client
    const safeMessages = [
      'Missing authorization header',
      'Not authenticated',
      'workspace_id is required',
      'Workspace not found or you do not have access',
    ];
    const rawMessage = error instanceof Error ? error.message : '';
    const errorMessage = safeMessages.includes(rawMessage) ? rawMessage : 'An error occurred. Please try again.';

    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});


