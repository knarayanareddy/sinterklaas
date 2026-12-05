import { getRegistry, clientIp } from "@/lib/race/registry";
import { resolveBaseUrl } from "@/lib/race/baseurl";
import { isLanguage, isPrankLevel } from "@/lib/race/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** TV creates a room. Returns the host token (secret) and the URL phones should open. */
export async function POST(req: Request) {
  const reg = getRegistry();
  if (!reg.allow(`create:${clientIp(req)}`, 8, 8 / 60)) return Response.json({ error: "rate_limited" }, { status: 429 });
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* empty body is fine */ }
  const made = reg.createRoom({
    mode: body.mode === "solo" ? "solo" : "race",
    language: isLanguage(body.language) ? body.language : undefined,
    prankLevel: isPrankLevel(body.prankLevel) ? body.prankLevel : undefined,
  });
  if ("error" in made) return Response.json({ error: "busy" }, { status: 503 });
  const info = resolveBaseUrl(req, body.baseUrl);
  return Response.json({
    code: made.room.code,
    hostToken: made.room.hostToken,
    joinUrl: `${info.baseUrl}${made.room.mode === "solo" ? "/solo/p/" : "/p/"}${made.room.code}`,
    baseUrl: info.baseUrl,
    baseUrlSource: info.source,
    warnings: info.warnings,
    lanIps: info.lanIps,
  });
}

/** Tells the TV which URL to encode in the QR code (used when the base URL is edited on the TV). */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const info = resolveBaseUrl(req, u.searchParams.get("baseUrl"));
  const code = (u.searchParams.get("code") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8);
  return Response.json({ baseUrl: info.baseUrl, baseUrlSource: info.source, warnings: info.warnings, lanIps: info.lanIps, joinUrl: code ? `${info.baseUrl}/p/${code}` : null });
}
