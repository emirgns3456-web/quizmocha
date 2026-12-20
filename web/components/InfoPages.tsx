"use client";

import Link from "next/link";
import { AuthShell } from "./AuthShell";
import { useLocale } from "@/lib/i18n";

interface InfoSection {
  n: number;
  title: string;
  text: string;
}

interface InfoFaq {
  q: string;
  a: string;
}

function NumberedSections({ sections }: { sections: InfoSection[] }) {
  return (
    <div className="info-stack">
      {sections.map((section) => (
        <section key={section.n} className="info-block">
          <h2 className="info-heading">
            <span className="info-num tnum" aria-hidden="true">
              {section.n}
            </span>
            {section.title}
          </h2>
          <p className="info-text">{section.text}</p>
        </section>
      ))}
    </div>
  );
}

function InfoFaqList({ title, faqs }: { title: string; faqs: InfoFaq[] }) {
  return (
    <>
      <h2 className="section-title mt-7">{title}</h2>
      <div className="info-stack mt-3">
        {faqs.map((faq) => (
          <section key={faq.q} className="info-block">
            <h3 className="info-q">{faq.q}</h3>
            <p className="info-text">{faq.a}</p>
          </section>
        ))}
      </div>
    </>
  );
}

function InfoActions({ links }: { links: { href: string; label: string }[] }) {
  return (
    <div className="info-actions">
      {links.map((link) => (
        <Link key={link.href} href={link.href} className="info-link">
          {link.label} <span aria-hidden="true">→</span>
        </Link>
      ))}
    </div>
  );
}

/**
 * Rules/FAQ, About, Play Guide, data policy, terms of use and cookie policy
 * share the auth shell (brand header, language switch, paper card, site
 * footer) so informational pages feel like the rest of QuizMocha and remain
 * easy to reach for players, search engines and reviewers.
 */
export function RulesContent() {
  const { t } = useLocale();
  const rules = [
    { n: 1, title: t("rule1Title"), text: t("rule1Text") },
    { n: 2, title: t("rule2Title"), text: t("rule2Text") },
    { n: 3, title: t("rule3Title"), text: t("rule3Text") },
    { n: 4, title: t("rule4Title"), text: t("rule4Text") },
  ];
  const faqs = [
    { q: t("faq1Q"), a: t("faq1A") },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
    { q: t("faq4Q"), a: t("faq4A") },
    { q: t("faq5Q"), a: t("faq5A") },
  ];

  return (
    <AuthShell title={t("rulesMetaTitle")} subtitle={t("rulesIntro")}>
      <NumberedSections sections={rules} />
      <InfoFaqList title={t("rulesFaqTitle")} faqs={faqs} />
      <InfoActions
        links={[
          { href: "/guides", label: t("footerGuides") },
          { href: "/report", label: t("footerReport") },
        ]}
      />
    </AuthShell>
  );
}

export function AboutContent() {
  const { t } = useLocale();
  const sections = [
    { n: 1, title: t("about1Title"), text: t("about1Text") },
    { n: 2, title: t("about2Title"), text: t("about2Text") },
    { n: 3, title: t("about3Title"), text: t("about3Text") },
    { n: 4, title: t("about4Title"), text: t("about4Text") },
    { n: 5, title: t("about5Title"), text: t("about5Text") },
  ];

  return (
    <AuthShell wide title={t("aboutTitle")} subtitle={t("aboutIntro")}>
      <NumberedSections sections={sections} />
      <InfoActions
        links={[
          { href: "/guides", label: t("footerGuides") },
          { href: "/rules", label: t("rulesLink") },
          { href: "/report", label: t("footerReport") },
        ]}
      />
    </AuthShell>
  );
}

export function GuidesContent() {
  const { t } = useLocale();
  const sections = [
    { n: 1, title: t("guides1Title"), text: t("guides1Text") },
    { n: 2, title: t("guides2Title"), text: t("guides2Text") },
    { n: 3, title: t("guides3Title"), text: t("guides3Text") },
    { n: 4, title: t("guides4Title"), text: t("guides4Text") },
    { n: 5, title: t("guides5Title"), text: t("guides5Text") },
    { n: 6, title: t("guides6Title"), text: t("guides6Text") },
  ];
  const faqs = [
    { q: t("guidesFaq1Q"), a: t("guidesFaq1A") },
    { q: t("guidesFaq2Q"), a: t("guidesFaq2A") },
    { q: t("guidesFaq3Q"), a: t("guidesFaq3A") },
    { q: t("guidesFaq4Q"), a: t("guidesFaq4A") },
  ];

  return (
    <AuthShell wide title={t("guidesTitle")} subtitle={t("guidesIntro")}>
      <NumberedSections sections={sections} />
      <InfoFaqList title={t("guidesFaqTitle")} faqs={faqs} />
      <InfoActions
        links={[
          { href: "/create", label: t("studioHomeCta") },
          { href: "/top100", label: t("footerTop100") },
          { href: "/rules", label: t("rulesLink") },
        ]}
      />
    </AuthShell>
  );
}

export function PrivacyContent() {
  const { t } = useLocale();
  const sections = [
    { n: 1, title: t("privacy1Title"), text: t("privacy1Text") },
    { n: 2, title: t("privacy2Title"), text: t("privacy2Text") },
    { n: 3, title: t("privacy3Title"), text: t("privacy3Text") },
    { n: 4, title: t("privacy4Title"), text: t("privacy4Text") },
    { n: 5, title: t("privacy5Title"), text: t("privacy5Text") },
    { n: 6, title: t("privacy6Title"), text: t("privacy6Text") },
  ];

  return (
    <AuthShell title={t("privacyMetaTitle")} subtitle={t("privacyIntro")}>
      <NumberedSections sections={sections} />
    </AuthShell>
  );
}

export function TermsContent() {
  const { t } = useLocale();
  const sections = [
    { n: 1, title: t("terms1Title"), text: t("terms1Text") },
    { n: 2, title: t("terms2Title"), text: t("terms2Text") },
    { n: 3, title: t("terms3Title"), text: t("terms3Text") },
    { n: 4, title: t("terms4Title"), text: t("terms4Text") },
    { n: 5, title: t("terms5Title"), text: t("terms5Text") },
    { n: 6, title: t("terms6Title"), text: t("terms6Text") },
  ];

  return (
    <AuthShell title={t("termsMetaTitle")} subtitle={t("termsIntro")}>
      <NumberedSections sections={sections} />
    </AuthShell>
  );
}

export function CookiesContent() {
  const { t } = useLocale();
  const sections = [
    { n: 1, title: t("cookies1Title"), text: t("cookies1Text") },
    { n: 2, title: t("cookies2Title"), text: t("cookies2Text") },
    { n: 3, title: t("cookies3Title"), text: t("cookies3Text") },
    { n: 4, title: t("cookies4Title"), text: t("cookies4Text") },
    { n: 5, title: t("cookies5Title"), text: t("cookies5Text") },
  ];

  return (
    <AuthShell title={t("cookiesMetaTitle")} subtitle={t("cookiesIntro")}>
      <NumberedSections sections={sections} />
    </AuthShell>
  );
}
