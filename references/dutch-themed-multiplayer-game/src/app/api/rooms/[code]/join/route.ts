import { joinRoom } from "@/game/engine";
import { mutateRoom } from "@/game/store";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code: raw } = await ctx.params;
  const code = raw.toUpperCase();
  const body = (await req.json().catch(() => ({}))) as { name?: string; avatar?: string };
  const res = await mutateRoom(code, (s, t) => joinRoom(s, body.name ?? "", body.avatar ?? "", t));
  if (!res) return Response.json({ error: "Room not found. Check the code!" }, { status: 404 });
  if (!res.result.player) return Response.json({ error: res.result.error }, { status: 400 });
  return Response.json({
    code,
    token: res.result.player.token,
    playerId: res.result.player.id,
  });
}
