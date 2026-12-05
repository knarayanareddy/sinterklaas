import { createRoom } from "@/lib/game/engine";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const res = await createRoom({
      name: String(body.name ?? ""),
      avatar: String(body.avatar ?? ""),
      spicy: !!body.spicy,
      totalRounds: Number(body.totalRounds) === 5 ? 5 : 8,
    });
    return Response.json(res);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 400 });
  }
}
