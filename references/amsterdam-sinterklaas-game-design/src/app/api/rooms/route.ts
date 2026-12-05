import { NextResponse } from "next/server";
import { AVATARS } from "@/lib/game/content";
import { createRoom } from "@/lib/game/store";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { name?: string; avatar?: string };
  const name = (body.name ?? "").trim().slice(0, 14);
  if (!name) return NextResponse.json({ error: "Vul een naam in (enter a name)." }, { status: 400 });
  const avatar = body.avatar && AVATARS.includes(body.avatar) ? body.avatar : "🎅";
  const { code, pid } = await createRoom(name, avatar);
  return NextResponse.json({ code, pid });
}
