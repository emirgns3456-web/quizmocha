import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Landing point for Supabase email-confirmation and magic links. The PKCE
 * `code` is exchanged for a session cookie here, then the player continues to
 * the requested page (or their account).
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/account";
  // Only allow same-site relative paths, never an absolute URL.
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/account";

  if (code) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${safeNext}`);
      }
    }
  }

  // An expired or reused recovery link should land on the reset page so the
  // player sees a specific "request a new link" message instead of a generic
  // sign-in error.
  if (safeNext === "/reset-password") {
    return NextResponse.redirect(`${origin}/reset-password?error=link`);
  }

  return NextResponse.redirect(`${origin}/login?error=callback`);
}
