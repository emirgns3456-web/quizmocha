import type { Metadata } from "next";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata(
  "Odaya Katıl — QuizMocha",
  "Bir QuizMocha odasına davet linkiyle isminle ve avatarınla katıl."
);

export default function JoinLayout({ children }: { children: React.ReactNode }) {
  return children;
}
