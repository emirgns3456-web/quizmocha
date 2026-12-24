"use client";

import { useLocale } from "@/lib/i18n";
import Link from "next/link";
import { Header } from "@/components/Header";
import { HeroSection } from "@/components/HeroSection";
import { RoomSetupCard } from "@/components/RoomSetupCard";
import { Hills } from "@/components/Hills";
import { SiteFooter } from "@/components/SiteFooter";
import { HomeDiscovery } from "@/components/HomeDiscovery";
import { Top100Content } from "@/components/Top100";
import {
  ArrowRightIcon,
  BoltIcon,
  CheckIcon,
  CopyIcon,
  PencilIcon,
  PlayIcon,
  QuestionIcon,
  ShareIcon,
} from "@/components/icons";

export default function Home() {
  const { t } = useLocale();

  const howSteps = [
    { title: t("how1Title"), text: t("how1Text"), Icon: PlayIcon },
    { title: t("how2Title"), text: t("how2Text"), Icon: ShareIcon },
    { title: t("how3Title"), text: t("how3Text"), Icon: BoltIcon },
  ];

  const studioSteps = [
    { title: t("studioHomeStep1Title"), text: t("studioHomeStep1Text"), Icon: PencilIcon },
    { title: t("studioHomeStep2Title"), text: t("studioHomeStep2Text"), Icon: CopyIcon },
    { title: t("studioHomeStep3Title"), text: t("studioHomeStep3Text"), Icon: PlayIcon },
  ];

  const homeFaq = [
    { q: t("homeFaq1Q"), a: t("homeFaq1A") },
    { q: t("homeFaq2Q"), a: t("homeFaq2A") },
    { q: t("homeFaq3Q"), a: t("homeFaq3A") },
    { q: t("homeFaq4Q"), a: t("homeFaq4A") },
    { q: t("homeFaq5Q"), a: t("homeFaq5A") },
    { q: t("homeFaq6Q"), a: t("homeFaq6A") },
  ];

  return (
    <div className="relative min-h-screen overflow-x-clip">
      {/* Decorative paper backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="sun-disc" />
        <svg className="sun-rays hidden lg:block" viewBox="0 0 200 200">
          {Array.from({ length: 28 }, (_, i) => (
            <line
              key={i}
              x1="100"
              y1="14"
              x2="100"
              y2={i % 2 === 0 ? "32" : "25"}
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              transform={`rotate(${i * (360 / 28)} 100 100)`}
            />
          ))}
        </svg>
      </div>
      <Hills />

      <Header />
      <main className="phase1-main relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-8">
        <div className="phase1-home-grid">
          <HeroSection />
          <RoomSetupCard />
        </div>
      </main>
      {/* How it works */}
      <section
        id="nasil-oynanir"
        className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-10 pt-2 sm:px-8 sm:pb-14"
        aria-labelledby="how-title"
      >
        <h2 id="how-title" className="section-title text-2xl sm:text-[1.7rem]">
          {t("howTitle")}
        </h2>
        <p className="mt-1.5 max-w-xl text-sm font-medium leading-snug text-ink-2 sm:text-base">
          {t("howSubtitle")}
        </p>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-4">
          {howSteps.map((step, i) => (
            <li key={step.title} className="how-card">
              <span className="how-num tnum" aria-hidden="true">
                {i + 1}
              </span>
              <span className="how-icon" aria-hidden="true">
                <step.Icon size={18} />
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <HomeDiscovery />

      {/* Quiz Studio CTA */}
      <section
        className="home-studio relative z-10 mx-auto w-full max-w-6xl px-4 pb-12 sm:px-8 sm:pb-16"
        aria-labelledby="studio-home-title"
      >
        <div className="home-studio-card">
          <div className="min-w-0">
            <h2 id="studio-home-title" className="section-title text-2xl sm:text-[1.7rem]">
              {t("studioHomeTitle")}
            </h2>
            <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed text-ink-2 sm:text-base">
              {t("studioHomeText")}
            </p>
            <ol className="home-studio-steps">
              {studioSteps.map((step, i) => (
                <li key={step.title}>
                  <span className="home-studio-step-num tnum" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <b>
                      <step.Icon size={15} />
                      {step.title}
                    </b>
                    <span>{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="home-studio-cta">
              <Link href="/create" className="stock stock-primary">
                <PencilIcon size={17} />
                {t("studioHomeCta")}
                <ArrowRightIcon size={18} />
              </Link>
              <span className="home-studio-note">{t("studioHomeNote")}</span>
            </div>
          </div>

          <div className="home-studio-art" aria-hidden="true">
            <div className="home-studio-sheet">
              <span className="home-studio-sheet-tag">
                <QuestionIcon size={13} />
                <b className="tnum">03 / 05</b>
              </span>
              <span className="home-studio-sheet-line is-long" />
              <span className="home-studio-sheet-line" />
              <span className="home-studio-sheet-opt is-right">
                <b>A</b>
                <i />
                <CheckIcon size={14} strokeWidth={3.2} />
              </span>
              <span className="home-studio-sheet-opt">
                <b>B</b>
                <i />
              </span>
              <span className="home-studio-sheet-opt">
                <b>C</b>
                <i />
              </span>
              <span className="home-studio-sheet-opt">
                <b>D</b>
                <i />
              </span>
            </div>
            <span className="home-studio-pencil">
              <PencilIcon size={26} />
            </span>
          </div>
        </div>
      </section>

      {/* FAQ — original answers to the questions new players ask most. */}
      <section
        className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-12 sm:px-8 sm:pb-16"
        aria-labelledby="faq-title"
      >
        <h2 id="faq-title" className="section-title text-2xl sm:text-[1.7rem]">
          {t("homeFaqTitle")}
        </h2>
        <p className="mt-1.5 max-w-xl text-sm font-medium leading-snug text-ink-2 sm:text-base">
          {t("homeFaqSubtitle")}
        </p>
        <div className="home-faq-grid mt-5">
          {homeFaq.map((item) => (
            <article key={item.q} className="home-faq-card">
              <h3>{item.q}</h3>
              <p>{item.a}</p>
            </article>
          ))}
        </div>
      </section>

      <Top100Content compact />

      <SiteFooter />
    </div>
  );
}
