import { randomUUID } from "crypto";
import {
  EXCLAMATIONS,
  FAKEREAL,
  GRAND_PUNISHMENTS,
  LIKELY,
  POEM_STARTS,
  PUNISHMENTS,
  QUIPS,
  QUIZ,
  TITLES,
  WISDOM,
} from "./content";
import { AVATARS, BIKE_TAP_MS, MAX_PLAYERS, MIN_PLAYERS, POWERS } from "./meta";
import type {
  Action,
  Award,
  Bi,
  MiniGame,
  Player,
  PowerId,
  Reveal,
  RevealDetail,
  RoomState,
  RoomView,
  Round,
} from "./types";

/* ------------------------------ helpers ------------------------------ */

const uid = (n = 8) => randomUUID().replace(/-/g, "").slice(0, n);
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

const INTRO_MS = 6000;
const VOTE_MS = 25000;
const REVEAL_MS = 30000;
const DURATIONS: Record<MiniGame, number> = {
  quiz: 15000,
  fakereal: 12000,
  likely: 20000,
  poem: 50000,
  bike: BIKE_TAP_MS + 1500,
};
const CONNECTED_MS = 12000;
const HAND_MAX = 4;

const connected = (p: Player, t: number) => t - p.lastSeen < CONNECTED_MS;
const byId = (s: RoomState, id: string | undefined | null) =>
  s.players.find((p) => p.id === id);

function pickIdx(state: RoomState, key: string, len: number): number {
  if (!state.used[key]) state.used[key] = [];
  let free = Array.from({ length: len }, (_, i) => i).filter(
    (i) => !state.used[key].includes(i),
  );
  if (!free.length) {
    state.used[key] = [];
    free = Array.from({ length: len }, (_, i) => i);
  }
  const i = pick(free);
  state.used[key].push(i);
  return i;
}

function fill(b: Bi, name: string): Bi {
  return { nl: b.nl.replaceAll("{name}", name), en: b.en.replaceAll("{name}", name) };
}

/* ------------------------------ lifecycle ------------------------------ */

export function cleanName(raw: unknown): string {
  const s = String(raw ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, 14);
  return s || "Speler";
}

export function makePlayer(
  state: RoomState | null,
  name: string,
  avatar: string,
  t: number,
): Player {
  const taken = new Set(state?.players.map((p) => p.avatar) ?? []);
  let av = AVATARS.find((a) => a.id === avatar && !taken.has(a.id));
  if (!av) av = AVATARS.find((a) => !taken.has(a.id)) ?? AVATARS[0];
  let nm = cleanName(name);
  if (state) {
    const base = nm;
    let n = 2;
    while (state.players.some((p) => p.name.toLowerCase() === nm.toLowerCase())) {
      nm = `${base.slice(0, 11)} ${n++}`;
    }
  }
  return {
    id: uid(6),
    token: randomUUID(),
    name: nm,
    avatar: av.id,
    score: 0,
    titles: [],
    hand: [],
    shield: false,
    double: false,
    lastSeen: t,
    punished: 0,
    pranks: 0,
  };
}

export function newRoom(code: string, host: Player, t: number): RoomState {
  return {
    code,
    phase: "lobby",
    phaseStartedAt: t,
    phaseEndsAt: 0,
    hostId: host.id,
    players: [host],
    totalRounds: 6,
    round: 0,
    queue: [],
    current: null,
    reveal: null,
    final: null,
    used: {},
    targeted: [],
    createdAt: t,
  };
}

export function joinRoom(
  state: RoomState,
  name: string,
  avatar: string,
  t: number,
): { player?: Player; error?: string } {
  if (state.phase !== "lobby") return { error: "This party already started. Wait for the next one!" };
  if (state.players.length >= MAX_PLAYERS) return { error: "Room is full (max 10)." };
  const player = makePlayer(state, name, avatar, t);
  state.players.push(player);
  return { player };
}

function makeQueue(n: number): MiniGame[] {
  const pool: MiniGame[] = ["quiz", "likely", "poem", "bike", "fakereal"];
  const q: MiniGame[] = [];
  while (q.length < n) {
    let batch = shuffle(pool);
    if (q.length && batch[0] === q[q.length - 1]) batch = [...batch.slice(1), batch[0]];
    q.push(...batch);
  }
  return q.slice(0, n);
}

function grantPower(p: Player) {
  if (p.hand.length >= HAND_MAX) return;
  const defs = Object.values(POWERS);
  const total = defs.reduce((a, d) => a + d.weight, 0);
  let r = Math.random() * total;
  for (const d of defs) {
    r -= d.weight;
    if (r <= 0) {
      p.hand.push(d.id);
      return;
    }
  }
  p.hand.push("shield");
}

function startRound(state: RoomState, t: number) {
  state.round += 1;
  const kind = state.queue[state.round - 1];
  const r: Round = {
    kind,
    startedAt: 0,
    lines: [],
    answers: {},
    answeredAt: {},
    votes: {},
    progress: {},
  };
  switch (kind) {
    case "quiz": {
      const q = QUIZ[pickIdx(state, "quiz", QUIZ.length)];
      // shuffle options but remember where the right one went
      const order = shuffle(q.options.map((o, i) => ({ o, i })));
      r.q = q.q;
      r.options = order.map((x) => x.o);
      r.answer = order.findIndex((x) => x.i === q.answer);
      r.fact = q.fact;
      break;
    }
    case "fakereal": {
      const f = FAKEREAL[pickIdx(state, "fakereal", FAKEREAL.length)];
      r.q = f.phrase;
      r.options = ["Echt! ✅ (Real)", "Nep! ❌ (Fake)"];
      r.answer = f.real ? 0 : 1;
      r.fact = f.meaning;
      break;
    }
    case "likely": {
      r.text = LIKELY[pickIdx(state, "likely", LIKELY.length)];
      break;
    }
    case "poem": {
      const fresh = state.players.filter((p) => !state.targeted.includes(p.id));
      if (!fresh.length) state.targeted = [];
      const target = pick(fresh.length ? fresh : state.players);
      state.targeted.push(target.id);
      const s = POEM_STARTS[pickIdx(state, "poem", POEM_STARTS.length)];
      r.start = s.start.replaceAll("{name}", target.name);
      r.hint = s.hint;
      r.targetId = target.id;
      break;
    }
    case "bike":
      break;
  }
  state.current = r;
  state.reveal = null;
  state.phase = "intro";
  state.phaseStartedAt = t;
  state.phaseEndsAt = t + INTRO_MS;
}

function beginPlay(state: RoomState, t: number) {
  const r = state.current!;
  r.startedAt = t;
  state.phase = "play";
  state.phaseStartedAt = t;
  state.phaseEndsAt = t + DURATIONS[r.kind];
}

function pendingPlayers(state: RoomState, t: number): Player[] {
  const r = state.current;
  if (!r) return [];
  if (state.phase === "play") {
    if (r.kind === "bike") return [];
    return state.players.filter(
      (p) => connected(p, t) && !(r.kind === "poem" && p.id === r.targetId),
    );
  }
  if (state.phase === "vote") return state.players.filter((p) => connected(p, t));
  return [];
}

function allDone(state: RoomState, t: number): boolean {
  const r = state.current;
  if (!r) return false;
  const pend = pendingPlayers(state, t);
  if (!pend.length) return false;
  if (state.phase === "play") return pend.every((p) => r.answers[p.id] !== undefined);
  if (state.phase === "vote") return pend.every((p) => r.votes[p.id] !== undefined);
  return false;
}

function afterPlay(state: RoomState, t: number) {
  const r = state.current!;
  if (r.kind === "poem") {
    r.lines = shuffle(
      Object.entries(r.answers).map(([pid, text]) => ({ pid, text: String(text) })),
    );
    if (r.lines.length >= 2) {
      state.phase = "vote";
      state.phaseStartedAt = t;
      state.phaseEndsAt = t + VOTE_MS;
      return;
    }
  }
  toReveal(state, t);
}

function addTitle(p: Player) {
  const free = TITLES.filter((x) => !p.titles.some((y) => y.nl === x.nl));
  p.titles.push(pick(free.length ? free : TITLES));
}

function punish(state: RoomState, rv: Reveal, pid: string, from?: string): boolean {
  const p = byId(state, pid);
  if (!p) return false;
  if (p.shield) {
    p.shield = false;
    rv.events.push({
      id: uid(),
      emoji: "🧇",
      text: `${p.name}'s Stroopwafel Shield blocked the punishment!`,
      sub: "Gelukkig maar!",
    });
    return false;
  }
  const text = PUNISHMENTS[pickIdx(state, "punish", PUNISHMENTS.length)];
  rv.punishments.push({ id: uid(), pid, text, from });
  p.punished += 1;
  addTitle(p);
  return true;
}

function pickMinTie(ids: string[], values: Record<string, number>): string | null {
  if (!ids.length) return null;
  const min = Math.min(...ids.map((i) => values[i] ?? 0));
  return pick(ids.filter((i) => (values[i] ?? 0) === min));
}

function toReveal(state: RoomState, t: number) {
  const r = state.current!;
  const players = state.players;
  const ids = players.map((p) => p.id);
  const deltas: Record<string, number> = {};
  ids.forEach((i) => (deltas[i] = 0));
  const detail: RevealDetail = {};
  let loserId: string | null = null;

  switch (r.kind) {
    case "quiz":
    case "fakereal": {
      const dur = DURATIONS[r.kind];
      const picks: Record<string, string> = {};
      for (const p of players) {
        const a = r.answers[p.id];
        picks[p.id] = typeof a === "number" ? (r.options?.[a] ?? "—") : "— (te laat!)";
        if (a === r.answer) {
          const el = (r.answeredAt[p.id] ?? t) - r.startedAt;
          deltas[p.id] = 100 + Math.round(100 * Math.max(0, 1 - el / dur));
        }
      }
      detail.correct = r.options?.[r.answer ?? 0];
      detail.fact = r.fact;
      detail.picks = picks;
      loserId = pickMinTie(ids, deltas);
      break;
    }
    case "likely": {
      const counts: Record<string, number> = {};
      ids.forEach((i) => (counts[i] = 0));
      for (const v of Object.values(r.answers)) {
        if (typeof v === "string" && v in counts) counts[v] += 1;
      }
      const max = Math.max(0, ...Object.values(counts));
      const top = ids.filter((i) => counts[i] === max && max > 0);
      loserId = top.length ? pick(top) : null;
      for (const [voter, v] of Object.entries(r.answers)) {
        if (typeof v === "string" && top.includes(v)) deltas[voter] = (deltas[voter] ?? 0) + 100;
      }
      detail.counts = counts;
      break;
    }
    case "poem": {
      const counts = r.lines.map(() => 0);
      for (const idx of Object.values(r.votes)) if (counts[idx] !== undefined) counts[idx] += 1;
      let winnerIdx = -1;
      if (r.lines.length === 1) winnerIdx = 0;
      else if (r.lines.length > 1) {
        const max = Math.max(...counts);
        if (max > 0) winnerIdx = pick(counts.map((c, i) => (c === max ? i : -1)).filter((i) => i >= 0));
      }
      r.lines.forEach((l, i) => {
        deltas[l.pid] += counts[i] * 100 + (i === winnerIdx ? 200 : 0);
      });
      if (r.targetId) deltas[r.targetId] += 100; // sporting bonus for being roasted
      const nonWriters = players.filter(
        (p) => p.id !== r.targetId && !r.lines.some((l) => l.pid === p.id),
      );
      if (nonWriters.length) loserId = pick(nonWriters).id;
      else if (r.lines.length >= 2) {
        const min = Math.min(...counts);
        loserId = r.lines[pick(counts.map((c, i) => (c === min ? i : -1)).filter((i) => i >= 0))].pid;
      }
      detail.poem = {
        targetId: r.targetId ?? "",
        start: r.start ?? "",
        lines: r.lines.map((l, i) => ({ ...l, votes: counts[i] })),
        winnerIdx,
      };
      break;
    }
    case "bike": {
      const ranking = players
        .map((p) => ({ pid: p.id, taps: r.progress[p.id] ?? 0 }))
        .sort((a, b) => b.taps - a.taps);
      const pts = [300, 200, 150];
      ranking.forEach((x, i) => {
        deltas[x.pid] = x.taps > 0 ? (pts[i] ?? 100) : 0;
      });
      const min = Math.min(...ranking.map((x) => x.taps));
      loserId = pick(ranking.filter((x) => x.taps === min)).pid;
      detail.ranking = ranking;
      break;
    }
  }

  // Jackpots, then bank the points.
  for (const p of players) {
    if (p.double && deltas[p.id] > 0) deltas[p.id] *= 2;
    if (p.double) p.double = false;
    p.score += deltas[p.id];
  }

  const loser = byId(state, loserId);
  const rv: Reveal = {
    kind: r.kind,
    deltas,
    headline: loser ? fill(pick(QUIPS), loser.name) : null,
    loserId: loser?.id ?? null,
    punishments: [],
    events: [],
    usedPowers: {},
    detail,
  };
  if (loser) punish(state, rv, loser.id);

  // New pakjes for everyone. The loser gets a consolation prize.
  for (const p of players) grantPower(p);
  if (loser) grantPower(loser);

  state.reveal = rv;
  state.phase = "reveal";
  state.phaseStartedAt = t;
  state.phaseEndsAt = t + REVEAL_MS;
}

function toFinal(state: RoomState, t: number) {
  const sorted = [...state.players].sort((a, b) => a.score - b.score);
  const min = sorted[0].score;
  const loser = pick(sorted.filter((p) => p.score === min));
  addTitle(loser);
  loser.punished += 1;
  state.final = { loserId: loser.id, punishment: pick(GRAND_PUNISHMENTS) };
  state.current = null;
  state.phase = "final";
  state.phaseStartedAt = t;
  state.phaseEndsAt = 0;
}

/** Moves the game forward based on the clock and who has answered. Returns true if anything changed. */
export function advance(state: RoomState, t: number): boolean {
  let changed = false;

  const host = byId(state, state.hostId);
  if (!host || !connected(host, t)) {
    const c = state.players.find((p) => connected(p, t));
    if (c && c.id !== state.hostId) {
      state.hostId = c.id;
      changed = true;
    }
  }

  for (let i = 0; i < 8; i++) {
    let moved = false;
    switch (state.phase) {
      case "intro":
        if (t >= state.phaseEndsAt) {
          beginPlay(state, t);
          moved = true;
        }
        break;
      case "play":
        if (t >= state.phaseEndsAt || allDone(state, t)) {
          afterPlay(state, t);
          moved = true;
        }
        break;
      case "vote":
        if (t >= state.phaseEndsAt || allDone(state, t)) {
          toReveal(state, t);
          moved = true;
        }
        break;
      case "reveal":
        if (t >= state.phaseEndsAt) {
          if (state.round >= state.totalRounds) toFinal(state, t);
          else startRound(state, t);
          moved = true;
        }
        break;
      default:
        break;
    }
    if (!moved) break;
    changed = true;
  }
  return changed;
}

/* ------------------------------ powers ------------------------------ */

function usePower(
  state: RoomState,
  p: Player,
  power: PowerId,
  targetId: string | undefined,
): string | null {
  if (state.phase !== "reveal" || !state.reveal) return "Powers can only be played during the results.";
  const rv = state.reveal;
  const idx = p.hand.indexOf(power);
  if (idx < 0) return "You don't have that pakje.";
  if ((rv.usedPowers[p.id] ?? 0) >= 2) return "Max 2 powers per round. Don't be greedy, kaaskop.";
  const def = POWERS[power];
  let target: Player | undefined;
  if (def.target) {
    target = byId(state, targetId);
    if (!target || target.id === p.id) return "Pick someone else as your target.";
  }
  const ev = (emoji: string, text: string, sub?: string) =>
    rv.events.push({ id: uid(), emoji, text, sub: sub ?? pick(EXCLAMATIONS) });

  if (power === "pass") {
    const mine = rv.punishments.find((x) => x.pid === p.id);
    if (!mine) return "You have no punishment to pass on. Lucky you!";
  }

  switch (power) {
    case "shield":
      p.shield = true;
      ev("🧇", `${p.name} armed a Stroopwafel Shield`, "Lekker veilig!");
      break;
    case "double":
      p.double = true;
      ev("🍫", `${p.name} will earn DOUBLE points next round`, "Hagelslag op alles!");
      break;
    case "tulip":
      p.score += 200;
      rv.deltas[p.id] = (rv.deltas[p.id] ?? 0) + 200;
      ev("🌷", `${p.name} cashed in a Golden Tulip: +200!`, "Tulpenmanie!");
      break;
    default: {
      const t2 = target!;
      p.pranks += 1;
      if (t2.shield) {
        t2.shield = false;
        ev("🧇", `${p.name} tried ${def.name} on ${t2.name}, but the Stroopwafel Shield blocked it!`, "Ha! Mislukt!");
        break;
      }
      if (power === "steal") {
        const amt = Math.min(150, Math.max(0, t2.score));
        t2.score -= amt;
        p.score += amt;
        rv.deltas[t2.id] = (rv.deltas[t2.id] ?? 0) - amt;
        rv.deltas[p.id] = (rv.deltas[p.id] ?? 0) + amt;
        ev("🚲", `${p.name} stole ${amt} points from ${t2.name}`, "Mijn fiets is weg!");
      } else if (power === "bomb") {
        punish(state, rv, t2.id, p.id);
        ev("💥", `${p.name} lobbed a Pepernoot Bomb at ${t2.name}`, pick(EXCLAMATIONS));
      } else if (power === "swap") {
        const a = p.score;
        p.score = t2.score;
        t2.score = a;
        rv.deltas[p.id] = (rv.deltas[p.id] ?? 0) + (p.score - a);
        rv.deltas[t2.id] = (rv.deltas[t2.id] ?? 0) + (t2.score - p.score);
        ev("🥿", `${p.name} and ${t2.name} swapped clogs (and scores)!`, "Wat een klompenwissel!");
      } else if (power === "pass") {
        const mine = rv.punishments.find((x) => x.pid === p.id)!;
        mine.pid = t2.id;
        mine.from = p.id;
        p.punished = Math.max(0, p.punished - 1);
        t2.punished += 1;
        addTitle(t2);
        ev("🎁", `${p.name} passed their punishment parcel to ${t2.name}`, "Pakjesruil!");
      } else if (power === "roe") {
        const loss = Math.min(100, Math.max(0, t2.score));
        t2.score -= loss;
        rv.deltas[t2.id] = (rv.deltas[t2.id] ?? 0) - loss;
        addTitle(t2);
        const last = t2.titles[t2.titles.length - 1];
        ev("🪄", `${p.name} whacked ${t2.name} with Sint's Birch Rod: -${loss} and now they're a "${last.nl}"`, pick(EXCLAMATIONS));
      }
    }
  }
  p.hand.splice(idx, 1);
  rv.usedPowers[p.id] = (rv.usedPowers[p.id] ?? 0) + 1;
  return null;
}

/* ------------------------------ actions ------------------------------ */

export function applyAction(
  state: RoomState,
  pid: string,
  action: Action,
  t: number,
): string | null {
  const p = byId(state, pid);
  if (!p) return "Unknown player.";
  const isHost = state.hostId === pid;
  const r = state.current;

  switch (action.type) {
    case "start": {
      if (!isHost || state.phase !== "lobby") return "Only the host can start from the lobby.";
      if (state.players.length < MIN_PLAYERS) return `Need at least ${MIN_PLAYERS} players.`;
      state.queue = makeQueue(state.totalRounds);
      state.round = 0;
      state.used = {};
      state.targeted = [];
      state.final = null;
      for (const pl of state.players) {
        pl.hand = [];
        grantPower(pl);
      }
      startRound(state, t);
      return null;
    }
    case "rounds": {
      if (!isHost || state.phase !== "lobby") return "Only the host can change this in the lobby.";
      const v = Math.round(Number(action.value));
      if (![3, 5, 6, 8, 10].includes(v)) return "Invalid number of rounds.";
      state.totalRounds = v;
      return null;
    }
    case "answer": {
      if (state.phase !== "play" || !r) return "Too late!";
      if (r.answers[pid] !== undefined) return null;
      if (r.kind === "quiz" || r.kind === "fakereal") {
        const v = Number(action.value);
        if (!Number.isInteger(v) || v < 0 || v >= (r.options?.length ?? 0)) return "Invalid answer.";
        r.answers[pid] = v;
      } else if (r.kind === "likely") {
        const v = String(action.value);
        if (v === pid || !byId(state, v)) return "Pick someone else.";
        r.answers[pid] = v;
      } else return "Nothing to answer right now.";
      r.answeredAt[pid] = t;
      return null;
    }
    case "line": {
      if (state.phase !== "play" || !r || r.kind !== "poem") return "Too late!";
      if (pid === r.targetId) return "You're the target. Sit still and look innocent.";
      if (r.answers[pid] !== undefined) return null;
      const text = String(action.text ?? "")
        .replace(/[\u0000-\u001f<>]/g, " ")
        .trim()
        .slice(0, 140);
      if (!text) return "Write something!";
      r.answers[pid] = text;
      r.answeredAt[pid] = t;
      return null;
    }
    case "vote": {
      if (state.phase !== "vote" || !r) return "Too late!";
      if (r.votes[pid] !== undefined) return null;
      const i = Number(action.index);
      const line = r.lines[i];
      if (!line) return "Invalid vote.";
      if (line.pid === pid) return "You can't vote for your own genius.";
      r.votes[pid] = i;
      return null;
    }
    case "tap": {
      if (state.phase !== "play" || !r || r.kind !== "bike") return null;
      const el = Math.max(0, t - r.startedAt) / 1000;
      const max = Math.floor(el * 14) + 8;
      const n = Math.min(max, Math.max(0, Math.floor(Number(action.count) || 0)));
      if (n > (r.progress[pid] ?? 0)) r.progress[pid] = n;
      return null;
    }
    case "power":
      return usePower(state, p, action.power, action.target);
    case "skip": {
      if (!isHost) return "Only the host can skip.";
      if (state.phase === "intro" || state.phase === "reveal") state.phaseEndsAt = t;
      return null;
    }
    case "again": {
      if (!isHost || state.phase !== "final") return "Only the host can restart from the podium.";
      for (const pl of state.players) {
        pl.score = 0;
        pl.titles = [];
        pl.hand = [];
        pl.shield = false;
        pl.double = false;
        pl.punished = 0;
        pl.pranks = 0;
      }
      state.phase = "lobby";
      state.phaseStartedAt = t;
      state.phaseEndsAt = 0;
      state.round = 0;
      state.current = null;
      state.reveal = null;
      state.final = null;
      state.queue = [];
      state.used = {};
      state.targeted = [];
      return null;
    }
  }
  return "Unknown action.";
}

/* ------------------------------ view ------------------------------ */

function buildAwards(state: RoomState): Award[] {
  const awards: Award[] = [];
  const ps = state.players;
  const top = [...ps].sort((a, b) => b.score - a.score)[0];
  awards.push({
    emoji: "👑",
    title: { nl: "Koning(in) van de Grachten", en: "Monarch of the Canals" },
    pid: top.id,
    note: `${top.score} punten`,
  });
  const unlucky = [...ps].sort((a, b) => b.punished - a.punished)[0];
  if (unlucky.punished > 0)
    awards.push({
      emoji: "🐦",
      title: { nl: "Pechvogel", en: "Bad-luck Bird" },
      pid: unlucky.id,
      note: `${unlucky.punished} straffen`,
    });
  const pest = [...ps].sort((a, b) => b.pranks - a.pranks)[0];
  if (pest.pranks > 0)
    awards.push({
      emoji: "😈",
      title: { nl: "Pestkop", en: "Pest" },
      pid: pest.id,
      note: `${pest.pranks} gemene streken`,
    });
  if (state.final)
    awards.push({
      emoji: "🧀",
      title: { nl: "Kaaskop van het Jaar", en: "Cheesehead of the Year" },
      pid: state.final.loserId,
      note: "Laatste plaats",
    });
  return awards;
}

export function toView(state: RoomState, me: string | null, t: number): RoomView {
  const r = state.current;
  const players = state.players.map((p) => {
    let answered = false;
    if (r && state.phase === "play" && r.kind !== "bike")
      answered = r.answers[p.id] !== undefined || (r.kind === "poem" && p.id === r.targetId);
    if (r && state.phase === "vote") answered = r.votes[p.id] !== undefined;
    return {
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      score: p.score,
      titles: p.titles,
      handCount: p.hand.length,
      shield: p.shield,
      double: p.double,
      connected: connected(p, t),
      punished: p.punished,
      pranks: p.pranks,
      answered,
    };
  });
  const meP = byId(state, me);
  const code = state.code;
  const seed = [...code].reduce((a, c) => a + c.charCodeAt(0), 0);
  return {
    now: t,
    code,
    phase: state.phase,
    phaseStartedAt: state.phaseStartedAt,
    phaseEndsAt: state.phaseEndsAt,
    round: state.round,
    totalRounds: state.totalRounds,
    hostId: state.hostId,
    me: meP?.id ?? null,
    players,
    hand: meP?.hand ?? [],
    game: r
      ? {
          kind: r.kind,
          startedAt: r.startedAt,
          q: r.q,
          options: r.options,
          text: r.text,
          start: r.start,
          hint: r.hint,
          targetId: r.targetId,
          lines:
            state.phase === "vote"
              ? r.lines.map((l) => ({ text: l.text, mine: l.pid === me }))
              : undefined,
          progress: r.kind === "bike" ? r.progress : undefined,
          myAnswer: me ? (r.answers[me] ?? null) : null,
          myVote: me ? (r.votes[me] ?? null) : null,
        }
      : null,
    reveal: state.phase === "reveal" ? state.reveal : null,
    final:
      state.phase === "final" && state.final
        ? {
            loserId: state.final.loserId,
            punishment: state.final.punishment,
            awards: buildAwards(state),
            wisdom: WISDOM[seed % WISDOM.length],
          }
        : null,
  };
}
