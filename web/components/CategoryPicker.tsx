"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { config } from "@/lib/config";
import { useLocale } from "@/lib/i18n";
import { MIXED, categoryEmoji, categoryLabel } from "@/lib/categories";

type ApiCategory = { slug: string; count: number };

/**
 * Lets the room creator pick which category the game draws from. The list
 * comes from the server, which only advertises categories it can fill a full
 * round with in the current language — so Turkish and English can legitimately
 * offer different lists, and neither can offer a category that would fail.
 */
export function CategoryPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (slug: string) => void;
}) {
  const { locale, t } = useLocale();
  const [loaded, setLoaded] = useState<{ locale: string; slugs: string[] } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${config.apiBase}/categories?lang=${locale}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad status"))))
      .then((data: { categories: ApiCategory[] }) => {
        if (!cancelled) {
          setLoaded({ locale, slugs: data.categories.map((c) => c.slug) });
        }
      })
      // A failed lookup isn't fatal: the player can still start a mixed
      // game, which needs no category list.
      .catch(() => {
        if (!cancelled) setLoaded({ locale, slugs: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const loading = loaded === null || loaded.locale !== locale;
  const options = [MIXED, ...(loading ? [] : loaded.slugs)];

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="label">{t("pickCategory")}</span>
        <span className="text-xs font-semibold text-muted">
          {categoryLabel(value, locale)}
        </span>
      </div>

      <div className="chip-wrap" role="group" aria-label={t("pickCategory")} aria-busy={loading}>
        {options.map((slug, i) => {
          const selected = slug === value;
          return (
            <button
              key={slug}
              type="button"
              onClick={() => onChange(slug)}
              aria-pressed={selected}
              className="chip"
              style={{ animation: `pop 0.32s var(--ease-spring) ${i * 0.022}s both` }}
            >
              <span className="chip-emoji" aria-hidden="true">
                {categoryEmoji(slug)}
              </span>
              <span className="chip-label">{categoryLabel(slug, locale)}</span>
            </button>
          );
        })}
        {loading &&
          Array.from({ length: 5 }, (_, i) => (
            <span
              key={`skeleton-${i}`}
              className="chip-skeleton"
              aria-hidden="true"
              style={{ width: 84 + (i % 3) * 18 }}
            />
          ))}
      </div>
      <Link href="/categories" className="category-all-link">
        {t("allCategories")} <span aria-hidden="true">→</span>
      </Link>
      <span className="sr-only" role="status">
        {loading ? t("categoriesLoading") : ""}
      </span>
    </div>
  );
}
