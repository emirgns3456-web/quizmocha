"use client";

import Link from "next/link";
import { useLocale } from "@/lib/i18n";
import { BLOG_ARTICLES, type BlogArticle } from "@/lib/blog";
import { StudioShell } from "./StudioShell";
import { AdSlot } from "./AdSlot";
import { ArrowLeftIcon, ArrowRightIcon, ClockIcon } from "./icons";

function formatDate(date: string, locale: "tr" | "en"): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export function BlogListContent() {
  const { locale, t } = useLocale();
  const articles = [...BLOG_ARTICLES].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <StudioShell>
      <div className="blog-page">
        <div className="studio-head">
          <div className="min-w-0">
            <p className="eyebrow">{t("navBlog")}</p>
            <h1 className="section-title mt-3 text-3xl sm:text-4xl">{t("blogTitle")}</h1>
            <p className="mt-2 max-w-2xl text-[0.95rem] font-medium leading-relaxed text-ink-2 sm:text-base">
              {t("blogSubtitle")}
            </p>
          </div>
        </div>

        <ul className="blog-grid">
          {articles.map((article) => (
            <li key={article.slug}>
              <article className="card blog-card">
                <div className="blog-card-meta tnum">
                  <span>{formatDate(article.date, locale)}</span>
                  <span>
                    <ClockIcon size={13} /> {article.readingMinutes} min
                  </span>
                </div>
                <h2 className="blog-card-title">
                  <Link href={`/blog/${article.slug}`}>{article.title[locale]}</Link>
                </h2>
                <p className="blog-card-excerpt">{article.excerpt[locale]}</p>
                <Link href={`/blog/${article.slug}`} className="stock stock-primary stock-sm">
                  {t("blogRead")}
                  <ArrowRightIcon size={15} />
                </Link>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </StudioShell>
  );
}

export function BlogArticleContent({ article }: { article: BlogArticle }) {
  const { locale, t } = useLocale();
  const related = BLOG_ARTICLES.filter((item) => item.slug !== article.slug).slice(0, 3);

  return (
    <StudioShell narrow>
      <article className="blog-page blog-article">
        <Link href="/blog" className="auth-back">
          <ArrowLeftIcon size={15} />
          {t("blogBack")}
        </Link>
        <p className="blog-card-meta tnum">
          <span>{t("blogPublished").replace("{date}", formatDate(article.date, locale))}</span>
          <span>
            <ClockIcon size={13} /> {article.readingMinutes} min
          </span>
        </p>
        <h1 className="section-title mt-3 text-3xl sm:text-4xl">
          {article.title[locale]}
        </h1>
        <p className="detail-desc">{article.excerpt[locale]}</p>

        {article.sections.map((section, index) => (
          <section key={index} className="card blog-section">
            <h2 className="section-title text-xl sm:text-2xl">
              {section.heading[locale]}
            </h2>
            {section.paragraphs[locale].map((paragraph, pIndex) => (
              <p key={pIndex} className="blog-paragraph">
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        <AdSlot />

        <section className="blog-related">
          <h2 className="section-title text-xl">{t("blogRelated")}</h2>
          <ul className="blog-related-list">
            {related.map((item) => (
              <li key={item.slug}>
                <Link href={`/blog/${item.slug}`} className="blog-related-link">
                  <span>{item.title[locale]}</span>
                  <ArrowRightIcon size={15} />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="blog-cta">
          <Link href="/quizzes" className="stock stock-primary">
            {t("libraryTitle")}
          </Link>
          <Link href="/daily" className="stock">
            {t("homeDailyCta")}
          </Link>
        </div>
      </article>
    </StudioShell>
  );
}
