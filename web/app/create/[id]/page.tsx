import type { Metadata } from "next";
import { QuizEditor } from "@/components/QuizEditor";

export const metadata: Metadata = {
  title: "Test Düzenle — QuizMocha",
  robots: { index: false, follow: false },
};

export default async function EditQuizPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <QuizEditor id={decodeURIComponent(id)} />;
}
