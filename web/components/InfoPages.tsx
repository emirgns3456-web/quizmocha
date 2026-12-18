"use client";

import { AuthShell } from "./AuthShell";
import { useLocale } from "@/lib/i18n";

interface InfoSection {
  n: number;
  title: string;
  text: string;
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

/**
 * Rules/FAQ, data policy, terms of use and cookie policy share the auth shell
 * (brand header, language switch, paper card, site footer) so informational
 * pages feel like the rest of QuizMocha.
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

      <h2 className="section-title mt-7">{t("rulesFaqTitle")}</h2>
      <div className="info-stack mt-3">
        {faqs.map((faq) => (
          <section key={faq.q} className="info-block">
            <h3 className="info-q">{faq.q}</h3>
            <p className="info-text">{faq.a}</p>
          </section>
        ))}
      </div>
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
