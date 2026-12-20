import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata({
  title: "QuizMocha — Çok Oyunculu Bilgi Yarışması",
  description:
    "Arkadaşlarınla aynı masaya otur; oda kodunu paylaş, sorulara herkesten hızlı ve doğru cevap vererek puanları topla. Gerçek zamanlı, ücretsiz çok oyunculu bilgi yarışması.",
  path: "/",
});

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
