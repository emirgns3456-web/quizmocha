/**
 * "Beni hatırla" (remember me) support for the cookie-backed Supabase session.
 *
 * Supabase keeps its session in persistent cookies, so a signed-in player
 * normally stays signed in when the browser restarts. When they untick
 * "Remember me" we mark the session as tab-only: a sessionStorage flag keeps
 * it valid through reloads in the same tab, while a small preference cookie
 * (qm_tab_only) lets a fresh browser session detect and drop the leftover
 * session on startup.
 */
const TAB_ONLY_COOKIE = "qm_tab_only";
const TAB_SESSION_KEY = "quizmocha:auth:tab";

function hasTabOnlyCookie(): boolean {
  try {
    return document.cookie
      .split("; ")
      .some((part) => part.startsWith(`${TAB_ONLY_COOKIE}=`));
  } catch {
    return false;
  }
}

export function markTabOnlySession(): void {
  try {
    sessionStorage.setItem(TAB_SESSION_KEY, "1");
  } catch {
    // Storage can be unavailable in private modes; the cookie still marks
    // the session so a later page load can decide correctly.
  }
  document.cookie = `${TAB_ONLY_COOKIE}=1; Path=/; Max-Age=2592000; SameSite=Lax`;
}

export function clearTabOnlySession(): void {
  try {
    sessionStorage.removeItem(TAB_SESSION_KEY);
  } catch {
    // ignore
  }
  document.cookie = `${TAB_ONLY_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

/** True when the browser was closed and reopened since a tab-only sign-in. */
export function isStaleTabOnlySession(): boolean {
  if (!hasTabOnlyCookie()) return false;
  try {
    return sessionStorage.getItem(TAB_SESSION_KEY) !== "1";
  } catch {
    return true;
  }
}
