// Types + public constants shared by server and client (no secrets here!)

export type Phase = "lobby" | "intro" | "play" | "vote" | "results" | "finale";
export type RoundType = "quiz" | "tap" | "poem";
export type Boost = "none" | "double" | "half";
export type CardId =
  | "fiets"
  | "tulp"
  | "roe"
  | "kaas"
  | "gracht"
  | "schild"
  | "goud"
  | "regen";

export interface RoomMeta {
  usedQuestions: number[];
  usedTargets: string[];
  usedRhymes: number[];
  usedPunishments: number[];
}

export interface RoundResultRow {
  pid: string;
  base: number;
  delta: number;
  note: string;
}

export interface RoundResult {
  rows: RoundResultRow[];
  winnerId?: string;
  loserId?: string;
  correctText?: string;
  fact?: string;
  poems?: { text: string; authorId: string; votes: number }[];
  punishment?: string;
  rewardCard?: CardId;
  loserCard?: CardId;
}

export interface RoundData {
  type: RoundType;
  title: string;
  subtitle: string;
  blurb: string;
  stopIdx: number;
  multiplier: number;
  playSeconds: number;
  startedAt?: number;
  question?: {
    category: string;
    q: string;
    options: string[];
    answer: number;
    fact: string;
  };
  tapEmoji?: string;
  targetId?: string;
  rhyme?: { word: string; hints: string };
  poems?: { author: string; text: string }[];
  result?: RoundResult;
}

// ---------- View types sent to clients ----------
export interface PlayerView {
  id: string;
  name: string;
  avatar: string;
  score: number;
  nickname: string | null;
  nicknameEn: string | null;
  shield: boolean;
  boost: Boost;
  handCount: number;
  punishCount: number;
  stealCount: number;
  punishment: string | null;
  connected: boolean;
  isHost: boolean;
  done: boolean; // submitted / voted in current phase
}

export interface EventView {
  id: number;
  kind: string;
  text: string;
}

export interface PublicRound extends Omit<RoundData, "question" | "poems"> {
  question?: {
    category: string;
    q: string;
    options: string[];
    answer?: number;
    fact?: string;
  };
  votePoems?: { idx: number; text: string; mine: boolean }[];
}

export interface StateView {
  now: number;
  code: string;
  phase: Phase;
  roundIndex: number;
  totalRounds: number;
  spice: number;
  phaseEndsAt: number | null;
  hostId: string;
  players: PlayerView[];
  me: {
    id: string;
    hand: CardId[];
    punishment: string | null;
    submitted: boolean;
    myVote: number | null;
    isTarget: boolean;
  };
  round: PublicRound | null;
  events: EventView[];
}

// ---------- Public constants ----------
export const AVATARS = [
  "🚲",
  "🧀",
  "🌷",
  "🧇",
  "🐴",
  "🎩",
  "🍪",
  "⛵",
  "🦆",
  "🐄",
  "🥕",
  "👞",
];

export const STOPS: { nl: string; en: string; emoji: string }[] = [
  { nl: "Spanje", en: "Departing Spain, boat full of mandarins", emoji: "🇪🇸" },
  { nl: "Golf van Biskaje", en: "Bay of Biscay — hold on to your mijter!", emoji: "🌊" },
  { nl: "Het Kanaal", en: "English Channel — don't mention the weather", emoji: "🌫️" },
  { nl: "Rotterdam", en: "Europoort — cranes and kibbeling", emoji: "🏗️" },
  { nl: "Zaanse Schans", en: "Windmills wave hello", emoji: "🌬️" },
  { nl: "Het IJ", en: "The IJ — dodge the ferries", emoji: "⛴️" },
  { nl: "Amsterdam Centraal", en: "Almost there — bells are ringing", emoji: "🚉" },
  { nl: "De Dam", en: "De Dam — Pakjesavond!", emoji: "🎁" },
];

export const ROUND_META: Record<
  RoundType,
  { title: string; subtitle: string; blurb: string; emoji: string; seconds: number }
> = {
  quiz: {
    title: "De Pietenquiz",
    subtitle: "Trivia",
    blurb: "Sint, Amsterdam, famous Dutchies and the Dutch language. Fast and right wins!",
    emoji: "🧠",
    seconds: 20,
  },
  tap: {
    title: "Strooigoed Storm",
    subtitle: "Tap race",
    blurb: "Pepernoten are raining! Tap like a Piet on a rooftop. Most noten wins!",
    emoji: "🍪",
    seconds: 10,
  },
  poem: {
    title: "Het Gedichtengevecht",
    subtitle: "Roast poem battle",
    blurb: "Roast the victim in a rhyming Sinterklaasgedicht. The room votes the nastiest, funniest one.",
    emoji: "📜",
    seconds: 60,
  },
};

export interface CardDef {
  id: CardId;
  name: string;
  emoji: string;
  nl: string;
  desc: string;
  targeted: boolean;
}

export const CARDS: Record<CardId, CardDef> = {
  fiets: {
    id: "fiets",
    name: "Fiets Gejat",
    emoji: "🚲",
    nl: "Je fiets is gejat!",
    desc: "Steal 3 points from a player.",
    targeted: true,
  },
  tulp: {
    id: "tulp",
    name: "Tulpenmanie",
    emoji: "🌷",
    nl: "De markt stort in!",
    desc: "Swap scores with a player. Pure market chaos.",
    targeted: true,
  },
  roe: {
    id: "roe",
    name: "Sint's Roe",
    emoji: "🌿",
    nl: "Wie zoet is krijgt lekkers...",
    desc: "Hand a player a punishment and −2 points.",
    targeted: true,
  },
  kaas: {
    id: "kaas",
    name: "Kaaskop",
    emoji: "🧀",
    nl: "Jij kaaskop!",
    desc: "Brand a player with a Dutch insult-nickname for the rest of the game.",
    targeted: true,
  },
  gracht: {
    id: "gracht",
    name: "Gracht Plons",
    emoji: "💦",
    nl: "Plons! In de gracht!",
    desc: "A player's next round points are halved.",
    targeted: true,
  },
  schild: {
    id: "schild",
    name: "Stroopwafel Schild",
    emoji: "🧇",
    nl: "Lekker plakkerig!",
    desc: "Block the next attack against you.",
    targeted: false,
  },
  goud: {
    id: "goud",
    name: "Gouden Eeuw",
    emoji: "👑",
    nl: "Rijk als de VOC!",
    desc: "Your next round points are doubled.",
    targeted: false,
  },
  regen: {
    id: "regen",
    name: "Pepernotenregen",
    emoji: "🌧️",
    nl: "Gratis strooigoed!",
    desc: "Instantly gain 4 points.",
    targeted: false,
  },
};

export const SINT_LINES = {
  lobby: [
    "Hohoho! Gather round, you little pepernoten!",
    "Mijn paard Amerigo is al ongeduldig...",
    "Wie zoet is krijgt lekkers, wie stout is de roe!",
  ],
  quiz: [
    "Piet has drawn up a list. Let's see who paid attention in school!",
    "Think fast — the boat does not wait for slowpokes!",
  ],
  tap: [
    "Piet, throw the strooigoed! Everyone tap, tap, TAP!",
    "Kruidnoten everywhere! Don't let the seagulls get them!",
  ],
  poem: [
    "Time to be mean — in rhyme! That's the tradition, mijn kinderen.",
    "Pen out! A good poem hurts a little. Gezellig!",
  ],
  results: [
    "Hmm, hmm... my big book never lies.",
    "Ach, ach, ach. What do we have here?",
    "Piet is taking notes. Piet is always taking notes.",
  ],
};

export const PHRASES: { nl: string; en: string; note: string }[] = [
  { nl: "Gezellig!", en: "Cozy / good vibes", note: "Untranslatable. You'll feel it." },
  { nl: "Doe maar gewoon, dan doe je al gek genoeg", en: "Just act normal, that's crazy enough", note: "The Dutch national motto." },
  { nl: "Het regent pijpenstelen", en: "It's raining pipe stems", note: "Pouring rain." },
  { nl: "Appeltje eitje", en: "Little apple, little egg", note: "Piece of cake." },
  { nl: "Een gegeven paard niet in de bek kijken", en: "Don't look a gift horse in the mouth", note: "Perfect for pakjesavond." },
  { nl: "Dat is andere koek", en: "That's a different cake", note: "That's another story." },
  { nl: "Nou nou nou...", en: "Well well well...", note: "Maximum disapproval." },
  { nl: "Sjonge jonge!", en: "Wow wow!", note: "Mild amazement." },
  { nl: "Jeetje mina!", en: "Gosh!", note: "Grandma's favourite." },
  { nl: "Mafkees!", en: "Dork!", note: "Affectionate, mostly." },
  { nl: "Lekker bezig!", en: "Busy doing great (sarcastic)", note: "Say it while someone drops something." },
  { nl: "Dat is geen gezicht", en: "That's not a face", note: "Said about bad behaviour or a sulky look." },
  { nl: "Zeg maar niks", en: "Just say nothing", note: "Dutch directness at work." },
  { nl: "Ik zie de bui al hangen", en: "I can see the storm cloud hanging", note: "I see trouble coming." },
  { nl: "Het zal wel", en: "Sure it will", note: "Dutch for 'whatever'." },
  { nl: "Zoals het klokje thuis tikt, tikt het nergens", en: "Nowhere ticks like the clock at home", note: "Home sweet home." },
];

export const SPICY_PHRASES: { nl: string; en: string; note: string }[] = [
  { nl: "Verdomme!", en: "Damn it!", note: "The classic." },
  { nl: "Lul niet!", en: "Don't talk crap!", note: "Direct. Very Dutch." },
  { nl: "Flikker op!", en: "Get lost!", note: "Rude, but cosy rude." },
  { nl: "Kutfiets!", en: "Crappy bike!", note: "Shouted at a chain that just fell off." },
  { nl: "Hou je kop!", en: "Shut your trap!", note: "Use with a smile." },
  { nl: "Wat een sukkel!", en: "What a numpty!", note: "Fits every game night." },
];
