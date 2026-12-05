import { getView, type Action } from "@/lib/game/engine";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  try {
    const body = await req.json();
    const token = String(body.token ?? "");
    const action = body.action as Action | undefined;
    const res = await getView(code, token, action);
    if (res.status !== 200) return Response.json({ error: res.error }, { status: res.status });
    return Response.json({ view: res.view, actionError: res.actionError });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 500 });
  }
}
