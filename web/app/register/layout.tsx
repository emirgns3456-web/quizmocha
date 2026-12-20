import type { Metadata } from "next";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata(
  "Kayıt Ol — QuizMocha",
  "Ücretsiz QuizMocha hesabı oluştur; oyun geçmişini kaydet ve arkadaşlarınla aynı masada yarış."
);

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
