import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const EDGE_FUNCTION_BASE = SUPABASE_URL ? `${SUPABASE_URL}/functions/v1` : null;
const IS_DEV = import.meta.env.DEV;

const ERROR_MESSAGES = {
  missingEnv: "Supabase URL is not configured. Please set VITE_SUPABASE_URL.",
  missingSession: "You must be signed in to continue.",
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
  if (!EDGE_FUNCTION_BASE) {
    throw new Error(ERROR_MESSAGES.missingEnv);
  }

  const accessToken = await getAccessToken();

  console.log(`[callEdgeFunction] Calling ${functionName} with body:`, body);

  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  // Supabase expects `apikey` for edge function calls (older anon JWT keys start with `eyJ`,
  // newer publishable keys start with `sb_publishable_`). Send it whenever configured.
  if (SUPABASE_ANON_KEY) {
    headers.apikey = SUPABASE_ANON_KEY;
  }

  console.log('[callEdgeFunction] Request URL:', `${EDGE_FUNCTION_BASE}/${functionName}`);
  console.log('[callEdgeFunction] Request headers:', { ...headers, Authorization: 'Bearer ***' });

  let response;
  try {
    response = await fetch(`${EDGE_FUNCTION_BASE}/${functionName}`, {
      method: "POST",
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (fetchError: any) {
    console.error('[callEdgeFunction] Fetch failed:', fetchError);
    const failedToFetch = typeof fetchError?.message === 'string' && fetchError.message.includes('Failed to fetch');
    const baseMessage = failedToFetch
      ? 'Failed to reach Supabase edge function. Check VITE_SUPABASE_URL, your publishable key, network access, and that edge functions are deployed.'
      : 'Failed to connect to edge function.';
    const hints = [];
    if (IS_DEV && EDGE_FUNCTION_BASE) {
      hints.push(`Function: ${functionName}`);
      hints.push(`URL: ${EDGE_FUNCTION_BASE}/${functionName}`);
    }
    if (!failedToFetch && fetchError?.message) {
      hints.push(`Original error: ${fetchError.message}`);
    }
    throw new Error([baseMessage, ...hints].join('\n'));
  }

  console.log(`[callEdgeFunction] ${functionName} response status:`, response.status, response.statusText);

  const rawText = await response.text();
  console.log(`[callEdgeFunction] ${functionName} raw response:`, rawText.substring(0, 500));

  let parsed: TResponse & { error?: string } | null = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
      console.log(`[callEdgeFunction] ${functionName} parsed response:`, parsed);
    } catch (parseError) {
      console.error(`[callEdgeFunction] Failed to parse response from ${functionName}:`, parseError);
      console.error(`[callEdgeFunction] Raw text was:`, rawText);
      throw new Error(`Failed to parse response from ${functionName}: ${rawText.substring(0, 100)}`);
    }
  }

  if (!response.ok) {
    let message = parsed?.error || `Edge function ${functionName} failed (${response.status} ${response.statusText})`;
    if (IS_DEV && EDGE_FUNCTION_BASE) {
      message += ` [URL: ${EDGE_FUNCTION_BASE}/${functionName}]`;
    }
    console.error(`[callEdgeFunction] ${functionName} returned error:`, message);
    throw new Error(message);
  }

  if (parsed?.error) {
    console.error(`[callEdgeFunction] ${functionName} has error in response:`, parsed.error);
    throw new Error(parsed.error);
  }

  return parsed as TResponse;
}

export async function testEdgeFunctionConnection(functionName: string) {
  if (!EDGE_FUNCTION_BASE) {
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
  } catch (error: any) {
    const detail = error?.message ? ` ${error.message}` : '';
    throw new Error(`Failed to reach Supabase edge function OPTIONS endpoint.${detail} URL: ${url}`);
  }
}

