import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Public Supabase settings. They are baked into the client bundle by design;
// row-level security on the database is what actually protects user data.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/**
 * Accounts are optional. When the Supabase env vars are absent the game still
 * runs in guest mode, so the auth screens show a short setup notice instead
 * of crashing the whole app.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

let browserClient: SupabaseClient | null = null;

/**
 * Returns the singleton browser client, or null when Supabase is not
 * configured. The client stores its session in cookies (via @supabase/ssr)
 * so the server and the proxy can read the same session.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!browserClient) {
    browserClient = createBrowserClient(supabaseUrl, supabaseAnonKey);
  }
  return browserClient;
}
