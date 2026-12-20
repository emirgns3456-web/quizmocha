import type { Metadata } from "next";

const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "QuizMocha — Çok Oyunculu Bilgi Yarışması",
};

type PublicPageMeta = {
  title: string;
  description: string;
  /** Root-relative canonical path, e.g. "/about" or "/". */
  path: string;
};

/**
 * Consistent metadata for public, indexable pages: unique title/description,
 * self-referencing canonical, matching Open Graph/Twitter cards and the real
 * OG image route. `metadataBase` in the root layout resolves relative URLs.
 */
export function publicPageMetadata({
  title,
  description,
  path,
}: PublicPageMeta): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      type: "website",
      siteName: "QuizMocha",
      locale: "tr_TR",
      alternateLocale: ["en_US"],
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

/**
 * Metadata for private app screens. They should never be indexed and do not
 * declare a canonical URL (so they never point search engines at "/").
 */
export function privatePageMetadata(title: string, description: string): Metadata {
  return {
    title,
    description,
    robots: { index: false, follow: false },
  };
}
