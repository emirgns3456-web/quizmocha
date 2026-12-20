import { publicPageMetadata } from "@/lib/seo";
import { GuidesContent } from "@/components/InfoPages";

export const metadata = publicPageMetadata({
  title: "Oyun Rehberi — QuizMocha",
  description:
    "QuizMocha'da adım adım nasıl oynanır? Puanlama, seri çarpanları, hız bonusu, bilgi yarışması gecesi düzenleme ve kendi testini yazma ipuçları.",
  path: "/guides",
});

export default function GuidesPage() {
  return <GuidesContent />;
}
