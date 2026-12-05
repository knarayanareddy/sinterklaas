import { advance, toView } from "@/game/engine";
import { mutateRoom, readRoom } from "@/game/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code: raw } = await ctx.params;
  const code = raw.toUpperCase();
  const token = req.headers.get("x-token") ?? "";
  let state = await readRoom(code);
  if (!state) return Response.json({ error: "Room not found" }, { status: 404 });

  const t = Date.now();
  const me = state.players.find((p) => p.token === token);
  const stale = !!me && t - me.lastSeen > 3000;
  const probe = structuredClone(state);
  const needs = advance(probe, t);

  if (needs || stale) {
    const res = await mutateRoom(code, (s, now) => {
      const m = s.players.find((p) => p.token === token);
      if (m) m.lastSeen = now;
      advance(s, now);
    });
    if (res) state = res.state;
  }
  return Response.json(toView(state, me?.id ?? null, Date.now()));
}
