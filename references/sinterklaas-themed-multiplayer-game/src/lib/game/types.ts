export type PlayerView = {
  id: number;
  name: string;
  avatar: string;
  score: number;
  isHost: boolean;
  effects: string[];
  active: boolean;
  submitted: boolean;
  stats: { wins: number; hits: number; punished: number };
};

export type VoteOptionView = { id: string; text: string; mine: boolean; about?: string };

export type ResultOption = {
  id: string;
  text: string;
  by: number | null;
  real: boolean;
  about?: number;
  voters: number[];
};

export type ContentView = {
  kind?: "tap" | "quiz" | "bluff" | "poem";
  startsAt?: number;
  duration?: number;
  qi?: number;
  total?: number;
  qStart?: number;
  q?: string;
  options?: string[] | VoteOptionView[];
  cat?: string;
  myChoice?: number | null;
  reveal?: {
    answer: number;
    fact: string;
    picks: Record<string, { choice: number; pts: number }>;
  };
  nl?: string;
  literal?: string;
  meaning?: string;
  prompt?: string;
  targetId?: number;
};

export type ResultView = {
  deltas?: Record<string, { base: number; final: number; notes: string[] }>;
  winnerId?: number | null;
  isFinale?: boolean;
  offer?: string[];
  detail?: { tap?: Record<string, number>; options?: ResultOption[] };
  punishment?: {
    id: string;
    victimId: number;
    outcome: "applied" | "blocked" | "reflected";
    insult: { nl: string; en: string };
    dare: { nl: string; en: string };
    curse: { nl: string; en: string } | null;
  };
  zap?: {
    powerId: string;
    senderId: number;
    targetId: number | null;
    outcomes: { pid: number; kind: "applied" | "blocked" | "reflected" }[];
    flip: boolean | null;
  };
  final?: {
    ranking: number[];
    awards: { title: string; emoji: string; pid: number; note: string }[];
    spainId: number | null;
  };
};

export type LogView = { t: number; emoji: string; nl: string; en: string };

export type View = {
  serverNow: number;
  code: string;
  phase: "lobby" | "play" | "reveal" | "vote" | "result" | "power" | "zap" | "final";
  round: number;
  totalRounds: number;
  kind: "tap" | "quiz" | "bluff" | "poem" | null;
  spicy: boolean;
  endsAt: number | null;
  content: ContentView;
  result: ResultView | null;
  log: LogView[];
  me: {
    id: number;
    name: string;
    avatar: string;
    isHost: boolean;
    score: number;
    effects: string[];
    submitted: boolean;
  };
  players: PlayerView[];
};

export type ClientAction =
  | { type: "start" }
  | { type: "skip" }
  | { type: "restart" }
  | { type: "tap"; count: number }
  | { type: "answer"; choice: number }
  | { type: "write"; text: string }
  | { type: "vote"; optionId: string }
  | { type: "pick"; powerId: string; targetId?: number }
  | { type: "spicy"; value: boolean };

export const KIND_META: Record<string, { emoji: string; title: string; nl: string; blurb: string }> = {
  tap: { emoji: "🚢", title: "De Intocht", nl: "Roei, roei, roei!", blurb: "Tap like mad to steer the steamboat into the harbour. Most taps wins." },
  quiz: { emoji: "🧠", title: "Sint Quiz", nl: "Wie weet het?", blurb: "Three questions. Fast and right earns the most pepernoten." },
  bluff: { emoji: "🗣️", title: "Zeg Wat?", nl: "Wat betekent dat nou?", blurb: "Invent a fake meaning for a real Dutch phrase. Fool your friends, spot the truth." },
  poem: { emoji: "📜", title: "Het Gedicht", nl: "Rijm of ik sla je!", blurb: "Write a teasing poem about your target. The funniest poem wins." },
};

export const AVATARS = ["🚲", "🧀", "🌷", "🥔", "🐄", "🛶", "🧇", "🐟", "🦆", "🧅", "🥨", "🪁"];
