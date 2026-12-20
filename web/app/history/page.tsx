import type { Metadata } from "next";
import { HistoryContent } from "@/components/HistoryContent";

export const metadata: Metadata = {
  title: "Oyun Geçmişi — QuizMocha",
  description: "Hesabına kaydedilen bitmiş oyunlar, istatistikler ve başarımlar.",
  robots: { index: false, follow: false },
};

export default function HistoryPage() {
  return <HistoryContent />;
}
