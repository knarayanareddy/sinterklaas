import { NextResponse } from "next/server";
import { AVATARS } from "@/lib/game/content";
import { handleAction, toPublic, type ActionBody } from "@/lib/game/engine";
import { joinRoom, mutateRoom } from "@/lib/game/store";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ code: string }> };

// Poll: advances the game clock lazily and returns this player's view (pid optional = TV spectator).
export async function GET(req: Request, ctx: Ctx) {
  const { code } = await ctx.params;
  const pid = new URL(req.url).searchParams.get("pid");
  const res = await mutateRoom(code, (room, now) => {
    const me = pid ? room.players.find((p) => p.id === pid) : undefined;
    if (me) me.lastSeen = now;
    return null;
  });
  if (!res.found) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  const known = pid && res.room.players.some((p) => p.id === pid);
  return NextResponse.json({ state: toPublic(res.room, known ? pid : null, Date.now()), joined: Boolean(known) });
}

export async function POST(req: Request, ctx: Ctx) {
  const { code } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as ActionBody & { pid?: string; name?: string; avatar?: string };

  if (body.type === "join") {
    const name = (body.name ?? "").trim().slice(0, 14);
    if (!name) return NextResponse.json({ error: "Vul een naam in (enter a name)." }, { status: 400 });
    const avatar = body.avatar && AVATARS.includes(body.avatar) ? body.avatar : "🎅";
    const { res, pid } = await joinRoom(code, body.pid ?? null, name, avatar);
    if (!res.found) return NextResponse.json({ error: "Room not found" }, { status: 404 });
    if (res.error) return NextResponse.json({ error: res.error }, { status: 400 });
    return NextResponse.json({ pid, state: toPublic(res.room, pid, Date.now()) });
  }

  const pid = body.pid ?? "";
  const res = await mutateRoom(code, (room, now) => handleAction(room, pid, body, now));
  if (!res.found) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  return NextResponse.json({ error: res.error, state: toPublic(res.room, pid, Date.now()) }, { status: res.error ? 400 : 200 });
}
