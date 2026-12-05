"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicRoom } from "@/lib/game/types";

export interface Act {
  (body: Record<string, unknown>): Promise<string | null>;
}

export function useRoom(code: string, tv: boolean) {
  const [state, setState] = useState<PublicRoom | null>(null);
  const [pid, setPid] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [missing, setMissing] = useState(false);
  const [booted, setBooted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const offset = useRef(0);
  const pidRef = useRef<string | null>(null);

  useEffect(() => {
    const stored = tv ? null : localStorage.getItem(`sk-pid-${code}`);
    pidRef.current = stored;
    setPid(stored);
    setBooted(true);
  }, [code, tv]);

  const getNow = useCallback(() => Date.now() + offset.current, []);

  const apply = useCallback((s: PublicRoom, t0?: number) => {
    const t1 = Date.now();
    const mid = t0 ? (t0 + t1) / 2 : t1;
    offset.current = s.serverNow - mid;
    setState(s);
  }, []);

  useEffect(() => {
    if (!booted) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => {
      const t0 = Date.now();
      try {
        const q = pidRef.current ? `?pid=${pidRef.current}` : "";
        const res = await fetch(`/api/rooms/${code}${q}`, { cache: "no-store" });
        if (res.status === 404) {
          setMissing(true);
        } else if (res.ok) {
          const data = (await res.json()) as { state: PublicRoom; joined: boolean };
          if (!stop) {
            apply(data.state, t0);
            setJoined(data.joined);
          }
        }
      } catch {
        /* network blip – try again */
      }
      if (!stop) timer = setTimeout(loop, tv ? 1100 : 900);
    };
    loop();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [booted, code, tv, apply]);

  const flash = useCallback((msg: string) => {
    setError(msg);
    setTimeout(() => setError(null), 3500);
  }, []);

  const act: Act = useCallback(
    async (body) => {
      const t0 = Date.now();
      try {
        const res = await fetch(`/api/rooms/${code}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...body, pid: pidRef.current }),
        });
        const data = (await res.json()) as { error?: string | null; state?: PublicRoom };
        if (data.state) apply(data.state, t0);
        if (data.error) {
          flash(data.error);
          return data.error;
        }
        return null;
      } catch {
        flash("Netwerkfout, probeer opnieuw.");
        return "network";
      }
    },
    [code, apply, flash],
  );

  const join = useCallback(
    async (name: string, avatar: string) => {
      const t0 = Date.now();
      const res = await fetch(`/api/rooms/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "join", name, avatar, pid: pidRef.current }),
      });
      const data = (await res.json()) as { error?: string; pid?: string; state?: PublicRoom };
      if (!res.ok || !data.pid || !data.state) return data.error ?? "Kon niet joinen";
      localStorage.setItem(`sk-pid-${code}`, data.pid);
      pidRef.current = data.pid;
      setPid(data.pid);
      setJoined(true);
      apply(data.state, t0);
      return null;
    },
    [code, apply],
  );

  return { state, pid, joined, missing, booted, error, act, join, getNow };
}

/** A ticking, server-synchronised clock. */
export function useNow(getNow: () => number, interval = 200) {
  const [now, setNow] = useState(() => getNow());
  useEffect(() => {
    const i = setInterval(() => setNow(getNow()), interval);
    return () => clearInterval(i);
  }, [getNow, interval]);
  return now;
}
