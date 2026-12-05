import { db } from "@/db";
import { scores } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const MODES = new Set(["story", "arena"]);

export async function GET(req: Request) {
  const mode = new URL(req.url).searchParams.get("mode") ?? "arena";
  if (!MODES.has(mode)) return Response.json({ error: "bad_mode" }, { status: 400 });
  try {
    const rows = await db
      .select({ name: scores.name, score: scores.score, meta: scores.meta, createdAt: scores.createdAt })
      .from(scores)
      .where(eq(scores.mode, mode))
      .orderBy(desc(scores.score))
      .limit(10);
    return Response.json({ ok: true, rows });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json();
    const mode = String(b.mode ?? "");
    const score = Math.floor(Number(b.score));
    if (!MODES.has(mode) || !Number.isFinite(score) || score < 0 || score > 1000000) {
      return Response.json({ error: "bad_request" }, { status: 400 });
    }
    const name = String(b.name ?? "Speler").replace(/[^\p{L}\p{N} _.\-!]/gu, "").trim().slice(0, 20) || "Speler";
    const playerKey = String(b.playerKey ?? "").replace(/[^A-Za-z0-9_\-]/g, "").slice(0, 64) || "anon";
    const meta = b.meta ? JSON.stringify(b.meta).slice(0, 300) : null;
    await db.insert(scores).values({ playerKey, name, mode, score, meta });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
