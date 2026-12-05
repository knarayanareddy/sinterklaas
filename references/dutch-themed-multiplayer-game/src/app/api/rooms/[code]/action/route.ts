import { advance, applyAction, toView } from "@/game/engine";
import { mutateRoom } from "@/game/store";
import type { Action } from "@/game/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code: raw } = await ctx.params;
  const code = raw.toUpperCase();
  const token = req.headers.get("x-token") ?? "";
  const action = (await req.json().catch(() => null)) as Action | null;
  if (!action || typeof action.type !== "string")
    return Response.json({ error: "Bad action" }, { status: 400 });

  const res = await mutateRoom(code, (s, t) => {
    const me = s.players.find((p) => p.token === token);
    if (!me) return { error: "You're not in this room.", me: null as string | null };
    me.lastSeen = t;
    advance(s, t);
    const error = applyAction(s, me.id, action, t);
    advance(s, t);
    return { error, me: me.id as string | null };
  });
  if (!res) return Response.json({ error: "Room not found" }, { status: 404 });
  const view = toView(res.state, res.result.me, Date.now());
  if (res.result.error) return Response.json({ error: res.result.error, view }, { status: 400 });
  return Response.json({ view });
}
