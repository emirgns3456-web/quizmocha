import type { Metadata } from "next";
import Link from "next/link";
import { StudioShell } from "@/components/StudioShell";
import { QuizBrowser, type LibraryFilters } from "@/components/QuizBrowser";
import { publicPageMetadata } from "@/lib/seo";
import { fetchBuiltinLibrary, fetchPublicCloudQuizzes } from "@/lib/library";

export const metadata: Metadata = publicPageMetadata({
  title: "Test Kütüphanesi — QuizMocha",
  description:
    "QuizMocha test kütüphanesi: film, müzik, tarih, coğrafya, bilim, bayraklar ve daha fazlası. Konu testlerini tek başına ya da arkadaşlarınla oyna.",
  path: "/quizzes",
});

export const revalidate = 60;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function QuizzesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const [builtin, community] = await Promise.all([
    fetchBuiltinLibrary("tr", { limit: 50, sort: "questions" }),
    fetchPublicCloudQuizzes(100),
  ]);
  const initialFilters: Partial<LibraryFilters> = {
    q: first(sp.q),
    category: first(sp.category),
    difficulty: first(sp.difficulty),
    size: first(sp.size),
    sort: first(sp.sort) || "featured",
    source: first(sp.source),
    page: Number.parseInt(first(sp.page) || "1", 10) || 1,
  };

  return (
    <StudioShell>
      <QuizBrowser
        builtins={builtin?.quizzes ?? []}
        community={community}
        initialFilters={initialFilters}
      />
      {!builtin && community.length === 0 && (
        <p className="auth-notice mt-4" role="status">
          Test kütüphanesi şu anda yüklenemedi. Biraz sonra tekrar dene veya{" "}
          <Link href="/create" className="underline">
            kendi testini oluştur
          </Link>
          .
        </p>
      )}
    </StudioShell>
  );
}
