import type { Metadata } from "next";
import { AboutContent } from "@/components/InfoPages";

export const metadata: Metadata = {
  title: "Hakkında — QuizMocha",
  description:
    "QuizMocha nasıl çalışır? Ücretsiz, gerçek zamanlı çok oyunculu bilgi yarışmasının oyun sunucusu, puanlama ilkeleri, soru havuzu ve iletişim bilgileri.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return <AboutContent />;
}
