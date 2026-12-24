"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n";

/**
 * Shared public navigation. Kept as a single row of text links so it fits the
 * paper-and-ink masthead on every page and scrolls horizontally on narrow
 * phones instead of wrapping into a tall menu.
 */
export function SiteNav({ className = "" }: { className?: string }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const links: { href: string; label: string; key: string }[] = [
    { href: "/quizzes", label: t("navQuizzes"), key: "quizzes" },
    { href: "/categories", label: t("navCategories"), key: "categories" },
    { href: "/daily", label: t("navDaily"), key: "daily" },
    { href: "/guides", label: t("navGuides"), key: "guides" },
    { href: "/blog", label: t("navBlog"), key: "blog" },
    { href: "/top100", label: t("footerTop100"), key: "top100" },
    { href: "/create", label: t("navStudio"), key: "create" },
  ];

  return (
    <nav className={`site-nav ${className}`.trim()} aria-label={t("footerNavLabel")}>
      {links.map((link) => {
        const active =
          pathname === link.href ||
          (link.href !== "/" && pathname.startsWith(`${link.href}/`));
        return (
          <Link
            key={link.key}
            href={link.href}
            className={`site-nav-link${active ? " is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
