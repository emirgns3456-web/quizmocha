"use client";

import Link from "next/link";
import { ConsentPreferences } from "./ConsentPreferences";
import { useLocale } from "@/lib/i18n";

/**
 * Site-wide footer: brand wordmark, the essential trust/legal links (about,
 * rules, contact, report, privacy, cookies, terms), cookie preferences,
 * copyright and the rights note.
 */
export function SiteFooter() {
  const { t } = useLocale();
  const links = [
    { href: "/quizzes", label: t("navQuizzes") },
    { href: "/categories", label: t("navCategories") },
    { href: "/daily", label: t("navDaily") },
    { href: "/guides", label: t("navGuides") },
    { href: "/blog", label: t("navBlog") },
    { href: "/top100", label: t("footerTop100") },
    { href: "/about", label: t("footerAbout") },
    { href: "/rules", label: t("rulesMetaTitle") },
    { href: "/contact", label: t("footerContact") },
    { href: "/report", label: t("footerReport") },
    { href: "/privacy", label: t("footerPrivacy") },
    { href: "/cookies", label: t("footerCookies") },
    { href: "/terms", label: t("footerTerms") },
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
