"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { config } from "@/lib/config";
import { useAuth } from "@/lib/auth/AuthProvider";
import { randomAvatar, randomNickname } from "@/lib/quips";
import { Avatar } from "@/components/Avatar";
import { AvatarPicker } from "@/components/AvatarPicker";
import { CategoryPicker } from "@/components/CategoryPicker";
import { BrandMark } from "@/components/BrandMark";
import { Hills } from "@/components/Hills";
import { SiteFooter } from "@/components/SiteFooter";
import { Top100Content } from "@/components/Top100";
import {
  ArrowRightIcon,
  BoltIcon,
  CheckIcon,
  CopyIcon,
  CrossIcon,
  DiceIcon,
  PencilIcon,
  PlayIcon,
  QuestionIcon,
  SettingsIcon,
  ShareIcon,
  UsersIcon,
} from "@/components/icons";
import { MIXED } from "@/lib/categories";
import { storeHostToken } from "@/lib/host";
import { readStoredLocale, useLocale } from "@/lib/i18n";

const NAME_KEY = "quizmocha:profile:name";
const AVATAR_KEY = "quizmocha:profile:avatar";

const FLOAT_TILES: {
  letter: string;
  tone: string;
  style: CSSProperties;
}[] = [
  {
    letter: "A",
    tone: "tone-a",
    style: { top: "22%", left: "3%", "--rot": "-8deg", "--dur": "6.4s", "--delay": "0.2s" } as CSSProperties,
  },
  {
    letter: "B",
    tone: "tone-b",
    style: { top: "74%", left: "6.5%", "--rot": "6deg", "--dur": "5.6s", "--delay": "0.9s" } as CSSProperties,
  },
  {
    letter: "C",
    tone: "tone-c",
    style: { top: "12%", right: "3%", "--rot": "9deg", "--dur": "7s", "--delay": "0.5s" } as CSSProperties,
  },
  {
    letter: "D",
    tone: "tone-d",
    style: { bottom: "9%", right: "5%", "--rot": "-6deg", "--dur": "6s", "--delay": "1.3s" } as CSSProperties,
  },
];

function delay(ms: number): CSSProperties {
  return { "--d": `${ms}ms` } as CSSProperties;
}

function CoffeeCup() {
  return (
    <svg
      viewBox="0 0 200 160"
      width="196"
      height="157"
      aria-hidden="true"
      className="mt-10 hidden -rotate-2 drop-shadow-[0_10px_10px_rgba(28,36,48,0.12)] md:block"
    >
      <g fill="none" stroke="var(--c-ink)" strokeWidth="3.6" strokeLinecap="round">
        <path className="steam-line" d="M78 54c-9-9 9-16 0-27" />
        <path className="steam-line s2" d="M100 50c-9-9 9-18 0-30" />
        <path className="steam-line s3" d="M122 54c-9-9 9-16 0-27" />
      </g>
      <ellipse
        cx="98"
        cy="134"
        rx="64"
        ry="10"
        fill="var(--c-paper-2)"
        stroke="var(--c-ink)"
        strokeWidth="3.6"
      />
      <path
        d="M56 68h84v28a32 32 0 0 1-32 32H88a32 32 0 0 1-32-32V68z"
        fill="var(--c-accent)"
        stroke="var(--c-ink)"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path
        d="M140 78h9a15 15 0 0 1 0 30h-9"
        fill="none"
        stroke="var(--c-ink)"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <circle cx="98" cy="94" r="12" fill="var(--c-card)" stroke="var(--c-ink)" strokeWidth="3.2" />
      <path
        d="M92.5 94.5l3.8 3.8 7-7.8"
        fill="none"
        stroke="var(--c-ink)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Home() {
  const router = useRouter();
  const { locale, setLocale, t } = useLocale();
  const { user, profile } = useAuth();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [category, setCategory] = useState(MIXED);
  const [busy, setBusy] = useState(false);
  const [joining, setJoining] = useState(false);
  const busyRef = useRef(false);
  const joiningRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [errorTick, setErrorTick] = useState(0);
  const [showPlayBar, setShowPlayBar] = useState(false);

  useEffect(() => {
    // Reading a saved profile from localStorage is inherently client-only
    // (unavailable during server render), so this has to run after mount
    // rather than as a lazy useState initializer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(localStorage.getItem(NAME_KEY) ?? randomNickname(readStoredLocale()));
    setAvatar(localStorage.getItem(AVATAR_KEY) ?? randomAvatar());
    // Category links from the public categories page preselect the filter.
    const requested = new URLSearchParams(window.location.search).get("category");
    if (requested && /^[a-z0-9-]{2,32}$/.test(requested)) {
      setCategory(requested);
    }
  }, []);

  // A signed-in player's profile is the source of truth: fill the table
  // setup with the account's username and avatar (still editable per game).
  useEffect(() => {
    if (!profile) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(profile.username);
    setAvatar(profile.avatar || randomAvatar());
    localStorage.setItem(NAME_KEY, profile.username);
    localStorage.setItem(AVATAR_KEY, profile.avatar);
  }, [profile]);

  // Show the mobile quick-play bar only after the setup card has scrolled
  // away and hide it before the footer so it never covers legal links.
  useEffect(() => {
    const setup = document.getElementById("masa-kur");
    const footer = document.getElementById("site-footer");
    if (!setup || !footer || typeof IntersectionObserver === "undefined") return;
    let setupInView = true;
    let footerInView = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === setup) setupInView = entry.isIntersecting;
          if (entry.target === footer) footerInView = entry.isIntersecting;
        }
        setShowPlayBar(!setupInView && !footerInView);
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    observer.observe(setup);
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  function scrollToSetup() {
    const setup = document.getElementById("masa-kur");
    if (!setup) return;
    const reduce =
      document.documentElement.dataset.motion === "reduce" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setup.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  function saveName(v: string) {
    setName(v);
    localStorage.setItem(NAME_KEY, v);
  }

  function saveAvatar(v: string) {
    setAvatar(v);
    localStorage.setItem(AVATAR_KEY, v);
  }

  function showError(message: string) {
    setError(message);
    setErrorTick((n) => n + 1);
  }

  function profileQuery() {
    return `name=${encodeURIComponent(name.trim())}&avatar=${encodeURIComponent(avatar)}`;
  }

  async function createRoom() {
    // A ref lock rejects duplicate submits synchronously (before React has a
    // chance to re-render the disabled button).
    if (busyRef.current) return;
    if (!name.trim()) {
      showError(t("needName"));
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      // "mixed" is the client's name for "no category filter" — the server
      // expects the parameter to simply be absent.
      const params = new URLSearchParams({ lang: locale });
      if (category !== MIXED) params.set("category", category);

      const res = await fetch(`${config.apiBase}/rooms?${params}`, { method: "POST" });
      if (!res.ok) throw new Error("create failed");
      const data = (await res.json()) as { code: string; host_token?: string };
      if (data.host_token) storeHostToken(data.code, data.host_token);
      router.push(`/room/${data.code}?${profileQuery()}`);
    } catch {
      showError(t("createFailed"));
      busyRef.current = false;
      setBusy(false);
    }
  }

  function joinRoom() {
    if (joiningRef.current) return;
    if (!name.trim()) {
      showError(t("needName"));
      return;
    }
    const code = joinCode.trim().toUpperCase();
    if (!code) {
      showError(t("needCode"));
      return;
    }
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      showError(t("invalidRoomCode"));
      return;
    }
    setError(null);
    joiningRef.current = true;
    setJoining(true);
    try {
      router.push(`/room/${code}?${profileQuery()}`);
    } catch {
      joiningRef.current = false;
      setJoining(false);
      showError(t("joinFailed"));
    }
  }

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
        {FLOAT_TILES.map((tile) => (
          <span
            key={tile.letter}
            className={`float-tile hidden xl:grid ${tile.tone}`}
            style={tile.style}
          >
            {tile.letter}
          </span>
        ))}
      </div>
      <Hills />

      <header className="site-header relative z-10 mx-auto w-full max-w-6xl px-4 pb-1 pt-4 sm:px-8 sm:py-6">
        {/* One h1 per page: a concise accessible title on every breakpoint.
            The large desktop wordmark below is decorative. */}
        <h1 className="sr-only">{t("appTitle")}</h1>
        <Link href="/" className="brand" aria-label={t("appTitle")}>
          <BrandMark size={34} />
          <span className="brand-word">{t("appTitle")}</span>
        </Link>
        <div className="header-utils">
          <div className="lang-switch" role="group" aria-label="Dil / Language">
            <button
              type="button"
              aria-pressed={locale === "tr"}
              onClick={() => setLocale("tr")}
            >
              TR
            </button>
            <button
              type="button"
              aria-pressed={locale === "en"}
              onClick={() => setLocale("en")}
            >
              EN
            </button>
          </div>
          <Link
            href="/settings"
            className="icon-btn"
            aria-label={t("settingsTitle")}
            title={t("settingsTitle")}
          >
            <SettingsIcon size={19} />
          </Link>
        </div>
        {user ? (
          <Link href="/account" className="account-chip" title={t("account")}>
            <Avatar avatar={profile?.avatar ?? avatar} size={30} />
            <span className="account-chip-name">
              {profile?.username ?? t("account")}
            </span>
            <span className="account-chip-go">
              {t("account")} <span aria-hidden="true">→</span>
            </span>
          </Link>
        ) : (
          <div className="header-auth">
            <Link href="/login" className="stock stock-sm">
              {t("login")}
            </Link>
            <Link
              href="/register"
              className="stock stock-sm stock-primary header-auth-register"
            >
              {t("register")}
            </Link>
          </div>
        )}
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-5 px-4 pb-8 pt-2 sm:gap-8 sm:px-8 sm:pb-12 sm:pt-5 lg:grid-cols-12 lg:gap-10 lg:pt-8">
        {/* Hero — desktop only. On phones the setup card is the first thing
            a player sees, so marketing copy never pushes the game down. */}
        <section className="relative hidden min-w-0 lg:col-span-5 lg:block">
          <div
            className="hero-title rise-in"
            style={delay(140)}
            aria-hidden="true"
          >
            Quiz<span className="marker">Mocha</span>
          </div>
          <p
            className="rise-in mt-3 max-w-md text-[0.9375rem] font-medium leading-snug text-ink-2 sm:mt-6 sm:text-lg sm:leading-relaxed"
            style={delay(220)}
          >
            {t("tagline")}
          </p>
          <ul className="rise-in mt-4 flex flex-wrap gap-1.5 sm:mt-7 sm:gap-2.5" style={delay(300)}>
            <li className="perk">
              <span className="perk-dot" aria-hidden="true">
                <UsersIcon size={14} />
              </span>
              {t("perkPlayers")}
            </li>
            <li className="perk">
              <span className="perk-dot" aria-hidden="true">
                #
              </span>
              {t("perkCode")}
            </li>
            <li className="perk">
              <span className="perk-dot" aria-hidden="true">
                <CheckIcon size={14} strokeWidth={3} />
              </span>
              {t("perkFree")}
            </li>
          </ul>
          <div className="rise-in" style={delay(380)}>
            <CoffeeCup />
          </div>
        </section>

        {/* Setup card */}
        <section
          id="masa-kur"
          className="relative min-w-0 scroll-mt-6 lg:col-span-7"
          style={{ animation: "rise 0.65s var(--ease-spring) 0.12s both" }}
        >
          <div className="card p-4 sm:p-7 lg:p-8">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-[1.35rem] sm:text-2xl">{t("setupTitle")}</h2>
              <span className="hidden text-xs font-semibold text-muted sm:block">
                {t("setupHint")}
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-4 sm:mt-5 sm:gap-5">
              <div className="rise-in relative z-30" style={delay(160)}>
                <div className="flex items-center gap-2.5">
                  <AvatarPicker value={avatar} onChange={saveAvatar} />
                  <div className="relative min-w-0 flex-1">
                    <input
                      className="field pr-12"
                      placeholder={t("namePlaceholder")}
                      value={name}
                      onChange={(e) => saveName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void createRoom();
                        }
                      }}
                      maxLength={20}
                      aria-label={t("namePlaceholder")}
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      title={t("randomName")}
                      aria-label={t("randomName")}
                      className="field-icon-btn"
                      onClick={() => saveName(randomNickname(locale))}
                    >
                      <DiceIcon size={19} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="rise-in" style={delay(220)}>
                <CategoryPicker value={category} onChange={setCategory} />
              </div>

              <div className="rise-in" style={delay(280)}>
                <button
                  type="button"
                  className="stock stock-primary stock-arrow w-full text-lg"
                  onClick={() => void createRoom()}
                  disabled={busy}
                >
                  {busy ? (
                    <>
                      <span className="spinner" aria-hidden="true" />
                      {t("creatingRoom")}
                    </>
                  ) : (
                    <>
                      {t("createRoom")}
                      <ArrowRightIcon size={19} />
                    </>
                  )}
                </button>
              </div>

              <div className="ticket-divider rise-in" style={delay(330)}>
                <span>{t("orJoin")}</span>
              </div>

              <div className="rise-in flex gap-2.5" style={delay(380)}>
                <input
                  className="field min-w-0 flex-1 uppercase tracking-[0.2em] placeholder:normal-case placeholder:tracking-normal"
                  placeholder={t("roomCodePlaceholder")}
                  value={joinCode}
                  onChange={(e) => {
                    // Normalise pasted/typed codes: uppercase, no spaces or
                    // punctuation, max 6 chars; clear any old error.
                    setJoinCode(
                      e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "")
                        .slice(0, 6)
                    );
                    if (error) setError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      joinRoom();
                    }
                  }}
                  maxLength={6}
                  aria-label={t("roomCodePlaceholder")}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
                <button
                  type="button"
                  className="stock shrink-0 px-5 sm:px-7"
                  onClick={joinRoom}
                  disabled={joining}
                >
                  {joining ? (
                    <span className="spinner" aria-hidden="true" />
                  ) : (
                    t("join")
                  )}
                </button>
              </div>

              {error && (
                <p key={errorTick} role="alert" className="error-note">
                  <span className="error-badge" aria-hidden="true">
                    <CrossIcon size={12} strokeWidth={3.2} />
                  </span>
                  {error}
                </p>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* How it works */}
      <section
        className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-10 pt-2 sm:px-8 sm:pb-14"
        aria-labelledby="how-title"
      >
        <ul className="home-highlights">
          <li className="home-highlight">
            <span className="home-highlight-icon" aria-hidden="true">
              <UsersIcon size={17} />
            </span>
            {t("perkPlayers")}
          </li>
          <li className="home-highlight">
            <span className="home-highlight-icon" aria-hidden="true">
              #
            </span>
            {t("perkCode")}
          </li>
          <li className="home-highlight">
            <span className="home-highlight-icon" aria-hidden="true">
              <CheckIcon size={17} strokeWidth={3} />
            </span>
            {t("perkFree")}
          </li>
        </ul>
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
              <span className="home-faq-mark" aria-hidden="true">
                ?
              </span>
              <h3>{item.q}</h3>
              <p>{item.a}</p>
            </article>
          ))}
        </div>
      </section>

      <Top100Content compact />

      <SiteFooter />

      {showPlayBar && (
        <div className="mobile-playbar">
          <button
            type="button"
            className="stock stock-primary"
            onClick={scrollToSetup}
          >
            <PlayIcon size={18} />
            {t("mobilePlayCta")}
          </button>
        </div>
      )}
    </div>
  );
}
