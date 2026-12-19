import type { Metadata } from "next";
import { PracticePlayer } from "@/components/PracticePlayer";

export const metadata: Metadata = {
  title: "Tek Başına Çöz — QuizMocha",
  robots: { index: false, follow: false },
};

export default async function PracticePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PracticePlayer id={decodeURIComponent(id)} />;
}
