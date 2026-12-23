import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioShell } from "@/components/StudioShell";
import { SoloGame } from "@/components/SoloGame";
import { fetchBuiltinQuiz, fetchCloudQuizById } from "@/lib/library";
import type { SoloMode } from "@/lib/progression";

export const metadata: Metadata = {
  title: "Tek Başına Oyna — QuizMocha",
  robots: { index: false, follow: false },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MODES: SoloMode[] = ["standard", "speed", "survival", "daily"];

export default async function PlayPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const cleanSlug = decodeURIComponent(slug);
  const isCommunity = UUID_RE.test(cleanSlug);
  const quiz = isCommunity
    ? await fetchCloudQuizById(cleanSlug)
    : await fetchBuiltinQuiz(cleanSlug, "tr");
  if (!quiz) notFound();

  const rawMode = Array.isArray(sp.mode) ? sp.mode[0] : sp.mode;
  const mode: SoloMode =
    rawMode && MODES.includes(rawMode as SoloMode) ? (rawMode as SoloMode) : "standard";

  return (
    <StudioShell narrow>
      <SoloGame
        slug={cleanSlug}
        source={isCommunity ? "community" : "builtin"}
        initialMode={mode}
        initialQuiz={quiz}
      />
    </StudioShell>
  );
}
