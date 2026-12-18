import type { Metadata } from "next";
import { TermsContent } from "@/components/InfoPages";

export const metadata: Metadata = {
  title: "Kullanım Şartları — QuizMocha",
  description:
    "QuizMocha'yı kullanırken geçerli olan kullanım şartları: hizmet kapsamı, hesaplar, adil oyun, içerik hakları ve iletişim.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <TermsContent />;
}
