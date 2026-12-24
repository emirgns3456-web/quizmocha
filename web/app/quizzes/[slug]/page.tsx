import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioShell } from "@/components/StudioShell";
import { QuizDetail } from "@/components/QuizDetail";
import { publicPageMetadata } from "@/lib/seo";
import {
  fetchBuiltinLibrary,
  fetchBuiltinQuiz,
  fetchCloudQuizById,
  type LibraryQuizCard,
} from "@/lib/library";

export const revalidate = 60;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function loadQuiz(slug: string): Promise<LibraryQuizCard | null> {
  if (UUID_RE.test(slug)) return fetchCloudQuizById(slug);
  return fetchBuiltinQuiz(slug, "tr");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const quiz = await loadQuiz(decodeURIComponent(slug));
  if (!quiz) {
    return { title: "Test bulunamadı — QuizMocha", robots: { index: false, follow: false } };
  }
  const description =
    quiz.description ||
    `${quiz.title}: ${quiz.questionCount} soruluk QuizMocha testi. Tek başına ya da arkadaşlarınla oyna.`;
  return publicPageMetadata({
    title: `${quiz.title} — QuizMocha`,
    description: description.slice(0, 158),
    path: `/quizzes/${slug}`,
  });
}

export default async function QuizDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cleanSlug = decodeURIComponent(slug);
  const quiz = await loadQuiz(cleanSlug);
  if (!quiz) notFound();

  let related: LibraryQuizCard[] = [];
  if (quiz.source === "builtin") {
    const library = await fetchBuiltinLibrary("tr", { limit: 50, sort: "questions" });
    const pool = library?.quizzes ?? [];
    related = [
      ...pool.filter((item) => item.category === quiz.category && item.slug !== quiz.slug),
      ...pool.filter((item) => item.category !== quiz.category),
    ].slice(0, 3);
  }

  return (
    <StudioShell>
      <QuizDetail quiz={quiz} related={related} />
    </StudioShell>
  );
}
