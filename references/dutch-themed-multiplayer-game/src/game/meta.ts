import type { MiniGame, PowerId } from "./types";

// Client-safe static metadata (no answers in here!).

export const MAX_PLAYERS = 10;
export const MIN_PLAYERS = 2;
export const BIKE_TAP_MS = 10000;

export const AVATARS: { id: string; emoji: string; name: string; en: string }[] = [
  { id: "fietser", emoji: "🚲", name: "De Fietser", en: "The Cyclist" },
  { id: "kaaskop", emoji: "🧀", name: "De Kaaskop", en: "The Cheesehead" },
  { id: "klomp", emoji: "🥿", name: "De Klompenman", en: "The Clog Wearer" },
  { id: "tulp", emoji: "🌷", name: "De Tulpenboer", en: "The Tulip Farmer" },
  { id: "haring", emoji: "🐟", name: "De Haringhapper", en: "The Herring Gulper" },
  { id: "schipper", emoji: "⛵", name: "De Grachtenschipper", en: "The Canal Skipper" },
  { id: "wafel", emoji: "🧇", name: "De Stroopwafel", en: "The Stroopwafel" },
  { id: "leeuw", emoji: "🦁", name: "De Oranjeleeuw", en: "The Orange Lion" },
  { id: "schaats", emoji: "⛸️", name: "De Elfstedenrijder", en: "The Ice Skater" },
  { id: "pakje", emoji: "🎁", name: "De Pakjesbezorger", en: "The Gift Courier" },
  { id: "sint", emoji: "🎅", name: "De Sint-Imitator", en: "The Sint Impersonator" },
  { id: "paard", emoji: "🐴", name: "Amerigo", en: "The Sint's Horse" },
];

export const avatarEmoji = (id: string) =>
  AVATARS.find((a) => a.id === id)?.emoji ?? "🙂";

export interface PowerDef {
  id: PowerId;
  emoji: string;
  name: string;
  en: string;
  desc: string;
  target: boolean;
  hostile: boolean;
  weight: number;
}

export const POWERS: Record<PowerId, PowerDef> = {
  shield: {
    id: "shield",
    emoji: "🧇",
    name: "Stroopwafel-Schild",
    en: "Stroopwafel Shield",
    desc: "Blocks the next punishment or hostile power aimed at you.",
    target: false,
    hostile: false,
    weight: 18,
  },
  steal: {
    id: "steal",
    emoji: "🚲",
    name: "Fietsendief",
    en: "Bike Thief",
    desc: "Nick up to 150 points from someone. 'Mijn fiets is weg!'",
    target: true,
    hostile: true,
    weight: 16,
  },
  bomb: {
    id: "bomb",
    emoji: "💥",
    name: "Pepernoot-Bom",
    en: "Pepernoot Bomb",
    desc: "Your target gets a fresh punishment. Right now.",
    target: true,
    hostile: true,
    weight: 16,
  },
  double: {
    id: "double",
    emoji: "🍫",
    name: "Hagelslag-Jackpot",
    en: "Sprinkle Jackpot",
    desc: "Your points next round are doubled.",
    target: false,
    hostile: false,
    weight: 12,
  },
  swap: {
    id: "swap",
    emoji: "🥿",
    name: "Klompenwissel",
    en: "Clog Swap",
    desc: "Swap total scores with someone. Pick the leader. Be evil.",
    target: true,
    hostile: true,
    weight: 6,
  },
  pass: {
    id: "pass",
    emoji: "🎁",
    name: "Pakjesruil",
    en: "Parcel Pass",
    desc: "Pass YOUR punishment from this round on to someone else.",
    target: true,
    hostile: true,
    weight: 12,
  },
  tulip: {
    id: "tulip",
    emoji: "🌷",
    name: "Gouden Tulp",
    en: "Golden Tulip",
    desc: "Tulip mania! +200 points straight into your pocket.",
    target: false,
    hostile: false,
    weight: 6,
  },
  roe: {
    id: "roe",
    emoji: "🪄",
    name: "De Roe van Sint",
    en: "Sint's Birch Rod",
    desc: "Target loses 100 points and earns a new Dutch insult as a title.",
    target: true,
    hostile: true,
    weight: 14,
  },
};

export interface GameInfo {
  kind: MiniGame;
  emoji: string;
  nl: string;
  en: string;
  rules: string;
  seconds: number;
}

export const GAMES: Record<MiniGame, GameInfo> = {
  quiz: {
    kind: "quiz",
    emoji: "🧠",
    nl: "Wie Weet Het?",
    en: "Who Knows?",
    rules:
      "Dutch trivia: people, Amsterdam, Sinterklaas, swear words. Fast and right wins. Slowest or wrongest gets roasted.",
    seconds: 15,
  },
  fakereal: {
    kind: "fakereal",
    emoji: "🕵️",
    nl: "Echt of Nep?",
    en: "Real or Fake?",
    rules:
      "Is this a real Dutch saying, or did the Pieten just make it up? Trust your inner Hollander.",
    seconds: 12,
  },
  likely: {
    kind: "likely",
    emoji: "👀",
    nl: "Wie Is Het Meest...?",
    en: "Most Likely To...",
    rules:
      "Vote for a friend. Most votes = Sint's Victim (and gets punished). Vote with the majority to score.",
    seconds: 20,
  },
  poem: {
    kind: "poem",
    emoji: "📜",
    nl: "Het Surprise-Gedicht",
    en: "The Roast Poem",
    rules:
      "A Sinterklaas tradition: tease your friend in rhyme. Finish the line, then vote for the funniest. No mercy, only rhyme.",
    seconds: 50,
  },
  bike: {
    kind: "bike",
    emoji: "🚲",
    nl: "Fiets Frenzy",
    en: "Bike Frenzy",
    rules:
      "Pedal LEFT, RIGHT, LEFT, RIGHT as fast as you can. Dodge the tourists. Last place gets punished.",
    seconds: 10,
  },
};
