import { publicPageMetadata } from "@/lib/seo";
import { TermsContent } from "@/components/InfoPages";

export const metadata = publicPageMetadata({
  title: "Kullanım Şartları — QuizMocha",
  description:
    "QuizMocha'yı kullanırken geçerli olan kullanım şartları: hizmet kapsamı, hesaplar, adil oyun, içerik hakları ve iletişim.",
  path: "/terms",
});

export default function TermsPage() {
  return <TermsContent />;
}
