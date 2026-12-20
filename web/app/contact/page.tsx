import { publicPageMetadata } from "@/lib/seo";
import { ContactContent } from "@/components/InfoPages";

export const metadata = publicPageMetadata({
  title: "İletişim — QuizMocha",
  description:
    "QuizMocha iletişim: hata bildirimi, hatalı soru, veri talebi ve öneriler için Hata Bildir formu ve destek e-posta adresi.",
  path: "/contact",
});

export default function ContactPage() {
  return <ContactContent />;
}
