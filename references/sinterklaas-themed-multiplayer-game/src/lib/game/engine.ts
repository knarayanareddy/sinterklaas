import { db } from "@/db";
import {
  entries,
  hallOfFame,
  players as playersTable,
  rooms,
  type LogEvent,
} from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { QUIZ } from "@/lib/content/quiz";
import {
  CURSES_SPICY,
  DARES,
  INSULTS_FAMILY,
  INSULTS_SPICY,
  PHRASES,
  POEM_PROMPTS,
  type Phrase,
} from "@/lib/content/phrases";
import { POWERS, PUNISHMENTS, type Power } from "@/lib/content/powers";
import { narrate } from "@/lib/content/narrator";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Room = typeof rooms.$inferSelect;
type Player = typeof playersTable.$inferSelect;

export const AVATARS = ["🚲", "🧀", "🌷", "🥔", "🐄", "🛶", "🧇", "🐟", "🦆", "🧅", "🥨", "🪁"];

const PLAN_8 = ["tap", "quiz", "bluff", "poem", "quiz", "bluff", "tap", "quiz"];
const PLAN_5 = ["tap", "quiz", "bluff", "poem", "quiz"];

const QUIZ_PER_ROUND = 3;
const QUIZ_MS = 16000;
const REVEAL_MS = 6000;
const TAP_COUNTDOWN_MS = 3500;
const TAP_MS = 10000;
const TAP_GRACE_MS = 3000;
const WRITE_MS = 50000;
const VOTE_MS = 30000;
const RESULT_MS = 14000;
const POWER_MS = 25000;
const ZAP_MS = 8000;
const ACTIVE_MS = 20000;

interface VoteOption {
  id: string;
  text: string;
  by: number | null;
  real: boolean;
  about?: number;
  voters?: number[];
}

interface Content {
  kind: "tap" | "quiz" | "bluff" | "poem";
  startsAt?: number;
  duration?: number;
  qs?: { q: string; options: string[]; answer: number; fact: string; cat: string }[];
  qi?: number;
  qStart?: number;
  phrase?: Phrase;
  promptT?: string;
  targets?: Record<string, number>;
  options?: VoteOption[];
  reveal?: {
    answer: number;
    fact: string;
    picks: Record<string, { choice: number; pts: number }>;
  };
}

interface G {
  tx: Tx;
  room: Room;
  players: Player[];
  now: number;
  snapshot: Map<number, string>;
}

// ---------- helpers ----------

function rnd<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function genCode(): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let s = "";
  for (let i = 0; i < 4; i++) s += letters[Math.floor(Math.random() * letters.length)];
  return s;
}

function cleanName(s: string): string {
  return s.replace(/[<>]/g, "").trim().slice(0, 14);
}

function cleanText(s: string, max: number): string {
  return s.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

function content(g: G): Content {
  return g.room.content as unknown as Content;
}

function setContent(g: G, c: Content) {
  g.room.content = c as unknown as Record<string, unknown>;
}

function isActive(g: G, p: Player): boolean {
  return g.now - new Date(p.lastSeen).getTime() < ACTIVE_MS;
}

function activePlayers(g: G): Player[] {
  const a = g.players.filter((p) => isActive(g, p));
  return a.length ? a : g.players;
}

function setPhase(g: G, phase: string, ms: number | null) {
  g.room.phase = phase;
  g.room.phaseEndsAt = ms === null ? null : new Date(g.now + ms);
}

function endsAtMs(g: G): number | null {
  return g.room.phaseEndsAt ? new Date(g.room.phaseEndsAt).getTime() : null;
}

function pushLog(g: G, emoji: string, line: { nl: string; en: string }) {
  const log: LogEvent[] = [...g.room.log, { t: g.now, emoji, nl: line.nl, en: line.en }];
  g.room.log = log.slice(-40);
}

function insultPool(g: G) {
  return g.room.spicy ? [...INSULTS_FAMILY, ...INSULTS_SPICY] : INSULTS_FAMILY;
}

function addScore(p: Player, n: number) {
  p.score = Math.max(0, p.score + n);
}

function addEffect(p: Player, e: string) {
  if (!p.effects.includes(e)) p.effects = [...p.effects, e];
}

function removeEffect(p: Player, e: string) {
  p.effects = p.effects.filter((x) => x !== e);
}

function byId(g: G, id: number | null | undefined): Player | undefined {
  return g.players.find((p) => p.id === id);
}

function pickUnused(g: G, key: string, poolSize: number, n: number, allowed?: number[]): number[] {
  const used = new Set(g.room.usedContent[key] ?? []);
  let pool = (allowed ?? Array.from({ length: poolSize }, (_, i) => i)).filter((i) => !used.has(i));
  if (pool.length < n) {
    // reset the deck for this key
    g.room.usedContent = { ...g.room.usedContent, [key]: [] };
    pool = allowed ?? Array.from({ length: poolSize }, (_, i) => i);
  }
  const chosen = shuffle(pool).slice(0, n);
  g.room.usedContent = {
    ...g.room.usedContent,
    [key]: [...(g.room.usedContent[key] ?? []), ...chosen],
  };
  return chosen;
}

async function roundEntries(g: G, kinds: string[]) {
  return g.tx
    .select()
    .from(entries)
    .where(
      and(
        eq(entries.roomId, g.room.id),
        eq(entries.round, g.room.round),
        inArray(entries.kind, kinds),
      ),
    );
}

// ---------- loading / saving ----------

async function load(tx: Tx, code: string): Promise<G | null> {
  const [room] = await tx
    .select()
    .from(rooms)
    .where(eq(rooms.code, code.toUpperCase()))
    .for("update");
  if (!room) return null;
  const ps = await tx
    .select()
    .from(playersTable)
    .where(eq(playersTable.roomId, room.id))
    .orderBy(playersTable.id);
  const snapshot = new Map<number, string>();
  ps.forEach((p) => snapshot.set(p.id, JSON.stringify([p.score, p.effects, p.stats, p.isHost])));
  return { tx, room, players: ps, now: Date.now(), snapshot };
}

async function flush(g: G) {
  g.room.updatedAt = new Date();
  await g.tx.update(rooms).set(g.room).where(eq(rooms.id, g.room.id));
  for (const p of g.players) {
    const snap = JSON.stringify([p.score, p.effects, p.stats, p.isHost]);
    if (snap !== g.snapshot.get(p.id)) {
      await g.tx
        .update(playersTable)
        .set({ score: p.score, effects: p.effects, stats: p.stats, isHost: p.isHost })
        .where(eq(playersTable.id, p.id));
    }
  }
}

// ---------- round setup ----------

function startRound(g: G, idx: number) {
  const kind = g.room.plan[idx] as Content["kind"];
  g.room.round = idx;
  g.room.step = 0;
  g.room.roundDelta = {};
  g.room.result = {};

  if (kind === "tap") {
    setContent(g, { kind, startsAt: g.now + TAP_COUNTDOWN_MS, duration: TAP_MS });
    setPhase(g, "play", TAP_COUNTDOWN_MS + TAP_MS);
  } else if (kind === "quiz") {
    const quizIdx = g.room.plan.slice(0, idx).filter((k) => k === "quiz").length;
    const cat = quizIdx === 0 ? "sint" : quizIdx === 1 ? "dutch" : null;
    const allowed = QUIZ.map((q, i) => (cat && q.cat !== cat ? -1 : i)).filter((i) => i >= 0);
    const picks = pickUnused(g, "quiz", QUIZ.length, QUIZ_PER_ROUND, allowed);
    const qs = picks.map((i) => {
      const q = QUIZ[i];
      const opts = shuffle(q.options.map((t, k) => ({ t, correct: k === q.answer })));
      return {
        q: q.q,
        options: opts.map((o) => o.t),
        answer: opts.findIndex((o) => o.correct),
        fact: q.fact,
        cat: q.cat,
      };
    });
    setContent(g, { kind, qs, qi: 0, qStart: g.now });
    setPhase(g, "play", QUIZ_MS);
  } else if (kind === "bluff") {
    const [i] = pickUnused(g, "phrase", PHRASES.length, 1);
    setContent(g, { kind, phrase: PHRASES[i] });
    setPhase(g, "play", WRITE_MS);
  } else {
    const [i] = pickUnused(g, "poem", POEM_PROMPTS.length, 1);
    const ring = shuffle(g.players.map((p) => p.id));
    const targets: Record<string, number> = {};
    ring.forEach((id, k) => {
      targets[String(id)] = ring[(k + 1) % ring.length];
    });
    setContent(g, { kind, promptT: POEM_PROMPTS[i], targets });
    setPhase(g, "play", WRITE_MS);
  }
}

// ---------- scoring ----------

function addDelta(g: G, pid: number, n: number) {
  const d = { ...g.room.roundDelta };
  d[String(pid)] = (d[String(pid)] ?? 0) + n;
  g.room.roundDelta = d;
}

async function endTap(g: G) {
  const rows = await roundEntries(g, ["tap"]);
  const table = [10, 7, 5, 3, 2, 1];
  const sorted = [...rows].sort((a, b) => b.num - a.num);
  const counts: Record<string, number> = {};
  sorted.forEach((r, i) => {
    addDelta(g, r.playerId, table[Math.min(i, table.length - 1)]);
    counts[String(r.playerId)] = r.num;
  });
  g.room.result = { detail: { tap: counts } };
  toResult(g);
}

async function endQuizQuestion(g: G) {
  const c = content(g);
  const qi = c.qi ?? 0;
  const q = c.qs![qi];
  const rows = await roundEntries(g, [`a${qi}`]);
  const picks: Record<string, { choice: number; pts: number }> = {};
  for (const r of rows) {
    const choice = Number(r.value);
    let pts = 0;
    if (choice === q.answer) {
      const frac = Math.max(0, 1 - r.num / QUIZ_MS);
      pts = 3 + Math.round(frac * 2);
      addDelta(g, r.playerId, pts);
    }
    picks[String(r.playerId)] = { choice, pts };
  }
  c.reveal = { answer: q.answer, fact: q.fact, picks };
  setContent(g, c);
  setPhase(g, "reveal", REVEAL_MS);
}

async function endWrite(g: G) {
  const c = content(g);
  const rows = await roundEntries(g, ["write"]);
  const options: VoteOption[] = rows
    .filter((r) => r.value)
    .map((r) => ({
      id: `p${r.playerId}`,
      text: r.value,
      by: r.playerId,
      real: false,
      about: c.targets?.[String(r.playerId)],
    }));
  if (c.kind === "bluff" && c.phrase) {
    options.push({ id: "real", text: c.phrase.meaning, by: null, real: true });
  }
  if (options.length < 2) {
    c.options = options.map((o) => ({ ...o, voters: [] }));
    setContent(g, c);
    g.room.result = { detail: { options: c.options } };
    toResult(g);
    return;
  }
  c.options = shuffle(options);
  setContent(g, c);
  setPhase(g, "vote", VOTE_MS);
}

async function endVote(g: G) {
  const c = content(g);
  const rows = await roundEntries(g, ["vote"]);
  const options = (c.options ?? []).map((o) => ({ ...o, voters: [] as number[] }));
  for (const r of rows) {
    const opt = options.find((o) => o.id === r.value);
    if (!opt || opt.by === r.playerId) continue;
    opt.voters.push(r.playerId);
    if (opt.real) addDelta(g, r.playerId, 4);
    else if (opt.by !== null) addDelta(g, opt.by, c.kind === "bluff" ? 3 : 4);
  }
  c.options = options;
  setContent(g, c);
  g.room.result = { detail: { options } };
  toResult(g);
}

// ---------- result: effects, winner, punishment ----------

type HostileFn = (victim: Player, beneficiary: Player | null) => void;

function hostile(
  g: G,
  victim: Player,
  sender: Player | null,
  fn: HostileFn,
  depth = 0,
): "applied" | "blocked" | "reflected" {
  if (victim.effects.includes("shield")) {
    removeEffect(victim, "shield");
    pushLog(g, "🛡️", narrate("blocked", { name: victim.name }));
    return "blocked";
  }
  if (victim.effects.includes("mirror") && sender && depth === 0 && sender.id !== victim.id) {
    removeEffect(victim, "mirror");
    pushLog(g, "🌀", narrate("reflected", { other: sender.name }));
    hostile(g, sender, victim, fn, 1);
    return "reflected";
  }
  fn(victim, sender);
  return "applied";
}

function toResult(g: G) {
  const isFinale = g.room.round >= g.room.plan.length - 1;
  const deltas: Record<string, { base: number; final: number; notes: string[] }> = {};
  const ineligible = new Set<number>();

  for (const p of g.players) {
    const base = (g.room.roundDelta[String(p.id)] ?? 0) * (isFinale ? 2 : 1);
    let final = base;
    const notes: string[] = [];
    if (isFinale && base > 0) notes.push("finale x2");
    if (p.effects.includes("double")) {
      final = final * 2;
      notes.push("🏎️ turbo x2");
    }
    if (p.effects.includes("halved")) {
      final = Math.ceil(final / 2);
      notes.push("🧂 halved");
    }
    if (p.effects.includes("zak")) {
      ineligible.add(p.id);
      notes.push("🎒 in de zak: no power");
    }
    deltas[String(p.id)] = { base, final, notes };
    addScore(p, final);
    p.effects = p.effects.filter((e) => ["shield", "mirror"].includes(e));
  }

  const act = activePlayers(g);
  const eligible = act.filter((p) => !ineligible.has(p.id) && deltas[String(p.id)].final > 0);
  const maxD = eligible.length ? Math.max(...eligible.map((p) => deltas[String(p.id)].final)) : 0;
  const winner = maxD > 0 ? rnd(eligible.filter((p) => deltas[String(p.id)].final === maxD)) : undefined;
  if (winner) winner.stats = { ...winner.stats, wins: winner.stats.wins + 1 };

  const others = act.filter((p) => p.id !== winner?.id);
  const minD = others.length ? Math.min(...others.map((p) => deltas[String(p.id)].final)) : 0;
  const loser =
    others.length && minD < maxD
      ? rnd(others.filter((p) => deltas[String(p.id)].final === minD))
      : undefined;

  const result: Record<string, unknown> = {
    ...g.room.result,
    deltas,
    winnerId: winner?.id ?? null,
    isFinale,
  };

  if (winner) pushLog(g, "🎅", narrate("winner", { name: winner.name }));

  if (loser && !isFinale && g.players.length >= 2) {
    const pun = rnd(PUNISHMENTS);
    const insult = rnd(insultPool(g));
    const dare = rnd(DARES);
    const curse = g.room.spicy ? rnd(CURSES_SPICY) : null;
    pushLog(
      g,
      pun.emoji,
      narrate("loser", { name: loser.name, insult: insult.nl, insult_en: insult.en.toLowerCase() }),
    );
    const outcome = hostile(g, loser, winner ?? null, (victim) => {
      addScore(victim, pun.delta);
      if (pun.effect) addEffect(victim, pun.effect);
      victim.stats = { ...victim.stats, punished: victim.stats.punished + 1 };
    });
    result.punishment = {
      id: pun.id,
      victimId: loser.id,
      outcome,
      insult,
      dare,
      curse,
    };
  }

  if (winner && !isFinale) {
    const offer = shuffle(POWERS).slice(0, 3).map((p) => p.id);
    result.offer = offer;
  }

  g.room.result = result;
  setPhase(g, "result", RESULT_MS);
}

// ---------- powers ----------

interface ZapOutcome {
  pid: number;
  kind: "applied" | "blocked" | "reflected";
}

function execPower(g: G, power: Power, sender: Player, target: Player | undefined) {
  const outcomes: ZapOutcome[] = [];
  let flip: boolean | null = null;

  const hit = (victim: Player, fn: HostileFn) => {
    sender.stats = { ...sender.stats, hits: sender.stats.hits + 1 };
    const kind = hostile(g, victim, sender, fn);
    outcomes.push({ pid: victim.id, kind });
  };

  switch (power.id) {
    case "zegen":
      addEffect(sender, "shield");
      break;
    case "cruijff":
      addEffect(sender, "mirror");
      break;
    case "turbo":
      addEffect(sender, "double");
      break;
    case "tulp":
      flip = Math.random() < 0.5;
      if (flip) {
        addScore(sender, 6);
        pushLog(g, "🌷", narrate("tulpWin", { name: sender.name }));
      } else {
        addScore(sender, -3);
        pushLog(g, "🌷", narrate("tulpLose", { name: sender.name }));
      }
      break;
    case "bom":
      if (target)
        hit(target, (v, b) => {
          const amt = Math.min(3, v.score);
          v.score -= amt;
          if (b) b.score += amt;
        });
      break;
    case "fiets":
      if (target) hit(target, (v) => addScore(v, -4));
      break;
    case "ijsbad":
      if (target)
        hit(target, (v) => {
          addScore(v, -1);
          addEffect(v, "frozen");
        });
      break;
    case "duik":
      if (target)
        hit(target, (v) => {
          addScore(v, -1);
          addEffect(v, "blur");
        });
      break;
    case "ruil":
      if (target)
        hit(target, (v, b) => {
          if (!b) return;
          const t = v.score;
          v.score = b.score;
          b.score = t;
        });
      break;
    case "kaas":
      for (const other of g.players.filter((p) => p.id !== sender.id)) {
        hit(other, (v, b) => {
          const amt = Math.min(2, v.score);
          v.score -= amt;
          if (b) b.score += amt;
        });
      }
      break;
  }

  g.room.result = {
    ...g.room.result,
    zap: {
      powerId: power.id,
      senderId: sender.id,
      targetId: target?.id ?? null,
      outcomes,
      flip,
    },
  };
  pushLog(g, power.emoji, {
    nl: `${sender.name} gebruikt ${power.name}${target ? ` op ${target.name}` : ""}! ${power.nl}`,
    en: `${sender.name} used ${power.name}${target ? ` on ${target.name}` : ""}!`,
  });
  setPhase(g, "zap", ZAP_MS);
}

async function autoPower(g: G) {
  const res = g.room.result as { winnerId?: number; offer?: string[] };
  const sender = byId(g, res.winnerId);
  if (!sender) return startNext(g);
  const power = POWERS.find((p) => p.id === rnd(res.offer ?? ["zegen"])) ?? POWERS[0];
  const pool = g.players.filter((p) => p.id !== sender.id);
  execPower(g, power, sender, power.needsTarget ? rnd(pool.length ? pool : [sender]) : undefined);
}

async function startNext(g: G) {
  if (g.room.round + 1 >= g.room.plan.length) await toFinal(g);
  else startRound(g, g.room.round + 1);
}

// ---------- finale ----------

async function toFinal(g: G) {
  const ranking = [...g.players].sort((a, b) => b.score - a.score);
  const top = ranking[0];
  const last = ranking.length > 1 ? ranking[ranking.length - 1] : undefined;
  const awards: { title: string; emoji: string; pid: number; note: string }[] = [];
  if (top) awards.push({ title: "Sinterklaas van Amsterdam", emoji: "🎅", pid: top.id, note: "Most pepernoten" });
  const mostWins = [...g.players].sort((a, b) => b.stats.wins - a.stats.wins)[0];
  if (mostWins && mostWins.stats.wins > 0)
    awards.push({ title: "Pakjesheld", emoji: "🎁", pid: mostWins.id, note: `${mostWins.stats.wins} round wins` });
  const mostHits = [...g.players].sort((a, b) => b.stats.hits - a.stats.hits)[0];
  if (mostHits && mostHits.stats.hits > 0)
    awards.push({ title: "Fietsendief", emoji: "🚲", pid: mostHits.id, note: `${mostHits.stats.hits} hostile moves` });
  const mostPun = [...g.players].sort((a, b) => b.stats.punished - a.stats.punished)[0];
  if (mostPun && mostPun.stats.punished > 0)
    awards.push({ title: "Stoutste Kind", emoji: "🌿", pid: mostPun.id, note: `${mostPun.stats.punished} punishments` });
  if (last) awards.push({ title: "Mee naar Spanje", emoji: "🎒", pid: last.id, note: "Fewest pepernoten" });

  if (last) pushLog(g, "🎒", narrate("spain", { name: last.name }));
  pushLog(g, "🎄", narrate("final"));

  g.room.result = {
    ...g.room.result,
    final: {
      ranking: ranking.map((p) => p.id),
      awards,
      spainId: last?.id ?? null,
    },
  };
  setPhase(g, "final", null);

  if (top) {
    await g.tx.insert(hallOfFame).values({
      name: top.name,
      avatar: top.avatar,
      score: top.score,
      playerCount: g.players.length,
    });
  }
}

// ---------- the state machine ----------

async function step(g: G): Promise<boolean> {
  const c = content(g);
  const end = endsAtMs(g);
  const timeUp = end !== null && g.now >= end;
  const act = activePlayers(g);

  switch (g.room.phase) {
    case "play": {
      if (c.kind === "tap") {
        const rows = await roundEntries(g, ["tap"]);
        const all = act.every((p) => rows.some((r) => r.playerId === p.id));
        if (all || (end !== null && g.now >= end + TAP_GRACE_MS)) {
          await endTap(g);
          return true;
        }
        return false;
      }
      if (c.kind === "quiz") {
        const rows = await roundEntries(g, [`a${c.qi ?? 0}`]);
        const all = act.every((p) => rows.some((r) => r.playerId === p.id));
        if (all || timeUp) {
          await endQuizQuestion(g);
          return true;
        }
        return false;
      }
      const rows = await roundEntries(g, ["write"]);
      const all = act.every((p) => rows.some((r) => r.playerId === p.id));
      if (all || timeUp) {
        await endWrite(g);
        return true;
      }
      return false;
    }
    case "reveal": {
      if (!timeUp) return false;
      const qi = (c.qi ?? 0) + 1;
      if (qi < QUIZ_PER_ROUND) {
        c.qi = qi;
        c.qStart = g.now;
        c.reveal = undefined;
        setContent(g, c);
        setPhase(g, "play", QUIZ_MS);
      } else {
        g.room.result = {};
        toResult(g);
      }
      return true;
    }
    case "vote": {
      const rows = await roundEntries(g, ["vote"]);
      const all = act.every((p) => rows.some((r) => r.playerId === p.id));
      if (all || timeUp) {
        await endVote(g);
        return true;
      }
      return false;
    }
    case "result": {
      if (!timeUp) return false;
      const res = g.room.result as { winnerId?: number | null; isFinale?: boolean; offer?: string[] };
      if (res.isFinale || !res.winnerId || !res.offer) {
        await startNext(g);
      } else {
        setPhase(g, "power", POWER_MS);
      }
      return true;
    }
    case "power": {
      if (!timeUp) return false;
      await autoPower(g);
      return true;
    }
    case "zap": {
      if (!timeUp) return false;
      await startNext(g);
      return true;
    }
    default:
      return false;
  }
}

async function advance(g: G) {
  for (let i = 0; i < 6; i++) {
    const changed = await step(g);
    if (!changed) break;
  }
}

// ---------- public API ----------

export async function createRoom(input: {
  name: string;
  avatar: string;
  spicy: boolean;
  totalRounds: number;
}): Promise<{ code: string; token: string }> {
  const name = cleanName(input.name);
  if (!name) throw new Error("Name required");
  const token = crypto.randomUUID();
  return db.transaction(async (tx) => {
    let code = genCode();
    for (let i = 0; i < 20; i++) {
      const [exists] = await tx.select({ id: rooms.id }).from(rooms).where(eq(rooms.code, code));
      if (!exists) break;
      code = genCode();
    }
    const total = input.totalRounds === 5 ? 5 : 8;
    const [room] = await tx
      .insert(rooms)
      .values({ code, spicy: !!input.spicy, totalRounds: total, plan: total === 5 ? PLAN_5 : PLAN_8 })
      .returning();
    await tx.insert(playersTable).values({
      roomId: room.id,
      token,
      name,
      avatar: AVATARS.includes(input.avatar) ? input.avatar : AVATARS[0],
      isHost: true,
    });
    return { code, token };
  });
}

export async function joinRoom(
  codeIn: string,
  input: { name: string; avatar: string },
): Promise<{ code: string; token: string } | { error: string }> {
  return db.transaction(async (tx) => {
    const g = await load(tx, codeIn);
    if (!g) return { error: "Room not found" };
    if (g.room.phase !== "lobby") return { error: "Game already started" };
    if (g.players.length >= 10) return { error: "Room is full (max 10)" };
    let name = cleanName(input.name);
    if (!name) return { error: "Name required" };
    if (g.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      name = cleanName(`${name.slice(0, 11)} ${g.players.length + 1}`);
    }
    const used = new Set(g.players.map((p) => p.avatar));
    const avatar = AVATARS.includes(input.avatar) && !used.has(input.avatar)
      ? input.avatar
      : AVATARS.find((a) => !used.has(a)) ?? AVATARS[0];
    const token = crypto.randomUUID();
    await tx.insert(playersTable).values({ roomId: g.room.id, token, name, avatar });
    return { code: g.room.code, token };
  });
}

export type Action =
  | { type: "start" }
  | { type: "skip" }
  | { type: "restart" }
  | { type: "tap"; count: number }
  | { type: "answer"; choice: number }
  | { type: "write"; text: string }
  | { type: "vote"; optionId: string }
  | { type: "pick"; powerId: string; targetId?: number }
  | { type: "spicy"; value: boolean };

export async function getView(codeIn: string, token: string, action?: Action) {
  return db.transaction(async (tx) => {
    const g = await load(tx, codeIn);
    if (!g) return { error: "Room not found", status: 404 as const };
    const me = g.players.find((p) => p.token === token);
    if (!me) return { error: "Not in this room", status: 403 as const };

    await tx.update(playersTable).set({ lastSeen: new Date() }).where(eq(playersTable.id, me.id));
    me.lastSeen = new Date(g.now);

    let actionError: string | null = null;
    if (action) actionError = await handleAction(g, me, action);

    await advance(g);
    await flush(g);

    return { status: 200 as const, view: await buildView(g, me), actionError };
  });
}

async function handleAction(g: G, me: Player, a: Action): Promise<string | null> {
  const c = content(g);
  const phase = g.room.phase;
  const insertEntry = async (kind: string, value: string, num: number) => {
    await g.tx
      .insert(entries)
      .values({ roomId: g.room.id, round: g.room.round, playerId: me.id, kind, value, num })
      .onConflictDoNothing();
  };

  switch (a.type) {
    case "start": {
      if (!me.isHost || phase !== "lobby") return "Only the host can start";
      if (g.players.length < 2) return "Need at least 2 players";
      pushLog(g, "🚢", narrate("start"));
      startRound(g, 0);
      return null;
    }
    case "spicy": {
      if (!me.isHost || phase !== "lobby") return null;
      g.room.spicy = !!a.value;
      return null;
    }
    case "skip": {
      if (!me.isHost) return null;
      if (["result", "zap", "reveal"].includes(phase)) g.room.phaseEndsAt = new Date(g.now - 1);
      return null;
    }
    case "restart": {
      if (!me.isHost || phase !== "final") return null;
      await g.tx.delete(entries).where(eq(entries.roomId, g.room.id));
      for (const p of g.players) {
        p.score = 0;
        p.effects = [];
        p.stats = { wins: 0, hits: 0, punished: 0 };
      }
      g.room.round = 0;
      g.room.step = 0;
      g.room.log = [];
      g.room.usedContent = {};
      g.room.result = {};
      g.room.content = {};
      g.room.roundDelta = {};
      setPhase(g, "lobby", null);
      return null;
    }
    case "tap": {
      if (phase !== "play" || c.kind !== "tap") return null;
      await insertEntry("tap", "", Math.max(0, Math.min(250, Math.floor(a.count || 0))));
      return null;
    }
    case "answer": {
      if (phase !== "play" || c.kind !== "quiz") return null;
      const elapsed = Math.max(0, Math.min(QUIZ_MS, g.now - (c.qStart ?? g.now)));
      await insertEntry(`a${c.qi ?? 0}`, String(Math.floor(a.choice)), elapsed);
      return null;
    }
    case "write": {
      if (phase !== "play" || (c.kind !== "bluff" && c.kind !== "poem")) return null;
      const text = cleanText(a.text ?? "", 140);
      if (!text) return "Write something!";
      await insertEntry("write", text, 0);
      return null;
    }
    case "vote": {
      if (phase !== "vote") return null;
      const opt = c.options?.find((o) => o.id === a.optionId);
      if (!opt) return "Unknown option";
      if (opt.by === me.id) return "You cannot vote for your own";
      await insertEntry("vote", opt.id, 0);
      return null;
    }
    case "pick": {
      if (phase !== "power") return null;
      const res = g.room.result as { winnerId?: number; offer?: string[] };
      if (res.winnerId !== me.id) return "Not your pick";
      if (!res.offer?.includes(a.powerId)) return "Not offered";
      const power = POWERS.find((p) => p.id === a.powerId);
      if (!power) return "Unknown power";
      let target: Player | undefined;
      if (power.needsTarget) {
        target = byId(g, a.targetId);
        if (!target || target.id === me.id) return "Pick a target";
      }
      execPower(g, power, me, target);
      return null;
    }
  }
  return null;
}

async function buildView(g: G, me: Player) {
  const c = content(g);
  const phase = g.room.phase;
  const kindNow = g.room.plan[g.room.round] ?? null;

  let submittedKinds: string[] = [];
  if (phase === "play") {
    submittedKinds = c.kind === "tap" ? ["tap"] : c.kind === "quiz" ? [`a${c.qi ?? 0}`] : ["write"];
  } else if (phase === "vote") {
    submittedKinds = ["vote"];
  }
  const submitted = new Set<number>();
  if (submittedKinds.length) {
    const rows = await roundEntries(g, submittedKinds);
    rows.forEach((r) => submitted.add(r.playerId));
  }

  // sanitize content
  let pub: Record<string, unknown> = {};
  if (phase !== "lobby" && c.kind) {
    pub = { kind: c.kind };
    if (c.kind === "tap") {
      pub.startsAt = c.startsAt;
      pub.duration = c.duration;
    } else if (c.kind === "quiz") {
      const qi = c.qi ?? 0;
      const q = c.qs?.[qi];
      pub.qi = qi;
      pub.total = QUIZ_PER_ROUND;
      pub.qStart = c.qStart;
      if (q) {
        pub.q = q.q;
        pub.options = q.options;
        pub.cat = q.cat;
      }
      if (phase === "reveal" && c.reveal) pub.reveal = c.reveal;
      if (phase === "play") {
        const rows = await roundEntries(g, [`a${qi}`]);
        const mine = rows.find((r) => r.playerId === me.id);
        pub.myChoice = mine ? Number(mine.value) : null;
      }
    } else if (c.kind === "bluff") {
      pub.nl = c.phrase?.nl;
      pub.literal = c.phrase?.literal;
      if (phase === "result" || phase === "power" || phase === "zap") pub.meaning = c.phrase?.meaning;
    } else if (c.kind === "poem") {
      const tid = c.targets?.[String(me.id)];
      const target = byId(g, tid);
      pub.prompt = (c.promptT ?? "").replace("{target}", target?.name ?? "someone");
      pub.targetId = tid;
    }
    if (phase === "vote") {
      pub.options = (c.options ?? []).map((o) => ({
        id: o.id,
        text: o.text,
        mine: o.by === me.id,
        about: o.about ? byId(g, o.about)?.name : undefined,
      }));
      if (c.kind === "bluff") pub.nl = c.phrase?.nl;
    }
  }

  const resultOut: Record<string, unknown> | null =
    ["result", "power", "zap", "final"].includes(phase) ? { ...g.room.result } : null;
  if (resultOut && phase === "result" && g.room.result) {
    // hide the power offer from non-winners
    const w = (g.room.result as { winnerId?: number }).winnerId;
    if (w !== me.id) delete resultOut.offer;
  }
  if (resultOut && phase === "zap") delete resultOut.offer;

  return {
    serverNow: g.now,
    code: g.room.code,
    phase,
    round: g.room.round,
    totalRounds: g.room.plan.length || g.room.totalRounds,
    kind: kindNow,
    spicy: g.room.spicy,
    endsAt: endsAtMs(g),
    content: pub,
    result: resultOut,
    log: g.room.log.slice(-14),
    me: {
      id: me.id,
      name: me.name,
      avatar: me.avatar,
      isHost: me.isHost,
      score: me.score,
      effects: me.effects,
      submitted: submitted.has(me.id),
    },
    players: g.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      score: p.score,
      isHost: p.isHost,
      effects: p.effects,
      active: isActive(g, p),
      submitted: submitted.has(p.id),
      stats: p.stats,
    })),
  };
}

export async function getHall() {
  const rows = await db.select().from(hallOfFame);
  return rows.sort((a, b) => b.score - a.score).slice(0, 8);
}
