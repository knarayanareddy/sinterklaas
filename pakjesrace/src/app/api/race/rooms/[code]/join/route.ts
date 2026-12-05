import { getRegistry, clientIp } from "@/lib/race/registry";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Phone joins (or re-joins) a room. A rejoin must present the secret token that was issued on first join;
 * a stranger without it can never take over a seat that is already taken.
 */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const reg = getRegistry();
  if (!reg.allow(`join:${clientIp(req)}`, 12, 12 / 60)) return Response.json({ error: "rate_limited", message: "Too many attempts. Wait a moment." }, { status: 429 });
  const { code } = await ctx.params;
  const room = reg.get(code);
  if (!room) return Response.json({ error: "no_room", message: "Room not found. Check the code on the TV." }, { status: 404 });
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
  const token = typeof body.token === "string" ? body.token.slice(0, 64) : undefined;
  const res = room.join(body.name, body.cls, token, Date.now());
  reg.flushRoom(code);
  if (!res.ok) return Response.json({ error: res.reason, message: res.message }, { status: res.reason === "full" || res.reason === "in_progress" ? 409 : 400 });
  return Response.json({ ok: true, slot: res.slot, token: res.token, resumed: res.resumed, code: room.code });
}
