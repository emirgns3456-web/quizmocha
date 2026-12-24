import type { Metadata } from "next";
import { StudioShell } from "@/components/StudioShell";
import { SoloGame } from "@/components/SoloGame";
import { publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata({
  title: "Günlük Test — QuizMocha",
  description:
    "QuizMocha günlük testi: her gün herkese aynı 10 soru. Serini sürdür, XP kazan ve ilerlemeni takip et.",
  path: "/daily",
});

export default function DailyPage() {
  return (
    <StudioShell narrow>
      <SoloGame slug="mixed" source="builtin" initialMode="daily" fixedMode />
    </StudioShell>
  );
}
