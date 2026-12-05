"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Action, RoomView } from "@/game/types";
import { Scoreboard } from "./ui";
import { AvatarPicker } from "./ui";
import { Bunting, Skyline } from "./Scenery";
import { BikeGame, Intro, Lobby, LikelyGame, PoemGame, QuizGame, VoteGame } from "./Screens";
import { Final, Hand, Revealed } from "./Results";

type Creds = { token: string; pid: string };
export type Act = (a: Action) => Promise<string | null>;

function JoinPrompt({ code, onJoined }: { code: string; onJoined: (c: Creds) => void }) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("kaaskop");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("pp:name");
    if (saved) setName(saved);
  }, []);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Vul je naam in!");
    setBusy(true);
    setError("");
    const res = await fetch(`/api/rooms/${code}/join`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, avatar }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Kon niet meedoen.");
      setBusy(false);
      return;
    }
    localStorage.setItem("pp:name", name.trim());
    const c = { token: data.token, pid: data.playerId };
    localStorage.setItem(`pp:${code}`, JSON.stringify(c));
    onJoined(c);
  }

  return (
    <main className="relative min-h-screen pb-56">
      <Bunting count={20} />
      <form onSubmit={join} className="card relative z-10 mx-auto mt-6 max-w-md p-5">
        <div className="text-center">
          <div className="text-5xl">🚪</div>
          <h1 className="font-display text-2xl">Doe mee met kamer</h1>
          <div className="font-display text-5xl tracking-[0.3em] text-[#d62828]">{code}</div>
        </div>
        <label className="mt-4 block">
          <span className="mb-1 block text-sm font-extrabold">Jouw naam</span>
          <input className="input" value={name} maxLength={14} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="mt-3">
          <span className="mb-1 block text-sm font-extrabold">Kies je Hollander</span>
          <AvatarPicker value={avatar} onChange={setAvatar} />
        </div>
        {error && <p className="mt-3 text-sm font-bold text-[#a01818]">{error}</p>}
        <button className="btn btn-red mt-4 w-full" disabled={busy}>
          Naar binnen!
        </button>
        <Link href="/" className="mt-3 block text-center text-sm font-bold underline">
          Terug naar start
        </Link>
      </form>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-52">
        <Skyline className="h-full w-full" />
      </div>
    </main>
  );
}

export default function RoomClient({ code }: { code: string }) {
  const [creds, setCreds] = useState<Creds | null | undefined>(undefined);
  const [view, setView] = useState<RoomView | null>(null);
  const [fatal, setFatal] = useState("");
  const [toast, setToast] = useState("");
  const [clock, setClock] = useState(0);
  const skew = useRef(0);
  const lastNow = useRef(0);

  useEffect(() => {
    const raw = localStorage.getItem(`pp:${code}`);
    setCreds(raw ? (JSON.parse(raw) as Creds) : null);
  }, [code]);

  const accept = useCallback((v: RoomView) => {
    if (v.now < lastNow.current) return;
    lastNow.current = v.now;
    skew.current = v.now - Date.now();
    setView(v);
  }, []);

  useEffect(() => {
    if (!creds) return;
    let stop = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/rooms/${code}`, {
          headers: { "x-token": creds.token },
          cache: "no-store",
        });
        if (res.status === 404) {
          setFatal("Deze kamer bestaat niet (meer). Misschien is het feest al afgelopen?");
          return;
        }
        const v = (await res.json()) as RoomView;
        if (!stop) accept(v);
      } catch {
        /* network blip; next poll will retry */
      }
    };
    poll();
    const iv = setInterval(poll, 1000);
    return () => {
      stop = true;
      clearInterval(iv);
    };
  }, [creds, code, accept]);

  useEffect(() => {
    const iv = setInterval(() => setClock(Date.now() + skew.current), 200);
    return () => clearInterval(iv);
  }, []);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? "" : t)), 3500);
  }, []);

  const token = creds?.token;
  const act: Act = useCallback(
    async (a) => {
      if (!token) return "Not joined";
      try {
        const res = await fetch(`/api/rooms/${code}/action`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-token": token },
          body: JSON.stringify(a),
        });
        const data = await res.json();
        if (data.view) accept(data.view);
        if (!res.ok) {
          if (a.type !== "tap") flash(data.error || "Oeps!");
          return data.error || "Oeps!";
        }
        return null;
      } catch {
        return "Netwerkfout";
      }
    },
    [token, code, accept, flash],
  );

  if (fatal)
    return (
      <main className="mx-auto max-w-md p-8 text-center">
        <div className="text-6xl">🌧️</div>
        <p className="mt-4 text-lg font-bold">{fatal}</p>
        <Link href="/" className="btn btn-gold mt-6">
          Naar het beginscherm
        </Link>
      </main>
    );

  if (creds === undefined) return <main className="p-8 text-center text-xl font-bold">Laden...</main>;
  if (creds === null || (view && view.me === null))
    return (
      <JoinPrompt
        code={code}
        onJoined={(c) => {
          setView(null);
          lastNow.current = 0;
          setCreds(c);
        }}
      />
    );
  if (!view)
    return (
      <main className="grid min-h-screen place-items-center text-center">
        <div>
          <div className="anim-floaty text-6xl">🚲</div>
          <p className="mt-3 text-lg font-bold">Even trappen... (connecting)</p>
        </div>
      </main>
    );

  const now = clock || view.now;
  const isHost = view.me === view.hostId;
  const inGame = view.phase !== "lobby" && view.phase !== "final";

  return (
    <div className="relative min-h-screen pb-28">
      <div className="sticky top-0 z-30 border-b-2 border-white/10 bg-[#0d1438]/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-3 py-2 text-sm font-extrabold">
          <Link href="/" className="font-display text-[#ff6b00]">
            🎅 Pakjesavond
          </Link>
          <div className="flex items-center gap-3">
            {inGame && (
              <span className="rounded-full bg-white/10 px-2 py-0.5">
                Ronde {view.round}/{view.totalRounds}
              </span>
            )}
            <span className="rounded-full bg-[#ffc933] px-2 py-0.5 font-display text-[#1a1a2e]">{view.code}</span>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-2xl space-y-4 px-3 pt-4">
        {view.phase === "lobby" && <Lobby v={view} act={act} isHost={isHost} />}
        {view.phase === "intro" && <Intro v={view} now={now} isHost={isHost} act={act} />}
        {view.phase === "play" && view.game && (
          <>
            {(view.game.kind === "quiz" || view.game.kind === "fakereal") && (
              <QuizGame key={view.round} v={view} now={now} act={act} />
            )}
            {view.game.kind === "likely" && <LikelyGame key={view.round} v={view} now={now} act={act} />}
            {view.game.kind === "poem" && <PoemGame key={view.round} v={view} now={now} act={act} />}
            {view.game.kind === "bike" && <BikeGame key={view.round} v={view} now={now} act={act} />}
          </>
        )}
        {view.phase === "vote" && <VoteGame key={view.round} v={view} now={now} act={act} />}
        {view.phase === "reveal" && view.reveal && (
          <Revealed v={view} now={now} isHost={isHost} act={act} />
        )}
        {view.phase === "final" && view.final && <Final v={view} isHost={isHost} act={act} />}

        {view.phase !== "final" && (
          <Scoreboard
            players={view.players}
            me={view.me}
            hostId={view.hostId}
            deltas={view.phase === "reveal" ? view.reveal?.deltas : undefined}
            showAnswered={view.phase === "play" || view.phase === "vote"}
          />
        )}
        {inGame && view.phase !== "reveal" && <Hand v={view} act={act} active={false} />}
      </main>

      {toast && (
        <div className="anim-pop fixed inset-x-0 bottom-6 z-50 mx-auto w-fit max-w-[90vw] rounded-2xl border-[3px] border-[#1a1a2e] bg-[#ffc933] px-4 py-2 text-center font-extrabold text-[#1a1a2e] shadow-[0_5px_0_#1a1a2e]">
          {toast}
        </div>
      )}
    </div>
  );
}
