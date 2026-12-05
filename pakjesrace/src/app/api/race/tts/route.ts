import { getRegistry } from "@/lib/race/registry";
import { getTemporaryTtsKey, setTemporaryTtsKey, clearTemporaryTtsKey } from "@/lib/race/temporary-tts-key";
import { synthesizeLine, ttsConfig } from "@/lib/race/tts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Status for the TV settings panel. Never reveals the key. */
export async function GET() {
  const c = ttsConfig();
  return Response.json({ configured: c.configured, model: c.model, voices: c.voices, maxPerRoom: c.maxPerRoom, maxPerDay: c.maxPerDay });
}

/** { room, token, lineId } → audio bytes, or 204 / error (the game then just shows subtitles / uses the browser voice). */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return new Response(null, { status: 400 }); }
  const reg = getRegistry();
  const room = reg.get(String(b.room || ""));
  const token = String(b.token || "").slice(0, 64);
  if (!room || !(token === room.hostToken || room.playerByToken(token))) return new Response(null, { status: 403 });
  if (b.action === "set_key" || b.action === "clear_key") {
    // Only the room's TV can manage its key. Require same-origin HTTPS (localhost for local dev).
    if (token !== room.hostToken) return new Response(null, { status: 403 });
    let origin: URL;
    try { origin = new URL(req.headers.get("origin") || ""); } catch { return new Response(null, { status: 403 }); }
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    if (origin.host !== host || (origin.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(origin.hostname))) return new Response(null, { status: 403 });
    if (!reg.allow(`tts-key:${room.code}`, 5, 1 / 30)) return new Response(null, { status: 429 });
    if (b.action === "clear_key") { clearTemporaryTtsKey(room.code); return Response.json({ configured: !!process.env.OPENROUTER_API_KEY }, { headers: { "Cache-Control": "no-store" } }); }
    if (typeof b.key !== "string" || !/^sk-or-[A-Za-z0-9-]{20,200}$/.test(b.key)) return new Response(null, { status: 400 });
    setTemporaryTtsKey(room.code, b.key);
    return Response.json({ configured: true, expiresInSeconds: 3600 }, { headers: { "Cache-Control": "no-store" } });
  }
  const customText = typeof b.customText === "string" ? b.customText : undefined;
  if (customText !== undefined && (token !== room.hostToken || room.language !== "spicy" || !room.customPhrases.includes(customText))) return new Response(null, { status: 403 });
  // Only the TV asks for voices in practice; still limit per token to stop loops.
  if (!reg.allow(`tts:${room.code}:${token.slice(0, 10)}`, 8, 8 / 20)) return new Response(null, { status: 429 });
  const res = await synthesizeLine(room.code, String(b.lineId || "").slice(0, 24), room.language === "spicy", typeof b.model === "string" ? b.model : undefined, getTemporaryTtsKey(room.code), b.test === true, customText);
  if (!res.ok) return new Response(null, { status: res.status, headers: { "X-Tts-Reason": res.reason } });
  return new Response(new Uint8Array(res.bytes), {
    headers: { "Content-Type": res.type, "Cache-Control": customText ? "no-store" : "private, max-age=3600", "X-Tts-Cached": res.cached ? "1" : "0" },
  });
}
