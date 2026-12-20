/**
 * Single source of truth for the public site origin.
 *
 * Production is served from https://www.quizmocha.com.tr (apex redirects to
 * www). Older deployments and env templates still mention quizmocha.com,
 * which does not resolve; treating that host as legacy keeps canonical URLs,
 * the sitemap, robots.txt and Open Graph URLs on the reachable domain even
 * before the hosting env is updated. Local builds keep their configured URL.
 */
export const CANONICAL_ORIGIN = "https://www.quizmocha.com.tr";

const LEGACY_HOSTS = new Set([
  "quizmocha.com",
  "www.quizmocha.com",
  "quizmocha.com.tr",
]);

function normalizeSiteUrl(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return CANONICAL_ORIGIN;
  try {
    const parsed = new URL(value);
    if (LEGACY_HOSTS.has(parsed.hostname.toLowerCase())) {
      return CANONICAL_ORIGIN;
    }
    return parsed.origin;
  } catch {
    return CANONICAL_ORIGIN;
  }
}

export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
