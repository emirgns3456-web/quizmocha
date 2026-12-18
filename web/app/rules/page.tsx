import type { Metadata } from "next";
import { RulesContent } from "@/components/InfoPages";

export const metadata: Metadata = {
  title: "Kurallar ve SSS — QuizMocha",
  description:
    "QuizMocha nasıl oynanır? Puanlama, süre, oda kurma ve hesap hakkında sık sorulan sorular.",
  alternates: { canonical: "/rules" },
};

export default function RulesPage() {
  return <RulesContent />;
}
