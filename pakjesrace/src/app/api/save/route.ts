import { db } from "@/db";
import { saves } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

function key(v: unknown) {
  return String(v ?? "").replace(/[^A-Za-z0-9_\-]/g, "").slice(0, 64);
}

export async function GET(req: Request) {
  const k = key(new URL(req.url).searchParams.get("playerKey"));
  if (!k) return Response.json({ error: "no_key" }, { status: 400 });
  try {
    const row = (await db.select().from(saves).where(eq(saves.playerKey, k)))[0];
    if (!row) return Response.json({ ok: true, data: null });
    return Response.json({ ok: true, data: JSON.parse(row.data), updatedAt: row.updatedAt });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const k = key(body.playerKey);
    if (!k || typeof body.data !== "object" || body.data === null) {
      return Response.json({ error: "bad_request" }, { status: 400 });
    }
    const data = JSON.stringify(body.data);
    if (data.length > 60000) return Response.json({ error: "too_big" }, { status: 413 });
    await db
      .insert(saves)
      .values({ playerKey: k, data })
      .onConflictDoUpdate({ target: saves.playerKey, set: { data, updatedAt: new Date() } });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
