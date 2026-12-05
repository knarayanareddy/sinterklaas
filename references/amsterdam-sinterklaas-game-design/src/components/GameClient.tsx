"use client";

import Link from "next/link";
import { useState } from "react";
import { AVATARS } from "@/lib/game/content";
import Skyline from "./Skyline";
import { Play } from "./minigames";
import { Final, Intro, Lobby, PowersScreen, RevealScreen } from "./screens";
import { Feed, Scoreboard } from "./ui";
import { useNow, useRoom } from "./useRoom";

function JoinForm({ code, onJoin }: { code: string; onJoin: (name: string, avatar: string) => Promise<string | null> }) {
  const [name, setName] = useState(() => (typeof window !== "undefined" ? localStorage.getItem("sk-name") ?? "" : ""));
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="paper mx-auto mt-10 max-w-md space-y-4 p-6">
      <p className="text-center text-sm font-black uppercase tracking-widest text-[#d92b25]">Kamer {code}</p>
      <h1 className="title-font text-center text-3xl">Wie ben jij?</h1>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={14}
        placeholder="Jouw naam"
        className="w-full rounded-xl border-2 border-[#2a1a10]/20 bg-white p-3 text-xl outline-none focus:border-[#d92b25]"
      />
      <div className="grid grid-cols-8 gap-1.5">
        {AVATARS.map((a) => (
          <button key={a} onClick={() => setAvatar(a)} className={`rounded-xl p-1.5 text-2xl ${avatar === a ? "bg-[#ffc83d] ring-2 ring-[#d92b25]" : "bg-black/5"}`}>
            {a}
          </button>
        ))}
      </div>
      {err && <p className="text-center font-bold text-[#d92b25]">{err}</p>}
      <button
        className="btn btn-red w-full"
        disabled={!name.trim() || busy}
        onClick={async () => {
          setBusy(true);
          localStorage.setItem("sk-name", name);
          const e = await onJoin(name, avatar);
          setErr(e);
          setBusy(false);
        }}
      >
        Spring aan boord ⛵
      </button>
    </div>
  );
}

export default function GameClient({ code, tv = false }: { code: string; tv?: boolean }) {
  const { state, joined, missing, booted, error, act, join, getNow } = useRoom(code, tv);
  const now = useNow(getNow, 250);

  let body: React.ReactNode;
  if (missing) {
    body = (
      <div className="paper mx-auto mt-16 max-w-md space-y-3 p-8 text-center">
        <div className="text-6xl">🌊</div>
        <h1 className="title-font text-3xl">Kamer {code} bestaat niet</h1>
        <p>Die is de gracht in gevallen. Check the code, or start a new room.</p>
        <Link href="/" className="btn btn-red">
          Terug naar de Dam
        </Link>
      </div>
    );
  } else if (!booted || !state) {
    body = <div className="mt-24 text-center text-2xl font-black wiggle">🚲 Laden…</div>;
  } else if (!tv && !joined) {
    body = <JoinForm code={code} onJoin={join} />;
  } else {
    const props = { state, act, now, tv };
    body = (
      <div className="space-y-4">
        {state.phase !== "lobby" && state.phase !== "final" && (
          <div className="flex items-center justify-between">
            <span className="chip">
              Ronde {Math.max(1, state.roundNo)} / {state.totalRounds}
            </span>
            <span className="chip">{["😇 Gezellig", "🌶️ Pittig", "🔥 Smerig"][state.spice]}</span>
          </div>
        )}
        {state.phase === "lobby" && <Lobby {...props} />}
        {state.phase === "intro" && state.round && <Intro {...props} />}
        {state.phase === "play" && state.round && <Play state={state} act={act} now={now} getNow={getNow} tv={tv} />}
        {state.phase === "reveal" && state.reveal && <RevealScreen {...props} />}
        {state.phase === "powers" && <PowersScreen {...props} />}
        {state.phase === "final" && <Final {...props} />}
        {(state.phase === "play" || state.phase === "intro") && (
          <>
            <Scoreboard state={state} compact />
            <Feed items={state.feed} n={tv ? 4 : 2} />
          </>
        )}
      </div>
    );
  }

  return (
    <main className="relative min-h-screen pb-52">
      <div className={`relative z-10 mx-auto px-4 pt-4 ${tv ? "max-w-5xl text-lg" : "max-w-xl"}`}>
        <div className="mb-3 flex items-center justify-between">
          <Link href="/" className="title-font text-lg leading-none">
            🎅 Pakjesavond <span className="text-[#ffc83d]">Pandemonium</span>
          </Link>
          <span className="chip">{tv ? "📺 TV" : `#${code}`}</span>
        </div>
        {body}
      </div>
      {error && <div className="shake fixed inset-x-4 top-4 z-50 mx-auto max-w-md rounded-2xl bg-[#d92b25] p-3 text-center font-black shadow-xl">{error}</div>}
      <Skyline className="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-40 w-full opacity-80" />
    </main>
  );
}
