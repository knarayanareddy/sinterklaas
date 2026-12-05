import { joinRoom, GameError } from "@/lib/engine";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const body = await req.json();
    const res = await joinRoom(code, body.name, body.avatar);
    return Response.json(res);
  } catch (e) {
    const status = e instanceof GameError ? e.status : 500;
    return Response.json({ error: e instanceof GameError ? e.message : "Server error" }, { status });
  }
}
