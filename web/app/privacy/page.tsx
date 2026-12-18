import type { Metadata } from "next";
import { PrivacyContent } from "@/components/InfoPages";

export const metadata: Metadata = {
  title: "Veri Politikası — QuizMocha",
  description:
    "QuizMocha hangi verileri saklar, neden saklar ve senin seçimlerin neler?",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <PrivacyContent />;
}
