import type { Metadata } from "next";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata(
  "Tek Başına Çöz — QuizMocha",
  "Test Atölyesi'ndeki bir testi tek başına çöz ve cevap açıklamalarını gör."
);

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
