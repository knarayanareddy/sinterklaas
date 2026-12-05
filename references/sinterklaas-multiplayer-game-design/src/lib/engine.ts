import { db } from "@/db";
import { rooms, players, submissions, events } from "@/db/schema";
import { and, asc, desc, eq } from "drizzle-orm";
import {
  AVATARS,
  CARDS,
  ROUND_META,
  STOPS,
  type Boost,
  type CardId,
  type EventView,
  type PlayerView,
  type PublicRound,
  type RoomMeta,
  type RoundData,
  type RoundResult,
  type RoundResultRow,
  type RoundType,
  type StateView,
} from "./shared";
import { EXCLAMATIONS, NICKNAMES, PUNISHMENTS, QUESTIONS, RHYMES } from "./content";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Room = typeof rooms.$inferSelect;
type Player = typeof players.$inferSelect;
type Sub = typeof submissions.$inferSelect;

export class GameError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const SEQ: Record<number, RoundType[]> = {
  4: ["quiz", "tap", "quiz", "poem"],
  6: ["quiz", "tap", "poem", "quiz", "tap", "poem"],
  8: ["quiz", "tap", "poem", "quiz", "tap", "poem", "quiz", "poem"],
};
const CARD_IDS = Object.keys(CARDS) as CardId[];
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const INTRO_MS = 6000;
const RESULTS_MS = 26000;
const VOTE_MS = 30000;
const STALE_MS = 15000;
const MAX_PLAYERS = 12;

const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
const freshMeta = (): RoomMeta => ({
  usedQuestions: [],
  usedTargets: [],
  usedRhymes: [],
  usedPunishments: [],
});
const stopFor = (i: number, n: number) =>
  Math.round((i * (STOPS.length - 1)) / Math.max(1, n - 1));

function cleanName(raw: unknown): string {
  const s = String(raw ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, 14);
  if (!s) throw new GameError("Give yourself a name, kaaskop!");
  return s;
}

async function log(tx: Tx, code: string, kind: string, text: string) {
  await tx.insert(events).values({ roomCode: code, kind, text, at: Date.now() });
}
async function getPlayers(tx: Tx, code: string): Promise<Player[]> {
  return tx.select().from(players).where(eq(players.roomCode, code)).orderBy(asc(players.joinedAt));
}
async function getSubs(tx: Tx, room: Room, kind?: string): Promise<Sub[]> {
  const rows = await tx
    .select()
    .from(submissions)
    .where(and(eq(submissions.roomCode, room.code), eq(submissions.roundIndex, room.roundIndex)));
  return kind ? rows.filter((r) => r.kind === kind) : rows;
}
async function setRoom(tx: Tx, room: Room, patch: Partial<Room>) {
  await tx.update(rooms).set(patch).where(eq(rooms.code, room.code));
  Object.assign(room, patch);
}
async function setPlayer(tx: Tx, p: Player, patch: Partial<Player>) {
  await tx.update(players).set(patch).where(eq(players.id, p.id));
  Object.assign(p, patch);
}
async function giveCard(tx: Tx, p: Player, card: CardId) {
  if (p.hand.length >= 4) return false;
  await setPlayer(tx, p, { hand: [...p.hand, card] });
  return true;
}
function mergeBoost(cur: Boost, incoming: Boost): Boost {
  if (cur === "none" || cur === incoming) return incoming;
  return "none";
}
function exclaim(spice: number) {
  const e = pick(EXCLAMATIONS.filter((x) => x.s <= spice));
  return `${e.nl} (${e.en})`;
}
function pickPunishment(room: Room): string {
  const meta = room.meta;
  let pool = PUNISHMENTS.map((_, i) => i).filter(
    (i) => PUNISHMENTS[i].s <= room.spice && !meta.usedPunishments.includes(i),
  );
  if (!pool.length) {
    pool = PUNISHMENTS.map((_, i) => i).filter((i) => PUNISHMENTS[i].s <= room.spice);
    meta.usedPunishments = [];
  }
  const i = pick(pool);
  meta.usedPunishments = [...meta.usedPunishments, i];
  return PUNISHMENTS[i].t;
}

// ---------------- Lifecycle ----------------
export async function createRoom(nameRaw: unknown, avatarRaw: unknown) {
  const name = cleanName(nameRaw);
  const avatar = AVATARS.includes(String(avatarRaw)) ? String(avatarRaw) : AVATARS[0];
  const pid = crypto.randomUUID();
  const now = Date.now();
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join("");
    const ok = await db.transaction(async (tx) => {
      const exists = await tx.select().from(rooms).where(eq(rooms.code, code));
      if (exists.length) return false;
      await tx.insert(rooms).values({ code, hostId: pid, createdAt: now, meta: freshMeta() });
      await tx.insert(players).values({
        id: pid,
        roomCode: code,
        name,
        avatar,
        lastSeen: now,
        joinedAt: now,
      });
      await log(tx, code, "info", `🎅 ${name} opened the Pakjesboot. Hohoho!`);
      return true;
    });
    if (ok) return { code, playerId: pid };
  }
  throw new GameError("Could not create room, try again", 500);
}

export async function joinRoom(codeRaw: string, nameRaw: unknown, avatarRaw: unknown) {
  const code = codeRaw.toUpperCase();
  const name = cleanName(nameRaw);
  const avatar = AVATARS.includes(String(avatarRaw)) ? String(avatarRaw) : AVATARS[1];
  return db.transaction(async (tx) => {
    const [room] = await tx.select().from(rooms).where(eq(rooms.code, code)).for("update");
    if (!room) throw new GameError("No such room. Check the code!", 404);
    const ps = await getPlayers(tx, code);
    if (ps.length >= MAX_PLAYERS) throw new GameError("The boat is full (12 max)");
    if (ps.some((p) => p.name.toLowerCase() === name.toLowerCase()))
      throw new GameError("That name is taken. Be original, mafkees!");
    const pid = crypto.randomUUID();
    const now = Date.now();
    await tx.insert(players).values({ id: pid, roomCode: code, name, avatar, lastSeen: now, joinedAt: now });
    await log(tx, code, "info", `${avatar} ${name} boarded the boat. Welkom aan boord!`);
    return { code, playerId: pid };
  });
}

export async function getState(codeRaw: string, pid: string): Promise<StateView | null> {
  const code = codeRaw.toUpperCase();
  return db.transaction(async (tx) => {
    const [room] = await tx.select().from(rooms).where(eq(rooms.code, code)).for("update");
    if (!room) return null;
    const ps = await getPlayers(tx, code);
    const me = ps.find((p) => p.id === pid);
    if (!me) throw new GameError("You're not on this boat", 403);
    await setPlayer(tx, me, { lastSeen: Date.now() });
    await tick(tx, room);
    return buildView(tx, room, pid);
  });
}

// ---------------- State machine ----------------
async function startRound(tx: Tx, room: Room, ps: Player[]) {
  const idx = room.roundIndex + 1;
  const seq = SEQ[room.totalRounds] ?? SEQ[6];
  const type = seq[idx];
  const rm = ROUND_META[type];
  const meta: RoomMeta = { ...room.meta };
  const round: RoundData = {
    type,
    title: rm.title,
    subtitle: rm.subtitle,
    blurb: rm.blurb,
    stopIdx: stopFor(idx, seq.length),
    multiplier: idx === seq.length - 1 ? 2 : 1,
    playSeconds: rm.seconds,
  };
  if (type === "quiz") {
    let pool = QUESTIONS.map((_, i) => i).filter((i) => !meta.usedQuestions.includes(i));
    if (!pool.length) pool = QUESTIONS.map((_, i) => i);
    const qi = pick(pool);
    meta.usedQuestions = [...meta.usedQuestions, qi];
    const Q = QUESTIONS[qi];
    const opts = shuffle([Q.a, ...Q.w]);
    round.question = { category: Q.c, q: Q.q, options: opts, answer: opts.indexOf(Q.a), fact: Q.f };
  } else if (type === "tap") {
    round.tapEmoji = pick(["🍪", "🌰", "🍬", "🧁"]);
  } else {
    let pool = ps.filter((p) => !meta.usedTargets.includes(p.id));
    if (!pool.length) {
      pool = ps;
      meta.usedTargets = [];
    }
    const target = pick(pool);
    meta.usedTargets = [...meta.usedTargets, target.id];
    round.targetId = target.id;
    let rp = RHYMES.map((_, i) => i).filter((i) => !meta.usedRhymes.includes(i));
    if (!rp.length) {
      rp = RHYMES.map((_, i) => i);
      meta.usedRhymes = [];
    }
    const ri = pick(rp);
    meta.usedRhymes = [...meta.usedRhymes, ri];
    round.rhyme = { word: RHYMES[ri].w, hints: RHYMES[ri].h };
  }
  await setRoom(tx, room, {
    roundIndex: idx,
    round,
    meta,
    phase: "intro",
    phaseEndsAt: Date.now() + INTRO_MS,
  });
  const stop = STOPS[round.stopIdx];
  await log(tx, room.code, "round", `${stop.emoji} Stop ${idx + 1}/${seq.length}: ${stop.nl} — ${round.title}`);
}

async function tick(tx: Tx, room: Room) {
  if (room.phase === "lobby" || room.phase === "finale" || !room.round) return;
  const now = Date.now();
  const endsAt = room.phaseEndsAt ?? 0;
  const ps = await getPlayers(tx, room.code);
  const connected = ps.filter((p) => now - p.lastSeen < STALE_MS);
  const round = room.round;

  if (room.phase === "intro") {
    if (now >= endsAt) {
      round.startedAt = now;
      const grace = round.type === "tap" ? 3500 : 1500;
      await setRoom(tx, room, {
        round,
        phase: "play",
        phaseEndsAt: now + round.playSeconds * 1000 + grace,
      });
    }
    return;
  }

  if (room.phase === "play") {
    const subs = await getSubs(tx, room, "answer");
    const eligible = connected.filter((p) => !(round.type === "poem" && p.id === round.targetId));
    const allDone = eligible.length > 0 && eligible.every((p) => subs.some((s) => s.playerId === p.id));
    if (allDone || now >= endsAt) {
      if (round.type === "poem") {
        const poems = shuffle(
          subs
            .filter((s) => typeof s.payload.text === "string" && s.playerId !== round.targetId)
            .map((s) => ({ author: s.playerId, text: String(s.payload.text) })),
        );
        if (poems.length >= 2) {
          round.poems = poems;
          await setRoom(tx, room, { round, phase: "vote", phaseEndsAt: now + VOTE_MS });
          return;
        }
        round.poems = poems;
      }
      await scoreRound(tx, room, ps);
    }
    return;
  }

  if (room.phase === "vote") {
    const votes = await getSubs(tx, room, "vote");
    const allDone = connected.length > 0 && connected.every((p) => votes.some((v) => v.playerId === p.id));
    if (allDone || now >= endsAt) await scoreRound(tx, room, ps);
    return;
  }

  if (room.phase === "results") {
    if (now >= endsAt) await nextRound(tx, room, ps);
  }
}

async function nextRound(tx: Tx, room: Room, ps: Player[]) {
  if (room.roundIndex + 1 >= room.totalRounds) {
    await setRoom(tx, room, { phase: "finale", phaseEndsAt: null });
    await log(tx, room.code, "info", "🎁 Pakjesavond! The boat has docked at De Dam.");
  } else {
    await startRound(tx, room, ps);
  }
}

async function scoreRound(tx: Tx, room: Room, ps: Player[]) {
  const round = room.round!;
  const now = Date.now();
  const answers = await getSubs(tx, room, "answer");
  const votes = await getSubs(tx, room, "vote");
  const base = new Map<string, { base: number; note: string }>();
  for (const p of ps) {
    base.set(p.id, {
      base: 0,
      note: round.type === "poem" && p.id === round.targetId ? "The victim 🎯" : "Asleep 😴",
    });
  }
  const result: RoundResult = { rows: [] };

  if (round.type === "quiz" && round.question) {
    const q = round.question;
    const total = round.playSeconds * 1000;
    for (const s of answers) {
      const correct = Number(s.payload.choice) === q.answer;
      const el = Math.min(total, Math.max(0, s.at - (round.startedAt ?? s.at)));
      base.set(s.playerId, {
        base: correct ? 10 + Math.round(5 * (1 - el / total)) : 0,
        note: correct ? `Correct in ${(el / 1000).toFixed(1)}s` : "Wrong 💀",
      });
    }
    result.correctText = q.options[q.answer];
    result.fact = q.fact;
  } else if (round.type === "tap") {
    const counts = answers.map((s) => ({
      pid: s.playerId,
      n: Math.max(0, Math.min(Math.floor(Number(s.payload.count)) || 0, 14 * round.playSeconds)),
    }));
    const max = Math.max(1, ...counts.map((c) => c.n));
    for (const c of counts) {
      base.set(c.pid, { base: Math.round((10 * c.n) / max), note: `${c.n} ${round.tapEmoji ?? "🍪"}` });
    }
  } else if (round.type === "poem") {
    const poems = round.poems ?? [];
    const tally = poems.map(() => 0);
    for (const v of votes) {
      const i = Number(v.payload.idx);
      if (poems[i] && poems[i].author !== v.playerId) tally[i]++;
    }
    const top = Math.max(0, ...tally);
    poems.forEach((poem, i) => {
      if (poems.length === 1) {
        base.set(poem.author, { base: 5, note: "Only poem. Wins by default" });
      } else {
        const win = top > 0 && tally[i] === top;
        base.set(poem.author, {
          base: tally[i] * 3 + (win ? 4 : 0),
          note: `${tally[i]} vote${tally[i] === 1 ? "" : "s"}${win ? " · 🏆 best poem" : ""}`,
        });
      }
    });
    result.poems = poems.map((p, i) => ({ text: p.text, authorId: p.author, votes: tally[i] }));
  }

  const rows: RoundResultRow[] = [];
  for (const p of ps) {
    const b = base.get(p.id)!;
    let d = b.base * round.multiplier;
    let note = b.note;
    if (round.multiplier > 1 && b.base > 0) note += ` · 🎁 ×${round.multiplier}`;
    if (p.boost === "double" && d > 0) {
      d *= 2;
      note += " · 👑 ×2";
    } else if (p.boost === "half" && d > 0) {
      d = Math.floor(d / 2);
      note += " · 💦 ½";
    }
    rows.push({ pid: p.id, base: b.base, delta: d, note });
  }
  for (const p of ps) {
    const r = rows.find((x) => x.pid === p.id)!;
    await setPlayer(tx, p, { score: p.score + r.delta, boost: "none" });
  }
  rows.sort((a, b) => b.delta - a.delta);
  result.rows = rows;

  const hi = rows[0]?.delta ?? 0;
  const lo = rows[rows.length - 1]?.delta ?? 0;
  const nameOf = (id: string) => ps.find((p) => p.id === id)?.name ?? "?";

  if (hi > 0) {
    const w = ps.find((p) => p.id === rows[0].pid)!;
    result.winnerId = w.id;
    const card = pick(CARD_IDS);
    if (await giveCard(tx, w, card)) result.rewardCard = card;
    await log(tx, room.code, "win", `🏆 ${w.name} wins ${round.title}! (+${hi})`);
  }
  if (ps.length >= 2 && lo < hi) {
    const losers = rows.filter((r) => r.delta === lo).map((r) => ps.find((p) => p.id === r.pid)!);
    const l = pick(losers);
    const text = pickPunishment(room);
    result.loserId = l.id;
    result.punishment = text;
    await setPlayer(tx, l, { punishment: text, punishCount: l.punishCount + 1 });
    const card = pick(CARD_IDS);
    if (await giveCard(tx, l, card)) result.loserCard = card;
    await log(tx, room.code, "punish", `🌿 ${nameOf(l.id)} gets de Roe! ${exclaim(room.spice)}`);
  }

  await setRoom(tx, room, {
    round: { ...round, result },
    meta: room.meta,
    phase: "results",
    phaseEndsAt: now + RESULTS_MS,
  });
}

// ---------------- Actions ----------------
export type Action =
  | { type: "settings"; spice?: number; rounds?: number }
  | { type: "start" }
  | { type: "restart" }
  | { type: "skip" }
  | { type: "leave" }
  | { type: "submit"; choice?: number; count?: number; text?: string }
  | { type: "vote"; idx: number }
  | { type: "card"; card: CardId; target?: string }
  | { type: "punish_done" };

export async function act(codeRaw: string, pid: string, a: Action): Promise<StateView | null> {
  const code = codeRaw.toUpperCase();
  return db.transaction(async (tx) => {
    const [room] = await tx.select().from(rooms).where(eq(rooms.code, code)).for("update");
    if (!room) throw new GameError("No such room", 404);
    const ps = await getPlayers(tx, code);
    const me = ps.find((p) => p.id === pid);
    if (!me) throw new GameError("You're not on this boat", 403);
    await setPlayer(tx, me, { lastSeen: Date.now() });
    await tick(tx, room);
    const isHost = room.hostId === pid;
    const now = Date.now();

    switch (a.type) {
      case "settings": {
        if (!isHost || room.phase !== "lobby") throw new GameError("Only the host can do that", 403);
        const patch: Partial<Room> = {};
        if (a.spice === 1 || a.spice === 2) patch.spice = a.spice;
        if (a.rounds && SEQ[a.rounds]) patch.totalRounds = a.rounds;
        await setRoom(tx, room, patch);
        break;
      }
      case "start": {
        if (!isHost) throw new GameError("Only the host can start", 403);
        if (room.phase !== "lobby") throw new GameError("Already sailing");
        if (ps.length < 2) throw new GameError("You need at least 2 players. Lonely Piet!");
        await tx.delete(submissions).where(eq(submissions.roomCode, code));
        await tx.delete(events).where(eq(events.roomCode, code));
        for (const p of ps) {
          await setPlayer(tx, p, { score: 0, hand: [], boost: "none", shield: false, punishment: null, nickname: null, nicknameEn: null, punishCount: 0, stealCount: 0 });
        }
        await setRoom(tx, room, { roundIndex: -1, round: null, meta: freshMeta() });
        await log(tx, code, "info", "🚢 De stoomboot vertrekt uit Spanje! Zie ginds komt de stoomboot...");
        await startRound(tx, room, ps);
        break;
      }
      case "restart": {
        if (!isHost || room.phase !== "finale") throw new GameError("Only the host can do that", 403);
        for (const p of ps) {
          await setPlayer(tx, p, { score: 0, hand: [], boost: "none", shield: false, punishment: null, nickname: null, nicknameEn: null });
        }
        await tx.delete(submissions).where(eq(submissions.roomCode, code));
        await setRoom(tx, room, { phase: "lobby", roundIndex: -1, round: null, phaseEndsAt: null, meta: freshMeta() });
        await log(tx, code, "info", "🔁 Back in the lobby. Nog een keertje!");
        break;
      }
      case "skip": {
        if (!isHost) throw new GameError("Only the host can skip", 403);
        if (["intro", "play", "vote", "results"].includes(room.phase)) {
          await setRoom(tx, room, { phaseEndsAt: now - 1 });
          await tick(tx, room);
        }
        break;
      }
      case "leave": {
        await tx.delete(players).where(eq(players.id, pid));
        const rest = ps.filter((p) => p.id !== pid);
        if (!rest.length) {
          await tx.delete(submissions).where(eq(submissions.roomCode, code));
          await tx.delete(events).where(eq(events.roomCode, code));
          await tx.delete(rooms).where(eq(rooms.code, code));
          return null;
        }
        if (isHost) await setRoom(tx, room, { hostId: rest[0].id });
        await log(tx, code, "info", `👋 ${me.name} jumped off the boat.`);
        return null;
      }
      case "submit": {
        if (room.phase !== "play" || !room.round) throw new GameError("Too late!");
        const round = room.round;
        let payload: Record<string, unknown>;
        if (round.type === "quiz") {
          const c = Math.floor(Number(a.choice));
          if (!(c >= 0 && c <= 3)) throw new GameError("Bad choice");
          payload = { choice: c };
        } else if (round.type === "tap") {
          payload = { count: Math.max(0, Math.floor(Number(a.count)) || 0) };
        } else {
          if (pid === round.targetId) throw new GameError("You're the victim. Sit tight!");
          const text = String(a.text ?? "").replace(/[<>]/g, "").trim().slice(0, 220);
          if (text.length < 3) throw new GameError("Write a bit more, you lazy Piet");
          payload = { text };
        }
        await tx
          .insert(submissions)
          .values({ roomCode: code, roundIndex: room.roundIndex, playerId: pid, kind: "answer", payload, at: now })
          .onConflictDoNothing();
        await tick(tx, room);
        break;
      }
      case "vote": {
        if (room.phase !== "vote" || !room.round?.poems) throw new GameError("Not voting now");
        const poem = room.round.poems[a.idx];
        if (!poem) throw new GameError("No such poem");
        if (poem.author === pid) throw new GameError("No voting for yourself, ijdeltuit!");
        await tx
          .insert(submissions)
          .values({ roomCode: code, roundIndex: room.roundIndex, playerId: pid, kind: "vote", payload: { idx: a.idx }, at: now })
          .onConflictDoNothing();
        await tick(tx, room);
        break;
      }
      case "punish_done": {
        if (!me.punishment) break;
        await setPlayer(tx, me, { punishment: null, score: me.score + 1 });
        await log(tx, code, "info", `✅ ${me.name} survived de Roe and earned +1 for being a good sport.`);
        break;
      }
      case "card": {
        if (room.phase === "lobby" || room.phase === "finale") throw new GameError("Wait for the game!");
        const def = CARDS[a.card];
        if (!def || !me.hand.includes(a.card)) throw new GameError("You don't have that card");
        let target: Player = me;
        if (def.targeted) {
          const t = ps.find((p) => p.id === a.target);
          if (!t || t.id === me.id) throw new GameError("Pick someone else to torment");
          target = t;
        }
        const hand = [...me.hand];
        hand.splice(hand.indexOf(a.card), 1);
        await setPlayer(tx, me, { hand });
        const ex = exclaim(room.spice);
        if (def.targeted && target.shield) {
          await setPlayer(tx, target, { shield: false });
          await log(tx, code, "block", `🧇 ${target.name}'s Stroopwafel Schild blocked ${me.name}'s ${def.name}! ${ex}`);
          break;
        }
        switch (a.card) {
          case "fiets": {
            const steal = Math.min(3, target.score);
            await setPlayer(tx, target, { score: target.score - steal });
            await setPlayer(tx, me, { score: me.score + steal, stealCount: me.stealCount + 1 });
            await log(tx, code, "attack", `🚲 ${me.name} stole ${steal} points from ${target.name}! "${def.nl}" ${ex}`);
            break;
          }
          case "tulp": {
            const a1 = me.score;
            const b1 = target.score;
            await setPlayer(tx, me, { score: b1 });
            await setPlayer(tx, target, { score: a1 });
            await log(tx, code, "attack", `🌷 Tulpenmanie! ${me.name} (${b1}) and ${target.name} (${a1}) swapped scores. ${ex}`);
            break;
          }
          case "roe": {
            const text = pickPunishment(room);
            await setRoom(tx, room, { meta: room.meta });
            await setPlayer(tx, target, {
              punishment: text,
              score: Math.max(0, target.score - 2),
              punishCount: target.punishCount + 1,
            });
            await log(tx, code, "attack", `🌿 ${me.name} gave ${target.name} de Roe (−2)! ${ex}`);
            break;
          }
          case "kaas": {
            const n = pick(NICKNAMES.filter((x) => x.s <= room.spice && x.nl !== target.nickname));
            await setPlayer(tx, target, { nickname: n.nl, nicknameEn: n.en });
            await log(tx, code, "attack", `🧀 ${me.name} branded ${target.name} as "${n.nl}" (${n.en}). ${ex}`);
            break;
          }
          case "gracht": {
            await setPlayer(tx, target, { boost: mergeBoost(target.boost, "half") });
            await log(tx, code, "attack", `💦 Plons! ${me.name} pushed ${target.name} in the gracht. Next points halved. ${ex}`);
            break;
          }
          case "schild": {
            await setPlayer(tx, me, { shield: true });
            await log(tx, code, "power", `🧇 ${me.name} is wrapped in a Stroopwafel Schild.`);
            break;
          }
          case "goud": {
            await setPlayer(tx, me, { boost: mergeBoost(me.boost, "double") });
            await log(tx, code, "power", `👑 ${me.name} enters the Gouden Eeuw: next round points ×2!`);
            break;
          }
          case "regen": {
            await setPlayer(tx, me, { score: me.score + 4 });
            await log(tx, code, "power", `🌧️ Pepernotenregen! ${me.name} gets +4 points.`);
            break;
          }
        }
        break;
      }
    }
    return buildView(tx, room, pid);
  });
}

// ---------------- View ----------------
async function buildView(tx: Tx, room: Room, pid: string): Promise<StateView> {
  const now = Date.now();
  const ps = await getPlayers(tx, room.code);
  const subs = room.round ? await getSubs(tx, room) : [];
  const kind = room.phase === "vote" ? "vote" : "answer";
  const round = room.round;

  const evs = await tx
    .select()
    .from(events)
    .where(eq(events.roomCode, room.code))
    .orderBy(desc(events.id))
    .limit(25);

  const playersView: PlayerView[] = ps.map((p) => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    score: p.score,
    nickname: p.nickname,
    nicknameEn: p.nicknameEn,
    shield: p.shield,
    boost: p.boost,
    handCount: p.hand.length,
    punishCount: p.punishCount,
    stealCount: p.stealCount,
    punishment: p.punishment,
    connected: now - p.lastSeen < STALE_MS,
    isHost: p.id === room.hostId,
    done:
      room.phase === "play" || room.phase === "vote"
        ? (round?.type === "poem" && room.phase === "play" && p.id === round.targetId) ||
          subs.some((s) => s.playerId === p.id && s.kind === kind)
        : false,
  }));

  const me = ps.find((p) => p.id === pid)!;
  const mine = subs.find((s) => s.playerId === pid && s.kind === kind);

  let pub: PublicRound | null = null;
  if (round) {
    const { question, poems, ...rest } = round;
    pub = { ...rest };
    if (question) {
      pub.question = { category: question.category, q: question.q, options: question.options };
      if (room.phase === "results" || room.phase === "finale") {
        pub.question.answer = question.answer;
        pub.question.fact = question.fact;
      }
    }
    if (room.phase === "vote" && poems) {
      pub.votePoems = poems.map((p, i) => ({ idx: i, text: p.text, mine: p.author === pid }));
    }
  }

  return {
    now,
    code: room.code,
    phase: room.phase as StateView["phase"],
    roundIndex: room.roundIndex,
    totalRounds: room.totalRounds,
    spice: room.spice,
    phaseEndsAt: room.phaseEndsAt,
    hostId: room.hostId,
    players: playersView,
    me: {
      id: pid,
      hand: me.hand,
      punishment: me.punishment,
      submitted: !!mine,
      myVote: room.phase === "vote" && mine ? Number(mine.payload.idx) : null,
      isTarget: round?.targetId === pid,
    },
    round: pub,
    events: evs.map((e): EventView => ({ id: e.id, kind: e.kind, text: e.text })),
  };
}
