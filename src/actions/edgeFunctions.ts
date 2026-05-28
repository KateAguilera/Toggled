import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const IS_DEV = import.meta.env.DEV;
// Same-origin `/functions/v1/*` in all environments: Vite dev proxy (vite.config.ts)
// and Vercel rewrites (vercel.json) forward to Supabase without browser CORS.
export const EDGE_FUNCTION_BASE = "/functions/v1";

const ERROR_MESSAGES = {
  missingEnv: "Supabase URL is not configured. Please set VITE_SUPABASE_URL.",
  missingSession: "You must be signed in to continue.",
};

/** Response shape from `export-creative-ai-png` (includes server-fetched PNG bytes for CORS-safe download). */
export type ExportCreativeAiPngResponse = {
  success: boolean;
  imageUrl: string;
  imagePngBase64?: string;
};

async function getAccessToken() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const accessToken = data.session?.access_token;
  if (!accessToken) {
    throw new Error(ERROR_MESSAGES.missingSession);
  }
  return accessToken;
}

export async function callEdgeFunction<TResponse>(functionName: string, body: unknown) {
  if (!SUPABASE_URL) {
    throw new Error(ERROR_MESSAGES.missingEnv);
  }

  const accessToken = await getAccessToken();

  if (import.meta.env.DEV) {
    console.log(`[callEdgeFunction] Calling ${functionName}`);
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  // Supabase expects `apikey` for edge function calls (older anon JWT keys start with `eyJ`,
  // newer publishable keys start with `sb_publishable_`). Send it whenever configured.
  if (SUPABASE_ANON_KEY) {
    headers.apikey = SUPABASE_ANON_KEY;
  }

  if (import.meta.env.DEV) {
    console.log('[callEdgeFunction] Request URL:', `${EDGE_FUNCTION_BASE}/${functionName}`);
  }

  let response;
  try {
    response = await fetch(`${EDGE_FUNCTION_BASE}/${functionName}`, {
      method: "POST",
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (fetchError: unknown) {
    console.error('[callEdgeFunction] Fetch failed:', fetchError);
    const errMsg = fetchError instanceof Error ? fetchError.message : '';
    const failedToFetch = errMsg.includes('Failed to fetch');
    const baseMessage = failedToFetch
      ? 'Failed to reach Supabase edge function. Check VITE_SUPABASE_URL, your publishable key, network access, and that edge functions are deployed.'
      : 'Failed to connect to edge function.';
    const hints = [];
    if (IS_DEV && EDGE_FUNCTION_BASE) {
      hints.push(`Function: ${functionName}`);
      hints.push(`URL: ${EDGE_FUNCTION_BASE}/${functionName}`);
    }
    if (!failedToFetch && errMsg) {
      hints.push(`Original error: ${errMsg}`);
    }
    throw new Error([baseMessage, ...hints].join('\n'));
  }

  const rawText = await response.text();

  let parsed: TResponse & { error?: string } | null = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch (parseError) {
      if (import.meta.env.DEV) {
        console.error(`[callEdgeFunction] Failed to parse response from ${functionName}`);
      }
      throw new Error(`Failed to parse response from ${functionName}`);
    }
  }

  if (!response.ok) {
    let message = parsed?.error || `Edge function ${functionName} failed (${response.status} ${response.statusText})`;
    if (IS_DEV && EDGE_FUNCTION_BASE) {
      message += ` [URL: ${EDGE_FUNCTION_BASE}/${functionName}]`;
    }
    throw new Error(message);
  }

  if (parsed?.error) {
    throw new Error(parsed.error);
  }

  return parsed as TResponse;
}

/** Prefer `{ error }` from the response body when `functions.invoke` returns non-2xx. */
export function getEdgeFunctionInvokeError(
  data: unknown,
  error: { message?: string } | null,
): string {
  if (data && typeof data === "object" && data !== null && "error" in data) {
    const bodyError = (data as { error: unknown }).error;
    if (typeof bodyError === "string" && bodyError.trim()) {
      return bodyError.trim();
    }
  }
  return error?.message?.trim() || "Request failed";
}

export async function createCheckoutSession(): Promise<{ url: string }> {
  return callEdgeFunction<{ url: string }>("create-checkout-session", {});
}

export async function createBillingPortalSession(): Promise<{ url: string }> {
  return callEdgeFunction<{ url: string }>("create-billing-portal-session", {});
}

export async function testEdgeFunctionConnection(functionName: string) {
  if (!SUPABASE_URL) {
    throw new Error(ERROR_MESSAGES.missingEnv);
  }

  const url = `${EDGE_FUNCTION_BASE}/${functionName}`;
  try {
    const response = await fetch(url, { method: 'OPTIONS' });
    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      url,
    };
  } catch (error: unknown) {
    const detail = error instanceof Error ? ` ${error.message}` : '';
    throw new Error(`Failed to reach Supabase edge function OPTIONS endpoint.${detail} URL: ${url}`);
  }
}

