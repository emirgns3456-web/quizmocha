"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  clearTabOnlySession,
  isStaleTabOnlySession,
} from "@/lib/auth/remember";

export interface Profile {
  id: string;
  username: string;
  avatar: string;
  created_at: string;
}

interface AuthContextValue {
  /** True when NEXT_PUBLIC_SUPABASE_URL / ANON_KEY are present. */
  configured: boolean;
  /** True until the first session check finishes. */
  loading: boolean;
  user: User | null;
  profile: Profile | null;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  configured: false,
  loading: false,
  user: null,
  profile: null,
  signOut: async () => {},
  refreshProfile: async () => {},
});

async function fetchProfile(userId: string): Promise<Profile | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, avatar, created_at")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    console.warn("QuizMocha: profile could not be loaded", error.message);
    return null;
  }
  return (data as Profile | null) ?? null;
}

/**
 * Keeps the signed-in Supabase user and its public profile in React state.
 * Without Supabase credentials it settles immediately into guest mode.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(configured);

  const applyUser = useCallback(async (nextUser: User | null) => {
    setUser(nextUser);
    if (!nextUser) {
      setProfile(null);
      return;
    }
    const nextProfile = await fetchProfile(nextUser.id);
    setProfile(nextProfile);
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    let active = true;

    // While a stale tab-only session is being removed we ignore auth events,
    // otherwise the leftover session could flash as signed in for a moment.
    let clearingStale = isStaleTabOnlySession();

    // Never leave a screen on the loading state forever if the auth service
    // stalls; after a few seconds fall back to rendering as a guest, and a
    // late session event can still sign the player in.
    const settleTimer = setTimeout(() => {
      if (active) setLoading(false);
    }, 5000);

    void (async () => {
      try {
        if (clearingStale) {
          // "Remember me" was off: this browser session is new, so drop the
          // leftover local session before checking who is signed in.
          try {
            await supabase.auth.signOut({ scope: "local" });
          } catch {
            // ignore — the marker is cleared below either way
          }
          clearTabOnlySession();
        }
        if (!active) return;
        const { data } = await supabase.auth.getUser();
        if (!active) return;
        await applyUser(data.user ?? null);
      } catch {
        // Auth unreachable (offline, paused project, bad keys): fall back to
        // guest mode instead of leaving the screen on a spinner forever.
        if (active) await applyUser(null);
      } finally {
        clearingStale = false;
        clearTimeout(settleTimer);
        if (active) setLoading(false);
      }
    })();

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (clearingStale) return;
      // Keep this callback synchronous: Supabase holds an auth lock while it
      // runs, so awaiting another Supabase call here can deadlock. Defer the
      // profile lookup to a microtask instead.
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setLoading(false);
      setTimeout(() => {
        if (active) void applyUser(nextUser);
      }, 0);
    });

    return () => {
      active = false;
      clearTimeout(settleTimer);
      subscription.subscription.unsubscribe();
    };
  }, [applyUser]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    try {
      if (supabase) await supabase.auth.signOut();
    } catch {
      // Even if the network call fails, clearing local state returns the
      // player to guest mode.
    }
    clearTabOnlySession();
    setUser(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    setProfile(await fetchProfile(user.id));
  }, [user]);

  return (
    <AuthContext.Provider
      value={{ configured, loading, user, profile, signOut, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
