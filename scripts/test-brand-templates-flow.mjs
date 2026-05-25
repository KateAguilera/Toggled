import 'dotenv/config';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

function requireEnv(name) {
  const v = process.env[name];
  if (!v || !String(v).trim()) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return String(v).trim();
}

function optionalEnv(...names) {
  for (const n of names) {
    const v = process.env[n];
    if (v && String(v).trim()) return String(v).trim();
  }
  return null;
}

function isHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function extractStyleFingerprints(html) {
  const styleBlocks = [];
  const re = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const css = (m[1] || '').replace(/\s+/g, ' ').trim();
    if (css) styleBlocks.push(css);
  }
  if (styleBlocks.length === 0) return [];
  // Fingerprint each block; also a combined fingerprint for multi-style templates.
  const perBlock = styleBlocks.map((css) => sha256(css));
  const combined = sha256(styleBlocks.join('\n'));
  return [...perBlock, combined];
}

function pickThreeReferenceImages(images, tags) {
  const urls = Array.isArray(images) ? images.filter((u) => typeof u === 'string') : [];
  const clean = urls.map((u) => u.trim()).filter((u) => u.length > 0 && isHttpUrl(u));
  if (clean.length === 0) return [];

  const tagArr = Array.isArray(tags) ? tags.map((t) => (typeof t === 'string' ? t.trim().toLowerCase() : '')) : [];
  const styleRef = [];
  const other = [];

  for (let i = 0; i < clean.length; i++) {
    const url = clean[i];
    const tag = tagArr[i] || '';
    if (tag === 'style_reference') styleRef.push(url);
    else other.push(url);
  }

  const picked = [...styleRef, ...other].slice(0, 3);
  return picked;
}

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  return { ok: res.ok, status: res.status, data };
}

async function main() {
  const supabaseUrl = requireEnv('SUPABASE_URL');
  const anonKey =
    optionalEnv('SUPABASE_ANON_KEY', 'VITE_SUPABASE_ANON_KEY') ?? requireEnv('SUPABASE_ANON_KEY');

  const functionBase =
    optionalEnv('FUNCTIONS_BASE_URL') ??
    `${supabaseUrl.replace(/\/$/, '')}`;

  const presetId = optionalEnv('PRESET_ID') ?? 'business_essentials';

  const testJwt = optionalEnv('TEST_USER_JWT');
  const email = optionalEnv('TEST_USER_EMAIL');
  const password = optionalEnv('TEST_USER_PASSWORD');

  const supabase = createClient(supabaseUrl, anonKey);

  let accessToken = testJwt;
  if (!accessToken) {
    if (!email || !password) {
      throw new Error(
        'Provide either TEST_USER_JWT or (TEST_USER_EMAIL + TEST_USER_PASSWORD) to obtain an access token.'
      );
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data?.session?.access_token) {
      throw new Error(`Failed to sign in test user: ${error?.message ?? 'unknown error'}`);
    }
    accessToken = data.session.access_token;
  }

  const authHeaders = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  // 1) Find a workspace_id accessible to this user.
  const { data: ws, error: wsErr } = await supabase
    .from('workspaces')
    .select('id')
    .limit(1)
    .maybeSingle();
  if (wsErr) throw new Error(`Failed to query workspaces: ${wsErr.message}`);
  if (!ws?.id) throw new Error('No workspace found for this user (or RLS blocked).');
  const workspaceId = ws.id;
  console.log('workspaceId:', workspaceId);

  // 2) Get 3 reference image URLs from brand_assets for that workspace.
  const { data: assets, error: assetsErr } = await supabase
    .from('brand_assets')
    .select('images, image_tags')
    .eq('workspace_id', workspaceId)
    .maybeSingle();
  if (assetsErr) throw new Error(`Failed to query brand_assets: ${assetsErr.message}`);

  const images = Array.isArray(assets?.images) ? assets.images : [];
  const tags = Array.isArray(assets?.image_tags) ? assets.image_tags : [];
  const referenceImageUrls = pickThreeReferenceImages(images, tags);
  if (referenceImageUrls.length < 1) {
    throw new Error('No usable http(s) image URLs found in brand_assets.images for this workspace.');
  }
  console.log('referenceImageUrls:', referenceImageUrls);

  // 3) Call generate-brand-templates with those images.
  const genTemplatesUrl = `${functionBase}/functions/v1/generate-brand-templates`;
  const genTemplatesBody = { workspaceId, referenceImageUrls };
  const genTemplates = await fetchJson(genTemplatesUrl, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify(genTemplatesBody),
  });
  console.log('\n=== generate-brand-templates response ===');
  console.log(JSON.stringify({ ok: genTemplates.ok, status: genTemplates.status, data: genTemplates.data }, null, 2));
  if (!genTemplates.ok) throw new Error('generate-brand-templates failed');

  // Fetch stored templates (latest) so we can fingerprint them.
  const { data: stored, error: storedErr } = await supabase
    .from('brand_templates')
    .select('id, templates, created_at')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (storedErr) throw new Error(`Failed to query brand_templates: ${storedErr.message}`);
  const storedTemplates = Array.isArray(stored?.templates) ? stored.templates : [];

  const storedFingerprints = storedTemplates.flatMap((t) => {
    const code = typeof t?.code === 'string' ? t.code : '';
    if (!code) return [];
    return extractStyleFingerprints(code).map((fp) => ({ fp, templateId: t.id, templateName: t.name }));
  });

  // 4) Call generate-campaign (creates campaign + creatives), then call generate-creative-ai for creative 1.
  const genCampaignUrl = `${functionBase}/functions/v1/generate-campaign`;
  const genCampaignBody = {
    workspaceId,
    type: 'preset',
    presetId,
    offerDetails: '',
    industry: 'general',
    templatesVersion: 'v1',
  };
  const genCampaign = await fetchJson(genCampaignUrl, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify(genCampaignBody),
  });
  console.log('\n=== generate-campaign response (truncated) ===');
  const campaignTruncated = {
    ok: genCampaign.ok,
    status: genCampaign.status,
    data: genCampaign.data?.campaign
      ? { campaign: { id: genCampaign.data.campaign.id, title: genCampaign.data.campaign.title, preset_id: genCampaign.data.campaign.preset_id } }
      : genCampaign.data,
    creatives_count: Array.isArray(genCampaign.data?.creatives) ? genCampaign.data.creatives.length : 0,
  };
  console.log(JSON.stringify(campaignTruncated, null, 2));
  if (!genCampaign.ok) throw new Error('generate-campaign failed');

  const creatives = Array.isArray(genCampaign.data?.creatives) ? genCampaign.data.creatives : [];
  if (creatives.length === 0) throw new Error('generate-campaign returned no creatives');
  const firstCreative = creatives[0];

  // Load brand_settings for brandProfile inputs (same as frontend flow).
  const { data: brandSettings, error: bsErr } = await supabase
    .from('brand_settings')
    .select('*')
    .eq('workspace_id', workspaceId)
    .maybeSingle();
  if (bsErr) throw new Error(`Failed to query brand_settings: ${bsErr.message}`);
  if (!brandSettings) throw new Error('brand_settings missing for workspace');

  const genCreativeUrl = `${functionBase}/functions/v1/generate-creative-ai`;
  const genCreativeBody = {
    brandProfile: {
      name: brandSettings.business_name ?? brandSettings.brand_name,
      primary_color: brandSettings.primary_colour ?? undefined,
      secondary_color: brandSettings.secondary_colour ?? undefined,
      accent_color: brandSettings.primary_colour ?? undefined,
      font_preference: brandSettings.font_family ?? undefined,
      brand_vibe: brandSettings.brand_vibe ?? brandSettings.tone_of_voice ?? undefined,
      tone: brandSettings.tone ?? undefined,
      logo_url: brandSettings.logo_url ?? undefined,
      instagram_handle: brandSettings.instagram_handle ?? undefined,
    },
    campaignData: {
      campaign_name: genCampaign.data.campaign?.title ?? 'Campaign',
      campaign_type: genCampaign.data.campaign?.campaign_type ?? undefined,
      headline: firstCreative.header_text ?? undefined,
      subheading: firstCreative.description_text ?? undefined,
      cta_text: firstCreative.cta_text ?? undefined,
    },
    postNumber: 1,
    totalPosts: creatives.length,
    workspaceId,
    layout_type: typeof firstCreative.layout_type === 'string' ? firstCreative.layout_type : undefined,
    creative_direction: typeof genCampaign.data?.creative_direction === 'string' ? genCampaign.data.creative_direction : undefined,
  };

  const genCreative = await fetchJson(genCreativeUrl, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify(genCreativeBody),
  });
  console.log('\n=== generate-creative-ai response (summary) ===');
  const html = typeof genCreative.data?.html === 'string' ? genCreative.data.html : '';
  console.log(JSON.stringify({ ok: genCreative.ok, status: genCreative.status, html_length: html.length, error: genCreative.data?.error }, null, 2));
  if (!genCreative.ok) {
    console.log('\nFull generate-creative-ai response:');
    console.log(JSON.stringify(genCreative.data, null, 2));
    throw new Error('generate-creative-ai failed');
  }

  // 5) Verify template usage by matching <style> fingerprints.
  const htmlFingerprints = extractStyleFingerprints(html);
  const matches = [];
  for (const fp of htmlFingerprints) {
    const found = storedFingerprints.find((x) => x.fp === fp);
    if (found) matches.push(found);
  }

  console.log('\n=== Template usage verdict ===');
  if (matches.length > 0) {
    const unique = new Map(matches.map((m) => [m.templateId, m]));
    console.log('USED_STORED_TEMPLATE:', true);
    console.log('matched_templates:', [...unique.values()]);
  } else {
    console.log('USED_STORED_TEMPLATE:', false);
    console.log('reason: No <style> fingerprint match between stored template code and returned HTML. (May have fallen back to AI generation, or templates use only inline styles.)');
  }

  const printHtml = optionalEnv('PRINT_HTML') === '1';
  if (printHtml) {
    console.log('\n=== Returned HTML (full) ===\n');
    console.log(html);
  } else {
    console.log('\nHTML preview (first 500 chars):');
    console.log(html.slice(0, 500));
  }
}

main().catch((err) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error('\nTEST FAILED:', message);
  process.exitCode = 1;
});

