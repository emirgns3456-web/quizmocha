"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AvatarPicker } from "@/components/AvatarPicker";
import { ArrowRightIcon, DiceIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth/AuthProvider";
import { config } from "@/lib/config";
import { MIXED, categoryEmoji, categoryLabel } from "@/lib/categories";
import { storeHostToken } from "@/lib/host";
import { useLocale } from "@/lib/i18n";
import { randomAvatar, randomNickname } from "@/lib/quips";
import { phase1Copy } from "@/lib/phase1Copy";

type SetupTab = "create" | "join" | "solo";
type CategoryStatus = "loading" | "ready" | "failed";
type ApiCategory = { slug: string; count: number };

const NAME_KEY = "quizmocha:profile:name";
const AVATAR_KEY = "quizmocha:profile:avatar";
const TOP_CATEGORIES = [MIXED, "general", "movies", "geography", "history"];
const CATEGORY_ORDER = [
  ...TOP_CATEGORIES,
  "capitals",
  "flags",
  "celebrities",
  "music",
  "tv",
  "videogames",
  "science",
  "arts",
  "sports",
  "animals",
];

export function RoomSetupCard() {
  const router = useRouter();
  const { locale } = useLocale();
  const { profile } = useAuth();
  const copy = phase1Copy[locale];
  const [tab, setTab] = useState<SetupTab>("create");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [category, setCategory] = useState(MIXED);
  const [categoryResult, setCategoryResult] = useState<{
    locale: string;
    status: CategoryStatus;
    slugs: string[];
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    // localStorage is only available after the client mounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(localStorage.getItem(NAME_KEY) ?? randomNickname(locale));
    setAvatar(localStorage.getItem(AVATAR_KEY) ?? randomAvatar());
    const requested = new URLSearchParams(window.location.search).get("category");
    if (requested && /^[a-z0-9-]{2,32}$/.test(requested)) setCategory(requested);
  }, [locale]);

  useEffect(() => {
    if (!profile) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(profile.username);
    setAvatar(profile.avatar || randomAvatar());
    try {
      localStorage.setItem(NAME_KEY, profile.username);
      localStorage.setItem(AVATAR_KEY, profile.avatar);
    } catch {
      // The current session can still play when browser storage is blocked.
    }
  }, [profile]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${config.apiBase}/categories?lang=${locale}`)
      .then((response) => {
        if (!response.ok) throw new Error("category request failed");
        return response.json() as Promise<{ categories: ApiCategory[] }>;
      })
      .then((data) => {
        if (cancelled) return;
        const slugs = data.categories
          .map((item) => item.slug)
          .filter((slug) => CATEGORY_ORDER.includes(slug));
        const next = [MIXED, ...CATEGORY_ORDER.filter((slug) => slug !== MIXED && slugs.includes(slug))];
        setCategoryResult({ locale, status: "ready", slugs: next });
        setCategory((current) => (next.includes(current) ? current : MIXED));
      })
      .catch(() => {
        if (!cancelled) {
          setCategoryResult({ locale, status: "failed", slugs: [MIXED] });
          setCategory(MIXED);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const categoryStatus = categoryResult?.locale === locale ? categoryResult.status : "loading";
  const availableCategories = categoryResult?.locale === locale ? categoryResult.slugs : [MIXED];
  const topCategories = TOP_CATEGORIES.filter((slug) => availableCategories.includes(slug));
  const otherCategories = CATEGORY_ORDER.filter(
    (slug) => !TOP_CATEGORIES.includes(slug) && availableCategories.includes(slug)
  );

  function saveName(value: string) {
    setName(value);
    setError(null);
    try {
      localStorage.setItem(NAME_KEY, value);
    } catch {
      // The name remains available in component state for this visit.
    }
  }

  function saveAvatar(value: string) {
    setAvatar(value);
    try {
      localStorage.setItem(AVATAR_KEY, value);
    } catch {
      // The avatar remains available in component state for this visit.
    }
  }

  function profileQuery() {
    const params = new URLSearchParams({ name: name.trim(), avatar });
    return params.toString();
  }

  async function createRoom() {
    if (busyRef.current) return;
    if (!name.trim()) {
      setError(copy.needName);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const params = new URLSearchParams({ lang: locale });
      if (category !== MIXED) params.set("category", category);
      const response = await fetch(`${config.apiBase}/rooms?${params.toString()}`, { method: "POST" });
      if (!response.ok) throw new Error("create failed");
      const data = (await response.json()) as { code: string; host_token?: string };
      if (data.host_token) storeHostToken(data.code, data.host_token);
      router.push(`/room/${data.code}?${profileQuery()}`);
    } catch {
      setError(copy.createFailed);
      busyRef.current = false;
      setBusy(false);
    }
  }

  function joinRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError(copy.needName);
      return;
    }
    const code = joinCode.trim().toUpperCase();
    if (!code) {
      setError(copy.needCode);
      return;
    }
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setError(copy.invalidRoomCode);
      return;
    }
    setError(null);
    router.push(`/room/${code}?${profileQuery()}`);
  }

  function startSolo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!availableCategories.includes(category)) {
      setError(copy.chooseCategory);
      return;
    }
    setError(null);
    router.push(`/play/${encodeURIComponent(category)}?mode=standard`);
  }

  function selectCategory(slug: string) {
    setCategory(slug);
    setError(null);
  }

  function renderCategories() {
    return (
      <div className="phase1-category-picker" aria-busy={categoryStatus === "loading"}>
        <div className="phase1-category-label-row">
          <span className="phase1-field-label">{copy.popularCategories}</span>
          {categoryStatus === "loading" && <span role="status">{copy.loadingCategories}</span>}
        </div>
        <div className="phase1-category-chips" role="group" aria-label={copy.popularCategories}>
          {topCategories.map((slug) => (
            <button
              type="button"
              key={slug}
              className={`phase1-category-chip${category === slug ? " is-selected" : ""}`}
              aria-pressed={category === slug}
              onClick={() => selectCategory(slug)}
            >
              <span aria-hidden="true">{categoryEmoji(slug)}</span>
              {categoryLabel(slug, locale)}
            </button>
          ))}
        </div>
        {otherCategories.length > 0 && (
          <label className="phase1-more-category">
            <span className="phase1-field-label">{copy.otherCategories}</span>
            <select
              className="phase1-select"
              value={otherCategories.includes(category) ? category : ""}
              onChange={(event) => event.target.value && selectCategory(event.target.value)}
            >
              <option value="">{copy.selectCategory}</option>
              {otherCategories.map((slug) => (
                <option key={slug} value={slug}>
                  {categoryEmoji(slug)} {categoryLabel(slug, locale)}
                </option>
              ))}
            </select>
          </label>
        )}
        {categoryStatus === "failed" && <p className="phase1-category-note">{copy.categoryLoadFailed}</p>}
      </div>
    );
  }

  function renderPlayerFields() {
    return (
      <div className="phase1-player-fields">
        <div className="phase1-player-avatar">
          <AvatarPicker value={avatar} onChange={saveAvatar} />
        </div>
        <label className="phase1-input-wrap">
          <span className="phase1-field-label">{copy.playerName}</span>
          <span className="phase1-input-with-action">
            <input
              className="phase1-input"
              value={name}
              onChange={(event) => saveName(event.target.value)}
              maxLength={20}
              autoComplete="nickname"
              aria-label={copy.namePlaceholder}
            />
            <button
              type="button"
              className="phase1-input-action"
              aria-label={copy.randomName}
              title={copy.randomName}
              onClick={() => saveName(randomNickname(locale))}
            >
              <DiceIcon size={18} />
            </button>
          </span>
        </label>
      </div>
    );
  }

  const tabs: { id: SetupTab; label: string }[] = [
    { id: "create", label: copy.newRoom },
    { id: "join", label: copy.joinByCode },
    { id: "solo", label: copy.soloPlay },
  ];

  return (
    <section id="masa-kur" className="phase1-setup-card" aria-labelledby="phase1-setup-title">
      <div className="phase1-setup-heading">
        <div>
          <h2 id="phase1-setup-title">{copy.setupTitle}</h2>
        </div>
        <span className="phase1-guest-note">{copy.guestNote}</span>
      </div>

      <div className="phase1-tabs" role="tablist" aria-label={copy.setupTitle}>
        {tabs.map((item) => (
          <button
            type="button"
            key={item.id}
            role="tab"
            id={`phase1-tab-${item.id}`}
            aria-controls={`phase1-panel-${item.id}`}
            aria-selected={tab === item.id}
            tabIndex={tab === item.id ? 0 : -1}
            className={`phase1-tab${tab === item.id ? " is-active" : ""}`}
            onClick={() => {
              setTab(item.id);
              setError(null);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        id={`phase1-panel-${tab}`}
        className="phase1-panel"
        role="tabpanel"
        aria-labelledby={`phase1-tab-${tab}`}
        tabIndex={0}
      >
        {tab === "create" && (
          <form className="phase1-form" onSubmit={(event) => { event.preventDefault(); void createRoom(); }}>
            {renderPlayerFields()}
            {renderCategories()}
            <button type="submit" className="phase1-primary-button" disabled={busy}>
              {busy ? copy.creatingRoom : copy.createRoom}
              {!busy && <ArrowRightIcon size={19} />}
            </button>
          </form>
        )}

        {tab === "join" && (
          <form className="phase1-form phase1-join-form" onSubmit={joinRoom}>
            {renderPlayerFields()}
            <label className="phase1-input-wrap">
              <span className="phase1-field-label">{copy.roomCode}</span>
              <input
                className="phase1-input phase1-code-input"
                value={joinCode}
                onChange={(event) => {
                  setJoinCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6));
                  setError(null);
                }}
                maxLength={6}
                placeholder={copy.roomCodePlaceholder}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-label={copy.roomCodePlaceholder}
              />
            </label>
            <button type="submit" className="phase1-primary-button">
              {copy.joinRoom} <ArrowRightIcon size={19} />
            </button>
          </form>
        )}

        {tab === "solo" && (
          <form className="phase1-form phase1-solo-form" onSubmit={startSolo}>
            {renderCategories()}
            <button type="submit" className="phase1-primary-button" disabled={!availableCategories.includes(category)}>
              {copy.startNow} <ArrowRightIcon size={19} />
            </button>
          </form>
        )}

        {error && <p className="phase1-error" role="alert">{error}</p>}
      </div>
    </section>
  );
}
