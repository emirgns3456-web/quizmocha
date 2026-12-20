import { publicPageMetadata } from "@/lib/seo";
import { RulesContent } from "@/components/InfoPages";

export const metadata = publicPageMetadata({
  title: "Kurallar ve SSS — QuizMocha",
  description:
    "QuizMocha nasıl oynanır? Puanlama, süre, oda kurma ve hesap hakkında sık sorulan sorular.",
  path: "/rules",
});

export default function RulesPage() {
  return <RulesContent />;
}
