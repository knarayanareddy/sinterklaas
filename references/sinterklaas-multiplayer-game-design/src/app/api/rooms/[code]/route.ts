import { getState, GameError } from "@/lib/engine";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const pid = new URL(req.url).searchParams.get("pid") ?? "";
    const state = await getState(code, pid);
    if (!state) return Response.json({ error: "Room not found" }, { status: 404 });
    return Response.json(state);
  } catch (e) {
    const status = e instanceof GameError ? e.status : 500;
    return Response.json({ error: e instanceof GameError ? e.message : "Server error" }, { status });
  }
}
