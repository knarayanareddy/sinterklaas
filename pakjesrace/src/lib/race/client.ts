"use client";
import type { RaceRoom } from "./room";

export type RoomView = ReturnType<RaceRoom["view"]>;
export type PlayerView = NonNullable<RoomView["players"][number]>;

export type StreamStatus = "connecting" | "open" | "reconnecting" | "denied" | "gone";

/**
 * EventSource with manual reconnect + stale-stream detection. The server sends a comment every 12 s, so
 * a stream that has been silent for 25 s is considered dead (phone slept, wifi roamed) and is reopened.
 */
export function openStream(opts: {
  code: string;
  role: "host" | "player";
  token: string;
  on: Record<string, (data: any) => void>; // eslint-disable-line @typescript-eslint/no-explicit-any
  onStatus: (s: StreamStatus) => void;
}) {
  let es: EventSource | null = null;
  let closed = false;
  let retry = 0;
  let lastMsg = Date.now();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const connect = () => {
    if (closed) return;
    opts.onStatus(retry === 0 ? "connecting" : "reconnecting");
    const url = `/api/race/rooms/${encodeURIComponent(opts.code)}/events?role=${opts.role}&token=${encodeURIComponent(opts.token)}`;
    es = new EventSource(url);
    es.onopen = () => { retry = 0; lastMsg = Date.now(); opts.onStatus("open"); };
    es.onmessage = () => { lastMsg = Date.now(); };
    for (const name of Object.keys(opts.on)) {
      es.addEventListener(name, (ev) => {
        lastMsg = Date.now();
        try { opts.on[name](JSON.parse((ev as MessageEvent).data)); } catch { /* ignore malformed */ }
      });
    }
    es.addEventListener("denied", () => { closed = true; es?.close(); opts.onStatus("denied"); });
    es.onerror = () => {
      es?.close();
      if (closed) return;
      opts.onStatus("reconnecting");
      retry++;
      timer = setTimeout(connect, Math.min(4000, 400 * retry));
    };
  };
  const watchdog = setInterval(() => {
    if (!closed && es && Date.now() - lastMsg > 25_000) { es.close(); retry++; connect(); }
  }, 5000);
  // Phones that were locked come back with a dead socket: reopen as soon as the page is visible again.
  const onVis = () => { if (document.visibilityState === "visible" && !closed) { es?.close(); retry = 0; connect(); } };
  document.addEventListener("visibilitychange", onVis);
  connect();
  return {
    close() { closed = true; es?.close(); clearInterval(watchdog); if (timer) clearTimeout(timer); document.removeEventListener("visibilitychange", onVis); },
  };
}

export async function act(code: string, token: string, type: string, payload: Record<string, unknown> = {}, timeoutMs = 4000) {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(`/api/race/rooms/${encodeURIComponent(code)}/act`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, type, ...payload }), signal: ctl.signal, keepalive: type === "input",
    });
    const j = await r.json().catch(() => ({}));
    return { status: r.status, body: j as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
  } catch {
    return { status: 0, body: {} as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
  } finally {
    clearTimeout(to);
  }
}

export const CLASS_INFO: Record<string, { name: string; en: string; color: string; icon: string; blurb: string }> = {
  fietsenmaker: { name: "Fietsenmaker", en: "Bike Mechanic", color: "#ee7a2c", icon: "🔧", blurb: "Tough, big wrench, close range" },
  tovenaar: { name: "Stroopwafel Tovenaar", en: "Stroopwafel Wizard", color: "#8b5cf6", icon: "🧙", blurb: "Throws waffles from a distance" },
  haring: { name: "Haringhooligan", en: "Herring Hooligan", color: "#2fa4c9", icon: "🐟", blurb: "Fastest runner, cheeky melee" },
};

export const fmtTime = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
