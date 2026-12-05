import { getRegistry } from "@/lib/race/registry";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Server-Sent Events stream. ?role=host|player&token=... (EventSource cannot set headers). */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const u = new URL(req.url);
  const role = u.searchParams.get("role") === "host" ? "host" : "player";
  const token = (u.searchParams.get("token") || "").slice(0, 64);
  const reg = getRegistry();
  if (!reg.get(code)) return Response.json({ error: "no_room" }, { status: 404 });

  const enc = new TextEncoder();
  let cleanup: () => void = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const write = (s: string) => { if (!closed) { try { controller.enqueue(enc.encode(s)); } catch { closed = true; } } };
      const send = (event: string, data: unknown) => write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      const sub = reg.subscribe(code, role, token, send, () => cleanup());
      if ("error" in sub) {
        send("denied", { error: sub.error });
        closed = true;
        try { controller.close(); } catch { /* already closed */ }
        return;
      }
      write("retry: 1500\n\n");
      const ka = setInterval(() => write(": ka\n\n"), 12_000);
      let done = false;
      cleanup = () => {
        if (done) return;
        done = true;
        closed = true;
        clearInterval(ka);
        sub.unsubscribe();
        try { controller.close(); } catch { /* already closed */ }
      };
      req.signal.addEventListener("abort", () => cleanup());
    },
    cancel() { cleanup(); },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
