import { desc, eq, lt } from "drizzle-orm";
import { randomUUID } from "crypto";
import { db } from "@/db";
import { hallOfFame, rooms } from "@/db/schema";
import { addPlayer, newRoom, tick } from "./engine";
import type { Room } from "./types";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

function makeCode() {
  let s = "";
  for (let i = 0; i < 4; i++) s += LETTERS[Math.floor(Math.random() * LETTERS.length)];
  return s;
}

export async function createRoom(name: string, avatar: string) {
  const now = Date.now();
  const pid = randomUUID().slice(0, 12);
  // tidy up old rooms (older than 12h)
  await db.delete(rooms).where(lt(rooms.updatedAt, now - 12 * 3600 * 1000));
  for (let i = 0; i < 20; i++) {
    const code = makeCode();
    const state = newRoom(code, { id: pid, name, avatar }, now);
    const res = await db.insert(rooms).values({ code, state, version: 0, updatedAt: now }).onConflictDoNothing().returning({ code: rooms.code });
    if (res.length) return { code, pid };
  }
  throw new Error("Could not allocate a room code");
}

export type MutateResult = { found: false } | { found: true; room: Room; error: string | null; extra?: string };

/** Runs fn on the room inside a row-locked transaction, ticks the clock, and persists. */
export async function mutateRoom(code: string, fn: (room: Room, now: number) => string | null): Promise<MutateResult> {
  return db.transaction(async (tx) => {
    const rows = await tx.select().from(rooms).where(eq(rooms.code, code.toUpperCase())).for("update");
    if (!rows.length) return { found: false } as const;
    const room = rows[0].state as Room;
    const now = Date.now();
    tick(room, now);
    const error = fn(room, now);
    tick(room, now);
    if (room.phase === "final" && !room.recorded) {
      room.recorded = true;
      const sorted = [...room.players].sort((a, b) => b.score - a.score);
      if (sorted.length >= 2) {
        await tx.insert(hallOfFame).values({
          winner: sorted[0].name,
          avatar: sorted[0].avatar,
          score: sorted[0].score,
          players: sorted.length,
          loser: sorted[sorted.length - 1].name,
        });
      }
    }
    await tx.update(rooms).set({ state: room, version: rows[0].version + 1, updatedAt: now }).where(eq(rooms.code, room.code));
    return { found: true, room, error } as const;
  });
}

export async function joinRoom(code: string, pid: string | null, name: string, avatar: string) {
  const id = pid ?? randomUUID().slice(0, 12);
  const res = await mutateRoom(code, (room, now) => addPlayer(room, id, name, avatar, now));
  return { res, pid: id };
}

export async function topFame(limit = 8) {
  return db.select().from(hallOfFame).orderBy(desc(hallOfFame.createdAt)).limit(limit);
}
