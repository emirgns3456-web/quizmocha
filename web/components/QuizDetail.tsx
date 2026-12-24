"use client";

import Link from "next/link";
import { useLocale, type TranslationKey } from "@/lib/i18n";
import { categoryEmoji, categoryLabel } from "@/lib/categories";
import type { LibraryQuizCard } from "@/lib/library";
import { QuizCard } from "./QuizBrowser";
import {
  ArrowLeftIcon,
  CheckIcon,
  ClockIcon,
  FlameIcon,
  PlayIcon,
  QuestionIcon,
  StarIcon,
  TrophyIcon,
  UsersIcon,
} from "./icons";

function difficultyKey(value: string): TranslationKey {
  if (value === "easy") return "libraryDifficultyEasy";
  if (value === "hard") return "libraryDifficultyHard";
  return "libraryDifficultyMedium";
}

const MODES = [
  { key: "standard", labelKey: "modeStandard", descKey: "modeStandardDesc", Icon: PlayIcon },
  { key: "speed", labelKey: "modeSpeed", descKey: "modeSpeedDesc", Icon: FlameIcon },
  { key: "survival", labelKey: "modeSurvival", descKey: "modeSurvivalDesc", Icon: TrophyIcon },
] as const;

export function QuizDetail({
  quiz,
  related,
}: {
  quiz: LibraryQuizCard;
  related: LibraryQuizCard[];
}) {
  const { locale, t } = useLocale();
  const isCommunity = quiz.source === "community";

  return (
    <div className="detail-page">
      <Link href="/quizzes" className="auth-back">
        <ArrowLeftIcon size={15} />
        {t("soloBackToLibrary")}
      </Link>

      <section className="card detail-hero">
        <div className="detail-badges">
          <span className={`lib-source${isCommunity ? " is-community" : ""}`}>
            {isCommunity ? t("libraryCommunityBadge") : t("libraryBuiltinBadge")}
          </span>
          {quiz.editorPick && (
            <span className="lib-pick">
              <StarIcon size={12} />
              {t("libraryEditorPick")}
            </span>
          )}
          <span className={`lib-diff is-${quiz.difficulty}`}>
            {t(difficultyKey(quiz.difficulty))}
          </span>
          {quiz.visual && <span className="lib-pick">{t("libraryVisual")}</span>}
        </div>

        <h1 className="section-title mt-3 text-3xl sm:text-4xl">{quiz.title}</h1>
        {quiz.description && <p className="detail-desc">{quiz.description}</p>}

        <div className="detail-meta-grid">
          <div>
            <QuestionIcon size={17} />
            <b className="tnum">
              {t("libraryQuestions").replace("{n}", String(quiz.questionCount))}
            </b>
            <span>{t("libraryFilterSize")}</span>
          </div>
          <div>
            <ClockIcon size={17} />
            <b className="tnum">
              {t("libraryMinutes").replace("{n}", String(quiz.estimatedMinutes))}
            </b>
            <span>{t("modeStandard")}</span>
          </div>
          <div>
            <span className="detail-emoji" aria-hidden="true">
              {categoryEmoji(quiz.category)}
            </span>
            <b>{categoryLabel(quiz.category, locale)}</b>
            <span>{t("libraryFilterCategory")}</span>
          </div>
          {quiz.plays > 0 && (
            <div>
              <UsersIcon size={17} />
              <b className="tnum">{quiz.plays}</b>
              <span>{t("librarySortPopular")}</span>
            </div>
          )}
        </div>

        {quiz.tags.length > 0 && (
          <ul className="detail-tags" aria-label={t("editorTagsLabel")}>
            {quiz.tags.map((tag) => (
              <li key={tag}>#{tag}</li>
            ))}
          </ul>
        )}

        {isCommunity && (
          <p className="detail-author">
            {t("quizDetailBy").replace(
              "{name}",
              quiz.author || t("quizDetailAuthorFallback")
            )}
          </p>
        )}

        <div className="detail-hero-cta">
          <Link
            href={`/play/${encodeURIComponent(quiz.slug)}?mode=standard`}
            className="stock stock-primary"
          >
            <PlayIcon size={17} />
            {t("quizDetailStart")}
            <span aria-hidden="true">→</span>
          </Link>
          <span className="detail-cta-note">
            <ClockIcon size={14} />
            {t("libraryMinutes").replace("{n}", String(quiz.estimatedMinutes))}
          </span>
        </div>
      </section>

      <section className="detail-modes">
        <h2 className="section-title text-2xl">{t("quizDetailModesTitle")}</h2>
        <div className="solo-mode-grid detail-mode-grid mt-3">
          {MODES.map(({ key, labelKey, descKey, Icon }) => (
            <Link
              key={key}
              href={`/play/${encodeURIComponent(quiz.slug)}?mode=${key}`}
              className="solo-mode-card solo-mode-link"
            >
              <span className="solo-mode-icon" aria-hidden="true">
                <Icon size={20} />
              </span>
              <b>{t(labelKey)}</b>
              <span>{t(descKey)}</span>
              <span className="solo-mode-go">
                {t("modePlay")} <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="card detail-info">
        <h2 className="section-title text-xl">{t("quizDetailAbout")}</h2>
        <p className="mt-2 text-sm font-medium leading-relaxed text-ink-2 sm:text-base">
          {isCommunity ? t("quizDetailCommunityNote") : t("quizDetailBuiltinNote")}
        </p>
        <h3 className="section-title mt-5 text-lg">{t("quizDetailHowTitle")}</h3>
        <p className="mt-2 text-sm font-medium leading-relaxed text-ink-2 sm:text-base">
          {t("quizDetailHowText")}
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {!isCommunity && (
            <Link
              href={`/?category=${encodeURIComponent(quiz.category)}#masa-kur`}
              className="stock stock-sm"
            >
              <UsersIcon size={16} />
              {t("quizDetailHostLive")}
            </Link>
          )}
          <Link href="/report" className="stock stock-sm">
            {t("quizDetailReport")}
          </Link>
        </div>
        <p className="detail-fact">
          <CheckIcon size={14} strokeWidth={3} />
          {t("perkFree")}
        </p>
      </section>

      {related.length > 0 && (
        <section className="detail-related">
          <h2 className="section-title text-2xl">{t("quizDetailRelated")}</h2>
          <ul className="lib-grid mt-3">
            {related.map((card) => (
              <li key={card.id}>
                <QuizCard card={card} compact />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
