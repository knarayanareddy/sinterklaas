import { db } from "@/db";
import { roomEvents, roomPlayers, rooms } from "@/db/schema";
import { and, asc, eq, gt, isNull, ne, or, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const ALIVE_MS = 12000;

type InEvent = { kind?: string; to?: string | null; data?: unknown; key?: string | null };

export async function POST(req: Request) {
  let body: {
    code?: string;
    pid?: string;
    since?: number;
    state?: Record<string, unknown>;
    score?: number;
    events?: InEvent[];
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad_json" }, { status: 400 });
  }
  const code = String(body.code ?? "").toUpperCase().slice(0, 8);
  const pid = String(body.pid ?? "").slice(0, 64);
  const since = Number(body.since) || 0;
  const now = Date.now();

  try {
    const room = (await db.select().from(rooms).where(eq(rooms.code, code)))[0];
    if (!room) return Response.json({ error: "no_room" }, { status: 404 });

    const me = (
      await db
        .select({ id: roomPlayers.id })
        .from(roomPlayers)
        .where(and(eq(roomPlayers.roomCode, code), eq(roomPlayers.id, pid)))
    )[0];
    if (!me) return Response.json({ error: "not_in_room" }, { status: 410 });

    const patch: Partial<typeof roomPlayers.$inferInsert> = { lastSeen: now };
    if (body.state && typeof body.state === "object") {
      const s = JSON.stringify(body.state);
      if (s.length < 2000) patch.state = s;
    }
    if (typeof body.score === "number" && Number.isFinite(body.score)) {
      patch.score = Math.max(0, Math.min(9999, Math.floor(body.score)));
    }
    await db
      .update(roomPlayers)
      .set(patch)
      .where(and(eq(roomPlayers.roomCode, code), eq(roomPlayers.id, pid)));

    const accepted: string[] = [];
    const evs = Array.isArray(body.events) ? body.events.slice(0, 20) : [];
    for (const ev of evs) {
      const kind = String(ev.kind ?? "").slice(0, 16);
      if (!kind) continue;
      const data = JSON.stringify(ev.data ?? {});
      if (data.length > 1500) continue;
      const key = ev.key ? String(ev.key).slice(0, 48) : null;
      const row = {
        roomCode: code,
        kind,
        fromId: pid,
        toId: ev.to ? String(ev.to).slice(0, 64) : null,
        data,
        key,
        createdAt: now,
      };
      if (key) {
        const r = await db
          .insert(roomEvents)
          .values(row)
          .onConflictDoNothing()
          .returning({ id: roomEvents.id });
        if (r.length) accepted.push(key);
      } else {
        await db.insert(roomEvents).values(row);
      }
    }

    // finish the match when time is up
    let status = room.status;
    if (status === "playing" && room.startedAt && now >= room.startedAt + room.durationMs + 1500) {
      status = "done";
      await db.update(rooms).set({ status: "done" }).where(eq(rooms.code, code));
    }

    const rows = await db
      .select()
      .from(roomPlayers)
      .where(and(eq(roomPlayers.roomCode, code), sql`${roomPlayers.lastSeen} > ${now - ALIVE_MS}`))
      .orderBy(asc(roomPlayers.joinedAt));

    let hostId = room.hostId;
    if (rows.length && !rows.some((r) => r.id === hostId)) {
      hostId = rows[0].id;
      await db.update(rooms).set({ hostId }).where(eq(rooms.code, code));
    }

    const events = await db
      .select()
      .from(roomEvents)
      .where(
        and(
          eq(roomEvents.roomCode, code),
          gt(roomEvents.id, since),
          ne(roomEvents.fromId, pid),
          or(isNull(roomEvents.toId), eq(roomEvents.toId, pid)),
        ),
      )
      .orderBy(asc(roomEvents.id))
      .limit(150);

    const lastIdRow = await db
      .select({ m: sql<number>`coalesce(max(${roomEvents.id}), 0)` })
      .from(roomEvents)
      .where(eq(roomEvents.roomCode, code));

    return Response.json({
      ok: true,
      now,
      room: {
        code,
        status,
        hostId,
        seed: room.seed,
        startedAt: room.startedAt,
        durationMs: room.durationMs,
      },
      players: rows.map((r) => {
        let st: unknown = {};
        try {
          st = JSON.parse(r.state);
        } catch {
          st = {};
        }
        return { id: r.id, name: r.name, cls: r.cls, score: r.score, state: st };
      }),
      events: events
        .filter((e) => !e.toId || e.toId === pid)
        .map((e) => {
          let d: unknown = {};
          try {
            d = JSON.parse(e.data);
          } catch {
            d = {};
          }
          return { id: e.id, kind: e.kind, from: e.fromId, to: e.toId, data: d };
        }),
      // highest id seen so a client can skip filtered rows
      lastId: Number(lastIdRow[0]?.m ?? 0),
      accepted,
    });
  } catch (e) {
    console.error("sync error", e);
    return Response.json({ error: "server" }, { status: 500 });
  }
}
