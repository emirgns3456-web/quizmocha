"use client";

import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { Hills } from "./Hills";
import { SiteFooter } from "./SiteFooter";
import { SiteNav } from "./SiteNav";
import { ArrowLeftIcon, SettingsIcon } from "./icons";
import { useLocale } from "@/lib/i18n";

/**
 * Shared backdrop + card for the sign-in, sign-up, account and informational
 * screens. Mirrors the home page's paper-and-ink look so the auth pages feel
 * like the same table, not a separate app, and carries the site footer.
 */
export function AuthShell({
  title,
  subtitle,
  wide = false,
  children,
}: {
  title: string;
  subtitle?: string;
  /** Wider paper sheet for long-form public content (About, Play Guide). */
  wide?: boolean;
  children: React.ReactNode;
}) {
  const { locale, setLocale, t } = useLocale();

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="sun-disc room-sun" />
      </div>
      <Hills />

      <div
        className={`relative z-10 mx-auto flex w-full ${
          wide ? "max-w-3xl" : "max-w-lg"
        } flex-1 flex-col gap-5 px-4 pb-12 pt-5 sm:px-6 sm:pt-7`}
      >
        <header className="auth-top">
          <Link href="/" className="brand" aria-label={t("appTitle")}>
            <BrandMark size={34} />
            <span className="brand-word">{t("appTitle")}</span>
          </Link>
          <div className="auth-top-actions">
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
        <SiteNav />

        <section className="card rise-in px-5 pb-7 pt-7 sm:px-8 sm:pb-8 sm:pt-8">
          <div className="auth-heading">
            <span className="auth-mark" aria-hidden="true">
              <BrandMark size={46} />
            </span>
            <h1 className="auth-title">{title}</h1>
            {subtitle && <p className="auth-subtitle">{subtitle}</p>}
          </div>
          {children}
        </section>

        <Link href="/" className="auth-back">
          <ArrowLeftIcon size={15} />
          {t("backToHome")}
        </Link>
      </div>

      <SiteFooter />
    </div>
  );
}
