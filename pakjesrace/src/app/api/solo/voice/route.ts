import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { getRegistry } from "@/lib/race/registry";
import { getTemporaryTtsKey } from "@/lib/race/temporary-tts-key";
import { synthesizeLine } from "@/lib/race/tts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
let allowed: Map<string, boolean> | null = null;
function phrases() {
  if (allowed) return allowed;
  const sandbox: { window: { PG?: { PHRASES?: Record<string, [string, string, number?][]> } } } = { window: {} };
  vm.runInNewContext(readFileSync(join(process.cwd(), "public/game/js/data.js"), "utf8"), sandbox, {timeout: 1000});
  allowed = new Map();
  for (const rows of Object.values(sandbox.window.PG?.PHRASES ?? {})) for (const p of rows) {
    if (p[0].length <= 100 && !p[0].includes("{name}")) {
      const spicy = !!p[2];
      allowed.set(p[0], (allowed.get(p[0]) ?? true) && spicy);
    }
  }
  allowed.set("Nou breekt mijn klomp!", false);
  return allowed;
}
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { const text = await req.text(); if (text.length > 4096) return new Response(null, {status: 413}); b = JSON.parse(text); }
  catch { return new Response(null, {status: 400}); }
  const room = getRegistry().get(String(b.room || ""));
  const token = typeof b.token === "string" ? b.token : "";
  if (!room || room.mode !== "solo" || !token || token !== room.hostToken) return new Response(null, {status: 403});
  const text = typeof b.text === "string" ? b.text : "";
  const entry = phrases().get(text);
  if (entry === undefined || (entry && b.spicy !== true)) return new Response(null, {status: 400});
  if (!getRegistry().allow(`solo-voice:${room.code}`, 8, 8 / 20)) return new Response(null, {status: 429});
  const r = await synthesizeLine(room.code, "", true, typeof b.model === "string" ? b.model : undefined, getTemporaryTtsKey(room.code), false, text);
  if (!r.ok) return new Response(null, {status:r.status, headers:{"X-Tts-Reason":r.reason, "Cache-Control":"no-store"}});
  return new Response(new Uint8Array(r.bytes), {headers:{"Content-Type":r.type,"Cache-Control":"no-store"}});
}
