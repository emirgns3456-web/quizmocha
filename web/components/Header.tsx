"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useLocale } from "@/lib/i18n";
import { phase1Copy } from "@/lib/phase1Copy";

const links = [
  { key: "categories", href: "/categories" },
  { key: "howToPlay", href: "/#nasil-oynanir" },
  { key: "quizStudio", href: "/create" },
  { key: "top100", href: "/top100" },
] as const;

export function Header() {
  const { locale, setLocale } = useLocale();
  const { user } = useAuth();
  const pathname = usePathname();
  const copy = phase1Copy[locale];
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
  }, [pathname]);

  function navigationLinks(className: string) {
    return links.map((item) => (
      <Link key={item.key} className={className} href={item.href} onClick={() => setMenuOpen(false)}>
        {copy[item.key]}
      </Link>
    ));
  }

  return (
    <header className="phase1-header-wrap">
      <div className="phase1-header">
        <Link href="/" className="phase1-brand">
          <BrandMark size={38} />
          <span>QuizMocha</span>
        </Link>

        <nav className="phase1-desktop-nav" aria-label={copy.navLabel}>
          {navigationLinks("phase1-nav-link")}
        </nav>

        <div className="phase1-header-tools">
          <div className="phase1-languages" role="group" aria-label={copy.language}>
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
          {navigationLinks("phase1-mobile-link")}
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
        </nav>
      )}
    </header>
  );
}
