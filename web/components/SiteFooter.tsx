"use client";

import Link from "next/link";
import { ConsentPreferences } from "./ConsentPreferences";
import { useLocale } from "@/lib/i18n";

/**
 * Site-wide footer, adapted from the classic Turkish trivia-portal footer
 * (big ink masthead, link row and rights note) to QuizMocha: brand wordmark,
 * start/top-list/legal/report links, copyright and the adapted rights note.
 */
export function SiteFooter() {
  const { t } = useLocale();
  const links = [
    { href: "/#masa-kur", label: t("footerStart") },
    { href: "/about", label: t("footerAbout") },
    { href: "/categories", label: t("footerCategories") },
    { href: "/guides", label: t("footerGuides") },
    { href: "/rules", label: t("rulesMetaTitle") },
    { href: "/top100", label: t("footerTop100") },
    { href: "/create", label: t("quickStudio") },
    { href: "/settings", label: t("quickSettings") },
    { href: "/terms", label: t("footerTerms") },
    { href: "/cookies", label: t("footerCookies") },
    { href: "/privacy", label: t("footerPrivacy") },
    { href: "/contact", label: t("footerContact") },
    { href: "/report", label: t("footerReport") },
  ];

  return (
    <footer className="site-footer relative z-10" id="site-footer">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-8">
        <Link href="/" className="site-footer-brand" aria-label={t("appTitle")}>
          {t("appTitle")}
        </Link>
        <div className="site-footer-row">
          <nav aria-label={t("footerNavLabel")}>
            <ul className="site-footer-links">
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
              <li>
                <ConsentPreferences />
              </li>
            </ul>
          </nav>
          <div className="site-footer-legal">
            <p className="site-footer-copy">Copyright © 2026 QuizMocha</p>
            <p>{t("footerRights")}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
