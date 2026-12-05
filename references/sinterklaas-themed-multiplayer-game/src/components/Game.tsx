"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AVATARS, KIND_META, type ClientAction, type View } from "@/lib/game/types";
import {
  EffectBadges,
  FinalScreen,
  PowerScreen,
  QuizScreen,
  ResultScreen,
  TapScreen,
  VoteScreen,
  WriteScreen,
  ZapScreen,
} from "./Rounds";

const EXCLAIM = ["Gezellig!", "Jeetje!", "Nou nou!", "Oranje boven!", "Lekker puh!", "Doe maar gewoon!"];

function JoinForm({ code, onJoined }: { code: string; onJoined: (token: string) => void }) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[Math.floor(Math.random() * AVATARS.length)]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const join = async () => {
    setBusy(true);
    setErr("");
    const r = await fetch(`/api/rooms/${code}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, avatar }),
    });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(j.error ?? "Could not join");
    localStorage.setItem(`sint:${code}`, j.token);
    onJoined(j.token);
  };

  return (
    <div className="mx-auto max-w-md p-4 pt-10">
      <div className="card space-y-4 p-6">
        <div className="text-center">
          <div className="text-xs font-bold uppercase text-slate-500">Je gaat meespelen in kamer</div>
          <div className="title-font text-5xl tracking-widest text-blue-900">{code}</div>
        </div>
        <input
          className="input"
          placeholder="Je naam / your name"
          maxLength={14}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="flex flex-wrap justify-center gap-2">
          {AVATARS.map((a) => (
            <button
              key={a}
              onClick={() => setAvatar(a)}
              className={`h-12 w-12 rounded-xl text-2xl ${avatar === a ? "bg-orange-400 ring-4 ring-orange-600" : "bg-slate-200"}`}
            >
              {a}
            </button>
          ))}
        </div>
        {err && <p className="text-center font-bold text-red-600">{err}</p>}
        <button className="btn w-full" disabled={!name.trim() || busy} onClick={join}>
          Aan boord! ⚓
        </button>
        <a href="/" className="block text-center text-sm font-bold text-blue-700 underline">
          Terug
        </a>
      </div>
    </div>
  );
}

function VoyageLane({ view }: { view: View }) {
  const total = Math.max(1, view.totalRounds);
  const done = view.phase === "lobby" ? 0 : view.phase === "final" ? total : view.round + (view.phase === "result" || view.phase === "zap" || view.phase === "power" ? 1 : 0.4);
  const pct = Math.min(100, (done / total) * 100);
  return (
    <div className="relative mt-2 h-8">
      <div className="absolute inset-x-6 top-4 h-1.5 rounded-full bg-white/20" />
      <div className="absolute left-6 top-4 h-1.5 rounded-full bg-orange-400" style={{ width: `calc((100% - 3rem) * ${pct / 100})`, transition: "width 1s" }} />
      <span className="absolute left-0 top-0 text-lg" title="Spanje">🇪🇸</span>
      <span className="absolute right-0 top-0 text-lg" title="Amsterdam">🏠</span>
      <span
        className="absolute top-0 text-xl bob"
        style={{ left: `calc(1.5rem + (100% - 3rem) * ${pct / 100} - 0.7rem)`, transition: "left 1s" }}
      >
        🚢
      </span>
    </div>
  );
}

function Scoreboard({ view }: { view: View }) {
  const sorted = [...view.players].sort((a, b) => b.score - a.score);
  return (
    <div className="card-dark p-3">
      <div className="mb-2 text-xs font-bold uppercase tracking-widest text-orange-300">Pepernoten 🍪</div>
      <div className="space-y-1.5">
        {sorted.map((p, i) => (
          <div
            key={p.id}
            className={`flex items-center gap-2 rounded-xl px-2 py-1 ${p.id === view.me.id ? "bg-orange-400/25" : ""} ${p.active ? "" : "opacity-40"}`}
          >
            <span className="w-4 text-xs font-black text-amber-200/60">{i + 1}</span>
            <span className="text-xl">{p.avatar}</span>
            <span className="flex-1 truncate text-sm font-bold">
              {p.name} {p.isHost && "⭐"}
            </span>
            <EffectBadges effects={p.effects} />
            <span className="font-black tabular-nums">{p.score}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LogFeed({ view }: { view: View }) {
  const items = [...view.log].reverse().slice(0, 6);
  return (
    <div className="card-dark p-3">
      <div className="mb-2 text-xs font-bold uppercase tracking-widest text-orange-300">🎙️ Hoofdpiet zegt</div>
      {items.length === 0 && <p className="text-sm opacity-60">Nog niks. Even geduld...</p>}
      <div className="space-y-2">
        {items.map((l, i) => (
          <div key={`${l.t}-${i}`} className="text-sm slideup">
            <div className="font-bold">
              {l.emoji} {l.nl}
            </div>
            <div className="text-xs italic text-amber-100/60">{l.en}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Lobby({ view, send }: { view: View; send: (a: ClientAction) => void }) {
  const [copied, setCopied] = useState(false);
  const link = typeof window !== "undefined" ? `${window.location.origin}/r/${view.code}` : "";
  const [ex] = useState(() => EXCLAIM[Math.floor(Math.random() * EXCLAIM.length)]);
  return (
    <div className="space-y-4 text-center">
      <div className="card p-6">
        <div className="text-xs font-bold uppercase text-slate-500">Kamercode</div>
        <div className="title-font text-7xl tracking-[0.2em] text-blue-900">{view.code}</div>
        <button
          className="btn btn-blue mt-3 !py-2 text-sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {}
          }}
        >
          {copied ? "Gekopieerd ✓" : "📋 Kopieer uitnodiging"}
        </button>
      </div>
      <div className="card-dark p-4">
        <div className="mb-3 text-sm font-bold">{view.players.length} aan boord · {ex}</div>
        <div className="flex flex-wrap justify-center gap-2">
          {view.players.map((p) => (
            <span key={p.id} className="chip pop !text-sm">
              {p.avatar} {p.name} {p.isHost && "⭐"}
            </span>
          ))}
        </div>
      </div>
      {view.me.isHost ? (
        <div className="space-y-3">
          <label className="card-dark flex cursor-pointer items-center justify-between gap-3 p-3 text-left">
            <span>
              <span className="block font-bold">🌶️ Pittig modus (18+)</span>
              <span className="block text-xs opacity-70">Real Dutch swearing and spicier insults. Everyone has been warned.</span>
            </span>
            <input
              type="checkbox"
              className="h-6 w-6 accent-orange-500"
              checked={view.spicy}
              onChange={(e) => send({ type: "spicy", value: e.target.checked })}
            />
          </label>
          <button className="btn w-full text-xl" disabled={view.players.length < 2} onClick={() => send({ type: "start" })}>
            {view.players.length < 2 ? "Wacht op meer spelers (min. 2)" : "De stoomboot vertrekt! 🚢"}
          </button>
        </div>
      ) : (
        <p className="font-bold text-amber-100/80">Wachten tot de host de stoomboot laat vertrekken...</p>
      )}
      <div className="card-dark grid gap-2 p-4 text-left sm:grid-cols-2">
        {Object.values(KIND_META).map((m) => (
          <div key={m.title} className="text-sm">
            <b>
              {m.emoji} {m.title}
            </b>
            <div className="text-xs opacity-70">{m.blurb}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Game({ code }: { code: string }) {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [view, setView] = useState<View | null>(null);
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(0);
  const [lost, setLost] = useState(false);
  const offset = useRef(0);

  useEffect(() => {
    setToken(localStorage.getItem(`sint:${code}`));
  }, [code]);

  const send = useCallback(
    async (action?: ClientAction) => {
      if (!token) return;
      try {
        const r = await fetch(`/api/rooms/${code}/state`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, action }),
        });
        const j = await r.json();
        if (!r.ok) {
          if (r.status === 403 || r.status === 404) setLost(true);
          return;
        }
        offset.current = j.view.serverNow - Date.now();
        setView(j.view as View);
        if (j.actionError) {
          setToast(j.actionError);
          setTimeout(() => setToast(""), 2500);
        }
      } catch {
        /* network blip, next poll will retry */
      }
    },
    [code, token],
  );

  useEffect(() => {
    if (!token) return;
    send();
    const id = setInterval(() => send(), 1000);
    return () => clearInterval(id);
  }, [token, send]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + offset.current), 200);
    return () => clearInterval(id);
  }, []);

  if (lost)
    return (
      <div className="mx-auto max-w-md p-6 pt-20 text-center">
        <div className="card space-y-3 p-6">
          <div className="text-5xl">🌊</div>
          <p className="title-font text-2xl text-blue-900">Kamer niet gevonden</p>
          <p>This room does not exist or you are not in it.</p>
          <a href="/" className="btn">
            Naar de haven
          </a>
        </div>
      </div>
    );

  if (token === undefined) return null;
  if (token === null) return <JoinForm code={code.toUpperCase()} onJoined={(t) => setToken(t)} />;
  if (!view)
    return (
      <div className="p-20 text-center text-2xl font-bold">
        <span className="bob inline-block">🚢</span> Aan het laden...
      </div>
    );

  const n = now || view.serverNow;
  const props = { view, send, now: n };
  const effects = view.me.effects;
  const inPlay = ["play", "reveal", "vote"].includes(view.phase);
  const shaking = inPlay && effects.includes("shake");
  const frozenTap = view.phase === "play" && view.kind !== "tap" && effects.includes("frozen") && view.endsAt !== null && view.endsAt - n > (view.kind === "quiz" ? 11000 : 45000);

  let screen;
  switch (view.phase) {
    case "lobby":
      screen = <Lobby view={view} send={send} />;
      break;
    case "play":
      screen =
        view.kind === "tap" ? (
          <TapScreen key={`t${view.round}`} {...props} />
        ) : view.kind === "quiz" ? (
          <QuizScreen key={`q${view.round}-${view.content.qi}`} {...props} />
        ) : (
          <WriteScreen key={`w${view.round}`} {...props} />
        );
      break;
    case "reveal":
      screen = <QuizScreen key={`q${view.round}-${view.content.qi}`} {...props} />;
      break;
    case "vote":
      screen = <VoteScreen key={`v${view.round}`} {...props} />;
      break;
    case "result":
      screen = <ResultScreen key={`r${view.round}`} {...props} />;
      break;
    case "power":
      screen = <PowerScreen key={`p${view.round}`} {...props} />;
      break;
    case "zap":
      screen = <ZapScreen key={`z${view.round}`} {...props} />;
      break;
    case "final":
      screen = <FinalScreen {...props} />;
      break;
  }

  return (
    <div className={`relative min-h-screen ${shaking ? "shake" : ""}`}>
      {frozenTap && view.kind !== "quiz" && <div className="frost">🧊 Bevroren!</div>}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0f1a4d]/90 px-3 py-2 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
          <a href="/" className="title-font text-lg">
            🎅 Sint Ahoy!
          </a>
          <div className="flex items-center gap-2 text-sm font-bold">
            <span className="chip">Kamer {view.code}</span>
            <span className="chip">
              {view.me.avatar} {view.me.name} · {view.me.score} 🍪
            </span>
            <EffectBadges effects={effects} />
          </div>
        </div>
        <div className="mx-auto max-w-5xl">
          <VoyageLane view={view} />
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-4 p-3 pb-24 lg:grid-cols-[1fr_300px]">
        <main className="min-w-0">{screen}</main>
        <aside className="space-y-3">
          <Scoreboard view={view} />
          <LogFeed view={view} />
        </aside>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-red-600 px-5 py-2 font-bold shadow-xl pop">
          {toast}
        </div>
      )}
    </div>
  );
}
