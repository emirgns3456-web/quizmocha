import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { LocaleProvider } from "@/lib/i18n";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://quizmocha.com";
const title = "QuizMocha — Çok Oyunculu Bilgi Yarışması";
const description =
  "Arkadaşlarınla aynı masaya otur; oda kodunu paylaş, sorulara herkesten hızlı ve doğru cevap vererek puanları topla. Gerçek zamanlı, ücretsiz çok oyunculu bilgi yarışması.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: "QuizMocha",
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
    alternateLocale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description:
      "Arkadaşlarınla oda koduyla aynı masaya otur; hızlı ve doğru cevap ver, puanları topla.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "QuizMocha",
  applicationCategory: "GameApplication",
  description:
    "Arkadaşlarınla oda kodu ile oynanan, gerçek zamanlı çok oyunculu bilgi yarışması.",
  inLanguage: ["tr", "en"],
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <LocaleProvider>
          <AuthProvider>{children}</AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
