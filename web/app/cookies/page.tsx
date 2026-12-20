import { publicPageMetadata } from "@/lib/seo";
import { CookiesContent } from "@/components/InfoPages";

export const metadata = publicPageMetadata({
  title: "Çerez Politikası — QuizMocha",
  description:
    "QuizMocha'da kullanılan zorunlu oturum çerezleri, tarayıcı yerel depolaması, reklam çerezleri ve tercih yönetimi hakkında bilgi.",
  path: "/cookies",
});

export default function CookiesPage() {
  return <CookiesContent />;
}
