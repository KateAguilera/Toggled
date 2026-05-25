import { supabase } from "@/integrations/supabase/client";

function clearStuckScrollLock(): void {
  document.body.style.removeProperty("overflow");
  document.documentElement.style.removeProperty("overflow");
}

function purgeSupabaseAuthStorage(): void {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith("sb-") && key.endsWith("-auth-token")) {
      localStorage.removeItem(key);
    }
  }
}

export type SignOutUserResult = {
  ok: boolean;
  error?: string;
};

/**
 * Clears client auth state reliably, including stale or invalid sessions where
 * default signOut() can throw AuthSessionMissingError on older supabase-js.
 */
export async function signOutUser(): Promise<SignOutUserResult> {
  localStorage.removeItem("currentWorkspaceId");
  clearStuckScrollLock();

  const { error: localError } = await supabase.auth.signOut({ scope: "local" });
  if (localError) {
    purgeSupabaseAuthStorage();
  }

  // Best-effort server revoke; ignore failures when session is already gone.
  void supabase.auth.signOut().catch(() => {});

  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    purgeSupabaseAuthStorage();
    const { data: { session: afterPurge } } = await supabase.auth.getSession();
    if (afterPurge) {
      return { ok: false, error: "Could not clear auth session" };
    }
  }

  clearStuckScrollLock();
  return { ok: true };
}
