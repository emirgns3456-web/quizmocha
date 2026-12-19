import type { Metadata } from "next";
import { QuizStudio } from "@/components/QuizStudio";

export const metadata: Metadata = {
  title: "Test Atölyesi — QuizMocha",
  description:
    "Kendi testlerini oluştur, düzenle, kaydet; tek başına çöz ya da arkadaşlarınla canlı oda kur.",
  alternates: { canonical: "/create" },
};

export default function CreatePage() {
  return <QuizStudio />;
}
