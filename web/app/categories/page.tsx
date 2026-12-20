import { publicPageMetadata } from "@/lib/seo";
import { CategoriesContent, type CategoryCounts } from "@/components/InfoPages";
import { config } from "@/lib/config";

export const metadata = publicPageMetadata({
  title: "Kategoriler — QuizMocha",
  description:
    "QuizMocha kategorileri: film, müzik, tarih, coğrafya, bilim, oyun ve daha fazlası. Her kategorideki güncel soru sayısını gör, masanı kur.",
  path: "/categories",
});

export const revalidate = 3600;

async function fetchCounts(lang: "tr" | "en"): Promise<Record<string, number> | null> {
  try {
    const res = await fetch(`${config.apiBase}/categories?lang=${lang}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      categories?: { slug?: unknown; count?: unknown }[];
    };
    if (!Array.isArray(data.categories)) return null;
    const counts: Record<string, number> = {};
    for (const item of data.categories) {
      if (typeof item?.slug === "string" && typeof item?.count === "number") {
        counts[item.slug] = item.count;
      }
    }
    return Object.keys(counts).length > 0 ? counts : null;
  } catch {
    return null;
  }
}

export default async function CategoriesPage() {
  const [tr, en] = await Promise.all([fetchCounts("tr"), fetchCounts("en")]);
  const counts: CategoryCounts = { tr, en };
  return <CategoriesContent counts={counts} />;
}
