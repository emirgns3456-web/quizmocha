import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicPageMetadata } from "@/lib/seo";
import { BLOG_ARTICLES, getBlogArticle } from "@/lib/blog";
import { BlogArticleContent } from "@/components/BlogContent";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export function generateStaticParams() {
  return BLOG_ARTICLES.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getBlogArticle(decodeURIComponent(slug));
  if (!article) {
    return { title: "Yazı bulunamadı — QuizMocha", robots: { index: false, follow: false } };
  }
  return publicPageMetadata({
    title: `${article.title.tr} — QuizMocha Blog`,
    description: article.excerpt.tr.slice(0, 158),
    path: `/blog/${article.slug}`,
  });
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getBlogArticle(decodeURIComponent(slug));
  if (!article) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title.tr,
    description: article.excerpt.tr,
    datePublished: article.date,
    inLanguage: ["tr", "en"],
    author: { "@type": "Organization", name: "QuizMocha" },
    publisher: { "@type": "Organization", name: "QuizMocha" },
    mainEntityOfPage: `${SITE_URL}/blog/${article.slug}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BlogArticleContent article={article} />
    </>
  );
}
