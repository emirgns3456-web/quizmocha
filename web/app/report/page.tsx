import type { Metadata } from "next";
import { ReportContent } from "@/components/Report";

export const metadata: Metadata = {
  title: "Hata Bildir — QuizMocha",
  description: "QuizMocha'da bir hata mı buldun ya da önerin mi var? Bize bildir.",
  alternates: { canonical: "/report" },
};

export default function ReportPage() {
  return <ReportContent />;
}
