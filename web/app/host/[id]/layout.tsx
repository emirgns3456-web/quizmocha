import type { Metadata } from "next";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata(
  "Testi Odaya Aç — QuizMocha",
  "Test Atölyesi'ndeki bir testi canlı odaya aç ve arkadaşlarınla oyna."
);

export default function HostLayout({ children }: { children: React.ReactNode }) {
  return children;
}
