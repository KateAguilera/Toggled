/**
 * Shared CORS utility for Supabase Edge Functions.
 *
 * - In production, restricts Access-Control-Allow-Origin to the APP_URL.
 * - In production WITHOUT APP_URL, uses a non-matching placeholder that will
 *   cause CORS failures, surfacing the misconfiguration immediately.
 * - Falls back to '*' only in local development (no DENO_DEPLOYMENT_ID).
 *
 * APP_URL is normalized to a bare origin (scheme + host + port) so a trailing
 * slash or accidental path does not break the exact match browsers require for
 * Access-Control-Allow-Origin vs the request Origin header.
 */
function normalizeCorsAllowOrigin(appUrl: string): string {
  const trimmed = appUrl.trim();
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed.replace(/\/+$/, '');
  }
}

export function getCorsHeaders(): Record<string, string> {
  const appUrl = Deno.env.get('APP_URL');
  const isProduction = !!Deno.env.get('DENO_DEPLOYMENT_ID');

  let origin: string;
  if (appUrl) {
    origin = normalizeCorsAllowOrigin(appUrl);
  } else if (isProduction) {
    // SECURITY: Fail closed in production. A non-matching origin causes the
    // browser to block the response, making the misconfiguration obvious.
    console.error(
      '[SECURITY] APP_URL is not set in production – CORS will reject all cross-origin requests. ' +
      'Set the APP_URL secret on your Supabase project immediately.',
    );
    origin = 'https://app-url-not-configured.invalid';
  } else {
    // Local development: allow all origins
    origin = '*';
  }

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  };
}

/**
 * Returns a 200 OK response with the appropriate CORS headers
 * for handling OPTIONS preflight requests.
 */
export function handleCorsPreFlight(): Response {
  return new Response('ok', {
    status: 200,
    headers: getCorsHeaders(),
  });
}
