import { eq, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { rooms } from "@/db/schema";
import type { RoomState } from "./types";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";

export function makeCode(): string {
  let c = "";
  for (let i = 0; i < 4; i++) c += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return c;
}

export async function insertRoom(build: (code: string) => RoomState): Promise<RoomState> {
  // opportunistic cleanup of old parties
  await db.delete(rooms).where(lt(rooms.updatedAt, sql`now() - interval '1 day'`));
  for (let i = 0; i < 20; i++) {
    const code = makeCode();
    const state = build(code);
    const res = await db
      .insert(rooms)
      .values({ code, state })
      .onConflictDoNothing()
      .returning({ code: rooms.code });
    if (res.length) return state;
  }
  throw new Error("Could not allocate a room code");
}

export async function readRoom(code: string): Promise<RoomState | null> {
  const rows = await db.select().from(rooms).where(eq(rooms.code, code)).limit(1);
  return rows[0]?.state ?? null;
}

/** Runs `fn` against the room state under a row lock and persists the result. */
export async function mutateRoom<T>(
  code: string,
  fn: (state: RoomState, t: number) => T,
): Promise<{ state: RoomState; result: T } | null> {
  return db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(rooms)
      .where(eq(rooms.code, code))
      .limit(1)
      .for("update");
    const row = rows[0];
    if (!row) return null;
    const state = row.state;
    const result = fn(state, Date.now());
    await tx
      .update(rooms)
      .set({ state, updatedAt: new Date() })
      .where(eq(rooms.code, code));
    return { state, result };
  });
}
