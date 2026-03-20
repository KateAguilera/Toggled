/**
 * Test script for classify-image-tag edge function.
 * Run: npx tsx test-classify-image-tag.ts
 * Fetches a Townhouse brand image from Supabase, calls classify-image-tag, then checks logs.
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '.env') });

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const TEST_USER_EMAIL = process.env.TEST_USER_EMAIL;
const TEST_USER_PASSWORD = process.env.TEST_USER_PASSWORD;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !TEST_USER_EMAIL || !TEST_USER_PASSWORD) {
  console.error('Missing required env vars');
  process.exit(1);
}

async function main() {
  const supabase = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!);

  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: TEST_USER_EMAIL,
    password: TEST_USER_PASSWORD,
  });

  if (authError || !authData.session) {
    console.error('Auth failed:', authError?.message ?? 'No session');
    process.exit(1);
  }

  // Find workspace with brand_assets images (prefer Townhouse)
  const { data: workspaces } = await supabase
    .from('workspaces')
    .select('id, name')
    .limit(20);

  let workspaceId: string | null = null;
  let workspaceName = '';
  for (const w of workspaces ?? []) {
    const { data: assets } = await supabase
      .from('brand_assets')
      .select('images')
      .eq('workspace_id', w.id)
      .maybeSingle();
    if (assets?.images && Array.isArray(assets.images) && assets.images.length > 0) {
      workspaceId = w.id;
      workspaceName = w.name;
      if (w.name.toLowerCase().includes('townhouse')) break;
    }
  }

  if (!workspaceId) {
    console.error('No workspace with brand images found');
    process.exit(1);
  }

  console.log('Found workspace:', workspaceName, workspaceId);

  const { data: assets, error: assetsError } = await supabase
    .from('brand_assets')
    .select('images')
    .eq('workspace_id', workspaceId)
    .maybeSingle();

  if (assetsError || !assets?.images || !Array.isArray(assets.images) || assets.images.length === 0) {
    console.error('No brand images for Townhouse:', assetsError?.message ?? 'empty images');
    process.exit(1);
  }

  const overrideUrl = process.argv[2];
  const imageUrl = overrideUrl || assets.images[0];
  if (typeof imageUrl !== 'string' || !imageUrl) {
    console.error('Invalid image URL:', imageUrl);
    process.exit(1);
  }

  console.log('Testing with image URL:', imageUrl);

  const functionUrl = `${SUPABASE_URL!.replace(/\/$/, '')}/functions/v1/classify-image-tag`;
  const response = await fetch(functionUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authData.session.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ imageUrl }),
  });

  const body = await response.json();
  console.log('Status:', response.status);
  console.log('Response:', JSON.stringify(body, null, 2));

  if (!response.ok) {
    console.error('Edge function error');
    process.exit(1);
  }

  console.log('\nTag returned:', body.tag);
  console.log('\nCheck Supabase Dashboard > Edge Functions > classify-image-tag > Logs for:');
  console.log('  - [classifyImageTag] raw response');
  console.log('  - [classifyImageTag] parsed first word (tag)');
  console.log('  - [classifyImageTag] VALID_IMAGE_TAGS.has(tag)');
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
