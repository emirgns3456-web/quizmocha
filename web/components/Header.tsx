"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { SettingsIcon } from "@/components/icons";
import { SiteNav } from "@/components/SiteNav";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useLocale } from "@/lib/i18n";
import { phase1Copy } from "@/lib/phase1Copy";

export function Header({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useLocale();
  const { user } = useAuth();
  const pathname = usePathname();
  const copy = phase1Copy[locale];
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const mobileLinks = [
    { key: "quizzes", href: "/quizzes", label: t("navQuizzes") },
    { key: "categories", href: "/categories", label: t("navCategories") },
    { key: "daily", href: "/daily", label: t("navDaily") },
    { key: "guides", href: "/guides", label: t("navGuides") },
    { key: "blog", href: "/blog", label: t("navBlog") },
    { key: "top100", href: "/top100", label: t("footerTop100") },
    { key: "create", href: "/create", label: t("navStudio") },
    { key: "howToPlay", href: "/#nasil-oynanir", label: copy.howToPlay },
  ];

  return (
    <header className={`phase1-header-wrap ${className}`.trim()}>
      <div className="phase1-header">
        <Link href="/" className="phase1-brand">
          <BrandMark size={38} />
          <span>QuizMocha</span>
        </Link>

        <SiteNav className="phase1-desktop-nav" />

        <div className="phase1-header-tools">
          <div className="phase1-languages lang-switch" role="group" aria-label={copy.language}>
            <button type="button" aria-pressed={locale === "tr"} onClick={() => setLocale("tr")}>
              TR
            </button>
            <span aria-hidden="true">|</span>
            <button type="button" aria-pressed={locale === "en"} onClick={() => setLocale("en")}>
              EN
            </button>
          </div>
          {!user && (
            <div className="phase1-header-auth">
              <Link className="phase1-login-link" href="/login">
                {copy.login}
              </Link>
              <Link className="phase1-signup-link" href="/register">
                {copy.register}
              </Link>
            </div>
          )}
          {user && (
            <Link className="phase1-signup-link" href="/account">
              {copy.account}
            </Link>
          )}
          <Link
            href="/settings"
            className="phase1-settings-link"
            aria-label={t("settingsTitle")}
            title={t("settingsTitle")}
          >
            <SettingsIcon size={18} />
          </Link>
          <button
            type="button"
            className="phase1-menu-toggle"
            aria-label={menuOpen ? copy.closeMenu : copy.openMenu}
            aria-expanded={menuOpen}
            aria-controls="phase1-mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="phase1-mobile-menu" className="phase1-mobile-nav" aria-label={copy.navLabel}>
          {mobileLinks.map((item) => {
            const active =
              !item.href.includes("#") &&
              (pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(`${item.href}/`)));
            return (
              <Link
                key={item.key}
                className={`phase1-mobile-link${active ? " is-active" : ""}`}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            className={`phase1-mobile-link${pathname === "/settings" ? " is-active" : ""}`}
            href="/settings"
            aria-current={pathname === "/settings" ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            {t("settingsTitle")}
          </Link>
          {!user && (
            <div className="phase1-mobile-auth">
              <Link className="phase1-login-link" href="/login" onClick={() => setMenuOpen(false)}>
                {copy.login}
              </Link>
              <Link className="phase1-signup-link" href="/register" onClick={() => setMenuOpen(false)}>
                {copy.register}
              </Link>
            </div>
          )}
          {user && (
            <div className="phase1-mobile-auth">
              <Link className="phase1-signup-link" href="/account" onClick={() => setMenuOpen(false)}>
                {copy.account}
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
