import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://quizmocha.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/account",
        "/history",
        "/settings",
        "/login",
        "/register",
        "/forgot-password",
        "/reset-password",
        "/auth/",
        "/room/",
        "/join/",
        "/host/",
        "/practice/",
        "/create",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
