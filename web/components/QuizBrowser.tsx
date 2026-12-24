"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, type TranslationKey } from "@/lib/i18n";
import { categoryEmoji, categoryLabel } from "@/lib/categories";
import { sortLibraryCards, type LibraryQuizCard } from "@/lib/library";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  QuestionIcon,
  StarIcon,
} from "./icons";

export interface LibraryFilters {
  q: string;
  category: string;
  difficulty: string;
  size: string;
  sort: string;
  source: string;
  page: number;
}

const PAGE_SIZE = 9;

function normalize(value: string): string {
  return value.toLocaleLowerCase("tr").trim();
}

function difficultyKey(value: string): TranslationKey {
  if (value === "easy") return "libraryDifficultyEasy";
  if (value === "hard") return "libraryDifficultyHard";
  return "libraryDifficultyMedium";
}

function matchesSize(count: number, bucket: string): boolean {
  if (bucket === "small") return count < 100;
  if (bucket === "medium") return count >= 100 && count < 200;
  if (bucket === "large") return count >= 200;
  return true;
}

export function QuizCard({
  card,
  compact = false,
}: {
  card: LibraryQuizCard;
  compact?: boolean;
}) {
  const { locale, t } = useLocale();
  const href = `/quizzes/${card.slug}`;
  return (
    <article className={`lib-card${compact ? " is-compact" : ""}`}>
      <div className="lib-card-top">
        <span className={`lib-source${card.source === "community" ? " is-community" : ""}`}>
          {card.source === "community"
            ? t("libraryCommunityBadge")
            : t("libraryBuiltinBadge")}
        </span>
        {card.editorPick && (
          <span className="lib-pick">
            <StarIcon size={12} />
            {t("libraryEditorPick")}
          </span>
        )}
        <span className={`lib-diff is-${card.difficulty}`}>
          {t(difficultyKey(card.difficulty))}
        </span>
      </div>
      <h3 className="lib-card-title">
        <Link href={href}>{card.title}</Link>
      </h3>
      <p className="lib-card-desc">{card.description}</p>
      <div className="lib-card-meta">
        <span>
          <QuestionIcon size={14} />
          {t("libraryQuestions").replace("{n}", String(card.questionCount))}
        </span>
        <span>
          <ClockIcon size={14} />
          {t("libraryMinutes").replace("{n}", String(card.estimatedMinutes))}
        </span>
        {card.visual && <span>{t("libraryVisual")}</span>}
        <span className="lib-card-cat">
          <span aria-hidden="true">{categoryEmoji(card.category)}</span>
          {categoryLabel(card.category, locale)}
        </span>
      </div>
      {(card.plays > 0 || card.likes > 0) && (
        <p className="lib-card-stats tnum">
          {card.plays > 0 && <span>{t("libraryPlays").replace("{n}", String(card.plays))}</span>}
          {card.likes > 0 && <span>{t("libraryLikes").replace("{n}", String(card.likes))}</span>}
        </p>
      )}
      <div className="lib-card-foot">
        <Link href={href} className="stock stock-primary stock-sm">
          {t("libraryOpen")}
          <ArrowRightIcon size={15} />
        </Link>
      </div>
    </article>
  );
}

export function QuizBrowser({
  builtins,
  community,
  initialFilters,
}: {
  builtins: LibraryQuizCard[];
  community: LibraryQuizCard[];
  initialFilters: Partial<LibraryFilters>;
}) {
  const { locale, t } = useLocale();
  const [q, setQ] = useState(initialFilters.q ?? "");
  const [category, setCategory] = useState(initialFilters.category ?? "");
  const [difficulty, setDifficulty] = useState(initialFilters.difficulty ?? "");
  const [size, setSize] = useState(initialFilters.size ?? "");
  const [sort, setSort] = useState(initialFilters.sort ?? "featured");
  const [source, setSource] = useState(initialFilters.source ?? "");
  const [page, setPage] = useState(Math.max(1, initialFilters.page ?? 1));

  const allCards = useMemo(() => [...builtins, ...community], [builtins, community]);
  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const card of allCards) set.add(card.category);
    return [...set].sort((a, b) =>
      categoryLabel(a, locale).localeCompare(categoryLabel(b, locale), locale === "tr" ? "tr" : "en")
    );
  }, [allCards, locale]);
  const hasCommunity = community.length > 0;

  const filtered = useMemo(() => {
    const needle = normalize(q);
    const list = allCards.filter((card) => {
      if (source && card.source !== source) return false;
      if (category && card.category !== category) return false;
      if (difficulty && card.difficulty !== difficulty) return false;
      if (size && !matchesSize(card.questionCount, size)) return false;
      if (needle) {
        const haystack = normalize(
          [
            card.title,
            card.description,
            card.category,
            categoryLabel(card.category, "tr"),
            categoryLabel(card.category, "en"),
            card.tags.join(" "),
            card.author ?? "",
          ].join(" ")
        );
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
    return sortLibraryCards(list, sort);
  }, [allCards, category, difficulty, q, size, sort, source]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    // Reset pagination whenever a filter changes; this effect only mirrors
    // filter changes into the page number.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [q, category, difficulty, size, sort, source]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category) params.set("category", category);
    if (difficulty) params.set("difficulty", difficulty);
    if (size) params.set("size", size);
    if (sort && sort !== "featured") params.set("sort", sort);
    if (source) params.set("source", source);
    if (safePage > 1) params.set("page", String(safePage));
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}`;
    window.history.replaceState(null, "", next);
  }, [category, difficulty, q, safePage, size, sort, source]);

  function clearFilters() {
    setQ("");
    setCategory("");
    setDifficulty("");
    setSize("");
    setSource("");
    setSort("featured");
    setPage(1);
  }

  const hasFilters = Boolean(q || category || difficulty || size || source || sort !== "featured");

  return (
    <div className="lib-page">
      <div className="studio-head">
        <div className="min-w-0">
          <p className="eyebrow">
            <QuestionIcon size={14} />
            {t("libraryBuiltinBadge")}
          </p>
          <h1 className="section-title mt-3 text-3xl sm:text-4xl">{t("libraryTitle")}</h1>
          <p className="mt-2 max-w-2xl text-[0.95rem] font-medium leading-relaxed text-ink-2 sm:text-base">
            {t("librarySubtitle")}
          </p>
        </div>
      </div>

      <section className="card lib-filters" aria-label={t("libraryFilterSort")}>
        <label className="lib-search">
          <span className="sr-only">{t("librarySearchLabel")}</span>
          <input
            className="field"
            type="search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder={t("librarySearchPlaceholder")}
            aria-label={t("librarySearchLabel")}
            autoComplete="off"
          />
        </label>
        <div className="lib-filter-grid">
          <label className="lib-filter">
            <span className="label">{t("libraryFilterCategory")}</span>
            <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">{t("libraryAll")}</option>
              {categories.map((slug) => (
                <option key={slug} value={slug}>
                  {categoryLabel(slug, locale)}
                </option>
              ))}
            </select>
          </label>
          <label className="lib-filter">
            <span className="label">{t("libraryFilterDifficulty")}</span>
            <select className="field" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="">{t("libraryAll")}</option>
              <option value="easy">{t("libraryDifficultyEasy")}</option>
              <option value="medium">{t("libraryDifficultyMedium")}</option>
              <option value="hard">{t("libraryDifficultyHard")}</option>
            </select>
          </label>
          <label className="lib-filter">
            <span className="label">{t("libraryFilterSize")}</span>
            <select className="field" value={size} onChange={(e) => setSize(e.target.value)}>
              <option value="">{t("libraryAll")}</option>
              <option value="small">{t("librarySizeSmall")}</option>
              <option value="medium">{t("librarySizeMedium")}</option>
              <option value="large">{t("librarySizeLarge")}</option>
            </select>
          </label>
          <label className="lib-filter">
            <span className="label">{t("libraryFilterSort")}</span>
            <select className="field" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="featured">{t("librarySortFeatured")}</option>
              <option value="popular">{t("librarySortPopular")}</option>
              <option value="most_played">{t("librarySortMostPlayed")}</option>
              <option value="newest">{t("librarySortNewest")}</option>
              <option value="questions">{t("librarySortQuestions")}</option>
              <option value="name">{t("librarySortName")}</option>
            </select>
          </label>
          {hasCommunity && (
            <label className="lib-filter">
              <span className="label">{t("librarySourceAll")}</span>
              <select className="field" value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="">{t("librarySourceAll")}</option>
                <option value="builtin">{t("librarySourceBuiltin")}</option>
                <option value="community">{t("librarySourceCommunity")}</option>
              </select>
            </label>
          )}
        </div>
        {hasFilters && (
          <div className="lib-active-filters" aria-label={t("libraryFilterSort")}>
            {q.trim() && (
              <button
                type="button"
                className="lib-active-chip"
                onClick={() => setQ("")}
                aria-label={`${q.trim()} — ${t("libraryClearFilters")}`}
              >
                <span className="lib-active-chip-q">“{q.trim()}”</span>
                <span aria-hidden="true">×</span>
              </button>
            )}
            {category && (
              <button
                type="button"
                className="lib-active-chip"
                onClick={() => setCategory("")}
                aria-label={`${categoryLabel(category, locale)} — ${t("libraryClearFilters")}`}
              >
                <span aria-hidden="true">{categoryEmoji(category)}</span>
                {categoryLabel(category, locale)}
                <span aria-hidden="true">×</span>
              </button>
            )}
            {difficulty && (
              <button
                type="button"
                className="lib-active-chip"
                onClick={() => setDifficulty("")}
                aria-label={`${t(difficultyKey(difficulty))} — ${t("libraryClearFilters")}`}
              >
                {t(difficultyKey(difficulty))}
                <span aria-hidden="true">×</span>
              </button>
            )}
            {size && (
              <button
                type="button"
                className="lib-active-chip"
                onClick={() => setSize("")}
                aria-label={`${t(
                  size === "small"
                    ? "librarySizeSmall"
                    : size === "medium"
                      ? "librarySizeMedium"
                      : "librarySizeLarge"
                )} — ${t("libraryClearFilters")}`}
              >
                {t(
                  size === "small"
                    ? "librarySizeSmall"
                    : size === "medium"
                      ? "librarySizeMedium"
                      : "librarySizeLarge"
                )}
                <span aria-hidden="true">×</span>
              </button>
            )}
            {source && (
              <button
                type="button"
                className="lib-active-chip"
                onClick={() => setSource("")}
                aria-label={`${t(
                  source === "community"
                    ? "librarySourceCommunity"
                    : "librarySourceBuiltin"
                )} — ${t("libraryClearFilters")}`}
              >
                {t(
                  source === "community"
                    ? "librarySourceCommunity"
                    : "librarySourceBuiltin"
                )}
                <span aria-hidden="true">×</span>
              </button>
            )}
            {sort !== "featured" && (
              <button
                type="button"
                className="lib-active-chip"
                onClick={() => setSort("featured")}
                aria-label={`${t(
                  sort === "popular"
                    ? "librarySortPopular"
                    : sort === "most_played"
                      ? "librarySortMostPlayed"
                      : sort === "newest"
                        ? "librarySortNewest"
                        : sort === "questions"
                          ? "librarySortQuestions"
                          : "librarySortName"
                )} — ${t("libraryClearFilters")}`}
              >
                {t(
                  sort === "popular"
                    ? "librarySortPopular"
                    : sort === "most_played"
                      ? "librarySortMostPlayed"
                      : sort === "newest"
                        ? "librarySortNewest"
                        : sort === "questions"
                          ? "librarySortQuestions"
                          : "librarySortName"
                )}
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>
        )}
        <div className="lib-filter-foot">
          <span className="tnum" role="status">
            {t("libraryResultCount").replace("{n}", String(filtered.length))}
          </span>
          {hasFilters && (
            <button type="button" className="editor-chip-btn" onClick={clearFilters}>
              <CheckIcon size={14} />
              {t("libraryClearFilters")}
            </button>
          )}
        </div>
      </section>

      {pageItems.length === 0 ? (
        <section className="card quiz-empty">
          <span className="quiz-empty-art" aria-hidden="true">
            <span className="quiz-empty-sheet">
              <QuestionIcon size={26} />
            </span>
          </span>
          <h2 className="section-title text-2xl">{t("libraryEmpty")}</h2>
          <button type="button" className="stock stock-primary mt-4" onClick={clearFilters}>
            {t("libraryClearFilters")}
          </button>
        </section>
      ) : (
        <ul className="lib-grid">
          {pageItems.map((card) => (
            <li key={card.id}>
              <QuizCard card={card} />
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <nav className="lib-pagination" aria-label={t("libraryPageInfo").replace("{page}", String(safePage)).replace("{pages}", String(totalPages))}>
          <button
            type="button"
            className="stock stock-sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage <= 1}
          >
            {t("libraryPagePrev")}
          </button>
          <span className="tnum">
            {t("libraryPageInfo").replace("{page}", String(safePage)).replace("{pages}", String(totalPages))}
          </span>
          <button
            type="button"
            className="stock stock-sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage >= totalPages}
          >
            {t("libraryPageNext")}
          </button>
        </nav>
      )}
    </div>
  );
}
