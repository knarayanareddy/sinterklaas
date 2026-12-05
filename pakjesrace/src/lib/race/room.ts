/**
 * Authoritative Pakjesrace room.
 *
 * WHO DECIDES WHAT
 *  - This class (running in the Node server) is the single source of truth for: seats and
 *    reconnect tokens, match phase and timers, the pepernoten ledger (earned / spent / lost),
 *    purchases, prank rules (cooldowns, mercy windows, shields, opt-outs), finishing order and
 *    the final score.
 *  - Phones are untrusted: they can only send input state and ask to buy; the server validates.
 *  - The TV runs the physics/combat simulation for both lanes (it owns the canvas). It reports
 *    *facts* (picked up coin #12, killed mob #7, reached the finish). The server accepts each
 *    fact at most once (idempotency keys), only at the fixed point values in config.ts, only
 *    while the match is live, and rejects out-of-range ids. A hacked TV could still lie about
 *    kills, but a hacked phone cannot touch the score at all.
 *
 * All timers that affect gameplay use `t` (play time: it stops while paused). Connection
 * timeouts use wall-clock time passed to tick().
 */
import {
  CLASS_IDS, EARN, LEVEL, OBJECTIVES, POWERS, RACE, isClass, isLanguage, isPowerKind, isPrankLevel, minPrank,
  type ClassId, type Language, type PowerKind, type PrankLevel,
} from "./config";
import { pickRoast } from "./lines";

export type Phase = "lobby" | "practice" | "countdown" | "playing" | "results";

export interface InputState {
  l: boolean; r: boolean; jh: boolean; ah: boolean;
  /** Monotonic tap counters: a press is never lost even if a packet is dropped. */
  jc: number; ac: number; pc: number[];
}

export interface OutMsg {
  to: "host" | "players" | "all" | { slot: number };
  type: string;
  data: Record<string, unknown>;
}

export interface Vitals { hp: number; maxhp: number; mp: number; maxmp: number; cds: number[]; cdMax: number[] }

export interface PlayerRecord {
  slot: number;
  name: string;
  cls: ClassId;
  token: string;
  lastSeen: number;
  connected: boolean;
  disconnectedAt: number | null;
  ready: boolean;
  rematch: boolean;
  prank: PrankLevel;
  earned: number;
  spent: number;
  lost: number;
  keys: Set<string>;
  counts: Record<string, number>;
  objectivesDone: Set<string>;
  progress: number;
  best: number;
  finished: boolean;
  finishT: number | null;
  finishRank: number | null;
  forfeited: boolean;
  vitals: Vitals;
  shieldUntil: number;
  immuneUntil: number;
  mercyUntil: number;
  hits: number[];
  readyAt: Partial<Record<PowerKind, number>>;
  prankReadyAt: number;
  reqs: Map<string, BuyResult>;
  input: InputState;
  lastInputWall: number;
}

export type BuyResult =
  | { ok: true; status: "applied" | "blocked" | "activated"; kind: PowerKind; balance: number; fxId: number; line?: string; message: string }
  | { ok: false; reason: string; retryMs?: number; message: string };

export interface PlayerResult {
  slot: number; name: string; cls: ClassId;
  earned: number; spent: number; lost: number; balance: number;
  finishBonus: number; progressCredit: number; total: number;
  finished: boolean; finishTimeMs: number | null; forfeited: boolean; progress: number;
  rank: number; objectives: string[];
}
export interface MatchResults {
  reason: string; durationMs: number; players: PlayerResult[]; winnerSlot: number | null; draw: boolean;
}

export const emptyInput = (): InputState => ({ l: false, r: false, jh: false, ah: false, jc: 0, ac: 0, pc: [0, 0, 0, 0, 0, 0] });

export function cleanName(raw: unknown): string {
  const re = new RegExp("[^\\p{L}\\p{N} _.\\-!]", "gu");
  return String(raw ?? "").normalize("NFKC").replace(re, "").replace(/\s+/g, " ").trim().slice(0, RACE.NAME_MAX);
}

const num = (v: unknown, lo: number, hi: number, d = 0) => {
  const n = typeof v === "number" && Number.isFinite(v) ? v : d;
  return Math.max(lo, Math.min(hi, n));
};

export function sanitizeInput(raw: unknown): InputState | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const pcRaw = Array.isArray(r.pc) ? r.pc : [];
  const pc = [0, 1, 2, 3, 4, 5].map((i) => Math.floor(num(pcRaw[i], 0, 1e9)));
  let l = r.l === true, rr = r.r === true;
  if (l && rr) { l = false; rr = false; }
  return { l, r: rr, jh: r.jh === true, ah: r.ah === true, jc: Math.floor(num(r.jc, 0, 1e9)), ac: Math.floor(num(r.ac, 0, 1e9)), pc };
}

export class RaceRoom {
  code: string;
  hostToken: string;
  mode: "race" | "solo";
  language: Language;
  prankLevel: PrankLevel;
  phase: Phase = "lobby";
  t = 0; // play time (ms)
  countdownLeft = 0;
  practiceLeft = 0;
  customPhrases: string[] = [];
  private nextEncouragement = RACE.ENCOURAGEMENT_MS;
  autoStartLeft: number | null = null;
  players: (PlayerRecord | null)[] = Array(RACE.MAX_PLAYERS).fill(null);
  playerLimit = 2;
  hostLastSeen: number;
  hostConnected = true;
  pause: { reason: "player" | "host"; slot?: number; since: number } | null = null;
  firstFinishT: number | null = null;
  results: MatchResults | null = null;
  outbox: OutMsg[] = [];
  dirty = true;
  matchNo = 0;
  seed = 1;
  createdAt: number;
  lastActivity: number;
  lastTickWall: number;
  fxSeq = 0;
  private lastRoast: string | undefined;
  private rng: () => number;
  /** Called once when a match ends (registry persists it). */
  onEnded?: (room: RaceRoom, results: MatchResults) => void;

  constructor(code: string, hostToken: string, opts: { now: number; rng?: () => number; language?: Language; prankLevel?: PrankLevel; mode?: "race" | "solo" }) {
    this.code = code;
    this.hostToken = hostToken;
    this.mode = opts.mode ?? "race";
    if (this.mode === "solo") this.playerLimit = 1;
    this.language = opts.language ?? "family";
    this.prankLevel = opts.prankLevel ?? "full";
    this.rng = opts.rng ?? Math.random;
    this.createdAt = this.lastActivity = this.lastTickWall = this.hostLastSeen = opts.now;
  }

  // ---------------------------------------------------------------- helpers
  private emit(to: OutMsg["to"], type: string, data: Record<string, unknown> = {}) { this.outbox.push({ to, type, data }); }
  drain(): OutMsg[] { const o = this.outbox; this.outbox = []; return o; }
  private feed(text: string, kind: string, extra: Record<string, unknown> = {}) { this.emit("all", "feed", { text, kind, ...extra }); this.dirty = true; }
  private other(slot: number) { return this.players.find((p) => p && p.slot !== slot) ?? null; }
  balance(p: PlayerRecord) { return Math.max(0, p.earned - p.spent - p.lost); }
  finishBonusFor(rank: number) { return RACE.FINISH_BONUS[rank - 1] ?? 0; }
  liveScore(p: PlayerRecord) { return this.balance(p) + (p.finished && p.finishRank ? this.finishBonusFor(p.finishRank) : 0); }
  effectivePrank(p: PlayerRecord) { return minPrank(this.prankLevel, p.prank); }
  playerBySlot(slot: number) { return Number.isInteger(slot) && slot >= 0 && slot < RACE.MAX_PLAYERS ? this.players[slot] : null; }
  playerByToken(token: string): PlayerRecord | null {
    if (!token) return null;
    for (const p of this.players) if (p && p.token === token) return p;
    return null;
  }
  isLive() { return this.phase === "practice" || this.phase === "countdown" || this.phase === "playing"; }
  touchHost(now: number) { this.hostLastSeen = now; this.lastActivity = now; if (!this.hostConnected) { this.hostConnected = true; this.dirty = true; } }
  touchPlayer(p: PlayerRecord, now: number) {
    p.lastSeen = now; this.lastActivity = now;
    if (!p.connected) { p.connected = true; p.disconnectedAt = null; this.dirty = true; this.feed(`${p.name} is back`, "info"); }
  }
  /** Called by the registry when a player's event stream closes: detect loss faster than the heartbeat timeout. */
  markStreamClosed(p: PlayerRecord, now: number) { p.lastSeen = Math.min(p.lastSeen, now - RACE.PRESENCE_TIMEOUT_MS + 2500); }
  markHostStreamClosed(now: number) { this.hostLastSeen = Math.min(this.hostLastSeen, now - RACE.PRESENCE_TIMEOUT_MS + 2500); }

  soloInput(slot: number, kind: unknown, value: unknown, now: number): boolean {
    if (this.mode !== "solo" || slot !== 0) return false;
    const p = this.playerBySlot(slot); if (!p) return false;
    this.touchPlayer(p, now);
    if (kind === "held" && value && typeof value === "object") {
      const v = value as Record<string, unknown>;
      const keys = ["left", "right", "down", "jump", "attack"];
      this.emit("host", "soloInput", { kind, value: Object.fromEntries(keys.map(k => [k, v[k] === true])) });
      return true;
    }
    const actions = ["interact", "p1", "p2", "p3", "p4", "p5", "p6", "potion1", "potion2", "potion3", "pause", "resume", "new", "continue", "start", "class-bike", "class-wizard", "class-herring", "quests", "codex", "close", "settings", "help", "settings-back", "help-back", "class-back", "quit", "ending-continue", "ending-quit"];
    if (kind === "tap" && typeof value === "string" && actions.includes(value)) {
      this.emit("host", "soloInput", {kind, value}); return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- pairing
  join(rawName: unknown, rawCls: unknown, token: string | undefined, now: number):
    { ok: true; slot: number; token: string; resumed: boolean } | { ok: false; reason: "full" | "in_progress" | "bad_name" | "bad_class"; message: string } {
    const existing = token ? this.playerByToken(token) : null;
    if (existing) {
      this.touchPlayer(existing, now);
      this.dirty = true;
      return { ok: true, slot: existing.slot, token: existing.token, resumed: true };
    }
    if (this.phase !== "lobby") return { ok: false, reason: "in_progress", message: "A race is already running. Only phones that joined can reconnect." };
    let name = cleanName(rawName);
    if (!name) return { ok: false, reason: "bad_name", message: "Please enter a nickname (letters and numbers)." };
    if (!isClass(rawCls)) return { ok: false, reason: "bad_class", message: "Pick a hero first." };
    const slot = this.players.slice(0, this.playerLimit).findIndex((p) => !p);
    if (slot < 0) return { ok: false, reason: "full", message: "This room is full." };
    const original = name;
    let suffix = 2;
    while (this.players.some((p) => p?.name.toLowerCase() === name.toLowerCase())) {
      const ending = ` ${suffix++}`;
      name = original.slice(0, RACE.NAME_MAX - ending.length) + ending;
    }
    const p: PlayerRecord = {
      slot, name, cls: rawCls, token: randomToken(this.rng), lastSeen: now, connected: true, disconnectedAt: null,
      ready: false, rematch: false, prank: "full", earned: 0, spent: 0, lost: 0, keys: new Set(), counts: {}, objectivesDone: new Set(),
      progress: 0, best: 0, finished: false, finishT: null, finishRank: null, forfeited: false,
      vitals: { hp: 100, maxhp: 100, mp: 100, maxmp: 100, cds: [0, 0, 0, 0, 0, 0], cdMax: [1, 1, 1, 1, 1, 1] },
      shieldUntil: 0, immuneUntil: 0, mercyUntil: 0, hits: [], readyAt: {}, prankReadyAt: 0, reqs: new Map(),
      input: emptyInput(), lastInputWall: 0,
    };
    this.players[slot] = p;
    this.lastActivity = now;
    this.autoStartLeft = null;
    this.feed(`${name} joined`, "join");
    return { ok: true, slot, token: p.token, resumed: false };
  }

  kick(slot: number): boolean {
    if (this.phase !== "lobby") return false;
    const p = this.playerBySlot(slot);
    if (!p) return false;
    this.players[slot] = null;
    this.autoStartLeft = null;
    this.feed(`${p.name} left the lobby`, "info");
    return true;
  }

  setHostSettings(s: { language?: unknown; prankLevel?: unknown; playerLimit?: unknown; customPhrases?: unknown }): boolean {
    if (this.phase !== "lobby") return false;
    if (s.playerLimit !== undefined) {
      const n = Number(s.playerLimit);
      if (!Number.isInteger(n) || n < 2 || n > RACE.MAX_PLAYERS || this.players.slice(n).some(Boolean)) return false;
      this.playerLimit = n; this.autoStartLeft = null;
    }
    if (s.customPhrases !== undefined) {
      if (!Array.isArray(s.customPhrases) || s.customPhrases.length > 10 || s.customPhrases.some((p) => typeof p !== "string" || p.length > 100)) return false;
      this.customPhrases = s.customPhrases.map((p: string) => p.replace(/[\x00-\x1f\x7f]/g, " ").trim()).filter(Boolean);
    }
    if (isLanguage(s.language)) this.language = s.language;
    if (isPrankLevel(s.prankLevel)) this.prankLevel = s.prankLevel;
    this.dirty = true;
    return true;
  }

  setProfile(slot: number, s: { cls?: unknown; prank?: unknown }): boolean {
    const p = this.playerBySlot(slot);
    if (!p) return false;
    if (isPrankLevel(s.prank)) p.prank = s.prank;
    if (isClass(s.cls) && this.phase === "lobby") { p.cls = s.cls; p.ready = false; this.autoStartLeft = null; }
    this.dirty = true;
    return true;
  }

  addCustomPhrase(slot: number, raw: unknown): boolean {
    if (this.phase !== "lobby" || !this.playerBySlot(slot) || typeof raw !== "string" || raw.length > 100 || this.customPhrases.length >= 10) return false;
    const text = raw.replace(/[\x00-\x1f\x7f]/g, " ").trim();
    if (!text || this.customPhrases.includes(text)) return false;
    this.customPhrases.push(text); this.dirty = true; return true;
  }

  /** Lobby: toggles "ready". Results: toggles the rematch vote. */
  ready(slot: number, v: boolean): boolean {
    const p = this.playerBySlot(slot);
    if (!p) return false;
    if (this.phase === "lobby") { p.ready = v; this.dirty = true; return true; }
    if (this.phase === "results") {
      p.rematch = v; this.dirty = true;
      const present = this.players.filter((x): x is PlayerRecord => !!x);
      if (present.length >= 2 && present.every((x) => x.rematch)) this.resetToLobby(true);
      return true;
    }
    return false;
  }

  hostRematch(): boolean { if (this.phase !== "results") return false; this.resetToLobby(false); return true; }

  private resetToLobby(readyAll: boolean) {
    for (const p of this.players) {
      if (!p) continue;
      Object.assign(p, {
        earned: 0, spent: 0, lost: 0, keys: new Set(), counts: {}, objectivesDone: new Set(), progress: 0, best: 0, finished: false, finishT: null,
        finishRank: null, forfeited: false, shieldUntil: 0, immuneUntil: 0, mercyUntil: 0, hits: [], readyAt: {}, prankReadyAt: 0, reqs: new Map(),
        input: emptyInput(), ready: readyAll, rematch: false,
      });
    }
    this.phase = "lobby"; this.t = 0; this.pause = null; this.firstFinishT = null; this.results = null; this.autoStartLeft = null;
    this.emit("all", "phase", { phase: "lobby" });
    this.dirty = true;
  }

  // ---------------------------------------------------------------- match lifecycle
  private startCountdown() {
    const ps = this.players.filter((p): p is PlayerRecord => !!p);
    if (ps.length !== this.playerLimit) return;
    this.matchNo++;
    this.seed = Math.floor(this.rng() * 2 ** 31);
    this.t = 0; this.countdownLeft = RACE.COUNTDOWN_MS; this.pause = null; this.firstFinishT = null; this.results = null; this.autoStartLeft = null;
    for (const p of ps) { p.ready = false; p.rematch = false; }
    this.practiceLeft = RACE.PRACTICE_MS; this.nextEncouragement = RACE.ENCOURAGEMENT_MS;
    this.phase = "practice";
    this.emitPhase("practice");
    this.dirty = true;
  }

  private emitPhase(phase: "practice" | "countdown") {
    this.emit("all", "phase", { phase, matchNo: this.matchNo, inputs: this.inputsSnapshot(), seed: this.seed, language: this.language, prankLevel: this.prankLevel,
      players: this.players.filter((p): p is PlayerRecord => !!p).map((p) => ({ slot: p.slot, name: p.name, cls: p.cls, prank: this.effectivePrank(p) })) });
  }

  /** Current tap counters of both phones: the TV rebases on these so stale taps never fire at GO. */
  private inputsSnapshot() { return this.players.filter((p): p is PlayerRecord => !!p).map((p) => ({ slot: p.slot, s: p.input })); }

  /** Host asked to start immediately (e.g. a keyboard shortcut on the TV). */
  forceStart(): boolean {
    if (this.phase !== "lobby") return false;
    const ps = this.players.filter((p): p is PlayerRecord => !!p);
    if (ps.length !== this.playerLimit || !ps.every((p) => p.connected)) return false;
    this.startCountdown();
    return true;
  }

  abort(): boolean {
    if (!this.isLive()) return false;
    this.endMatch("aborted");
    return true;
  }

  private endMatch(reason: string) {
    if (this.phase === "results") return;
    const ps = this.players.filter((p): p is PlayerRecord => !!p);
    const rows: PlayerResult[] = ps.map((p) => {
      const balance = this.balance(p);
      const finishBonus = p.finished && p.finishRank ? this.finishBonusFor(p.finishRank) : 0;
      const progressCredit = p.finished ? 0 : Math.floor(Math.max(0, Math.min(1, p.best)) * RACE.DNF_PROGRESS_CREDIT);
      return {
        slot: p.slot, name: p.name, cls: p.cls, earned: p.earned, spent: p.spent, lost: p.lost, balance,
        finishBonus, progressCredit, total: balance + finishBonus + progressCredit, finished: p.finished,
        finishTimeMs: p.finishT, forfeited: p.forfeited, progress: p.best, rank: 0, objectives: [...p.objectivesDone],
      };
    });
    const order = [...rows].sort((a, b) => b.total - a.total || (a.finishTimeMs ?? Infinity) - (b.finishTimeMs ?? Infinity));
    let draw = false;
    if (order.length >= 2 && order[0].total === order[1].total && (order[0].finishTimeMs ?? Infinity) === (order[1].finishTimeMs ?? Infinity)) draw = true;
    order.forEach((r, i) => { r.rank = i > 0 && r.total === order[i - 1].total && (r.finishTimeMs ?? Infinity) === (order[i - 1].finishTimeMs ?? Infinity) ? order[i - 1].rank : i + 1; });
    this.results = { reason, durationMs: Math.round(this.t), players: rows, winnerSlot: draw || !order.length ? null : order[0].slot, draw };
    this.phase = "results"; this.pause = null; this.autoStartLeft = null;
    for (const p of ps) p.input = emptyInput();
    this.emit("all", "phase", { phase: "results" });
    this.dirty = true;
    try { this.onEnded?.(this, this.results); } catch { /* persistence is best effort */ }
  }

  private checkEnd() {
    if (this.phase !== "playing") return;
    const active = this.players.filter((p): p is PlayerRecord => !!p && !p.forfeited);
    if (active.length === 0) return this.endMatch("abandoned");
    if (active.every((p) => p.finished)) {
      const any = this.players.some((p) => p?.forfeited);
      return this.endMatch(any ? "forfeit" : "all_finished");
    }
  }

  // ---------------------------------------------------------------- input (untrusted, from phones)
  receiveInput(slot: number, raw: unknown, now: number): InputState | null {
    const p = this.playerBySlot(slot);
    const s = sanitizeInput(raw);
    if (!p || !s) return null;
    this.touchPlayer(p, now);
    p.lastInputWall = now;
    p.input = s;
    if ((this.phase !== "playing" && this.phase !== "practice") || this.pause || p.finished || p.forfeited) return null;
    this.emit("host", "input", { slot, s });
    return s;
  }

  // ---------------------------------------------------------------- facts reported by the TV (host)
  private award(p: PlayerRecord, key: string, base: number, opts: { catchUp?: boolean; label: string }): number {
    if (p.keys.has(key)) return 0;
    p.keys.add(key);
    let amount = base;
    if (opts.catchUp && this.isTrailing(p)) amount = Math.ceil(base * RACE.CATCHUP_MULT);
    p.earned += amount;
    this.emit({ slot: p.slot }, "gain", { amount, label: opts.label, balance: this.balance(p) });
    this.emit("host", "gain", { slot: p.slot, amount, label: opts.label });
    this.dirty = true;
    return amount;
  }

  isTrailing(p: PlayerRecord) {
    return !p.finished && this.players.some((o) => !!o && o.slot !== p.slot && !o.forfeited && o.best - p.best > RACE.CATCHUP_GAP);
  }

  private bumpObjective(p: PlayerRecord, kind: string) {
    const obj = OBJECTIVES[kind];
    if (!obj) return;
    p.counts[kind] = (p.counts[kind] ?? 0) + 1;
    if (p.counts[kind] >= obj.need && !p.objectivesDone.has(kind)) {
      p.objectivesDone.add(kind);
      p.earned += obj.bonus;
      this.emit({ slot: p.slot }, "gain", { amount: obj.bonus, label: `Objective: ${obj.nl}`, balance: this.balance(p) });
      this.emit("host", "objective", { slot: p.slot, kind, bonus: obj.bonus });
      this.feed(`${p.name} completed “${obj.nl}” (+${obj.bonus})`, "objective");
    }
  }

  /** Apply a batch of facts from the TV. Returns how many were accepted. */
  hostEvents(list: unknown, now: number): number {
    this.touchHost(now);
    if (!Array.isArray(list)) return 0;
    let accepted = 0;
    for (const raw of list.slice(0, 60)) {
      if (!raw || typeof raw !== "object") continue;
      const e = raw as Record<string, unknown>;
      const p = this.playerBySlot(Number(e.slot));
      if (!p) continue;
      if (e.t === "vit") {
        const v = p.vitals;
        v.hp = num(e.hp, 0, 9999); v.maxhp = num(e.maxhp, 1, 9999, 100); v.mp = num(e.mp, 0, 9999); v.maxmp = num(e.maxmp, 1, 9999, 100);
        if (Array.isArray(e.cds)) v.cds = [0, 1, 2, 3, 4, 5].map((i) => num((e.cds as unknown[])[i], 0, 120));
        if (Array.isArray(e.cdMax)) v.cdMax = [0, 1, 2, 3, 4, 5].map((i) => num((e.cdMax as unknown[])[i], 0.1, 120, 1));
        this.dirty = true; accepted++; continue;
      }
      if (this.phase !== "playing" || this.pause || p.finished || p.forfeited) continue;
      if (e.t === "prog") {
        p.progress = num(e.frac, 0, 1);
        // best progress can only move forward and not teleport (guards a buggy lane from awarding progress credit)
        p.best = Math.max(p.best, Math.min(p.progress, p.best + 0.2));
        this.dirty = true; accepted++;
      } else if (e.t === "earn") {
        const src = String(e.src);
        const idx = Number(e.idx);
        const table: Record<string, { n: number; base: number; label: string; catchUp: boolean; obj?: string }> = {
          coin: { n: LEVEL.coins, base: EARN.coin, label: "Pepernoot", catchUp: true },
          gift: { n: LEVEL.gifts, base: EARN.gift, label: "Cadeau", catchUp: true },
          secret: { n: LEVEL.secrets, base: EARN.secret, label: "Geheim cadeau!", catchUp: true },
          wafel: { n: LEVEL.wafels, base: EARN.wafel, label: "Wafelijzer", catchUp: false, obj: "wafel" },
        };
        const row = table[src];
        if (!row || !Number.isInteger(idx) || idx < 0 || idx >= row.n) continue;
        if (this.award(p, `${src}:${idx}`, row.base, { catchUp: row.catchUp, label: row.label }) > 0) { accepted++; if (row.obj) this.bumpObjective(p, row.obj); }
      } else if (e.t === "mob") {
        const mob = String(e.mob); const idx = Number(e.idx);
        const base = EARN.mob[mob];
        if (base === undefined || !Number.isInteger(idx) || idx < 0 || idx >= LEVEL.mobs) continue;
        if (this.award(p, `mob:${idx}`, base, { catchUp: true, label: `Kill (${mob})` }) > 0) { accepted++; this.bumpObjective(p, mob); }
      } else if (e.t === "defuse") {
        const id = String(e.id ?? "").slice(0, 16);
        if (id && this.award(p, `defuse:${id}`, EARN.defuse, { label: "Bomb defused" }) > 0) accepted++;
      } else if (e.t === "ko") {
        const id = String(e.id ?? "").slice(0, 16);
        if (!id || p.keys.has(`ko:${id}`)) continue;
        p.keys.add(`ko:${id}`);
        const loss = Math.min(RACE.KO_PENALTY, this.balance(p));
        p.lost += loss;
        this.emit({ slot: p.slot }, "gain", { amount: -loss, label: "Knocked out", balance: this.balance(p) });
        this.feed(`${p.name} was knocked out${loss ? ` (−${loss})` : ""}`, "ko");
        this.dirty = true; accepted++;
      } else if (e.t === "finish") {
        if (p.best < 0.9) continue;
        const rank = this.players.filter((x) => x?.finished).length + 1;
        p.finished = true; p.finishT = Math.round(this.t); p.finishRank = rank; p.progress = 1; p.best = 1;
        p.input = emptyInput();
        const bonus = this.finishBonusFor(rank);
        this.emit({ slot: p.slot }, "gain", { amount: bonus, label: `Finish #${rank}`, balance: this.liveScore(p) });
        this.emit("all", "finish", { slot: p.slot, rank, bonus, name: p.name });
        this.feed(`${p.name} finished #${rank}! (+${bonus})`, "finish");
        if (rank === 1) {
          this.firstFinishT = this.t;
          this.feed(`Remaining runners have ${Math.round(RACE.FINISH_GRACE_MS / 1000)} s to finish.`, "info");
        }
        accepted++;
        this.dirty = true;
        this.checkEnd();
      }
    }
    return accepted;
  }

  // ---------------------------------------------------------------- mischief menu
  private fail(reason: string, message: string, retryMs?: number): BuyResult { return { ok: false, reason, message, retryMs }; }

  buy(slot: number, rawKind: unknown, rawReq: unknown, now: number, targetSlot?: unknown): BuyResult {
    const p = this.playerBySlot(slot);
    if (!p) return this.fail("no_player", "Unknown player.");
    this.touchPlayer(p, now);
    const reqId = typeof rawReq === "string" && /^[A-Za-z0-9_-]{6,40}$/.test(rawReq) ? rawReq : "";
    if (!reqId) return this.fail("bad_request", "Missing request id.");
    const dup = p.reqs.get(reqId);
    if (dup) return dup; // idempotent: a retry or double tap returns the first answer and never charges twice
    const res = this.buyInner(p, rawKind, targetSlot);
    p.reqs.set(reqId, res);
    if (p.reqs.size > 40) p.reqs.delete(p.reqs.keys().next().value as string);
    return res;
  }

  private buyInner(p: PlayerRecord, rawKind: unknown, targetSlot?: unknown): BuyResult {
    if (!isPowerKind(rawKind)) return this.fail("bad_request", "Unknown mischief.");
    const def = POWERS[rawKind];
    if (this.phase !== "playing") return this.fail("not_playing", "The race is not running.");
    if (this.pause) return this.fail("paused", "The race is paused.");
    if (p.forfeited) return this.fail("forfeited", "You left the race.");
    if (p.finished) {
      if (def.kind !== "roast") return this.fail("finished", "You finished! Only free vocal roasts are available.");
      const rivals = this.players.filter((x): x is PlayerRecord => !!x && x.slot !== p.slot);
      if (targetSlot === undefined && rivals.length > 1) return this.fail("choose_target", "Choose a rival first.");
      const v = targetSlot === undefined ? this.other(p.slot) : typeof targetSlot === "number" ? this.playerBySlot(targetSlot) : null;
      if (!v || v.slot === p.slot) return this.fail("no_target", "Choose a rival, not yourself.");
      if (v.finished) return this.fail("target_finished", `${v.name} already finished.`);
      if (v.forfeited || !v.connected) return this.fail("target_away", `${v.name} is away.`);
      if (this.effectivePrank(v) === "off") return this.fail("pranks_off", `${v.name} switched pranks off.`);
      const line = pickRoast(this.language === "spicy", this.rng, this.lastRoast);
      this.lastRoast = line.id;
      const fxId = ++this.fxSeq;
      // Voice and subtitles only: no lane effect, mana drain, shield consumption, score charge or gameplay cooldown.
      this.emit("host", "fx", { id: fxId, kind: "roast", vocalOnly: true, to: v.slot, from: p.slot, lineId: line.id });
      this.emit({ slot: v.slot }, "notice", { text: `${p.name} sent a vocal roast!`, tone: "bad" });
      this.feed(`${p.name} → ${v.name}: vocal roast 🗣️`, "info");
      return { ok: true, status: "applied", kind: "roast", balance: this.balance(p), fxId, line: line.nl, message: `Free vocal roast sent to ${v.name}!` };
    }
    const readyIn = (p.readyAt[def.kind] ?? 0) - this.t;
    if (readyIn > 0) return this.fail("cooldown", `${def.nl} is recharging.`, readyIn);
    if (def.type === "sabotage") {
      const g = p.prankReadyAt - this.t;
      if (g > 0) return this.fail("global_cooldown", "Slow down, prankster. Pranks need a breather.", g);
    }
    const bal = this.balance(p);
    if (bal < def.cost) return this.fail("broke", `Not enough pepernoten (${bal}/${def.cost}).`);

    if (def.type === "defence") {
      if (def.kind === "shield" && p.shieldUntil > this.t) return this.fail("already_active", "Your shield is already up.");
      p.spent += def.cost;
      p.readyAt[def.kind] = this.t + def.cooldownMs;
      const fxId = ++this.fxSeq;
      if (def.kind === "shield") p.shieldUntil = this.t + RACE.SHIELD_MS;
      else { p.immuneUntil = this.t + RACE.BELL_IMMUNITY_MS; p.mercyUntil = 0; }
      this.emit("host", "fx", { id: fxId, kind: def.kind, to: p.slot, from: p.slot, durationMs: def.durationMs, defence: true });
      this.feed(`${p.name} used ${def.nl} ${def.icon}`, "defence", { kind: def.kind });
      this.dirty = true;
      return { ok: true, status: "activated", kind: def.kind, balance: this.balance(p), fxId, message: `${def.nl} active!` };
    }

    // sabotage
    const rivals = this.players.filter((x): x is PlayerRecord => !!x && x.slot !== p.slot);
    if (targetSlot === undefined && rivals.length > 1) return this.fail("choose_target", "Choose a rival first.");
    const v = targetSlot === undefined ? this.other(p.slot) : typeof targetSlot === "number" ? this.playerBySlot(targetSlot) : null;
    if (v?.slot === p.slot) return this.fail("no_target", "Choose a rival, not yourself.");
    if (!v) return this.fail("no_target", "No rival to prank.");
    if (v.finished) return this.fail("target_finished", `${v.name} already finished.`);
    if (v.forfeited || !v.connected) return this.fail("target_away", `${v.name} is away.`);
    const lvl = this.effectivePrank(v);
    if (lvl === "off") return this.fail("pranks_off", `${v.name} switched pranks off. Try a different game 😇`);
    if (v.mercyUntil > this.t) return this.fail("mercy", `${v.name} is catching their breath.`, v.mercyUntil - this.t);
    v.hits = v.hits.filter((h) => this.t - h < 60_000);
    if (v.hits.length >= RACE.MAX_PRANKS_PER_MIN) return this.fail("cap", `${v.name} has had enough pranks for this minute.`, 60_000 - (this.t - v.hits[0]));

    // accepted: charge once
    p.spent += def.cost;
    p.readyAt[def.kind] = this.t + def.cooldownMs;
    p.prankReadyAt = this.t + RACE.PRANK_GLOBAL_COOLDOWN_MS;
    const fxId = ++this.fxSeq;

    if (v.shieldUntil > this.t || v.immuneUntil > this.t) {
      const viaShield = v.shieldUntil > this.t;
      if (viaShield) v.shieldUntil = 0;
      v.mercyUntil = Math.max(v.mercyUntil, this.t + 2000);
      this.emit("host", "fx", { id: fxId, kind: def.kind, to: v.slot, from: p.slot, blocked: true, via: viaShield ? "shield" : "bell" });
      this.emit({ slot: v.slot }, "notice", { text: `${def.nl} from ${p.name} was blocked!`, tone: "good" });
      this.feed(`${v.name} blocked ${p.name}'s ${def.nl} ${viaShield ? "🛡️" : "🔔"}`, "blocked", { kind: def.kind });
      this.dirty = true;
      return { ok: true, status: "blocked", kind: def.kind, balance: this.balance(p), fxId, message: `${v.name} blocked it. The pepernoten are gone anyway.` };
    }

    const scale = lvl === "mild" ? RACE.MILD_SCALE : 1;
    const durationMs = Math.round(def.durationMs * scale);
    v.mercyUntil = this.t + def.telegraphMs + durationMs + RACE.MERCY_AFTER_MS;
    v.hits.push(this.t);
    let line: ReturnType<typeof pickRoast> | undefined;
    if (def.kind === "roast") { line = pickRoast(this.language === "spicy", this.rng, this.lastRoast); this.lastRoast = line.id; }
    this.emit("host", "fx", {
      id: fxId, kind: def.kind, to: v.slot, from: p.slot, level: lvl, telegraphMs: def.telegraphMs, durationMs,
      lineId: line?.id, lineNl: line?.nl, lineEn: line?.en, lineRole: line?.role, manaDrain: def.kind === "roast" ? Math.round(RACE.ROAST_MANA_DRAIN * scale) : 0,
    });
    this.emit({ slot: v.slot }, "notice", { text: `${p.name} sent ${def.nl} ${def.icon}`, tone: "bad" });
    this.feed(`${p.name} → ${v.name}: ${def.nl} ${def.icon}`, "sabotage", { kind: def.kind });
    this.dirty = true;
    return { ok: true, status: "applied", kind: def.kind, balance: this.balance(p), fxId, line: line?.nl, message: `${def.nl} sent to ${v.name}!` };
  }

  // ---------------------------------------------------------------- clock
  tick(now: number) {
    const dt = Math.max(0, Math.min(2000, now - this.lastTickWall));
    this.lastTickWall = now;

    // presence
    const hostOk = now - this.hostLastSeen < RACE.PRESENCE_TIMEOUT_MS;
    if (hostOk !== this.hostConnected) { this.hostConnected = hostOk; this.dirty = true; }
    for (const p of this.players) {
      if (!p) continue;
      const ok = now - p.lastSeen < RACE.PRESENCE_TIMEOUT_MS;
      if (ok !== p.connected) {
        p.connected = ok; this.dirty = true;
        if (!ok) { p.disconnectedAt = now; p.input = emptyInput(); this.feed(`${p.name} lost connection`, "warn"); this.emit("host", "input", { slot: p.slot, s: emptyInput() }); }
        else { p.disconnectedAt = null; }
      }
    }

    if (this.phase === "lobby") {
      for (const p of this.players) {
        if (p && !p.connected && p.disconnectedAt !== null && now - p.disconnectedAt > RACE.LOBBY_SEAT_FREE_MS) { this.players[p.slot] = null; this.autoStartLeft = null; this.feed(`${p.name}'s seat was freed`, "info"); }
      }
      const ps = this.players.filter((p): p is PlayerRecord => !!p);
      const go = this.mode === "race" && ps.length === this.playerLimit && ps.every((p) => p.ready && p.connected) && this.hostConnected;
      if (go) {
        this.autoStartLeft = this.autoStartLeft === null ? RACE.AUTO_START_MS : this.autoStartLeft - dt;
        this.dirty = true;
        if (this.autoStartLeft <= 0) this.startCountdown();
      } else if (this.autoStartLeft !== null) { this.autoStartLeft = null; this.dirty = true; }
      return;
    }
    if (!this.isLive()) return;

    // pause / forfeit management
    const missing = this.players.find((p) => p && !p.connected && !p.finished && !p.forfeited) ?? null;
    if (!this.pause) {
      if (!this.hostConnected) this.setPause({ reason: "host", since: now });
      else if (missing) this.setPause({ reason: "player", slot: missing.slot, since: now });
    } else if (this.pause.reason === "host") {
      if (this.hostConnected) this.clearPause();
      else if (now - this.pause.since > RACE.HOST_LOST_MS) return this.endMatch("host_lost");
    } else {
      const pp = this.playerBySlot(this.pause.slot ?? -1);
      if (!pp || pp.connected || pp.forfeited || pp.finished) this.clearPause();
      else if (now - this.pause.since > RACE.DISCONNECT_PAUSE_MS) {
        pp.forfeited = true; this.feed(`${pp.name} left the race. Their score is locked.`, "warn");
        this.clearPause();
        if (this.phase === "playing") this.checkEnd();
      }
    }
    if (this.pause) { this.dirty = true; return; }

    if (this.phase === "practice") {
      this.practiceLeft -= dt; this.dirty = true;
      if (this.practiceLeft <= 0) {
        this.phase = "countdown"; this.countdownLeft = RACE.COUNTDOWN_MS;
        this.emitPhase("countdown");
      }
      return;
    }
    if (this.phase === "countdown") {
      this.countdownLeft -= dt;
      this.dirty = true;
      if (this.countdownLeft <= 0) { this.phase = "playing"; this.emit("all", "phase", { phase: "playing", matchNo: this.matchNo, inputs: this.inputsSnapshot() }); this.dirty = true; }
      return;
    }
    // playing
    this.t += dt;
    if (this.t >= this.nextEncouragement) {
      this.nextEncouragement += RACE.ENCOURAGEMENT_MS;
      const ids = this.language === "spicy" ? ["enc_spicy_1", "enc_spicy_2", "enc_spicy_3"] : ["enc_clean_1", "enc_clean_2"];
      const choices = ids.length + (this.language === "spicy" ? this.customPhrases.length : 0);
      const pick = Math.floor(this.rng() * choices);
      this.emit("host", "encourage", pick < ids.length ? { lineId: ids[pick] } : { customText: this.customPhrases[pick - ids.length] });
    }
    this.dirty = true;
    if (this.firstFinishT !== null && this.t - this.firstFinishT >= RACE.FINISH_GRACE_MS) return this.endMatch("grace_expired");
    if (this.t >= RACE.MATCH_CAP_MS) return this.endMatch("time_cap");
    for (const p of this.players) if (p && p.shieldUntil && p.shieldUntil <= this.t) { p.shieldUntil = 0; }
  }

  private setPause(p: NonNullable<RaceRoom["pause"]>) {
    this.pause = p; this.dirty = true;
    const who = p.reason === "host" ? "the TV" : this.playerBySlot(p.slot ?? -1)?.name ?? "A player";
    this.feed(`Paused: waiting for ${who} to reconnect`, "warn");
    this.emit("host", "pause", { reason: p.reason, slot: p.slot ?? null });
  }
  private clearPause() { this.pause = null; this.dirty = true; this.feed("Race resumed", "info"); this.emit("host", "resume", {}); }

  isExpired(now: number) { return now - this.lastActivity > RACE.ROOM_IDLE_TTL_MS; }

  // ---------------------------------------------------------------- views
  view(now: number) {
    const left = (ts: number) => Math.max(0, Math.round(ts - this.t));
    return {
      code: this.code, mode: this.mode, customPhrases: this.customPhrases, playerLimit: this.playerLimit, phase: this.phase, language: this.language, prankLevel: this.prankLevel, matchNo: this.matchNo, seed: this.seed,
      elapsedMs: Math.round(this.t), capMs: RACE.MATCH_CAP_MS,
      practiceMs: this.phase === "practice" ? Math.max(0, Math.round(this.practiceLeft)) : null,
      countdownMs: this.phase === "countdown" ? Math.max(0, Math.round(this.countdownLeft)) : null,
      autoStartMs: this.autoStartLeft === null ? null : Math.max(0, Math.round(this.autoStartLeft)),
      graceLeftMs: this.firstFinishT !== null && this.phase === "playing" ? Math.max(0, Math.round(RACE.FINISH_GRACE_MS - (this.t - this.firstFinishT))) : null,
      hostConnected: this.hostConnected,
      pause: this.pause ? { reason: this.pause.reason, slot: this.pause.slot ?? null, msLeft: Math.max(0, (this.pause.reason === "host" ? RACE.HOST_LOST_MS : RACE.DISCONNECT_PAUSE_MS) - (now - this.pause.since)) } : null,
      players: this.players.map((p) => p && ({
        slot: p.slot, name: p.name, cls: p.cls, connected: p.connected, ready: p.ready, rematch: p.rematch, prank: p.prank,
        effectivePrank: this.effectivePrank(p),
        balance: this.balance(p), earned: p.earned, spent: p.spent, lost: p.lost, score: this.liveScore(p),
        progress: p.progress, best: p.best, finished: p.finished, finishRank: p.finishRank, finishTimeMs: p.finishT, forfeited: p.forfeited,
        trailing: this.phase === "playing" && this.isTrailing(p),
        shieldMs: left(p.shieldUntil), immuneMs: left(p.immuneUntil), mercyMs: left(p.mercyUntil),
        cooldowns: Object.fromEntries((Object.keys(POWERS) as PowerKind[]).map((k) => [k, left(p.readyAt[k] ?? 0)])),
        prankCooldownMs: left(p.prankReadyAt),
        objectives: Object.fromEntries(Object.keys(OBJECTIVES).map((k) => [k, { n: Math.min(p.counts[k] ?? 0, OBJECTIVES[k].need), need: OBJECTIVES[k].need, done: p.objectivesDone.has(k) }])),
        vitals: p.vitals,
      })),
      results: this.results,
    };
  }
}

export function randomToken(rng: () => number): string {
  // Tokens are bearer secrets: use crypto when available (always, on Node) and only fall back to rng in odd test hosts.
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) {
    const b = new Uint8Array(16);
    c.getRandomValues(b);
    return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  }
  let s = "";
  for (let i = 0; i < 32; i++) s += Math.floor(rng() * 16).toString(16);
  return s;
}

export { CLASS_IDS };
