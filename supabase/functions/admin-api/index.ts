/**
 * ADMIN_EMAIL — required Supabase secret for this function
 * ---------------------------------------------------------------------------
 * Before deploying, set the admin email in your Supabase project (must match
 * the Google/email login you use for the dashboard):
 *
 *   npx supabase secrets set ADMIN_EMAIL=you@yourdomain.com
 *
 * Or in Dashboard: Project Settings → Edge Functions → Secrets → add ADMIN_EMAIL
 *
 * Without this secret, all admin actions return 503. Only that exact email
 * (case-insensitive) can call list/update endpoints after JWT verification.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import {
  AuthError,
  createServiceClient,
  errorResponse,
  requireAuth,
} from '../_shared/auth-utils.ts';

const corsHeaders = getCorsHeaders();

type User = { email?: string | null };

function assertAdmin(user: User): void {
  const expected = Deno.env.get('ADMIN_EMAIL')?.trim().toLowerCase();
  if (!expected) {
    throw new AuthError('Admin access is not configured (missing ADMIN_EMAIL secret)', 503);
  }
  const email = typeof user.email === 'string' ? user.email.trim().toLowerCase() : '';
  if (!email || email !== expected) {
    throw new AuthError('Forbidden', 403);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    if (req.method !== 'POST') {
      throw new AuthError('Method not allowed', 405);
    }

    const { user } = await requireAuth(req);
    assertAdmin(user);

    const body = (await req.json()) as {
      action?: unknown;
      payload?: Record<string, unknown>;
    };
    const action = typeof body.action === 'string' ? body.action.trim() : '';
    const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};

    const supabase = createServiceClient();

    if (action === 'ping') {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'listCampaignDefinitions') {
      const { data, error } = await supabase
        .from('campaign_definitions')
        .select(
          'id, title, description, category, active_window, priority, creatives, ai_prompt, creative_direction, created_at, updated_at',
        )
        .order('priority', { ascending: false })
        .order('title', { ascending: true });

      if (error) {
        throw new Error(`Failed to list campaign definitions: ${error.message}`);
      }

      return new Response(JSON.stringify({ definitions: data ?? [] }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'updateCampaignDefinition') {
      const id = typeof payload.id === 'string' ? payload.id.trim() : '';
      if (!id) {
        throw new AuthError('Missing payload.id', 400);
      }

      const updates: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };

      if ('ai_prompt' in payload) {
        if (typeof payload.ai_prompt !== 'string') {
          throw new AuthError('ai_prompt must be a string', 400);
        }
        updates.ai_prompt = payload.ai_prompt;
      }

      if ('creative_direction' in payload) {
        const v = payload.creative_direction;
        if (v !== null && typeof v !== 'string') {
          throw new AuthError('creative_direction must be a string or null', 400);
        }
        updates.creative_direction = v === null ? null : v;
      }

      const payloadFieldKeys = Object.keys(updates).filter((k) => k !== 'updated_at');
      if (payloadFieldKeys.length === 0) {
        throw new AuthError('No fields to update (send ai_prompt and/or creative_direction)', 400);
      }

      const { data, error } = await supabase
        .from('campaign_definitions')
        .update(updates)
        .eq('id', id)
        .select(
          'id, title, description, category, active_window, priority, creatives, ai_prompt, creative_direction, created_at, updated_at',
        )
        .maybeSingle();

      if (error) {
        throw new Error(`Update failed: ${error.message}`);
      }
      if (!data) {
        throw new AuthError('Campaign definition not found', 404);
      }

      return new Response(JSON.stringify({ definition: data }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    throw new AuthError(`Unknown action: ${action || '(empty)'}`, 400);
  } catch (err: unknown) {
    console.error('[admin-api]', err);
    return errorResponse(err, corsHeaders);
  }
});
