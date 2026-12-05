import { act, GameError, type Action } from "@/lib/engine";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const body = (await req.json()) as { pid: string; action: Action };
    const state = await act(code, String(body.pid ?? ""), body.action);
    return Response.json({ state });
  } catch (e) {
    const status = e instanceof GameError ? e.status : 500;
    return Response.json({ error: e instanceof GameError ? e.message : "Server error" }, { status });
  }
}
