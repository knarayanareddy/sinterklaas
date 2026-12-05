import { db } from "@/db";
import { roomEvents, roomPlayers, rooms } from "@/db/schema";
import { and, desc, eq, lt, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const MAX_PLAYERS = 6;
const ALIVE_MS = 12000;
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

function makeCode() {
  let s = "";
  for (let i = 0; i < 4; i++) s += LETTERS[Math.floor(Math.random() * LETTERS.length)];
  return s;
}

function clean(s: unknown, max: number, fallback: string) {
  const v = String(s ?? "").replace(/[^\p{L}\p{N} _.\-!]/gu, "").trim().slice(0, max);
  return v || fallback;
}

async function maxEventId(code: string) {
  const r = await db
    .select({ id: roomEvents.id })
    .from(roomEvents)
    .where(eq(roomEvents.roomCode, code))
    .orderBy(desc(roomEvents.id))
    .limit(1);
  return r[0]?.id ?? 0;
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad_json" }, { status: 400 });
  }
  const action = String(body.action ?? "");
  const pid = clean(body.pid, 64, "");
  if (!pid) return Response.json({ error: "no_pid" }, { status: 400 });
  const now = Date.now();

  try {
    if (action === "create") {
      // opportunistic cleanup of rooms older than 6 hours
      const old = now - 6 * 3600 * 1000;
      const oldRooms = await db.select({ code: rooms.code }).from(rooms).where(lt(rooms.createdAt, old));
      for (const o of oldRooms) {
        await db.delete(roomEvents).where(eq(roomEvents.roomCode, o.code));
        await db.delete(roomPlayers).where(eq(roomPlayers.roomCode, o.code));
        await db.delete(rooms).where(eq(rooms.code, o.code));
      }
      let code = makeCode();
      for (let i = 0; i < 20; i++) {
        const ex = await db.select({ c: rooms.code }).from(rooms).where(eq(rooms.code, code));
        if (!ex.length) break;
        code = makeCode();
      }
      await db.insert(rooms).values({
        code,
        hostId: pid,
        status: "lobby",
        seed: Math.floor(Math.random() * 2000000000),
        createdAt: now,
      });
      await db.insert(roomPlayers).values({
        roomCode: code,
        id: pid,
        name: clean(body.name, 20, "Speler"),
        cls: clean(body.cls, 16, "fietsenmaker"),
        joinedAt: now,
        lastSeen: now,
      });
      return Response.json({ ok: true, code, since: 0 });
    }

    const code = clean(body.code, 8, "").toUpperCase();
    const room = (await db.select().from(rooms).where(eq(rooms.code, code)))[0];
    if (!room) return Response.json({ error: "no_room" }, { status: 404 });

    if (action === "join") {
      const alive = await db
        .select({ id: roomPlayers.id })
        .from(roomPlayers)
        .where(and(eq(roomPlayers.roomCode, code), sql`${roomPlayers.lastSeen} > ${now - ALIVE_MS}`));
      const already = alive.some((a) => a.id === pid);
      if (!already && alive.length >= MAX_PLAYERS) return Response.json({ error: "full" }, { status: 409 });
      await db
        .insert(roomPlayers)
        .values({
          roomCode: code,
          id: pid,
          name: clean(body.name, 20, "Speler"),
          cls: clean(body.cls, 16, "fietsenmaker"),
          joinedAt: now,
          lastSeen: now,
        })
        .onConflictDoUpdate({
          target: [roomPlayers.roomCode, roomPlayers.id],
          set: {
            name: clean(body.name, 20, "Speler"),
            cls: clean(body.cls, 16, "fietsenmaker"),
            lastSeen: now,
          },
        });
      return Response.json({ ok: true, code, since: await maxEventId(code) });
    }

    if (action === "start") {
      if (room.hostId !== pid) return Response.json({ error: "not_host" }, { status: 403 });
      const seed = Math.floor(Math.random() * 2000000000);
      await db.delete(roomEvents).where(eq(roomEvents.roomCode, code));
      await db.update(roomPlayers).set({ score: 0, state: "{}" }).where(eq(roomPlayers.roomCode, code));
      await db
        .update(rooms)
        .set({ status: "playing", startedAt: now + 4500, seed, durationMs: 150000 })
        .where(eq(rooms.code, code));
      await db.insert(roomEvents).values({ roomCode: code, kind: "start", fromId: pid, data: "{}", createdAt: now });
      return Response.json({ ok: true });
    }

    if (action === "rematch") {
      if (room.hostId !== pid) return Response.json({ error: "not_host" }, { status: 403 });
      await db.update(rooms).set({ status: "lobby", startedAt: null }).where(eq(rooms.code, code));
      await db.update(roomPlayers).set({ score: 0, state: "{}" }).where(eq(roomPlayers.roomCode, code));
      await db.insert(roomEvents).values({ roomCode: code, kind: "lobby", fromId: pid, data: "{}", createdAt: now });
      return Response.json({ ok: true });
    }

    if (action === "leave") {
      await db.delete(roomPlayers).where(and(eq(roomPlayers.roomCode, code), eq(roomPlayers.id, pid)));
      const left = await db.select({ id: roomPlayers.id }).from(roomPlayers).where(eq(roomPlayers.roomCode, code));
      if (!left.length) {
        await db.delete(roomEvents).where(eq(roomEvents.roomCode, code));
        await db.delete(rooms).where(eq(rooms.code, code));
      }
      return Response.json({ ok: true });
    }

    return Response.json({ error: "bad_action" }, { status: 400 });
  } catch (e) {
    console.error("rooms error", e);
    return Response.json({ error: "server" }, { status: 500 });
  }
}
