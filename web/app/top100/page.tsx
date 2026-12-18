import type { Metadata } from "next";
import { Top100Content } from "@/components/Top100";

export const metadata: Metadata = {
  title: "Top 100 — QuizMocha",
  description: "QuizMocha'da kaydedilen en yüksek puanlar ve en iyiler listesi.",
  alternates: { canonical: "/top100" },
};

export default function Top100Page() {
  return <Top100Content />;
}
