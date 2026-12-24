/**
 * Local advertising/advertising-cookie consent preference.
 *
 * This stores the visitor's choice in their own browser and announces it on
 * `window`. AdSlot reads this preference before rendering or loading any ad
 * script: without an explicit "granted" choice (and a valid AdSense client/slot
 * configuration) nothing ad-related is requested. Vercel Analytics, the only
 * measurement tool, is cookieless and aggregate, so it does not depend on this
 * choice. Visitors who have not chosen keep the default "denied" state.
 */

export type AdConsent = "granted" | "denied";

export interface ConsentRecord {
  ads: AdConsent;
  updatedAt: number;
}

export const CONSENT_STORAGE_KEY = "quizmocha:consent:v1";
export const CONSENT_CHANGE_EVENT = "quizmocha:consentchange";

export function readConsent(): ConsentRecord | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed.ads !== "granted" && parsed.ads !== "denied") return null;
    return {
      ads: parsed.ads,
      updatedAt:
        typeof parsed.updatedAt === "number" && Number.isFinite(parsed.updatedAt)
          ? parsed.updatedAt
          : 0,
    };
  } catch {
    return null;
  }
}

/**
 * Persists the visitor's choice. Throws when browser storage is unavailable,
 * so the UI can tell the visitor their choice was not saved instead of
 * pretending it was.
 */
export function writeConsent(ads: AdConsent): ConsentRecord {
  const record: ConsentRecord = { ads, updatedAt: Date.now() };
  localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
  window.dispatchEvent(
    new CustomEvent<ConsentRecord>(CONSENT_CHANGE_EVENT, { detail: record })
  );
  return record;
}
