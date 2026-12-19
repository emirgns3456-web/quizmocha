import type { Metadata } from "next";
import { HostQuiz } from "@/components/HostQuiz";

export const metadata: Metadata = {
  title: "Canlı Oda Kur — QuizMocha",
  robots: { index: false, follow: false },
};

export default async function HostQuizPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <HostQuiz id={decodeURIComponent(id)} />;
}
