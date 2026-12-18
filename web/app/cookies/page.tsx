import type { Metadata } from "next";
import { CookiesContent } from "@/components/InfoPages";

export const metadata: Metadata = {
  title: "Çerez Politikası — QuizMocha",
  description:
    "QuizMocha'da kullanılan zorunlu oturum çerezleri, tarayıcı yerel depolaması ve 'Beni hatırla' tercihi hakkında bilgi.",
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return <CookiesContent />;
}
