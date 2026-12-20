import type { Metadata } from "next";
import { GuidesContent } from "@/components/InfoPages";

export const metadata: Metadata = {
  title: "Oyun Rehberi — QuizMocha",
  description:
    "QuizMocha'da adım adım nasıl oynanır? Puanlama, seri çarpanları, hız bonusu, bilgi yarışması gecesi düzenleme ve kendi testini yazma ipuçları.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  return <GuidesContent />;
}
