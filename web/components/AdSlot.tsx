"use client";

import { useEffect, useRef, useState } from "react";
import { CONSENT_CHANGE_EVENT, readConsent } from "@/lib/consent";

const CLIENT_RE = /^ca-pub-\d{10,20}$/;
const SLOT_RE = /^\d{5,20}$/;

/**
 * Consent- and configuration-gated Google AdSense slot.
 *
 * Renders nothing and loads no script unless BOTH:
 *  1. NEXT_PUBLIC_ADSENSE_CLIENT (ca-pub-...) and NEXT_PUBLIC_ADSENSE_SLOT
 *     are configured with valid values, and
 *  2. the visitor has explicitly granted advertising consent in Cookie
 *     preferences (`readConsent()?.ads === "granted"`).
 *
 * The default consent state is "denied", so an unconfigured or unconsented
 * build never contacts Google ad servers.
 */
export function AdSlot({ className = "" }: { className?: string }) {
  const client = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "").trim();
  const slot = (process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? "").trim();
  const configured = CLIENT_RE.test(client) && SLOT_RE.test(slot);
  const [consented, setConsented] = useState(false);
  const pushedRef = useRef(false);
  const insRef = useRef<HTMLModElement | null>(null);

  useEffect(() => {
    if (!configured) return;
    const sync = () => setConsented(readConsent()?.ads === "granted");
    sync();
    const onChange = () => sync();
    window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [configured]);

  useEffect(() => {
    if (!configured || !consented) return;
    const scriptId = "quizmocha-adsense-script";
    if (!document.getElementById(scriptId)) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
      document.head.appendChild(script);
    }
    if (pushedRef.current || !insRef.current) return;
    pushedRef.current = true;
    try {
      const adsbygoogle = (
        window as unknown as { adsbygoogle?: unknown[] }
      ).adsbygoogle ?? [];
      adsbygoogle.push({});
      (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle = adsbygoogle;
    } catch {
      pushedRef.current = false;
    }
  }, [client, configured, consented]);

  if (!configured || !consented) return null;

  return (
    <aside className={`ad-slot ${className}`.trim()} aria-label="Advertisement">
      <span className="ad-slot-label">Advertisement</span>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
