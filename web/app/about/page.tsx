import { publicPageMetadata } from "@/lib/seo";
import { AboutContent } from "@/components/InfoPages";

export const metadata = publicPageMetadata({
  title: "Hakkında — QuizMocha",
  description:
    "QuizMocha nasıl çalışır? Ücretsiz, gerçek zamanlı çok oyunculu bilgi yarışmasının oyun sunucusu, puanlama ilkeleri, soru havuzu ve iletişim bilgileri.",
  path: "/about",
});

export default function AboutPage() {
  return <AboutContent />;
}
