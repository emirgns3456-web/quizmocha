"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n";

/**
 * Registers the production service worker and shows an explicit update
 * notice when a new version is waiting. The worker never activates a new
 * version without the user pressing Refresh (or closing all tabs), so an
 * in-progress quiz page is never swapped out mid-game.
 */
export function PwaRegister() {
  const { t } = useLocale();
  const [updateReady, setUpdateReady] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const waitingRef = useRef<ServiceWorker | null>(null);
  const reloadingRef = useRef(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    let active = true;

    const onControllerChange = () => {
      if (reloadingRef.current) return;
      reloadingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    void (async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });
        if (!active) return;

        if (registration.waiting && navigator.serviceWorker.controller) {
          waitingRef.current = registration.waiting;
          setUpdateReady(true);
        }

        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (
              installing.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              waitingRef.current = registration.waiting ?? installing;
              setUpdateReady(true);
            }
          });
        });
      } catch (error) {
        // Registration can fail on unsupported/insecure contexts; the app
        // keeps working online without it.
        console.warn("QuizMocha: service worker registration failed", error);
      }
    })();

    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        onControllerChange
      );
    };
  }, []);

  function applyUpdate() {
    const waiting = waitingRef.current;
    if (waiting) {
      waiting.postMessage({ type: "SKIP_WAITING" });
    } else {
      window.location.reload();
    }
  }

  if (!updateReady || dismissed) return null;

  return (
    <div className="pwa-toast" role="status" aria-live="polite">
      <span className="pwa-toast-text">{t("pwaUpdateReady")}</span>
      <button type="button" className="stock stock-sm" onClick={applyUpdate}>
        {t("pwaRefresh")}
      </button>
      <button
        type="button"
        className="pwa-toast-dismiss"
        aria-label={t("studioCancel")}
        onClick={() => setDismissed(true)}
      >
        ×
      </button>
    </div>
  );
}
