/**
 * Pakjesrace rules and tuning. Everything the server enforces lives here so it can be
 * read, tested and tweaked in one place. The lane engine in public/game/js/racemap.js must
 * agree with LEVEL (checked by tests/level-consistency.test.ts).
 */

export type Language = "family" | "spicy";
export type PrankLevel = "off" | "mild" | "full";
export type ClassId = "fietsenmaker" | "tovenaar" | "haring";
export const CLASS_IDS: ClassId[] = ["fietsenmaker", "tovenaar", "haring"];

export type SabotageKind = "gull" | "slip" | "bomb" | "roast" | "slow";
export type DefenceKind = "shield" | "bell";
export type PowerKind = SabotageKind | DefenceKind;

export interface PowerDef {
  kind: PowerKind;
  type: "sabotage" | "defence";
  /** Pepernoten deducted from the buyer's balance (and so from their final score). */
  cost: number;
  /** Per-kind cooldown for the buyer. */
  cooldownMs: number;
  /** Warning shown to the victim before anything bites. */
  telegraphMs: number;
  /** How long the effect lasts (play time). */
  durationMs: number;
  nl: string;
  en: string;
  icon: string;
  blurb: string;
  counter: string;
}

export const POWERS: Record<PowerKind, PowerDef> = {
  gull: {
    kind: "gull", type: "sabotage", cost: 14, cooldownMs: 22_000, telegraphMs: 2000, durationMs: 8000,
    nl: "Meeuwenaanval", en: "Gull attack", icon: "🐦",
    blurb: "Two gulls swoop at your rival after a 2 s warning.", counter: "Smack the gulls, or use Klompschild.",
  },
  slip: {
    kind: "slip", type: "sabotage", cost: 8, cooldownMs: 12_000, telegraphMs: 1500, durationMs: 9000,
    nl: "Gladde Gracht-plas", en: "Slippery patch", icon: "🧊",
    blurb: "A slippery puddle appears ahead of your rival.", counter: "Jump over it (airborne = no slip) or use Fietsbel-alarm.",
  },
  bomb: {
    kind: "bomb", type: "sabotage", cost: 16, cooldownMs: 18_000, telegraphMs: 800, durationMs: 3200,
    nl: "Pakketbom", en: "Parcel bomb", icon: "📦",
    blurb: "A ticking parcel lands ahead of your rival (3 s fuse).", counter: "Run away, or smack it to defuse it safely (+3 for them).",
  },
  roast: {
    kind: "roast", type: "sabotage", cost: 6, cooldownMs: 10_000, telegraphMs: 800, durationMs: 3500,
    nl: "De Grote Roast", en: "The Big Roast", icon: "🗣️",
    blurb: "Sinterklaas roasts your rival out loud and drains 30 mana.", counter: "Klompschild blocks it. Or laugh. It is just words.",
  },
  slow: {
    kind: "slow", type: "sabotage", cost: 12, cooldownMs: 18_000, telegraphMs: 1000, durationMs: 5000,
    nl: "Slakkenvloek", en: "Snail curse", icon: "🐌",
    blurb: "Slow a rival to half speed for 5 seconds.", counter: "Block with Klompschild or clear with Fietsbel-alarm.",
  },
  shield: {
    kind: "shield", type: "defence", cost: 10, cooldownMs: 20_000, telegraphMs: 0, durationMs: 15_000,
    nl: "Klompschild", en: "Clog shield", icon: "🛡️",
    blurb: "Blocks the next prank aimed at you (15 s). Also absorbs enemy hits.", counter: "",
  },
  bell: {
    kind: "bell", type: "defence", cost: 7, cooldownMs: 20_000, telegraphMs: 0, durationMs: 5000,
    nl: "Fietsbel-alarm", en: "Bike-bell alarm", icon: "🔔",
    blurb: "Clears every active prank and blocks new ones for 5 s.", counter: "",
  },
};
export const POWER_KINDS = Object.keys(POWERS) as PowerKind[];
export const SABOTAGE_KINDS = POWER_KINDS.filter((k) => POWERS[k].type === "sabotage") as SabotageKind[];

export const RACE = {
  MAX_PLAYERS: 4,
  AUTO_START_MS: 3000,
  COUNTDOWN_MS: 4000,
  PRACTICE_MS: 35_000,
  ENCOURAGEMENT_MS: 30_000,
  /** Hard cap on play time so a match can never run forever. */
  MATCH_CAP_MS: 7 * 60_000,
  /** After the first finisher crosses the line, the other player has this long to finish. */
  FINISH_GRACE_MS: 60_000,
  /** A phone that disappears pauses the match for this long before forfeiting. */
  DISCONNECT_PAUSE_MS: 30_000,
  HOST_LOST_MS: 90_000,
  /** No heartbeat for this long = disconnected. */
  PRESENCE_TIMEOUT_MS: 7000,
  LOBBY_SEAT_FREE_MS: 20_000,
  ROOM_IDLE_TTL_MS: 30 * 60_000,
  /** Play-time global cooldown between any two pranks from the same buyer. */
  PRANK_GLOBAL_COOLDOWN_MS: 7000,
  /** After a prank lands, the victim cannot be pranked again until it ended plus this long. */
  MERCY_AFTER_MS: 5000,
  /** Maximum pranks a single victim can receive in any 60 s window. */
  MAX_PRANKS_PER_MIN: 3,
  /** Durations/damage are scaled by this when the victim picked "mild". */
  MILD_SCALE: 0.6,
  /** Scoring. */
  FINISH_BONUS: [60, 35, 20, 10] as number[],
  DNF_PROGRESS_CREDIT: 30,
  KO_PENALTY: 3,
  /** Trailing by more than this share of the level earns the catch-up multiplier. */
  CATCHUP_GAP: 0.25,
  CATCHUP_MULT: 1.5,
  BELL_IMMUNITY_MS: 5000,
  SHIELD_MS: 15_000,
  ROAST_MANA_DRAIN: 30,
  NAME_MAX: 12,
} as const;

/** Base pepernoten per source. */
export const EARN = {
  coin: 1,
  gift: 8,
  secret: 15,
  wafel: 12,
  defuse: 3,
  mob: { pest: 2, kutfiets: 3, meeuw: 3, toerist: 4 } as Record<string, number>,
};

/** Objective bonuses: reach `need` of a kind to get `bonus` once. */
export const OBJECTIVES: Record<string, { need: number; bonus: number; nl: string; en: string }> = {
  kutfiets: { need: 5, bonus: 20, nl: "Kutfiets Kwaad", en: "Smash 5 rogue bikes" },
  wafel: { need: 3, bonus: 20, nl: "Oma's Wafelijzers", en: "Find 3 waffle irons" },
  toerist: { need: 3, bonus: 15, nl: "Selfie-stop", en: "Shoo away 3 tourists" },
};

/** Item counts of the race level (public/game/js/racemap.js). */
export const LEVEL = {
  coins: 40,
  gifts: 10,
  secrets: 3,
  wafels: 3,
  mobs: 30,
} as const;

export function isLanguage(v: unknown): v is Language {
  return v === "family" || v === "spicy";
}
export function isPrankLevel(v: unknown): v is PrankLevel {
  return v === "off" || v === "mild" || v === "full";
}
export function isClass(v: unknown): v is ClassId {
  return typeof v === "string" && (CLASS_IDS as string[]).includes(v);
}
export function isPowerKind(v: unknown): v is PowerKind {
  return typeof v === "string" && (POWER_KINDS as string[]).includes(v);
}
export function minPrank(a: PrankLevel, b: PrankLevel): PrankLevel {
  const order: PrankLevel[] = ["off", "mild", "full"];
  return order[Math.min(order.indexOf(a), order.indexOf(b))];
}
