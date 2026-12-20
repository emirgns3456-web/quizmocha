import type { Metadata } from "next";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata(
  "Hesabım — QuizMocha",
  "QuizMocha hesabın, oyun istatistiklerin, başarımların ve hesap yönetimi."
);

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return children;
}
