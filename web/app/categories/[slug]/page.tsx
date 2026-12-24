import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioShell } from "@/components/StudioShell";
import { CategoryDetail } from "@/components/CategoryDetail";
import { publicPageMetadata } from "@/lib/seo";
import { CATEGORY_META } from "@/lib/categories";
import {
  fetchBuiltinQuiz,
  fetchPublicCloudQuizzes,
  type LibraryQuizCard,
} from "@/lib/library";

export const revalidate = 300;

interface CategoryData {
  slug: string;
  builtin: LibraryQuizCard | null;
  community: LibraryQuizCard[];
}

async function loadCategory(slug: string): Promise<CategoryData | null> {
  if (!/^[a-z0-9-]{2,32}$/.test(slug)) return null;
  const [builtin, cloud] = await Promise.all([
    fetchBuiltinQuiz(slug, "tr"),
    fetchPublicCloudQuizzes(100),
  ]);
  const community = cloud.filter((card) => card.category === slug);
  if (!builtin && community.length === 0 && !CATEGORY_META[slug]) return null;
  return { slug, builtin, community };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const clean = decodeURIComponent(slug);
  const data = await loadCategory(clean);
  if (!data) {
    return { title: "Kategori bulunamadı — QuizMocha", robots: { index: false, follow: false } };
  }
  const trLabel = CATEGORY_META[clean]?.tr ?? clean;
  const description =
    data.builtin?.description ||
    `${trLabel} kategorisinde QuizMocha testleri: canlı odada arkadaşlarınla ya da tek başına oyna.`;
  return publicPageMetadata({
    title: `${trLabel} Testi — QuizMocha`,
    description: description.slice(0, 158),
    path: `/categories/${clean}`,
  });
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const clean = decodeURIComponent(slug);
  const data = await loadCategory(clean);
  if (!data) notFound();
  return (
    <StudioShell>
      <CategoryDetail slug={clean} builtin={data.builtin} community={data.community} />
    </StudioShell>
  );
}
