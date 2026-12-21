import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { LocaleProvider } from "@/lib/i18n";
import { SettingsProvider } from "@/lib/settings";
import { PwaRegister } from "@/components/PwaRegister";
import { SITE_URL } from "@/lib/site";

const siteUrl = SITE_URL;
const title = "QuizMocha — Çok Oyunculu Bilgi Yarışması";
// Kept under 160 characters so search results show the full snippet.
const description =
  "Arkadaşlarınla aynı masaya otur, oda kodunu paylaş; hızlı ve doğru cevap vererek puanları topla. Ücretsiz, gerçek zamanlı bilgi yarışması.";
// Vercel Web Analytics is cookieless and only served on Vercel production
// deployments; local builds and previews skip the script entirely.
const analyticsEnabled = process.env.VERCEL_ENV === "production";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: "QuizMocha",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "QuizMocha",
    statusBarStyle: "default",
  },
  keywords: [
    "quizmocha",
    "bilgi yarışması",
    "çok oyunculu bilgi yarışması",
    "arkadaşlarla bilgi yarışması",
    "online quiz",
    "multiplayer trivia",
    "trivia game",
    "oda kodlu yarışma",
  ],
  openGraph: {
    title,
    description:
      "Arkadaşlarınla oda koduyla aynı masaya otur; hızlı ve doğru cevap ver, puanları topla.",
    type: "website",
    siteName: "QuizMocha",
    locale: "tr_TR",
    alternateLocale: ["en_US"],
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "QuizMocha — Çok Oyunculu Bilgi Yarışması",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description:
      "Arkadaşlarınla oda koduyla aynı masaya otur; hızlı ve doğru cevap ver, puanları topla.",
    images: ["/opengraph-image"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f1e3" },
    { media: "(prefers-color-scheme: dark)", color: "#14171c" },
  ],
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "QuizMocha",
  url: siteUrl,
  applicationCategory: "GameApplication",
  description:
    "Arkadaşlarınla oda kodu ile oynanan, gerçek zamanlı çok oyunculu bilgi yarışması.",
  inLanguage: ["tr", "en"],
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

// Applies saved appearance preferences before first paint so there is no
// light/dark flash. Mirrors resolveTheme/shouldReduceMotion in lib/settings.
const themeBootScript = `(function(){try{var s=JSON.parse(localStorage.getItem("quizmocha:settings:v1")||"{}");var t=s.theme==="light"||s.theme==="dark"?s.theme:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");var m=s.motion==="reduce"||s.motion==="full"?s.motion:(window.matchMedia("(prefers-reduced-motion: reduce)").matches?"reduce":"full");var d=document.documentElement;d.dataset.theme=t;d.style.colorScheme=t;d.dataset.motion=m;}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <LocaleProvider>
          <SettingsProvider>
            <AuthProvider>
              {children}
              <PwaRegister />
              {analyticsEnabled && <Analytics />}
            </AuthProvider>
          </SettingsProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
