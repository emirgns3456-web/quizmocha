import type { TranslationKey } from "@/lib/i18n";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { authErrorKey } from "./errors";
import { clearTabOnlySession, markTabOnlySession } from "./remember";

/** Keep post-login redirects on the same site. */
export function safeNextPath(
  raw: string | null | undefined,
  fallback = "/account"
): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

/**
 * Starts Supabase's Google OAuth redirect flow. The browser returns to
 * /auth/callback, which exchanges the PKCE code for a cookie-backed session.
 * Returns a translation key when the redirect could not be started.
 */
export async function startGoogleSignIn(options: {
  next?: string | null;
  remember?: boolean;
} = {}): Promise<TranslationKey | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return "authGenericError";

  const next = safeNextPath(options.next, "/account");
  if (options.remember === false) markTabOnlySession();
  else clearTabOnlySession();

  const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  try {
    // Build the authorize URL without navigating yet so a disabled provider can
    // be reported in-page instead of landing the player on a raw JSON error.
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        queryParams: { prompt: "select_account" },
        skipBrowserRedirect: true,
      },
    });
    if (error) {
      clearTabOnlySession();
      if (/provider|oauth|not enabled|unsupported/i.test(error.message ?? "")) {
        return "googleAuthUnavailable";
      }
      return authErrorKey(error);
    }

    const url = data?.url;
    if (!url) {
      clearTabOnlySession();
      return "googleAuthUnavailable";
    }

    try {
      // If the provider is disabled Supabase answers 400 with a readable JSON
      // error (CORS-enabled). An enabled provider answers with a redirect
      // (opaque status 0), so anything below 400 is safe to follow.
      const probe = await fetch(url, {
        method: "GET",
        redirect: "manual",
        credentials: "omit",
      });
      if (probe.status >= 400) {
        clearTabOnlySession();
        return "googleAuthUnavailable";
      }
    } catch {
      // An inconclusive probe (CORS/network) should not block the standard
      // Supabase redirect flow.
    }

    window.location.assign(url);
    return null;
  } catch (err) {
    clearTabOnlySession();
    const message = err instanceof Error ? err.message : String(err ?? "");
    if (/provider|oauth|not enabled|unsupported/i.test(message)) {
      return "googleAuthUnavailable";
    }
    return "authGenericError";
  }
}
