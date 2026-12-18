// Flavor text: nickname generator, waiting-room quips, all-wrong quips, and
// end-of-game titles. Everything is computed client-side from data already in
// GameState — no extra backend calls needed — and is available in both
// Turkish and English so the English UI reads like a first-class citizen.

import type { Locale } from "./i18n";

type Bilingual = { tr: string; en: string };

function randomFrom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

const NICKNAME_PARTS: Record<
  Locale,
  { adjectives: readonly string[]; nouns: readonly string[] }
> = {
  tr: {
    adjectives: [
      "Öfkeli",
      "Gizemli",
      "Uykulu",
      "Efsanevi",
      "Sinsi",
      "Coşkulu",
      "Tembel",
      "Vahşi",
      "Kararsız",
      "Bilge",
    ],
    nouns: [
      "Simit",
      "Patates",
      "Ahtapot",
      "Baykuş",
      "Zürafa",
      "Semaver",
      "Kirpi",
      "Papağan",
      "Sincap",
      "Vatoz",
    ],
  },
  en: {
    adjectives: [
      "Grumpy",
      "Mysterious",
      "Sleepy",
      "Legendary",
      "Sneaky",
      "Cheerful",
      "Lazy",
      "Wild",
      "Indecisive",
      "Wise",
    ],
    nouns: [
      "Bagel",
      "Potato",
      "Octopus",
      "Owl",
      "Giraffe",
      "Kettle",
      "Hedgehog",
      "Parrot",
      "Squirrel",
      "Stingray",
    ],
  },
};

export function randomNickname(locale: Locale = "tr"): string {
  const { adjectives, nouns } = NICKNAME_PARTS[locale];
  return `${randomFrom(adjectives)} ${randomFrom(nouns)}`;
}

export const EMOJI_CHOICES = [
  "🦊", "🐙", "🦄", "🐸", "🦉", "🐢", "🐼", "🦁", "🐧", "🦖",
  "👻", "🤖", "🎃", "🍕", "⚡", "🔥",
];

// Warm, slightly muted tones so avatars sit comfortably on the paper palette.
export const COLOR_CHOICES = [
  "#E0715A", "#E39A3B", "#D6B23F", "#5FA777",
  "#3F9C99", "#4D86C4", "#8C72BF", "#C56C90",
];

export function randomAvatar(): string {
  const emoji = randomFrom(EMOJI_CHOICES);
  const color = randomFrom(COLOR_CHOICES);
  return `${emoji}|${color}`;
}

export function parseAvatar(avatar: string | undefined): { emoji: string; color: string } {
  if (!avatar || !avatar.includes("|")) {
    return { emoji: "🙂", color: "#B08A5E" };
  }
  const [emoji, color] = avatar.split("|");
  return { emoji, color };
}

const LOBBY_WAITING_QUIPS: Record<Locale, readonly string[]> = {
  tr: [
    "Herkes hazır olana kadar biraz gerinin.",
    "Şampiyonluk burada başlıyor (ya da rezillik, göreceğiz).",
    "Telefonunu değil, sorulara odaklan.",
    "Rakiplerini gözünle süz, korkut biraz.",
    "Fincanlar dolsun, beyinler ısınsın.",
  ],
  en: [
    "Stretch your brain while everyone gets ready.",
    "A champion is crowned at this table — or a glorious disaster. We'll see.",
    "Eyes on the questions, not on your phone.",
    "Size up your rivals. A little friendly intimidation is allowed.",
    "Cups full, brains warm. Let's go.",
  ],
};

export function randomLobbyQuip(locale: Locale = "tr"): string {
  return randomFrom(LOBBY_WAITING_QUIPS[locale]);
}

const EVERYONE_WRONG_QUIPS: Record<Locale, readonly string[]> = {
  tr: [
    "Kimse bilemedi! Bu soruyu kim yazdı ki?",
    "Hepiniz aynı anda yanlış bildiniz, tebrikler sayılır mı bilmiyorum.",
    "Google açık olsaydı hepiniz kazanırdınız muhtemelen.",
    "Bu soru hepinizin ortak zaafıymış.",
  ],
  en: [
    "Nobody got it! Who wrote this question?",
    "You all got it wrong at the same time — does that count as teamwork?",
    "With Google open, you'd all be champions right about now.",
    "Looks like this one was everyone's weak spot.",
  ],
};

export function randomEveryoneWrongQuip(locale: Locale = "tr"): string {
  return randomFrom(EVERYONE_WRONG_QUIPS[locale]);
}

export type TitleTone = "gold" | "silver" | "bronze" | "fast" | "zero" | "last" | "plain";

export interface FinalTitle {
  title: string;
  tone: TitleTone;
}

const TITLES: Record<TitleTone, Bilingual> = {
  gold: { tr: "Altın Fincan", en: "Golden Cup" },
  silver: { tr: "Gümüş Fincan", en: "Silver Cup" },
  bronze: { tr: "Bronz Fincan", en: "Bronze Cup" },
  fast: { tr: "Yıldırım Refleks", en: "Lightning Reflex" },
  zero: { tr: "Seyirci Modu", en: "Spectator Mode" },
  last: { tr: "Son Ama Onurlu", en: "Last but Honorable" },
  plain: { tr: "Fena Değil", en: "Not Bad at All" },
};

function title(tone: TitleTone, locale: Locale): FinalTitle {
  return { title: TITLES[tone][locale], tone };
}

/**
 * Assigns each player a lighthearted title from what the final screen already
 * knows: rank by score, whether they won the fastest-answer award, and
 * whether they scored at all. The winner lifts the Golden Cup, the podium
 * takes silver and bronze, the quickest thumb earns a lightning badge, and
 * everyone else gets a kinder consolation line.
 */
export function finalTitleFor(
  rank: number,
  totalPlayers: number,
  score: number,
  isFastestPlayer: boolean,
  locale: Locale = "tr"
): FinalTitle {
  if (rank === 1) return title("gold", locale);
  if (isFastestPlayer) return title("fast", locale);
  if (score === 0) return title("zero", locale);
  if (rank === 2) return title("silver", locale);
  if (rank === 3) return title("bronze", locale);
  if (rank === totalPlayers) return title("last", locale);
  return title("plain", locale);
}
