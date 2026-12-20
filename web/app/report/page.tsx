import { publicPageMetadata } from "@/lib/seo";
import { ReportContent } from "@/components/Report";

export const metadata = publicPageMetadata({
  title: "Hata Bildir — QuizMocha",
  description:
    "QuizMocha'da bir hata mı buldun, hatalı bir soru mu gördün ya da önerin mi var? Hata Bildir formuyla bize ilet.",
  path: "/report",
});

export default function ReportPage() {
  return <ReportContent />;
}
