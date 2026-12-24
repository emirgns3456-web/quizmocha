"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { config } from "@/lib/config";
import { useLocale } from "@/lib/i18n";
import { MIXED, categoryEmoji, categoryLabel } from "@/lib/categories";
import {
  fetchPublicCloudQuizzes,
  normalizeBuiltinCard,
  sortLibraryCards,
  type LibraryQuizCard,
} from "@/lib/library";
import { QuizCard } from "./QuizBrowser";
import { ArrowRightIcon, ClockIcon, PlayIcon } from "./icons";

const FEATURED_CATEGORIES = [
  "general",
  "movies",
  "music",
  "history",
  "geography",
  "science",
  "flags",
  "capitals",
  "sports",
  "videogames",
  "arts",
  "books",
];

export function HomeDiscovery() {
  const { locale, t } = useLocale();
  const [builtin, setBuiltin] = useState<LibraryQuizCard[] | null>(null);
  const [community, setCommunity] = useState<LibraryQuizCard[]>([]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ lang: locale, limit: "50", sort: "popular" });
    fetch(`${config.apiBase}/library/quizzes?${params}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("bad status"))))
      .then((data: { quizzes?: unknown }) => {
        if (!active) return;
        const cards = Array.isArray(data.quizzes)
          ? data.quizzes
              .map((quiz) => normalizeBuiltinCard(quiz))
              .filter((quiz): quiz is LibraryQuizCard => Boolean(quiz))
          : [];
        setBuiltin(cards);
      })
      .catch(() => {
        if (active) setBuiltin([]);
      });
    return () => {
      active = false;
    };
  }, [locale]);

  useEffect(() => {
    let active = true;
    void fetchPublicCloudQuizzes(12).then((cloud) => {
      if (!active) return;
      setCommunity(cloud);
    });
    return () => {
      active = false;
    };
  }, []);

  const featured = useMemo(() => {
    const merged = [...(builtin ?? []), ...community];
    const sorted = sortLibraryCards(merged, "popular");
    // Prefer a mix of built-in and community cards on the home page when both
    // exist, while never inventing a quiz or a score.
    const picks: LibraryQuizCard[] = [];
    const communityPicks = sorted.filter((card) => card.source === "community");
    const builtinPicks = sorted.filter((card) => card.source === "builtin");
    let ci = 0;
    let bi = 0;
    while (picks.length < 4 && (ci < communityPicks.length || bi < builtinPicks.length)) {
      if (ci < communityPicks.length) picks.push(communityPicks[ci++]);
      if (picks.length < 4 && bi < builtinPicks.length) picks.push(builtinPicks[bi++]);
    }
    return picks;
  }, [builtin, community]);

  const loading = builtin === null;

  return (
    <>
      <section className="home-daily relative z-10 mx-auto w-full max-w-6xl px-4 pb-10 sm:px-8 sm:pb-12" aria-labelledby="home-daily-title">
        <div className="home-daily-card">
          <div className="min-w-0">
            <p className="eyebrow">
              <ClockIcon size={14} />
              {t("dailyToday")}
            </p>
            <h2 id="home-daily-title" className="section-title mt-2 text-2xl sm:text-[1.7rem]">
              {t("homeDailyTitle")}
            </h2>
            <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed text-ink-2 sm:text-base">
              {t("homeDailyText")}
            </p>
          </div>
          <Link href="/daily" className="stock stock-primary shrink-0">
            <PlayIcon size={16} />
            {t("homeDailyCta")}
            <ArrowRightIcon size={17} />
          </Link>
        </div>
      </section>

      <section className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-10 sm:px-8 sm:pb-12" aria-labelledby="home-library-title">
        <div className="home-section-head">
          <div className="min-w-0">
            <h2 id="home-library-title" className="section-title text-2xl sm:text-[1.7rem]">
              {t("homeLibraryTitle")}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm font-medium leading-snug text-ink-2 sm:text-base">
              {t("homeLibrarySubtitle")}
            </p>
          </div>
          <Link href="/quizzes" className="stock stock-sm shrink-0">
            {t("homeLibraryAll")}
            <ArrowRightIcon size={15} />
          </Link>
        </div>

        {loading ? (
          <div className="lib-skeleton-wrap mt-5" role="status" aria-live="polite">
            <span className="sr-only">{t("loading")}</span>
            <ul className="lib-skeleton-grid" aria-hidden="true">
              {[0, 1, 2, 3].map((item) => (
                <li key={item} className="lib-skeleton-card">
                  <span className="lib-skeleton-line is-badge" />
                  <span className="lib-skeleton-line is-title" />
                  <span className="lib-skeleton-line" />
                  <span className="lib-skeleton-line is-short" />
                  <span className="lib-skeleton-line is-button" />
                </li>
              ))}
            </ul>
          </div>
        ) : featured.length > 0 ? (
          <ul className="lib-grid mt-5">
            {featured.map((card) => (
              <li key={card.id}>
                <QuizCard card={card} compact />
              </li>
            ))}
          </ul>
        ) : (
          <p className="auth-notice mt-4" role="status">
            {t("libraryEmpty")}
          </p>
        )}
      </section>

      <section className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-10 sm:px-8 sm:pb-12" aria-labelledby="home-categories-title">
        <div className="home-section-head">
          <div className="min-w-0">
            <h2 id="home-categories-title" className="section-title text-2xl sm:text-[1.7rem]">
              {t("homeCategoriesTitle")}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm font-medium leading-snug text-ink-2 sm:text-base">
              {t("homeCategoriesSubtitle")}
            </p>
          </div>
          <Link href="/categories" className="stock stock-sm shrink-0">
            {t("homeCategoriesAll")}
            <ArrowRightIcon size={15} />
          </Link>
        </div>
        <ul className="home-cat-grid mt-5">
          {[MIXED, ...FEATURED_CATEGORIES].map((slug) => {
            const href =
              slug === MIXED
                ? "/?category=mixed#masa-kur"
                : `/categories/${encodeURIComponent(slug)}`;
            return (
              <li key={slug}>
                <Link href={href} className="home-cat-chip">
                  <span aria-hidden="true">{categoryEmoji(slug)}</span>
                  {categoryLabel(slug, locale)}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
