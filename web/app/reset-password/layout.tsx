import type { Metadata } from "next";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata(
  "Yeni Şifre Belirle — QuizMocha",
  "QuizMocha hesabın için yeni bir şifre belirle."
);

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
