import type { Metadata } from "next";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata(
  "Oyun Odası — QuizMocha",
  "QuizMocha canlı oyun odası: sorulara birlikte cevap ver, puan tablosunu takip et."
);

export default function RoomLayout({ children }: { children: React.ReactNode }) {
  return children;
}
