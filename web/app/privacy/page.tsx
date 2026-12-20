import { publicPageMetadata } from "@/lib/seo";
import { PrivacyContent } from "@/components/InfoPages";

export const metadata = publicPageMetadata({
  title: "Veri Politikası — QuizMocha",
  description:
    "QuizMocha hangi verileri saklar, neden saklar, çerezleri nasıl kullanır ve KVKK kapsamındaki hakların neler?",
  path: "/privacy",
});

export default function PrivacyPage() {
  return <PrivacyContent />;
}
