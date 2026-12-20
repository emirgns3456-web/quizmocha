import type { Metadata } from "next";
import { SettingsContent } from "@/components/SettingsContent";

export const metadata: Metadata = {
  title: "Ayarlar — QuizMocha",
  description: "QuizMocha görünüm, dil, ses ve hareket tercihleri.",
  robots: { index: false, follow: false },
};

export default function SettingsPage() {
  return <SettingsContent />;
}
