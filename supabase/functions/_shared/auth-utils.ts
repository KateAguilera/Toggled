import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { isSubscriptionGateEnabled } from './subscription-gate.ts';

/**
 * Validates the Authorization header and returns the authenticated user.
 * Throws if missing or invalid.
 */
export async function requireAuth(req: Request) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    throw new AuthError('Missing authorization header', 401);
  }

  const supabaseAuth = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: { user }, error } = await supabaseAuth.auth.getUser();
  if (error || !user) {
    throw new AuthError('Not authenticated', 401);
  }

  return { user, supabaseAuth };
}

/**
 * Creates a service-role Supabase client for DB operations that bypass RLS.
 */
export function createServiceClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  );
}

/**
 * Verifies that the authenticated user owns the given workspace.
 * Uses the service-role client to check workspace ownership.
 */
export async function requireWorkspaceAccess(
  supabase: ReturnType<typeof createClient>,
  workspaceId: string,
  userId: string,
): Promise<void> {
  const { data: workspace, error } = await supabase
    .from('workspaces')
    .select('id, owner_id')
    .eq('id', workspaceId)
    .single();

  if (error || !workspace) {
    throw new AuthError('Workspace not found', 404);
  }

  if (workspace.owner_id !== userId) {
    throw new AuthError('Access denied: you do not own this workspace', 403);
  }
}

/**
 * Verifies the user owns the workspace that contains a creative (via campaign).
 * Returns the creative data.
 */
export async function requireCreativeAccess(
  supabase: ReturnType<typeof createClient>,
  creativeId: string,
  userId: string,
): Promise<any> {
  const { data: creative, error: creativeError } = await supabase
    .from('creatives')
    .select('*, campaign:campaigns(workspace_id)')
    .eq('id', creativeId)
    .single();

  if (creativeError || !creative) {
    throw new AuthError('Creative not found', 404);
  }

  const workspaceId = creative.campaign?.workspace_id;
  if (!workspaceId) {
    throw new AuthError('Creative has no associated workspace', 404);
  }

  await requireWorkspaceAccess(supabase, workspaceId, userId);
  return creative;
}

/**
 * Validates that a string is a valid UUID v4 format.
 * Use this to validate user-supplied IDs before database queries.
 */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateUUID(value: unknown, fieldName = 'id'): string {
  if (typeof value !== 'string' || !UUID_REGEX.test(value)) {
    throw new AuthError(`Invalid ${fieldName} format`, 400);
  }
  return value;
}

/**
 * Verifies the user has an active subscription or beta access.
 */
export async function requireActiveSubscription(
  supabase: ReturnType<typeof createClient>,
  userId: string,
): Promise<void> {
  if (!isSubscriptionGateEnabled()) {
    return;
  }

  const { data: subscription, error } = await supabase
    .from('user_subscriptions')
    .select('account_status, beta_user')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new AuthError('Failed to verify subscription', 500);
  }

  const hasAccess =
    subscription?.beta_user === true || subscription?.account_status === 'subscribed';

  if (!hasAccess) {
    throw new AuthError('Active subscription required', 402);
  }
}

/**
 * Custom error class that includes an HTTP status code.
 */
export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number = 403) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

/**
 * Builds a safe error response, never leaking stack traces.
 */
export function errorResponse(
  error: unknown,
  corsHeaders: Record<string, string>,
  defaultStatus = 500,
): Response {
  let message = 'Internal server error';
  let status = defaultStatus;

  if (error instanceof AuthError) {
    message = error.message;
    status = error.status;
  } else if (error instanceof Error) {
    message = error.message;
  }

  // Never include stack traces or internal details
  return new Response(
    JSON.stringify({ error: message }),
    { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  );
}

/**
 * Validates a URL to prevent SSRF attacks.
 * Blocks private IPs, internal networks, and non-HTTP protocols.
 */
export function validateExternalUrl(urlString: string): URL {
  let url: URL;
  try {
    // Ensure protocol
    if (!/^https?:\/\//i.test(urlString.trim())) {
      urlString = `https://${urlString.trim()}`;
    }
    url = new URL(urlString);
  } catch {
    throw new Error('Invalid URL');
  }

  // Only allow http/https
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP(S) URLs are allowed');
  }

  const hostname = url.hostname.toLowerCase();

  // Block private/reserved IPs
  // Note: url.hostname strips brackets from IPv6 addresses, e.g. [::1] → ::1
  const blockedPatterns = [
    /^localhost$/i,
    /^127\./,
    /^10\./,
    /^172\.(1[6-9]|2\d|3[01])\./,
    /^192\.168\./,
    /^169\.254\./, // Link-local / cloud metadata
    /^0\./,
    /^::1$/,       // IPv6 loopback (hostname without brackets)
    /^fc/i,        // IPv6 unique local (hostname without brackets)
    /^fd/i,        // IPv6 unique local
    /^fe80/i,      // IPv6 link-local
    /^metadata\.google\.internal$/i,
  ];

  for (const pattern of blockedPatterns) {
    if (pattern.test(hostname)) {
      throw new Error('URLs pointing to internal networks are not allowed');
    }
  }

  return url;
}
