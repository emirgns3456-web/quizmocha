import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

const siteUrl = SITE_URL;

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
        "/play/",
        "/create",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
