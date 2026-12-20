import type { Metadata } from "next";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata(
  "Şifremi Unuttum — QuizMocha",
  "QuizMocha hesabının şifresini sıfırlamak için e-posta adresine bağlantı iste."
);

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
