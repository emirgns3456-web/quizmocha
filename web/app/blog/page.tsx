import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo";
import { BlogListContent } from "@/components/BlogContent";

export const metadata: Metadata = publicPageMetadata({
  title: "Blog — QuizMocha",
  description:
    "Quiz gecesi fikirleri, bilgi yarışması stratejileri ve iyi soru yazma ipuçları QuizMocha Blog'da.",
  path: "/blog",
});

export default function BlogPage() {
  return <BlogListContent />;
}
