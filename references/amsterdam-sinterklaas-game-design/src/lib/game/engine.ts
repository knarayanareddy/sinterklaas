import { randomUUID } from "crypto";
import {
  allowed,
  BLOCK_QUIPS,
  DARES,
  FINAL_DARES,
  KIND_INFO,
  LIKELY,
  LOSE_QUIPS,
  pick,
  pickQuip,
  POEM_PROMPTS,
  POWER_IDS,
  POWER_QUIPS,
  POWERS,
  QUIZ,
  shuffle,
  WIN_QUIPS,
} from "./content";
import type {
  Dare,
  Kind,
  Phase,
  Player,
  PowerId,
  PublicPlayer,
  PublicRoom,
  PublicRound,
  Reveal,
  Room,
  RoundData,
  Spice,
} from "./types";

export const MAX_PLAYERS = 10;
const ACTIVE_MS = 25_000;
const BLANK = "(blanco: de Sint viel in slaap 😴)";
const ALL_KINDS: Kind[] = ["poem", "tap", "stop", "quiz", "likely"];

const uid = () => randomUUID().slice(0, 8);
const isActive = (p: Player, now: number) => now - p.lastSeen < ACTIVE_MS;
const byId = (room: Room, id: string) => room.players.find((p) => p.id === id);

export function newRoom(code: string, host: { id: string; name: string; avatar: string }, now: number): Room {
  return {
    code,
    hostId: host.id,
    phase: "lobby",
    spice: 1,
    totalRounds: 6,
    roundNo: 0,
    players: [makePlayer(host.id, host.name, host.avatar, now, 0)],
    round: null,
    usedKinds: [],
    phaseEndsAt: null,
    reveal: null,
    dares: [],
    feed: [],
    powersReady: [],
    recorded: false,
  };
}

function makePlayer(id: string, name: string, avatar: string, now: number, score: number): Player {
  return { id, name: name.trim().slice(0, 14) || "Piet", avatar, score, powers: [], shield: false, double: false, curse: false, title: null, lastSeen: now };
}

export function addPlayer(room: Room, id: string, name: string, avatar: string, now: number): string | null {
  if (byId(room, id)) {
    byId(room, id)!.lastSeen = now;
    return null;
  }
  if (room.players.length >= MAX_PLAYERS) return "Room is full (max 10 players).";
  const minScore = room.players.length ? Math.min(...room.players.map((p) => p.score)) : 0;
  room.players.push(makePlayer(id, name, avatar, now, room.phase === "lobby" ? 0 : minScore));
  feed(room, "👋", `${name} is binnengekomen. Gezellig!`, `${name} joined the party.`, now);
  return null;
}

function feed(room: Room, emoji: string, nl: string, en: string, now: number) {
  room.feed.push({ id: uid(), t: now, emoji, nl, en });
  if (room.feed.length > 14) room.feed.splice(0, room.feed.length - 14);
}

function rankPoints(order: string[]): Record<string, number> {
  const n = order.length;
  const out: Record<string, number> = {};
  order.forEach((id, i) => {
    out[id] = n === 1 ? 300 : Math.round((300 * (n - 1 - i)) / (n - 1));
  });
  return out;
}

function randomTop(ids: string[], score: (id: string) => number, dir: 1 | -1): string | null {
  if (!ids.length) return null;
  const best = ids.reduce((m, id) => (dir * score(id) > dir * m ? score(id) : m), score(ids[0]));
  return pick(ids.filter((id) => score(id) === best));
}

// ---------------------------------------------------------------- rounds
function startRound(room: Room, now: number) {
  let candidates = ALL_KINDS.filter((k) => !room.usedKinds.includes(k));
  if (!candidates.length) {
    room.usedKinds = [];
    candidates = [...ALL_KINDS];
  }
  const live = room.players.filter((p) => isActive(p, now));
  const participants = (live.length >= 2 ? live : room.players).map((p) => p.id);
  if (participants.length < 3) candidates = candidates.filter((k) => k !== "likely");
  if (!candidates.length) candidates = ["tap"];
  const kind = pick(candidates);
  room.usedKinds.push(kind);
  room.roundNo += 1;
  room.powersReady = [];

  const data: RoundData = {};
  if (kind === "poem") {
    const ring = shuffle(participants);
    data.assignments = {};
    data.entries = {};
    data.votes = {};
    ring.forEach((writer, i) => {
      const target = byId(room, ring[(i + 1) % ring.length])!;
      const tpl = pick(allowed(POEM_PROMPTS, room.spice)).text;
      data.assignments![writer] = { target: target.name, prompt: tpl.replace("{t}", target.name) };
    });
  } else if (kind === "tap") {
    data.taps = {};
  } else if (kind === "stop") {
    data.stops = {};
    data.targetMs = pick([6000, 7000, 8000, 9000]);
    data.visibleMs = 2500;
  } else if (kind === "quiz") {
    const pool = allowed(QUIZ, room.spice).map((q) => QUIZ.indexOf(q));
    data.questions = shuffle(pool).slice(0, 3);
    data.qIndex = 0;
    data.answers = {};
    data.quizPoints = {};
    data.quizCorrect = {};
  } else {
    data.prompt = pick(allowed(LIKELY, room.spice)).text;
    data.picks = {};
  }

  room.phase = "intro";
  room.phaseEndsAt = now + 7000;
  room.round = { kind, stage: "intro", startedAt: now, endsAt: now + 7000, participants, data };
}

function startPlay(room: Room, now: number) {
  const r = room.round!;
  room.phase = "play";
  room.phaseEndsAt = null;
  room.dares = [];
  room.reveal = null;
  r.startedAt = now;
  switch (r.kind) {
    case "poem":
      r.stage = "write";
      r.endsAt = now + 55_000;
      break;
    case "tap":
      r.stage = "tap";
      r.startedAt = now + 3500;
      r.endsAt = r.startedAt + 10_000;
      break;
    case "stop":
      r.stage = "go";
      r.startedAt = now + 3500;
      r.endsAt = r.startedAt + r.data.targetMs! + 4000;
      break;
    case "quiz":
      r.stage = "ask";
      r.endsAt = now + 14_000;
      break;
    case "likely":
      r.stage = "vote";
      r.endsAt = now + 25_000;
      break;
  }
}

function needIds(room: Room, now: number): string[] {
  return room.round!.participants.filter((id) => {
    const p = byId(room, id);
    return p && isActive(p, now);
  });
}

function allIn(room: Room, now: number, done: string[]): boolean {
  const need = needIds(room, now);
  return need.every((id) => done.includes(id));
}

function checkPlay(room: Room, now: number): boolean {
  const r = room.round!;
  const d = r.data;
  switch (r.kind) {
    case "poem": {
      if (r.stage === "write") {
        if (now >= r.endsAt || allIn(room, now, Object.keys(d.entries!))) {
          r.participants.forEach((id) => {
            if (!d.entries![id]) d.entries![id] = BLANK;
          });
          d.order = shuffle(r.participants);
          r.stage = "vote";
          r.startedAt = now;
          r.endsAt = now + 40_000;
          return true;
        }
      } else if (now >= r.endsAt || allIn(room, now, Object.keys(d.votes!))) {
        resolvePoem(room, now);
        return true;
      }
      return false;
    }
    case "tap":
      if (now >= r.endsAt + 3500 || allIn(room, now, Object.keys(d.taps!))) {
        resolveTap(room, now);
        return true;
      }
      return false;
    case "stop":
      if (now >= r.endsAt || allIn(room, now, Object.keys(d.stops!))) {
        resolveStop(room, now);
        return true;
      }
      return false;
    case "quiz": {
      if (r.stage === "ask") {
        if (now >= r.endsAt || allIn(room, now, Object.keys(d.answers!))) {
          const q = QUIZ[d.questions![d.qIndex!]];
          Object.entries(d.answers!).forEach(([id, a]) => {
            if (a.choice === q.correct) {
              d.quizPoints![id] = (d.quizPoints![id] ?? 0) + 100 + Math.round(100 * Math.max(0, 1 - a.ms / 14_000));
              d.quizCorrect![id] = (d.quizCorrect![id] ?? 0) + 1;
            }
          });
          r.stage = "answer";
          r.startedAt = now;
          r.endsAt = now + 4500;
          return true;
        }
      } else if (now >= r.endsAt) {
        if (d.qIndex! + 1 < d.questions!.length) {
          d.qIndex! += 1;
          d.answers = {};
          r.stage = "ask";
          r.startedAt = now;
          r.endsAt = now + 14_000;
        } else resolveQuiz(room, now);
        return true;
      }
      return false;
    }
    case "likely":
      if (now >= r.endsAt || allIn(room, now, Object.keys(d.picks!))) {
        resolveLikely(room, now);
        return true;
      }
      return false;
  }
}

// ---------------------------------------------------------------- resolution
function resolvePoem(room: Room, now: number) {
  const d = room.round!.data;
  const order = d.order!;
  const counts: Record<string, number> = {};
  order.forEach((id) => (counts[id] = 0));
  Object.values(d.votes!).forEach((i) => {
    const author = order[i];
    if (author) counts[author] += 1;
  });
  const points: Record<string, number> = {};
  const notes: Record<string, string> = {};
  order.forEach((id) => {
    const blank = d.entries![id] === BLANK;
    points[id] = blank ? 0 : 50 + 150 * counts[id];
    notes[id] = blank ? "no poem 😴" : `${counts[id]} vote${counts[id] === 1 ? "" : "s"}`;
  });
  const winner = randomTop(order.filter((id) => d.entries![id] !== BLANK), (id) => counts[id], 1) ?? randomTop(order, (id) => counts[id], 1);
  const blanks = order.filter((id) => d.entries![id] === BLANK);
  const loser = blanks.length ? pick(blanks) : randomTop(order, (id) => counts[id], -1);
  const detail = order.map((id) => {
    const a = d.assignments![id];
    const text = d.entries![id];
    return `${byId(room, id)?.name ?? "?"}: “${a.prompt.replace("____", text === BLANK ? "…" : text)}” (${counts[id]} votes)`;
  });
  applyResolution(room, now, points, notes, winner, loser, detail);
}

function resolveTap(room: Room, now: number) {
  const r = room.round!;
  const taps = r.data.taps!;
  const order = [...r.participants].sort((a, b) => (taps[b] ?? 0) - (taps[a] ?? 0));
  const points = rankPoints(order);
  const notes: Record<string, string> = {};
  order.forEach((id) => (notes[id] = `${taps[id] ?? 0} taps`));
  applyResolution(room, now, points, notes, order[0] ?? null, order[order.length - 1] ?? null, []);
}

function resolveStop(room: Room, now: number) {
  const r = room.round!;
  const stops = r.data.stops!;
  const target = r.data.targetMs!;
  const diff = (id: string) => (stops[id] === undefined ? Infinity : Math.abs(stops[id] - target));
  const order = [...r.participants].sort((a, b) => diff(a) - diff(b));
  const points = rankPoints(order);
  const notes: Record<string, string> = {};
  order.forEach((id) => {
    notes[id] = stops[id] === undefined ? "fell asleep 😴" : `${(stops[id] / 1000).toFixed(2)}s (${Math.round(diff(id))}ms off)`;
  });
  applyResolution(room, now, points, notes, order[0] ?? null, order[order.length - 1] ?? null, [`Target: ${(target / 1000).toFixed(2)} seconds`]);
}

function resolveQuiz(room: Room, now: number) {
  const r = room.round!;
  const d = r.data;
  const points: Record<string, number> = {};
  const notes: Record<string, string> = {};
  r.participants.forEach((id) => {
    points[id] = d.quizPoints![id] ?? 0;
    notes[id] = `${d.quizCorrect![id] ?? 0}/${d.questions!.length} correct`;
  });
  const winner = randomTop(r.participants, (id) => points[id], 1);
  const loser = randomTop(r.participants, (id) => points[id], -1);
  const detail = d.questions!.map((qi) => `${QUIZ[qi].q} → ${QUIZ[qi].options[QUIZ[qi].correct]}`);
  applyResolution(room, now, points, notes, winner, loser, detail);
}

function resolveLikely(room: Room, now: number) {
  const r = room.round!;
  const picks = r.data.picks!;
  const counts: Record<string, number> = {};
  r.participants.forEach((id) => (counts[id] = 0));
  Object.values(picks).forEach((t) => {
    if (t in counts) counts[t] += 1;
  });
  const loser = randomTop(r.participants, (id) => counts[id], 1);
  const points: Record<string, number> = {};
  const notes: Record<string, string> = {};
  r.participants.forEach((id) => {
    const voted = picks[id] !== undefined;
    const withMajority = voted && picks[id] === loser;
    points[id] = (voted ? 50 : 0) + (withMajority ? 150 : 0);
    notes[id] = `${counts[id]} vote${counts[id] === 1 ? "" : "s"} against${withMajority ? " · voted with the herd 🐑" : ""}`;
  });
  const winnerPool = r.participants.filter((id) => id !== loser);
  const winner = randomTop(winnerPool.length ? winnerPool : r.participants, (id) => points[id], 1);
  applyResolution(room, now, points, notes, winner, loser, [r.data.prompt!]);
}

function giveDare(room: Room, to: Player, source: string, now: number): Dare {
  const def = pick(allowed(DARES, room.spice));
  const dare: Dare = { id: uid(), to: to.id, text: def.text, nl: def.nl, pen: def.pen, title: def.title ?? null, blocked: false, source };
  if (to.shield) {
    to.shield = false;
    dare.blocked = true;
    feed(room, "🥿", `${to.name}'s Klompenschild blokkeert de straf!`, `${to.name}'s clog shield blocked a dare.`, now);
  } else {
    to.score = Math.max(0, to.score + def.pen);
    if (def.title) to.title = def.title;
  }
  room.dares.push(dare);
  return dare;
}

function applyResolution(
  room: Room,
  now: number,
  points: Record<string, number>,
  notes: Record<string, string>,
  winnerId: string | null,
  loserId: string | null,
  detail: string[],
) {
  const r = room.round!;
  const rows = r.participants.map((id) => {
    const p = byId(room, id)!;
    let pts = points[id] ?? 0;
    let note = notes[id] ?? "";
    if (p.double) {
      pts *= 2;
      p.double = false;
      note += " · ×2 🍪";
    }
    if (p.curse) {
      pts = Math.floor(pts / 2);
      p.curse = false;
      note += " · roet ½ 🌫️";
    }
    p.score += pts;
    return { id, pts, note: note.replace(/^ · /, "") };
  });
  if (loserId && winnerId === loserId) loserId = null;
  let wonPower: PowerId | null = null;
  const winner = winnerId ? byId(room, winnerId) : undefined;
  if (winner && winner.powers.length < 3) {
    wonPower = pick(POWER_IDS);
    winner.powers.push(wonPower);
  }
  room.dares = [];
  const loser = loserId ? byId(room, loserId) : undefined;
  if (loser) giveDare(room, loser, "round", now);
  const reveal: Reveal = {
    kind: r.kind,
    rows,
    winnerId,
    loserId,
    headline: pickQuip(WIN_QUIPS, room.spice),
    loserQuip: loser && room.dares[0]?.blocked ? pickQuip(BLOCK_QUIPS, room.spice) : pickQuip(LOSE_QUIPS, room.spice),
    detail,
    wonPower,
  };
  room.reveal = reveal;
  room.phase = "reveal";
  r.stage = "reveal";
  room.phaseEndsAt = now + 15_000;
  if (winner) feed(room, "🏆", `${winner.name} wint ${KIND_INFO[r.kind].nl}! ${reveal.headline.nl}`, `${winner.name} wins ${KIND_INFO[r.kind].name}. ${reveal.headline.en}`, now);
  if (loser) feed(room, "💀", `${loser.name} krijgt een straf. ${reveal.loserQuip.nl}`, `${loser.name} gets a dare. ${reveal.loserQuip.en}`, now);
}

function afterReveal(room: Room, now: number) {
  if (room.players.some((p) => p.powers.length > 0)) {
    room.phase = "powers";
    room.powersReady = [];
    room.phaseEndsAt = now + 25_000;
  } else nextRound(room, now);
}

function nextRound(room: Room, now: number) {
  if (room.roundNo >= room.totalRounds) finishGame(room, now);
  else startRound(room, now);
}

function finishGame(room: Room, now: number) {
  room.phase = "final";
  room.phaseEndsAt = null;
  room.round = null;
  room.reveal = null;
  room.dares = [];
  const sorted = [...room.players].sort((a, b) => b.score - a.score);
  const loser = sorted[sorted.length - 1];
  if (loser && sorted.length > 1) {
    const def = pick(FINAL_DARES);
    room.dares.push({ id: uid(), to: loser.id, text: def.text, nl: def.nl, pen: 0, title: null, blocked: false, source: "final" });
  }
  feed(room, "🎉", `${sorted[0]?.name} is de Sint van Amsterdam!`, `${sorted[0]?.name} is crowned Sint of Amsterdam!`, now);
}

function powersDone(room: Room, now: number): boolean {
  return room.players.every((p) => p.powers.length === 0 || room.powersReady.includes(p.id) || !isActive(p, now));
}

// ---------------------------------------------------------------- tick
export function tick(room: Room, now: number): void {
  const host = byId(room, room.hostId);
  if (!host || !isActive(host, now)) {
    const next = room.players.find((p) => isActive(p, now));
    if (next) room.hostId = next.id;
  }
  for (let i = 0; i < 6; i++) {
    let changed = false;
    switch (room.phase) {
      case "intro":
        if (room.phaseEndsAt !== null && now >= room.phaseEndsAt) {
          startPlay(room, now);
          changed = true;
        }
        break;
      case "play":
        changed = checkPlay(room, now);
        break;
      case "reveal":
        if (room.phaseEndsAt !== null && now >= room.phaseEndsAt) {
          afterReveal(room, now);
          changed = true;
        }
        break;
      case "powers":
        if ((room.phaseEndsAt !== null && now >= room.phaseEndsAt) || powersDone(room, now)) {
          nextRound(room, now);
          changed = true;
        }
        break;
    }
    if (!changed) break;
  }
}

// ---------------------------------------------------------------- actions
export interface ActionBody {
  type: string;
  text?: string;
  count?: number;
  ms?: number;
  index?: number;
  choice?: number;
  target?: string;
  power?: string;
  spice?: number;
  rounds?: number;
}

export function handleAction(room: Room, pid: string, b: ActionBody, now: number): string | null {
  const me = byId(room, pid);
  if (!me) return "You are not in this room.";
  me.lastSeen = now;
  const isHost = room.hostId === pid;
  const r = room.round;

  switch (b.type) {
    case "ping":
      return null;
    case "settings":
      if (!isHost || room.phase !== "lobby") return "Only the host can change settings in the lobby.";
      if (b.spice !== undefined && [0, 1, 2].includes(b.spice)) room.spice = b.spice as Spice;
      if (b.rounds !== undefined && b.rounds >= 3 && b.rounds <= 12) room.totalRounds = Math.floor(b.rounds);
      return null;
    case "start":
      if (!isHost || room.phase !== "lobby") return "Only the host can start.";
      if (room.players.length < 2) return "Need at least 2 players. Grab a friend!";
      room.roundNo = 0;
      room.usedKinds = [];
      startRound(room, now);
      feed(room, "🚢", "De stoomboot vertrekt! Laat de spelen beginnen.", "The steamboat has left! Let the games begin.", now);
      return null;
    case "again":
      if (!isHost || room.phase !== "final") return "Only the host can restart.";
      room.players.forEach((p) => Object.assign(p, { score: 0, powers: [], shield: false, double: false, curse: false, title: null }));
      Object.assign(room, { phase: "lobby" as Phase, roundNo: 0, usedKinds: [], round: null, reveal: null, dares: [], recorded: false, phaseEndsAt: null, powersReady: [] });
      return null;
    case "kick": {
      if (!isHost || !b.target || b.target === pid) return "Cannot kick that player.";
      if (room.phase !== "lobby") return "Kick in the lobby only.";
      room.players = room.players.filter((p) => p.id !== b.target);
      return null;
    }
    case "skip":
      if (!isHost) return "Only the host can skip.";
      if (room.phase === "intro") startPlay(room, now);
      else if (room.phase === "reveal") afterReveal(room, now);
      else if (room.phase === "powers") nextRound(room, now);
      return null;
    case "ready":
      if (room.phase !== "powers") return null;
      if (!room.powersReady.includes(pid)) room.powersReady.push(pid);
      return null;
  }

  if (b.type === "power") return usePower(room, me, b, now);

  if (room.phase !== "play" || !r || !r.participants.includes(pid)) return "Not now!";
  const d = r.data;
  switch (b.type) {
    case "poem": {
      if (r.kind !== "poem" || r.stage !== "write") return "Not now!";
      const text = (b.text ?? "").trim().slice(0, 140);
      if (text.length < 2) return "Write something (at least 2 characters).";
      if (d.entries![pid]) return "Already submitted.";
      d.entries![pid] = text;
      return null;
    }
    case "vote": {
      if (r.kind !== "poem" || r.stage !== "vote") return "Not now!";
      const i = b.index ?? -1;
      if (!d.order![i]) return "Invalid vote.";
      if (d.order![i] === pid) return "You cannot vote for yourself, you narcist!";
      if (d.votes![pid] !== undefined) return "Already voted.";
      d.votes![pid] = i;
      return null;
    }
    case "tap":
      if (r.kind !== "tap" || d.taps![pid] !== undefined) return "Not now!";
      d.taps![pid] = Math.max(0, Math.min(200, Math.floor(b.count ?? 0)));
      return null;
    case "stop":
      if (r.kind !== "stop" || d.stops![pid] !== undefined) return "Not now!";
      d.stops![pid] = Math.max(0, Math.min(30_000, b.ms ?? 0));
      return null;
    case "answer": {
      if (r.kind !== "quiz" || r.stage !== "ask" || d.answers![pid]) return "Not now!";
      const choice = b.choice ?? -1;
      if (choice < 0 || choice > 3) return "Invalid answer.";
      d.answers![pid] = { choice, ms: Math.max(0, Math.min(14_000, now - r.startedAt)) };
      return null;
    }
    case "pick": {
      if (r.kind !== "likely" || d.picks![pid] !== undefined) return "Not now!";
      if (!b.target || b.target === pid || !r.participants.includes(b.target)) return "Pick someone else!";
      d.picks![pid] = b.target;
      return null;
    }
  }
  return "Unknown action.";
}

function usePower(room: Room, me: Player, b: ActionBody, now: number): string | null {
  if (room.phase !== "powers") return "Powers can only be played between rounds.";
  const pw = b.power as PowerId;
  if (!POWERS[pw] || !me.powers.includes(pw)) return "You don't have that power.";
  const target = b.target ? byId(room, b.target) : undefined;
  const info = POWERS[pw];
  if (info.target && (!target || target.id === me.id)) return "Pick another player as target.";
  const q = pickQuip(POWER_QUIPS, room.spice);
  let blocked = false;
  const hit = (t: Player) => {
    if (t.shield) {
      t.shield = false;
      blocked = true;
      return false;
    }
    return true;
  };
  let extra = "";

  switch (pw) {
    case "steal":
      if (hit(target!)) {
        const amt = Math.min(200, target!.score);
        target!.score -= amt;
        me.score += amt;
        extra = `(${amt} pts)`;
      }
      break;
    case "shield":
      me.shield = true;
      break;
    case "double":
      me.double = true;
      break;
    case "curse":
      if (hit(target!)) target!.curse = true;
      break;
    case "swap": {
      const leader = [...room.players].sort((a, c) => c.score - a.score)[0];
      if (leader.id === me.id) return "You're already the leader. Greedy!";
      if (hit(leader)) {
        [me.score, leader.score] = [leader.score, me.score];
        extra = `(met ${leader.name})`;
      }
      break;
    }
    case "pass": {
      const dare = room.dares.find((x) => x.to === me.id && !x.blocked);
      if (!dare) return "No dare to pass right now.";
      if (hit(target!)) {
        me.score -= dare.pen;
        if (dare.title && me.title === dare.title) me.title = null;
        dare.to = target!.id;
        target!.score = Math.max(0, target!.score + dare.pen);
        if (dare.title) target!.title = dare.title;
      }
      break;
    }
    case "zap":
      if (hit(target!)) giveDare(room, target!, "Sint's Oordeel", now);
      break;
  }
  me.powers.splice(me.powers.indexOf(pw), 1);
  if (blocked) {
    const bq = pickQuip(BLOCK_QUIPS, room.spice);
    feed(room, "🥿", `${me.name} speelt ${info.name} op ${target?.name ?? "de Sint"}, maar: ${bq.nl}`, `${me.name} played ${info.name} on ${target?.name}, but: ${bq.en}`, now);
  } else {
    feed(room, info.emoji, `${me.name} speelt ${info.name}${target ? " op " + target.name : ""} ${extra}. ${q.nl}`, `${me.name} played ${info.name}${target ? " on " + target.name : ""} ${extra}. ${q.en}`, now);
  }
  return null;
}

// ---------------------------------------------------------------- views
export function toPublic(room: Room, pid: string | null, now: number): PublicRoom {
  const players: PublicPlayer[] = room.players.map((p) => ({ ...p, away: !isActive(p, now) }));
  let round: PublicRound | null = null;
  if (room.round && ["intro", "play", "reveal", "powers"].includes(room.phase)) {
    const r = room.round;
    const d = r.data;
    round = {
      kind: r.kind,
      stage: r.stage,
      startedAt: r.startedAt,
      endsAt: r.endsAt,
      participants: r.participants,
      submitted: [],
    };
    if (r.kind === "poem") {
      round.submitted = Object.keys(r.stage === "write" ? d.entries! : d.votes!);
      if (pid && d.assignments![pid]) {
        round.myAssignment = d.assignments![pid];
        round.myEntry = d.entries![pid];
        round.myVote = d.votes![pid];
      }
      if (r.stage === "vote") {
        round.entries = d.order!.map((id) => ({ text: d.entries![id], prompt: d.assignments![id].prompt, mine: id === pid }));
      }
    } else if (r.kind === "tap") {
      round.submitted = Object.keys(d.taps!);
    } else if (r.kind === "stop") {
      round.submitted = Object.keys(d.stops!);
      round.targetMs = d.targetMs;
      round.visibleMs = d.visibleMs;
    } else if (r.kind === "quiz") {
      const q = QUIZ[d.questions![d.qIndex!]];
      round.submitted = Object.keys(d.answers!);
      round.qIndex = d.qIndex;
      round.qTotal = d.questions!.length;
      round.question = { q: q.q, options: q.options, hint: r.stage === "answer" ? q.hint : "" };
      if (r.stage === "answer") {
        round.correct = q.correct;
        round.choices = Object.fromEntries(Object.entries(d.answers!).map(([id, a]) => [id, a.choice]));
      }
      if (pid && d.answers![pid]) round.myAnswer = d.answers![pid].choice;
    } else {
      round.submitted = Object.keys(d.picks!);
      round.prompt = d.prompt;
      if (pid) round.myPick = d.picks![pid];
    }
  }
  return {
    code: room.code,
    serverNow: now,
    hostId: room.hostId,
    phase: room.phase,
    spice: room.spice,
    totalRounds: room.totalRounds,
    roundNo: room.roundNo,
    players,
    round,
    phaseEndsAt: room.phaseEndsAt,
    reveal: room.phase === "reveal" || room.phase === "powers" ? room.reveal : null,
    dares: room.dares,
    feed: room.feed,
    powersReady: room.powersReady,
    me: pid,
  };
}
