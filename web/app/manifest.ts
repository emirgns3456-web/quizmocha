import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "QuizMocha — Çok Oyunculu Bilgi Yarışması",
    short_name: "QuizMocha",
    description:
      "Arkadaşlarınla oda koduyla oynanan gerçek zamanlı çok oyunculu bilgi yarışması. Live multiplayer quizzes need an internet connection.",
    lang: "tr",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f7f1e3",
    theme_color: "#f6d455",
    categories: ["games", "entertainment", "education"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
