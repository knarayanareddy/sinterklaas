import { getRegistry } from "@/lib/race/registry";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Every client → server message goes through here: { token, type, ... }.
 * The token decides the role: the host (TV) token or a player token. Anything else is 403.
 */
export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const reg = getRegistry();
  const room = reg.get(code);
  if (!room) return Response.json({ error: "no_room" }, { status: 404 });
  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > 20_000) return Response.json({ error: "too_big" }, { status: 413 });
    body = JSON.parse(text);
  } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
  const token = typeof body.token === "string" ? body.token.slice(0, 64) : "";
  const type = typeof body.type === "string" ? body.type.slice(0, 16) : "";
  const now = Date.now();

  const isHost = token !== "" && token === room.hostToken;
  const player = isHost ? null : room.playerByToken(token);
  if (!isHost && !player) return Response.json({ error: "forbidden" }, { status: 403 });

  const limits: Record<string, [number, number]> = { input: [90, 60], buy: [6, 2], events: [40, 20], ping: [10, 5], solo: [90, 50] };
  const [cap, rate] = limits[type] ?? [20, 8];
  if (!reg.allow(`${room.code}:${token.slice(0, 12)}:${type}`, cap, rate, now)) return Response.json({ error: "rate_limited" }, { status: 429 });

  let out: Record<string, unknown> = { ok: true };
  if (isHost) {
    room.touchHost(now);
    switch (type) {
      case "ping": break;
      case "events": out = { ok: true, accepted: room.hostEvents(body.list, now) }; break;
      case "settings": out = { ok: room.setHostSettings({ language: body.language, prankLevel: body.prankLevel, playerLimit: body.playerLimit, customPhrases: body.customPhrases }) }; break;
      case "kick": out = { ok: room.kick(Number(body.slot)) }; break;
      case "start": out = { ok: room.forceStart() }; break;
      case "abort": out = { ok: room.abort() }; break;
      case "rematch": out = { ok: room.hostRematch() }; break;
      default: out = { ok: false, error: "unknown_type" };
    }
  } else if (player) {
    switch (type) {
      case "ping": room.touchPlayer(player, now); break;
      case "input": room.receiveInput(player.slot, body.s, now); break;
      case "ready": room.touchPlayer(player, now); out = { ok: room.ready(player.slot, body.v === true) }; break;
      case "profile": room.touchPlayer(player, now); out = { ok: room.setProfile(player.slot, { cls: body.cls, prank: body.prank }) }; break;
      case "solo": out = { ok: room.soloInput(player.slot, body.kind, body.value, now) }; break;
      case "phrase": out = { ok: room.addCustomPhrase(player.slot, body.text) }; break;
      case "buy": out = room.buy(player.slot, body.kind, body.req, now, body.targetSlot) as unknown as Record<string, unknown>; break;
      default: out = { ok: false, error: "unknown_type" };
    }
  }
  reg.flushRoom(code);
  return Response.json(out);
}
