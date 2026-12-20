import { publicPageMetadata } from "@/lib/seo";
import { Top100Content } from "@/components/Top100";

export const metadata = publicPageMetadata({
  title: "Top 100 — QuizMocha",
  description:
    "QuizMocha'da kaydedilen gerçek oyun sonuçlarına göre en yüksek puanlar, oyun sayısı ve kazanma oranıyla en iyiler listesi.",
  path: "/top100",
});

export default function Top100Page() {
  return <Top100Content />;
}
