"use client";

import Link from "next/link";
import { useLocale } from "@/lib/i18n";
import { categoryEmoji, categoryLabel } from "@/lib/categories";
import type { LibraryQuizCard } from "@/lib/library";
import { QuizCard } from "./QuizBrowser";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  PlayIcon,
  QuestionIcon,
  UsersIcon,
} from "./icons";

export function CategoryDetail({
  slug,
  builtin,
  community,
}: {
  slug: string;
  builtin: LibraryQuizCard | null;
  community: LibraryQuizCard[];
}) {
  const { locale, t } = useLocale();
  const label = categoryLabel(slug, locale);
  const description = builtin?.description ?? t("categoriesCatDescFallback");
  const totalQuestions = builtin?.questionCount ?? 0;
  const testCount = (builtin ? 1 : 0) + community.length;

  return (
    <div className="detail-page">
      <Link href="/categories" className="auth-back">
        <ArrowLeftIcon size={15} />
        {t("categoryBack")}
      </Link>

      <section className="card detail-hero">
        <div className="detail-badges">
          <span className="lib-source">{t("libraryBuiltinBadge")}</span>
          {builtin && (
            <span className={`lib-diff is-${builtin.difficulty}`}>
              {t(
                builtin.difficulty === "easy"
                  ? "libraryDifficultyEasy"
                  : builtin.difficulty === "hard"
                    ? "libraryDifficultyHard"
                    : "libraryDifficultyMedium"
              )}
            </span>
          )}
        </div>
        <span className="detail-cat-emoji" aria-hidden="true">
          {categoryEmoji(slug)}
        </span>
        <h1 className="section-title mt-2 text-3xl sm:text-4xl">{label}</h1>
        <p className="detail-desc">{description}</p>
        {builtin && (
          <p className="detail-author tnum">
            {t("categoryStats")
              .replace("{count}", String(totalQuestions))
              .replace("{tests}", String(testCount))}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2.5">
          {builtin && (
            <Link
              href={`/play/${encodeURIComponent(builtin.slug)}?mode=standard`}
              className="stock stock-primary"
            >
              <PlayIcon size={16} />
              {t("categoryPlaySolo")}
            </Link>
          )}
          <Link
            href={`/?category=${encodeURIComponent(slug)}#masa-kur`}
            className="stock"
          >
            <UsersIcon size={16} />
            {t("categoryPlayLive")}
          </Link>
          <Link href={`/quizzes?category=${encodeURIComponent(slug)}`} className="stock">
            <QuestionIcon size={16} />
            {t("libraryTitle")}
            <ArrowRightIcon size={15} />
          </Link>
        </div>
      </section>

      <section className="detail-related">
        <h2 className="section-title text-2xl">{t("categoryQuizzesTitle")}</h2>
        {builtin || community.length > 0 ? (
          <ul className="lib-grid mt-3">
            {builtin && (
              <li>
                <QuizCard card={builtin} compact />
              </li>
            )}
            {community.map((card) => (
              <li key={card.id}>
                <QuizCard card={card} compact />
              </li>
            ))}
          </ul>
        ) : (
          <p className="auth-notice mt-3">{t("libraryEmpty")}</p>
        )}
      </section>

      <section className="card detail-info">
        <h2 className="section-title text-xl">{t("categoryCommunityTitle")}</h2>
        <p className="mt-2 text-sm font-medium leading-relaxed text-ink-2 sm:text-base">
          {community.length > 0 ? t("quizDetailCommunityNote") : t("categoryNoCommunity")}
        </p>
        <div className="mt-4">
          <Link href="/create" className="stock stock-sm">
            {t("studioHomeCta")}
          </Link>
        </div>
      </section>
    </div>
  );
}
