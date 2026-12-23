"use client";

import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { Hills } from "./Hills";
import { SiteFooter } from "./SiteFooter";
import { SiteNav } from "./SiteNav";
import { SettingsIcon } from "./icons";
import { useLocale } from "@/lib/i18n";

/**
 * Shared paper-and-ink frame for the quiz studio pages (library, editor,
 * host setup and solo practice). It keeps the same masthead language switch
 * and footer as the rest of the site while allowing a wider workspace than
 * the auth shell.
 */
export function StudioShell({
  children,
  narrow = false,
}: {
  children: React.ReactNode;
  narrow?: boolean;
}) {
  const { locale, setLocale, t } = useLocale();

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="sun-disc room-sun" />
      </div>
      <Hills />

      <header className="studio-header relative z-10 mx-auto w-full max-w-5xl px-4 pb-1 pt-4 sm:px-8 sm:py-6">
        <Link href="/" className="brand" aria-label={t("appTitle")}>
          <BrandMark size={34} />
          <span className="brand-word">{t("appTitle")}</span>
        </Link>
        <div className="header-utils">
          <div className="lang-switch" role="group" aria-label="Dil / Language">
            <button
              type="button"
              aria-pressed={locale === "tr"}
              onClick={() => setLocale("tr")}
            >
              TR
            </button>
            <button
              type="button"
              aria-pressed={locale === "en"}
              onClick={() => setLocale("en")}
            >
              EN
            </button>
          </div>
          <Link
            href="/settings"
            className="icon-btn"
            aria-label={t("settingsTitle")}
            title={t("settingsTitle")}
          >
            <SettingsIcon size={18} />
          </Link>
        </div>
      </header>
      <div className="studio-header relative z-10 mx-auto w-full max-w-5xl px-4 sm:px-8">
        <SiteNav />
      </div>

      <main
        className={`relative z-10 mx-auto w-full flex-1 px-4 pb-16 pt-3 sm:px-8 sm:pt-5 ${
          narrow ? "max-w-2xl" : "max-w-5xl"
        }`}
      >
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
