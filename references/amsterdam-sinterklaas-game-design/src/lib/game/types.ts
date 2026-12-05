export type Spice = 0 | 1 | 2; // 0 gezellig (clean) · 1 pittig (mild Dutch swears) · 2 smerig (full Dutch)
export type Kind = "poem" | "tap" | "stop" | "quiz" | "likely";
export type Phase = "lobby" | "intro" | "play" | "reveal" | "powers" | "final";
export type PowerId = "steal" | "shield" | "double" | "curse" | "swap" | "pass" | "zap";

export interface Quip {
  nl: string;
  en: string;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  score: number;
  powers: PowerId[];
  shield: boolean;
  double: boolean;
  curse: boolean;
  title: string | null;
  lastSeen: number;
}

export interface Dare {
  id: string;
  to: string;
  text: string;
  nl: string;
  pen: number;
  title: string | null;
  blocked: boolean;
  source: string;
}

export interface FeedItem {
  id: string;
  t: number;
  emoji: string;
  nl: string;
  en: string;
}

export interface RoundData {
  // poem
  assignments?: Record<string, { target: string; prompt: string }>;
  entries?: Record<string, string>;
  order?: string[];
  votes?: Record<string, number>;
  // tap
  taps?: Record<string, number>;
  // stop
  stops?: Record<string, number>;
  targetMs?: number;
  visibleMs?: number;
  // quiz
  questions?: number[];
  qIndex?: number;
  answers?: Record<string, { choice: number; ms: number }>;
  quizPoints?: Record<string, number>;
  quizCorrect?: Record<string, number>;
  // likely
  prompt?: string;
  picks?: Record<string, string>;
}

export interface Round {
  kind: Kind;
  stage: string;
  startedAt: number;
  endsAt: number;
  participants: string[];
  data: RoundData;
}

export interface RevealRow {
  id: string;
  pts: number;
  note: string;
}

export interface Reveal {
  kind: Kind;
  rows: RevealRow[];
  winnerId: string | null;
  loserId: string | null;
  headline: Quip;
  loserQuip: Quip;
  detail: string[];
  wonPower: PowerId | null;
}

export interface Room {
  code: string;
  hostId: string;
  phase: Phase;
  spice: Spice;
  totalRounds: number;
  roundNo: number;
  players: Player[];
  round: Round | null;
  usedKinds: Kind[];
  phaseEndsAt: number | null;
  reveal: Reveal | null;
  dares: Dare[];
  feed: FeedItem[];
  powersReady: string[];
  recorded: boolean;
}

// ---------- what clients receive ----------
export interface PublicPlayer extends Player {
  away: boolean;
}

export interface PublicRound {
  kind: Kind;
  stage: string;
  startedAt: number;
  endsAt: number;
  participants: string[];
  submitted: string[];
  // poem
  myAssignment?: { target: string; prompt: string };
  myEntry?: string;
  entries?: { text: string; prompt: string; mine: boolean; author?: string }[];
  myVote?: number;
  // tap / stop
  targetMs?: number;
  visibleMs?: number;
  // quiz
  qIndex?: number;
  qTotal?: number;
  question?: { q: string; options: string[]; hint: string };
  correct?: number;
  choices?: Record<string, number>;
  myAnswer?: number;
  // likely
  prompt?: string;
  myPick?: string;
}

export interface PublicRoom {
  code: string;
  serverNow: number;
  hostId: string;
  phase: Phase;
  spice: Spice;
  totalRounds: number;
  roundNo: number;
  players: PublicPlayer[];
  round: PublicRound | null;
  phaseEndsAt: number | null;
  reveal: Reveal | null;
  dares: Dare[];
  feed: FeedItem[];
  powersReady: string[];
  me: string | null;
}
