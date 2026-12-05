export type MiniGame = "quiz" | "fakereal" | "likely" | "poem" | "bike";
export type PowerId =
  | "shield"
  | "steal"
  | "bomb"
  | "double"
  | "swap"
  | "pass"
  | "tulip"
  | "roe";
export type Phase = "lobby" | "intro" | "play" | "vote" | "reveal" | "final";

/** Dutch + English pair, because half the fun is the translation. */
export interface Bi {
  nl: string;
  en: string;
}

export interface Player {
  id: string;
  token: string;
  name: string;
  avatar: string;
  score: number;
  titles: Bi[];
  hand: PowerId[];
  shield: boolean;
  double: boolean;
  lastSeen: number;
  punished: number;
  pranks: number;
}

export interface Round {
  kind: MiniGame;
  startedAt: number;
  // quiz + fakereal
  q?: string;
  options?: string[];
  answer?: number;
  fact?: string;
  // likely
  text?: string;
  // poem
  start?: string;
  hint?: string;
  targetId?: string;
  lines: { pid: string; text: string }[];
  // shared
  answers: Record<string, number | string>;
  answeredAt: Record<string, number>;
  votes: Record<string, number>;
  progress: Record<string, number>;
}

export interface Punishment {
  id: string;
  pid: string;
  text: Bi;
  from?: string;
}

export interface GameEvent {
  id: string;
  emoji: string;
  text: string;
  sub?: string;
}

export interface RevealDetail {
  correct?: string;
  fact?: string;
  picks?: Record<string, string>;
  counts?: Record<string, number>;
  poem?: {
    targetId: string;
    start: string;
    lines: { pid: string; text: string; votes: number }[];
    winnerIdx: number;
  };
  ranking?: { pid: string; taps: number }[];
}

export interface Reveal {
  kind: MiniGame;
  deltas: Record<string, number>;
  headline: Bi | null;
  loserId: string | null;
  punishments: Punishment[];
  events: GameEvent[];
  usedPowers: Record<string, number>;
  detail: RevealDetail;
}

export interface FinalState {
  loserId: string;
  punishment: Bi;
}

export interface RoomState {
  code: string;
  phase: Phase;
  phaseStartedAt: number;
  phaseEndsAt: number;
  hostId: string;
  players: Player[];
  totalRounds: number;
  round: number;
  queue: MiniGame[];
  current: Round | null;
  reveal: Reveal | null;
  final: FinalState | null;
  used: Record<string, number[]>;
  targeted: string[];
  createdAt: number;
}

export type Action =
  | { type: "start" }
  | { type: "rounds"; value: number }
  | { type: "answer"; value: number | string }
  | { type: "line"; text: string }
  | { type: "vote"; index: number }
  | { type: "tap"; count: number }
  | { type: "power"; power: PowerId; target?: string }
  | { type: "skip" }
  | { type: "again" };

/* ------------------------------ views ------------------------------ */

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string;
  score: number;
  titles: Bi[];
  handCount: number;
  shield: boolean;
  double: boolean;
  connected: boolean;
  punished: number;
  pranks: number;
  answered: boolean;
}

export interface GameView {
  kind: MiniGame;
  startedAt: number;
  q?: string;
  options?: string[];
  text?: string;
  start?: string;
  hint?: string;
  targetId?: string;
  lines?: { text: string; mine: boolean }[];
  progress?: Record<string, number>;
  myAnswer: number | string | null;
  myVote: number | null;
}

export interface Award {
  emoji: string;
  title: Bi;
  pid: string;
  note: string;
}

export interface FinalView {
  loserId: string;
  punishment: Bi;
  awards: Award[];
  wisdom: Bi;
}

export interface RoomView {
  now: number;
  code: string;
  phase: Phase;
  phaseStartedAt: number;
  phaseEndsAt: number;
  round: number;
  totalRounds: number;
  hostId: string;
  me: string | null;
  players: PublicPlayer[];
  hand: PowerId[];
  game: GameView | null;
  reveal: Reveal | null;
  final: FinalView | null;
}
