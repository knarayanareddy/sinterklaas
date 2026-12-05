/**
 * Process-wide room registry + realtime fan-out.
 *
 * Transport: Server-Sent Events (server → client) + small HTTP POSTs (client → server). It runs
 * inside the normal Next.js server (no custom server needed) and keeps all rooms in memory, so
 * the app must run as ONE long-lived Node process (see docs/RACE.md → Hosting).
 */
import { randomBytes } from "node:crypto";
import { RaceRoom, type MatchResults, type OutMsg } from "./room";
import { RACE, type Language, type PrankLevel } from "./config";

export interface Subscriber {
  id: number;
  role: "host" | "player";
  slot: number;
  send: (event: string, data: unknown) => void;
  close: () => void;
}
interface Entry { room: RaceRoom; subs: Set<Subscriber>; lastSnap: number }

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I / O: easy to read from a couch
const MAX_ROOMS = 200;

class Registry {
  rooms = new Map<string, Entry>();
  private subSeq = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private buckets = new Map<string, { tokens: number; at: number }>();

  constructor() { this.ensureTimer(); }

  private ensureTimer() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tickAll(), 250);
    (this.timer as unknown as { unref?: () => void }).unref?.();
  }

  /** Token bucket. Returns true if the call is allowed. */
  allow(key: string, capacity: number, perSec: number, now = Date.now()): boolean {
    const b = this.buckets.get(key) ?? { tokens: capacity, at: now };
    b.tokens = Math.min(capacity, b.tokens + ((now - b.at) / 1000) * perSec);
    b.at = now;
    const ok = b.tokens >= 1;
    if (ok) b.tokens -= 1;
    this.buckets.set(key, b);
    if (this.buckets.size > 5000) for (const [k, v] of this.buckets) if (now - v.at > 120_000) this.buckets.delete(k);
    return ok;
  }

  createRoom(opts: { language?: Language; prankLevel?: PrankLevel; mode?: "race" | "solo" } = {}): { room: RaceRoom } | { error: "busy" } {
    if (this.rooms.size >= MAX_ROOMS) return { error: "busy" };
    let code = "";
    do {
      const b = randomBytes(4);
      code = Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join("");
    } while (this.rooms.has(code));
    const room = new RaceRoom(code, randomBytes(24).toString("hex"), { now: Date.now(), ...opts });
    room.onEnded = (r, res) => { void persistResults(r, res); };
    this.rooms.set(code, { room, subs: new Set(), lastSnap: 0 });
    return { room };
  }

  get(code: string): RaceRoom | null { return this.rooms.get(String(code).toUpperCase())?.room ?? null; }

  subscribe(code: string, role: "host" | "player", token: string, send: Subscriber["send"], close: () => void): { unsubscribe: () => void } | { error: string } {
    const entry = this.rooms.get(String(code).toUpperCase());
    if (!entry) return { error: "no_room" };
    const room = entry.room;
    const now = Date.now();
    let slot = -1;
    if (role === "host") {
      if (token !== room.hostToken) return { error: "forbidden" };
      room.touchHost(now);
    } else {
      const p = room.playerByToken(token);
      if (!p) return { error: "forbidden" };
      slot = p.slot;
      room.touchPlayer(p, now);
    }
    const sub: Subscriber = { id: ++this.subSeq, role, slot, send, close };
    entry.subs.add(sub);
    send("snapshot", room.view(now));
    room.dirty = true;
    this.flush(entry);
    return {
      unsubscribe: () => {
        entry.subs.delete(sub);
        const t = Date.now();
        if (role === "host") { if (![...entry.subs].some((s) => s.role === "host")) room.markHostStreamClosed(t); }
        else { const p = room.playerBySlot(slot); if (p && ![...entry.subs].some((s) => s.role === "player" && s.slot === slot)) room.markStreamClosed(p, t); }
      },
    };
  }

  /** Deliver queued room messages and (rate limited) the latest snapshot. */
  flush(entry: Entry, force = false) {
    const now = Date.now();
    const out = entry.room.drain();
    for (const m of out) this.route(entry, m);
    if (entry.room.dirty && (force || now - entry.lastSnap >= 120)) {
      entry.room.dirty = false;
      entry.lastSnap = now;
      const view = entry.room.view(now);
      for (const s of entry.subs) s.send("snapshot", view);
    }
  }
  flushRoom(code: string) { const e = this.rooms.get(String(code).toUpperCase()); if (e) this.flush(e); }

  private route(entry: Entry, m: OutMsg) {
    for (const s of entry.subs) {
      const hit =
        m.to === "all" ||
        (m.to === "host" && s.role === "host") ||
        (m.to === "players" && s.role === "player") ||
        (typeof m.to === "object" && s.role === "player" && s.slot === m.to.slot);
      if (hit) s.send(m.type, m.data);
    }
  }

  private tickAll() {
    const now = Date.now();
    for (const [code, entry] of this.rooms) {
      try {
        entry.room.tick(now);
        this.flush(entry);
        if (entry.room.isExpired(now)) {
          for (const s of entry.subs) s.close();
          this.rooms.delete(code);
        }
      } catch (e) {
        console.error("[race] tick error", code, e);
      }
    }
  }
}

const g = globalThis as typeof globalThis & { __pakjesraceRegistry?: Registry };
export function getRegistry(): Registry {
  if (!g.__pakjesraceRegistry) g.__pakjesraceRegistry = new Registry();
  return g.__pakjesraceRegistry;
}

async function persistResults(room: RaceRoom, results: MatchResults) {
  try {
    const { db } = await import("../../db");
    const { raceMatches } = await import("../../db/schema");
    await db.insert(raceMatches).values({
      roomCode: room.code, endedReason: results.reason, durationMs: results.durationMs, language: room.language, results: JSON.stringify(results.players),
    });
  } catch (e) {
    console.warn("[race] could not persist match (database unavailable?)", (e as Error).message);
  }
}

export function clientIp(req: Request): string {
  const xf = req.headers.get("x-forwarded-for");
  return (xf ? xf.split(",")[0].trim() : req.headers.get("x-real-ip") || "local").slice(0, 64);
}

export { RACE };
