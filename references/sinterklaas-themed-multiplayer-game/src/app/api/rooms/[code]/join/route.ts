import { joinRoom } from "@/lib/game/engine";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  try {
    const body = await req.json();
    const res = await joinRoom(code, {
      name: String(body.name ?? ""),
      avatar: String(body.avatar ?? ""),
    });
    if ("error" in res) return Response.json(res, { status: 400 });
    return Response.json(res);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 400 });
  }
}
