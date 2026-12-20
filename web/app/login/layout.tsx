import type { Metadata } from "next";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata(
  "Giriş Yap — QuizMocha",
  "QuizMocha hesabına giriş yap; oyun geçmişin ve istatistiklerin hesabında saklansın."
);

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
