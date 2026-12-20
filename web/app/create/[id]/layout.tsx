import type { Metadata } from "next";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata(
  "Testi Düzenle — QuizMocha",
  "Test Atölyesi'nde bir testin sorularını, seçeneklerini ve açıklamalarını düzenle."
);

export default function EditQuizLayout({ children }: { children: React.ReactNode }) {
  return children;
}
