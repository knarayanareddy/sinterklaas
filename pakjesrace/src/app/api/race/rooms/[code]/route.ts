import { getRegistry, clientIp } from "@/lib/race/registry";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Public, minimal room info for the join page. Never returns tokens or scores. */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const reg = getRegistry();
  if (!reg.allow(`info:${clientIp(req)}`, 30, 1)) return Response.json({ error: "rate_limited" }, { status: 429 });
  const { code } = await ctx.params;
  const room = reg.get(code);
  if (!room) return Response.json({ exists: false }, { status: 404 });
  const seated = room.players.filter(Boolean).length;
  return Response.json({ exists: true, phase: room.phase, seatsFree: room.playerLimit - seated, language: room.language, joinable: room.phase === "lobby" && seated < room.playerLimit });
}
