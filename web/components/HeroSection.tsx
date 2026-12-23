"use client";

import { useState } from "react";
import { useLocale } from "@/lib/i18n";
import { phase1Copy } from "@/lib/phase1Copy";

const answers = ["answerA", "answerB", "answerC", "answerD"] as const;

export function HeroSection() {
  const { locale } = useLocale();
  const copy = phase1Copy[locale];
  const [selected, setSelected] = useState<number | null>(null);
  const [round, setRound] = useState(0);

  function resetPreview() {
    setSelected(null);
    setRound((value) => value + 1);
  }

  return (
    <section className="phase1-hero" aria-labelledby="phase1-hero-title">
      <div className="phase1-hero-copy">
        <p className="phase1-eyebrow">
          <span aria-hidden="true">✦</span> {copy.heroEyebrow}
        </p>
        <h1 id="phase1-hero-title">{copy.heroTitle}</h1>
        <p className="phase1-hero-description">{copy.heroDescription}</p>
        <p className="phase1-summary">
          <span className="phase1-summary-dot" aria-hidden="true" />
          {copy.summary}
        </p>
      </div>

      <article className="phase1-question-card" aria-labelledby="phase1-preview-title">
        <div className="phase1-question-topline">
          <span className="phase1-question-eyebrow">
            <span className="phase1-live-dot" aria-hidden="true" />
            {copy.previewEyebrow}
          </span>
          <span className="phase1-timer-label" aria-label={copy.seconds}>
            <span aria-hidden="true">◷</span> {copy.seconds}
          </span>
        </div>
        <div className="phase1-timer-track" aria-hidden="true">
          <span key={round} className="phase1-timer-fill" />
        </div>
        <h2 id="phase1-preview-title">{copy.previewTitle}</h2>
        <p className="phase1-question-text">{copy.question}</p>
        <div className="phase1-answer-grid" role="group" aria-label={copy.question}>
          {answers.map((key, index) => {
            const chosen = selected === index;
            const isCorrect = index === 0;
            const stateClass = selected === null ? "" : isCorrect ? " is-correct" : chosen ? " is-wrong" : "";
            return (
              <button
                type="button"
                key={key}
                className={`phase1-answer${stateClass}`}
                aria-pressed={chosen}
                onClick={() => setSelected(index)}
              >
                <span className="phase1-answer-letter">{String.fromCharCode(65 + index)}</span>
                <span>{copy[key]}</span>
                {selected !== null && isCorrect && <span className="phase1-answer-mark" aria-label={copy.correct}>✓</span>}
                {selected !== null && chosen && !isCorrect && <span className="phase1-answer-mark" aria-label={copy.incorrect}>×</span>}
              </button>
            );
          })}
        </div>
        <div className="phase1-preview-footer">
          <p aria-live="polite" className={selected === null ? "" : selected === 0 ? "is-correct" : "is-wrong"}>
            {selected === null ? copy.previewHint : selected === 0 ? copy.correct : copy.incorrect}
          </p>
          <button type="button" className="phase1-replay" onClick={resetPreview}>
            {copy.replay}
          </button>
        </div>
      </article>
    </section>
  );
}
