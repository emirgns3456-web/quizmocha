import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { BLOG_ARTICLES } from "@/lib/blog";
import { fetchBuiltinLibrary, fetchPublicCloudQuizzes } from "@/lib/library";

const siteUrl = SITE_URL;

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [builtin, community] = await Promise.all([
    fetchBuiltinLibrary("tr", { limit: 50, sort: "questions" }),
    fetchPublicCloudQuizzes(100),
  ]);
  const builtinQuizzes = builtin?.quizzes ?? [];
  const categorySlugs = new Set<string>();
  for (const quiz of builtinQuizzes) categorySlugs.add(quiz.category);
  for (const quiz of community) categorySlugs.add(quiz.category);

  const staticPages: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: now, changeFrequency: "weekly", priority: 1 },
    {
      url: `${siteUrl}/quizzes`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/categories`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/daily`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/blog`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/guides`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/top100`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${siteUrl}/rules`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/cookies`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/report`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const categoryPages: MetadataRoute.Sitemap = [...categorySlugs]
    .sort()
    .map((slug) => ({
      url: `${siteUrl}/categories/${encodeURIComponent(slug)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));

  const quizPages: MetadataRoute.Sitemap = [
    ...builtinQuizzes.map((quiz) => ({
      url: `${siteUrl}/quizzes/${encodeURIComponent(quiz.slug)}`,
      lastModified: quiz.updatedAt ? new Date(quiz.updatedAt) : now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...community.map((quiz) => ({
      url: `${siteUrl}/quizzes/${encodeURIComponent(quiz.slug)}`,
      lastModified: quiz.updatedAt ? new Date(quiz.updatedAt) : now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];

  const blogPages: MetadataRoute.Sitemap = BLOG_ARTICLES.map((article) => ({
    url: `${siteUrl}/blog/${article.slug}`,
    lastModified: new Date(`${article.date}T00:00:00Z`),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticPages, ...categoryPages, ...quizPages, ...blogPages];
}
