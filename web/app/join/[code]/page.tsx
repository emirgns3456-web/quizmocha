import type { Metadata } from "next";
import { JoinRoom } from "@/components/JoinRoom";

export const metadata: Metadata = {
  title: "QuizMocha — Odaya Katıl",
  robots: { index: false, follow: false },
};

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const clean = decodeURIComponent(code).trim().toUpperCase().slice(0, 12);
  return <JoinRoom code={clean} />;
}
