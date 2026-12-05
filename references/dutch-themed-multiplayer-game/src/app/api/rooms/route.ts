import { insertRoom } from "@/game/store";
import { makePlayer, newRoom } from "@/game/engine";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { name?: string; avatar?: string };
  const t = Date.now();
  const host = makePlayer(null, body.name ?? "", body.avatar ?? "", t);
  const state = await insertRoom((code) => newRoom(code, host, t));
  return Response.json({ code: state.code, token: host.token, playerId: host.id });
}
