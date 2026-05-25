/**
 * Test script for generate-creative-ai edge function.
 * Run: npx tsx test-generate-creative.ts
 * Requires TEST_USER_EMAIL and TEST_USER_PASSWORD in .env for auth.
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.resolve(__dirname, '.env');
const result = dotenv.config({ path: envPath });
console.log('Loading .env from:', envPath);
if (result.error) {
  console.warn('dotenv load warning:', result.error.message);
} else {
  console.log('dotenv loaded successfully');
}

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY in .env');
  process.exit(1);
}

const TEST_USER_EMAIL = process.env.TEST_USER_EMAIL;
const TEST_USER_PASSWORD = process.env.TEST_USER_PASSWORD;

console.log('TEST_USER_EMAIL:', TEST_USER_EMAIL ? `${TEST_USER_EMAIL.slice(0, 3)}...` : '(empty)');
console.log('TEST_USER_PASSWORD:', TEST_USER_PASSWORD ? '***' : '(empty)');

if (!TEST_USER_EMAIL || !TEST_USER_PASSWORD) {
  console.error('Missing TEST_USER_EMAIL or TEST_USER_PASSWORD in .env (required for auth)');
  process.exit(1);
}

const brandProfile = {
  name: 'Trieu Nails London',
  primary_color: '#1c1c1c',
  secondary_color: '#c4a8d4',
  accent_color: '#1c1c1c',
  font_preference: 'Inter',
  brand_vibe: 'bold_striking',
  logo_url: null,
};

const campaignData = {
  campaign_name: 'Easter 2025',
  campaign_type: 'seasonal',
  headline: 'treat yourself this Easter',
  subheading: 'limited slots available',
  cta_text: 'Book Now',
};

const postNumber = 1;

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

  const functionUrl = `${SUPABASE_URL!.replace(/\/$/, '')}/functions/v1/generate-creative-ai`;
  const accessToken = authData.session.access_token;

  const response = await fetch(functionUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ brandProfile, campaignData, postNumber }),
  });

  const responseBody = await response.text();
  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(responseBody);
  } catch {
    parsedBody = responseBody;
  }

  console.log('Status:', response.status, response.statusText);
  console.log('Response headers:', Object.fromEntries(response.headers.entries()));
  console.log('Response body:', typeof parsedBody === 'object' ? JSON.stringify(parsedBody, null, 2) : parsedBody);

  if (!response.ok) {
    console.error('Edge function error:', {
      status: response.status,
      statusText: response.statusText,
      body: parsedBody,
    });
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Uncaught error:', err);
  if (err && typeof err === 'object') {
    console.error('Error keys:', Object.keys(err));
    console.error('Error context:', (err as { context?: unknown }).context);
  }
  process.exit(1);
});
