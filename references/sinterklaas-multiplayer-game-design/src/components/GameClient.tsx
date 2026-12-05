"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CARDS,
  PHRASES,
  SINT_LINES,
  SPICY_PHRASES,
  STOPS,
  type CardId,
  type PlayerView,
  type PublicRound,
  type StateView,
} from "@/lib/shared";
import { Confetti, Journey, PepernotenRain, Steamboat } from "./Scenery";
import { AVATAR_KEY, AvatarPicker, NAME_KEY, SintSays, pidKey } from "./ui";

type Send = (action: Record<string, unknown>) => Promise<boolean>;

function useNow(ms = 250) {
  const [n, setN] = useState(() => Date.now());
  useEffect(() => {
    const i = setInterval(() => setN(Date.now()), ms);
    return () => clearInterval(i);
  }, [ms]);
  return n;
}

const OPT_STYLES = [
  "from-[#e8203f] to-[#a50d27]",
  "from-[#2d63c8] to-[#1b3f8c]",
  "from-[#ff9a2e] to-[#dd6a00] text-[#2b1300]",
  "from-[#27a35a] to-[#177a40]",
];
const OPT_LETTERS = ["A", "B", "C", "D"];

export default function GameClient({ code }: { code: string }) {
  const [pid, setPid] = useState<string | null | undefined>(undefined);
  const [view, setView] = useState<StateView | null>(null);
  const [gone, setGone] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const offset = useRef(0);
  const now = useNow();

  useEffect(() => {
    setPid(localStorage.getItem(pidKey(code)));
  }, [code]);

  const flash = useCallback((m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    if (!pid) return;
    let stop = false;
    const poll = async () => {
      try {
        const r = await fetch(`/api/rooms/${code}?pid=${pid}`, { cache: "no-store" });
        const j = await r.json();
        if (stop) return;
        if (!r.ok) {
          if (r.status === 404 || r.status === 403) setGone(j.error ?? "Room gone");
          return;
        }
        offset.current = j.now - Date.now();
        setView(j as StateView);
      } catch {
        /* network blip, try again */
      }
    };
    poll();
    const i = setInterval(poll, 1400);
    return () => {
      stop = true;
      clearInterval(i);
    };
  }, [code, pid]);

  const send: Send = useCallback(
    async (action) => {
      try {
        const r = await fetch(`/api/rooms/${code}/act`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pid, action }),
        });
        const j = await r.json();
        if (!r.ok) {
          flash(j.error ?? "Oeps!");
          return false;
        }
        if (j.state) {
          offset.current = j.state.now - Date.now();
          setView(j.state as StateView);
        }
        return true;
      } catch {
        flash("Network hiccup, try again");
        return false;
      }
    },
    [code, pid, flash],
  );

  if (pid === undefined) return <Shell>{null}</Shell>;
  if (gone)
    return (
      <Shell>
        <div className="mx-auto mt-24 max-w-md text-center">
          <div className="text-6xl">🌊</div>
          <h1 className="mt-4 text-3xl font-black">Plons! {gone}</h1>
          <p className="mt-2 text-white/70">This boat sank or you were never aboard.</p>
          <Link href="/" className="btn btn-orange mt-6 inline-block">
            Back to the harbour
          </Link>
        </div>
      </Shell>
    );
  if (!pid) return <JoinGate code={code} onJoined={(id) => setPid(id)} />;
  if (!view)
    return (
      <Shell>
        <div className="mt-32 text-center text-xl font-bold">
          <Steamboat className="mx-auto anim-bob" size={200} />
          <p className="mt-4">Boarding the boat...</p>
        </div>
      </Shell>
    );

  const sNow = now + offset.current;
  const remaining = view.phaseEndsAt ? Math.max(0, Math.ceil((view.phaseEndsAt - sNow) / 1000)) : 0;
  const isHost = view.hostId === view.me.id;
  const stopIdx = view.round?.stopIdx ?? 0;

  return (
    <Shell>
      {view.phase === "finale" && <Confetti />}
      <header className="relative z-10">
        <div className="flag-bar" />
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link href="/" className="text-lg font-black tracking-tight">
            🚢 <span className="text-[var(--gold)]">Pakjesboot</span> Panic
          </Link>
          <button
            className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-sm font-black tracking-widest hover:bg-white/20"
            onClick={() => {
              navigator.clipboard?.writeText(`${location.origin}/room/${view.code}`);
              flash("Invite link copied! 🔗");
            }}
            title="Copy invite link"
          >
            {view.code} 🔗
          </button>
          {view.phase !== "lobby" && (
            <span className="rounded-full bg-[var(--sint)] px-3 py-1 text-xs font-black">
              Stop {Math.max(1, view.roundIndex + 1)}/{view.totalRounds}
            </span>
          )}
          <span className="ml-auto flex items-center gap-2 text-xs">
            <span className="rounded-full bg-white/10 px-2 py-1">
              {view.spice === 2 ? "🌶️ Pittig" : "🍬 Zoet"}
            </span>
            <button
              className="rounded-full bg-white/10 px-2 py-1 hover:bg-white/20"
              onClick={async () => {
                if (!confirm("Jump off the boat?")) return;
                await send({ type: "leave" });
                localStorage.removeItem(pidKey(code));
                location.href = "/";
              }}
            >
              Leave
            </button>
          </span>
        </div>
        {view.phase !== "lobby" && <Journey stopIdx={view.phase === "finale" ? STOPS.length - 1 : stopIdx} />}
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl gap-5 px-4 pb-40 pt-4 lg:grid-cols-[1fr_330px]">
        <section className="min-w-0">
          {view.phase === "lobby" && <Lobby view={view} isHost={isHost} send={send} now={now} />}
          {view.phase === "intro" && <Intro view={view} remaining={remaining} />}
          {view.phase === "play" && view.round && (
            <PlayScreen view={view} round={view.round} sNow={sNow} send={send} remaining={remaining} />
          )}
          {view.phase === "vote" && view.round && (
            <VoteScreen view={view} round={view.round} send={send} remaining={remaining} />
          )}
          {view.phase === "results" && view.round && (
            <Results view={view} round={view.round} isHost={isHost} send={send} remaining={remaining} />
          )}
          {view.phase === "finale" && <Finale view={view} isHost={isHost} send={send} />}
        </section>

        <aside className="space-y-4">
          <Scoreboard view={view} />
          <Feed view={view} />
        </aside>
      </main>

      <Hand view={view} send={send} />
      {view.me.punishment && view.phase !== "lobby" && (
        <div className="fixed inset-x-0 bottom-20 z-40 mx-auto max-w-xl px-4 sm:bottom-24">
          <div className="anim-shake rounded-2xl border-4 border-[var(--gold)] bg-[var(--sint)] p-4 shadow-2xl">
            <p className="text-xs font-black uppercase tracking-widest text-[var(--gold)]">🌿 De Roe — your punishment</p>
            <p className="mt-1 font-bold">{view.me.punishment}</p>
            <button className="btn btn-gold mt-3 !py-2 text-sm" onClick={() => send({ type: "punish_done" })}>
              Gedaan! ✓ (+1 point for being a good sport)
            </button>
          </div>
        </div>
      )}
      {toast && (
        <div className="anim-pop fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full bg-white px-5 py-2 text-sm font-black text-[#3a2410] shadow-2xl">
          {toast}
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="night-bg relative min-h-screen overflow-x-hidden">
      <PepernotenRain count={10} />
      {children}
    </div>
  );
}

// ---------------- Join gate ----------------
function JoinGate({ code, onJoined }: { code: string; onJoined: (id: string) => void }) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("🧀");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    setName(localStorage.getItem(NAME_KEY) ?? "");
    setAvatar(localStorage.getItem(AVATAR_KEY) ?? "🧀");
  }, []);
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
    if (!r.ok) return setErr(j.error ?? "Failed");
    localStorage.setItem(NAME_KEY, name);
    localStorage.setItem(AVATAR_KEY, avatar);
    localStorage.setItem(pidKey(code), j.playerId);
    onJoined(j.playerId);
  };
  return (
    <Shell>
      <div className="relative z-10 mx-auto mt-16 max-w-md px-4">
        <div className="paper p-6">
          <h1 className="text-2xl font-black">Aan boord! Room {code.toUpperCase()}</h1>
          <p className="mt-1 text-sm opacity-70">Pick a name and a mascot. Kaaskop not required.</p>
          <input
            value={name}
            maxLength={14}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="mt-4 w-full rounded-xl border-2 border-[#e0c37a] bg-white px-4 py-3 font-bold outline-none focus:border-[var(--oranje)]"
          />
          <div className="mt-4">
            <AvatarPicker value={avatar} onChange={setAvatar} />
          </div>
          {err && <p className="mt-3 font-bold text-[var(--sint)]">{err}</p>}
          <button className="btn btn-red mt-5 w-full" disabled={busy || !name.trim()} onClick={join}>
            Join the boat 🚢
          </button>
        </div>
      </div>
    </Shell>
  );
}

// ---------------- Lobby ----------------
function Lobby({ view, isHost, send, now }: { view: StateView; isHost: boolean; send: Send; now: number }) {
  const phrases = useMemo(() => (view.spice === 2 ? [...PHRASES, ...SPICY_PHRASES] : PHRASES), [view.spice]);
  const ph = phrases[Math.floor(now / 6000) % phrases.length];
  const roundOpts = [
    { n: 4, label: "Short hop", sub: "4 stops" },
    { n: 6, label: "Standard", sub: "6 stops" },
    { n: 8, label: "Epic voyage", sub: "8 stops" },
  ];
  return (
    <div className="space-y-5">
      <div className="paper relative overflow-hidden p-6 text-center">
        <p className="text-xs font-black uppercase tracking-[0.3em] opacity-60">Room code</p>
        <p className="title-glow mt-1 font-mono text-6xl font-black tracking-[0.2em] text-[var(--sint)]">{view.code}</p>
        <p className="mt-2 text-sm font-semibold opacity-70">
          Friends join at <b>/room/{view.code}</b> or the home page. Share the link with the 🔗 button above.
        </p>
        <Steamboat className="anim-bob mx-auto mt-3" size={170} />
      </div>

      <div className="panel p-4">
        <h2 className="mb-3 font-black">
          Crew on deck ({view.players.length}/12) <span className="text-xs font-normal text-white/50">need 2+</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          {view.players.map((p) => (
            <span
              key={p.id}
              className={`anim-pop flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 font-bold ${p.connected ? "" : "opacity-40"}`}
            >
              <span className="text-xl">{p.avatar}</span>
              {p.name}
              {p.isHost && <span title="Host">👑</span>}
            </span>
          ))}
        </div>
      </div>

      {isHost ? (
        <div className="panel space-y-4 p-4">
          <div>
            <p className="mb-2 text-xs font-black uppercase tracking-widest text-[var(--gold)]">Voyage length</p>
            <div className="grid grid-cols-3 gap-2">
              {roundOpts.map((o) => (
                <button
                  key={o.n}
                  onClick={() => send({ type: "settings", rounds: o.n })}
                  className={`rounded-xl border-2 p-2 text-sm font-bold ${
                    view.totalRounds === o.n ? "border-[var(--gold)] bg-[var(--gold)]/20" : "border-white/15 bg-white/5"
                  }`}
                >
                  {o.label}
                  <br />
                  <span className="text-xs font-normal opacity-70">{o.sub}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-black uppercase tracking-widest text-[var(--gold)]">Spice level</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => send({ type: "settings", spice: 1 })}
                className={`rounded-xl border-2 p-3 text-left text-sm ${
                  view.spice === 1 ? "border-[var(--gold)] bg-[var(--gold)]/20" : "border-white/15 bg-white/5"
                }`}
              >
                <b>🍬 Zoet</b>
                <br />
                <span className="opacity-70">Family friendly. &ldquo;Mafkees!&rdquo; is the worst it gets.</span>
              </button>
              <button
                onClick={() => send({ type: "settings", spice: 2 })}
                className={`rounded-xl border-2 p-3 text-left text-sm ${
                  view.spice === 2 ? "border-[var(--sint)] bg-[var(--sint)]/30" : "border-white/15 bg-white/5"
                }`}
              >
                <b>🌶️ Pittig</b>
                <br />
                <span className="opacity-70">Adults only. Real Dutch swearing and nastier dares.</span>
              </button>
            </div>
          </div>
          <button
            className="btn btn-red w-full text-lg"
            disabled={view.players.length < 2}
            onClick={() => send({ type: "start" })}
          >
            🚢 Zet de stoomboot in beweging!
          </button>
        </div>
      ) : (
        <div className="panel p-4 text-center font-bold">
          Waiting for <span className="text-[var(--gold)]">{view.players.find((p) => p.isHost)?.name}</span> to start...
          <p className="mt-1 text-xs font-normal text-white/60">
            {view.totalRounds} stops · {view.spice === 2 ? "🌶️ Pittig" : "🍬 Zoet"}
          </p>
        </div>
      )}

      <div key={ph.nl} className="anim-slide paper p-4">
        <p className="text-xs font-black uppercase tracking-widest opacity-50">Leer Nederlands · learn Dutch</p>
        <p className="mt-1 text-2xl font-black text-[var(--sint)]">&ldquo;{ph.nl}&rdquo;</p>
        <p className="font-semibold">{ph.en}</p>
        <p className="text-sm opacity-60">{ph.note}</p>
      </div>
      <SintSays text={SINT_LINES.lobby[Math.floor(now / 8000) % SINT_LINES.lobby.length]} />
      <HowTo />
    </div>
  );
}

function HowTo() {
  return (
    <div className="panel grid gap-3 p-4 text-sm sm:grid-cols-3">
      <div>
        <b className="text-[var(--gold)]">🧠 Win rounds</b>
        <p className="opacity-80">Trivia, tap races and roast poems earn points on Sint&apos;s journey from Spain to De Dam.</p>
      </div>
      <div>
        <b className="text-[var(--gold)]">🃏 Win powers</b>
        <p className="opacity-80">Round winners get a power card: steal points, swap scores, brand rivals with a Dutch insult.</p>
      </div>
      <div>
        <b className="text-[var(--gold)]">🌿 Suffer the Roe</b>
        <p className="opacity-80">Last place each round gets a real-life dare. Do it. Sint is watching.</p>
      </div>
    </div>
  );
}

// ---------------- Intro ----------------
function Intro({ view, remaining }: { view: StateView; remaining: number }) {
  const r = view.round!;
  const stop = STOPS[r.stopIdx];
  const target = view.players.find((p) => p.id === r.targetId);
  const lines = SINT_LINES[r.type];
  return (
    <div className="anim-pop space-y-5">
      <div className="paper p-6 text-center">
        <p className="text-5xl">{stop.emoji}</p>
        <p className="mt-1 text-xs font-black uppercase tracking-[0.3em] opacity-60">
          Stop {view.roundIndex + 1} · {stop.nl}
        </p>
        <h1 className="title-glow mt-2 text-4xl font-black text-[var(--sint)] sm:text-5xl">{r.title}</h1>
        <p className="font-bold opacity-70">{r.subtitle}</p>
        <p className="mx-auto mt-3 max-w-md">{r.blurb}</p>
        {r.multiplier > 1 && (
          <p className="mx-auto mt-3 inline-block rounded-full bg-[var(--gold)] px-4 py-1 font-black">
            🎁 PAKJESAVOND FINALE: points ×{r.multiplier}
          </p>
        )}
        {target && (
          <p className="mt-3 text-lg font-black">
            Today&apos;s victim: {target.avatar} <span className="text-[var(--sint)]">{target.name}</span> 🎯
          </p>
        )}
        <p className="mt-4 text-6xl font-black tabular-nums text-[var(--oranje)]">{remaining}</p>
      </div>
      <SintSays text={lines[(view.roundIndex + 1) % lines.length]} />
    </div>
  );
}

// ---------------- Play screens ----------------
function TimerBar({ total, left, color = "var(--oranje)" }: { total: number; left: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, (left / total) * 100));
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-white/15">
      <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

function WaitingFor({ players }: { players: PlayerView[] }) {
  return (
    <div className="panel p-3">
      <p className="mb-2 text-xs font-black uppercase tracking-widest text-white/60">Who&apos;s done</p>
      <div className="flex flex-wrap gap-2">
        {players.map((p) => (
          <span
            key={p.id}
            className={`rounded-full px-3 py-1 text-sm font-bold ${p.done ? "bg-green-500/30" : "bg-white/10 opacity-70"}`}
          >
            {p.avatar} {p.name} {p.done ? "✅" : "…"}
          </span>
        ))}
      </div>
    </div>
  );
}

function PlayScreen({
  view,
  round,
  sNow,
  send,
  remaining,
}: {
  view: StateView;
  round: PublicRound;
  sNow: number;
  send: Send;
  remaining: number;
}) {
  const endAt = (round.startedAt ?? sNow) + round.playSeconds * 1000;
  const left = Math.max(0, (endAt - sNow) / 1000);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-3xl">{round.type === "quiz" ? "🧠" : round.type === "tap" ? "🍪" : "📜"}</span>
        <h1 className="text-2xl font-black">{round.title}</h1>
        <span className="ml-auto text-4xl font-black tabular-nums text-[var(--oranje)]">{Math.ceil(left)}</span>
      </div>
      <TimerBar total={round.playSeconds} left={left} />
      {round.type === "quiz" && <QuizPlay key={view.roundIndex} view={view} round={round} send={send} />}
      {round.type === "tap" && <TapPlay key={view.roundIndex} view={view} round={round} left={left} send={send} />}
      {round.type === "poem" && <PoemPlay key={view.roundIndex} view={view} round={round} send={send} />}
      <WaitingFor players={view.players} />
      {remaining === 0 && <p className="text-center text-sm text-white/60">Wrapping up...</p>}
    </div>
  );
}

function QuizPlay({ view, round, send }: { view: StateView; round: PublicRound; send: Send }) {
  const [picked, setPicked] = useState<number | null>(null);
  const q = round.question!;
  const locked = view.me.submitted || picked !== null;
  return (
    <div className="space-y-4">
      <div className="paper p-5">
        <p className="text-xs font-black uppercase tracking-widest text-[var(--sint)]">{q.category}</p>
        <p className="mt-1 text-xl font-black sm:text-2xl">{q.q}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {q.options.map((o, i) => (
          <button
            key={i}
            disabled={locked}
            onClick={async () => {
              setPicked(i);
              const ok = await send({ type: "submit", choice: i });
              if (!ok) setPicked(null);
            }}
            className={`btn bg-gradient-to-b ${OPT_STYLES[i]} text-left !rounded-2xl text-base ${
              picked === i ? "ring-4 ring-white" : ""
            } ${locked && picked !== i ? "!opacity-40" : ""}`}
          >
            <span className="mr-2 rounded-lg bg-black/25 px-2 py-0.5">{OPT_LETTERS[i]}</span>
            {o}
          </button>
        ))}
      </div>
      {locked && <p className="text-center font-black text-[var(--gold)]">Locked in! Hopelijk heb je gelijk... 🤞</p>}
    </div>
  );
}

function TapPlay({
  view,
  round,
  left,
  send,
}: {
  view: StateView;
  round: PublicRound;
  left: number;
  send: Send;
}) {
  const [count, setCount] = useState(0);
  const [bursts, setBursts] = useState<{ id: number; dx: number; rot: number }[]>([]);
  const sent = useRef(false);
  const idRef = useRef(0);
  const over = left <= 0;

  useEffect(() => {
    if (over && !sent.current && !view.me.submitted) {
      sent.current = true;
      send({ type: "submit", count });
    }
  }, [over, count, send, view.me.submitted]);

  const tap = () => {
    if (over || sent.current) return;
    setCount((c) => c + 1);
    const id = idRef.current++;
    setBursts((b) => [...b.slice(-14), { id, dx: Math.round((Math.random() - 0.5) * 220), rot: Math.round((Math.random() - 0.5) * 360) }]);
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 750);
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(8);
  };

  return (
    <div className="space-y-4 text-center">
      <p className="font-bold text-white/80">Tap the pepernoot as fast as you can! Piet is counting.</p>
      <div className="relative mx-auto flex h-72 items-center justify-center">
        {bursts.map((b) => (
          <span
            key={b.id}
            className="pointer-events-none absolute text-3xl"
            style={{ animation: "tapburst 0.75s ease-out forwards", ["--dx" as string]: `${b.dx}px`, ["--rot" as string]: `${b.rot}deg` }}
          >
            {round.tapEmoji}
          </span>
        ))}
        <button
          onPointerDown={tap}
          disabled={over}
          className="anim-ring relative h-56 w-56 select-none rounded-full border-[6px] border-[var(--gold)] bg-gradient-to-b from-[#ff9a2e] to-[#c85a00] text-8xl shadow-2xl active:scale-95 disabled:opacity-60"
          style={{ touchAction: "manipulation" }}
        >
          {round.tapEmoji}
        </button>
      </div>
      <p className="text-6xl font-black tabular-nums text-[var(--gold)]">{count}</p>
      {over && <p className="font-black">Tijd! {view.me.submitted ? "Counted ✅" : "Counting..."}</p>}
    </div>
  );
}

function PoemPlay({ view, round, send }: { view: StateView; round: PublicRound; send: Send }) {
  const [text, setText] = useState("");
  const target = view.players.find((p) => p.id === round.targetId);
  if (view.me.isTarget) {
    return (
      <div className="paper p-6 text-center">
        <p className="text-6xl">🎯</p>
        <h2 className="mt-2 text-2xl font-black">You are the victim!</h2>
        <p className="mt-2">Put on your best innocent face. Everyone is writing something nasty about you. Gezellig!</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="paper p-5">
        <p className="text-xs font-black uppercase tracking-widest text-[var(--sint)]">Victim</p>
        <p className="text-2xl font-black">
          {target?.avatar} {target?.name} {target?.nickname && <span className="text-[var(--sint)]">&ldquo;{target.nickname}&rdquo;</span>}
        </p>
        <p className="mt-3 text-sm font-semibold">
          Write a two-line Sinterklaas poem roasting {target?.name}. English, Dutch or Dunglish. Your last word should rhyme with:
        </p>
        <p className="mt-1 text-3xl font-black text-[var(--sint)]">
          {round.rhyme?.word} <span className="text-sm font-semibold text-[#3a2410]/60">({round.rhyme?.hints})</span>
        </p>
      </div>
      {view.me.submitted ? (
        <div className="panel p-4 text-center font-black text-[var(--gold)]">Poem handed to Piet ✉️ Waiting for the others...</div>
      ) : (
        <>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={220}
            rows={4}
            placeholder={`Lieve ${target?.name}, wat ben jij toch een ...`}
            className="w-full rounded-2xl border-2 border-[#e0c37a] bg-[#fff9e8] p-4 text-lg font-semibold text-[#3a2410] outline-none focus:border-[var(--oranje)]"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/60">{text.length}/220</span>
            <button className="btn btn-red" disabled={text.trim().length < 3} onClick={() => send({ type: "submit", text })}>
              Hand it in to Piet ✉️
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ---------------- Vote ----------------
function VoteScreen({ view, round, send, remaining }: { view: StateView; round: PublicRound; send: Send; remaining: number }) {
  const target = view.players.find((p) => p.id === round.targetId);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-3xl">🗳️</span>
        <h1 className="text-2xl font-black">Vote the nastiest poem about {target?.name}</h1>
        <span className="ml-auto text-4xl font-black tabular-nums text-[var(--oranje)]">{remaining}</span>
      </div>
      <TimerBar total={30} left={remaining} />
      <div className="grid gap-3">
        {round.votePoems?.map((p) => {
          const chosen = view.me.myVote === p.idx;
          const done = view.me.submitted;
          return (
            <button
              key={p.idx}
              disabled={p.mine || done}
              onClick={() => send({ type: "vote", idx: p.idx })}
              className={`paper anim-slide p-5 text-left transition ${chosen ? "!border-[var(--sint)] ring-4 ring-[var(--sint)]/40" : ""} ${
                p.mine ? "opacity-70" : done && !chosen ? "opacity-60" : "hover:-translate-y-1"
              }`}
            >
              <p className="whitespace-pre-wrap text-lg font-bold italic">&ldquo;{p.text}&rdquo;</p>
              <p className="mt-2 text-xs font-black uppercase tracking-widest opacity-60">
                {p.mine ? "✍️ your poem (no self-votes, ijdeltuit!)" : chosen ? "✅ your vote" : "tap to vote"}
              </p>
            </button>
          );
        })}
      </div>
      <WaitingFor players={view.players} />
    </div>
  );
}

// ---------------- Results ----------------
function Results({
  view,
  round,
  isHost,
  send,
  remaining,
}: {
  view: StateView;
  round: PublicRound;
  isHost: boolean;
  send: Send;
  remaining: number;
}) {
  const res = round.result;
  const byId = (id?: string) => view.players.find((p) => p.id === id);
  if (!res) return null;
  const winner = byId(res.winnerId);
  const loser = byId(res.loserId);
  const lines = SINT_LINES.results;
  return (
    <div className="space-y-4">
      <div className="paper p-5">
        <p className="text-xs font-black uppercase tracking-widest text-[var(--sint)]">{round.title} · results</p>
        {res.correctText && (
          <div className="mt-2">
            <p className="text-sm font-bold opacity-70">Correct answer</p>
            <p className="text-2xl font-black">✅ {res.correctText}</p>
            <p className="mt-1 text-sm">💡 {res.fact}</p>
          </div>
        )}
        {res.poems && res.poems.length > 0 && (
          <div className="mt-2 space-y-2">
            {[...res.poems]
              .sort((a, b) => b.votes - a.votes)
              .map((p, i) => (
                <div key={i} className={`rounded-xl p-3 ${i === 0 && p.votes > 0 ? "bg-[var(--gold)]/40" : "bg-black/5"}`}>
                  <p className="whitespace-pre-wrap font-bold italic">&ldquo;{p.text}&rdquo;</p>
                  <p className="mt-1 text-xs font-black opacity-70">
                    — {byId(p.authorId)?.avatar} {byId(p.authorId)?.name} · {p.votes} vote{p.votes === 1 ? "" : "s"}
                  </p>
                </div>
              ))}
          </div>
        )}
        {res.poems && res.poems.length === 0 && <p className="mt-2 font-bold">Nobody wrote a poem. Lazy Pieten!</p>}
      </div>

      <div className="panel divide-y divide-white/10 overflow-hidden">
        {res.rows.map((r, i) => {
          const p = byId(r.pid);
          if (!p) return null;
          return (
            <div key={r.pid} className="anim-slide flex items-center gap-3 px-4 py-3" style={{ animationDelay: `${i * 70}ms` }}>
              <span className="w-6 text-center font-black text-white/50">{i + 1}</span>
              <span className="text-2xl">{p.avatar}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-black">{p.name}</p>
                <p className="truncate text-xs text-white/60">{r.note}</p>
              </div>
              <span className={`text-xl font-black ${r.delta > 0 ? "text-[var(--gold)]" : "text-white/40"}`}>
                {r.delta > 0 ? `+${r.delta}` : r.delta}
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {winner && (
          <div className="anim-pop rounded-2xl border-2 border-[var(--gold)] bg-[var(--gold)]/15 p-4">
            <p className="text-xs font-black uppercase tracking-widest text-[var(--gold)]">🏆 Round winner</p>
            <p className="text-xl font-black">
              {winner.avatar} {winner.name}
            </p>
            {res.rewardCard && (
              <p className="mt-1 text-sm">
                Sint gives you a card: <b>{CARDS[res.rewardCard].emoji} {CARDS[res.rewardCard].name}</b>
              </p>
            )}
          </div>
        )}
        {loser && (
          <div className="anim-pop rounded-2xl border-2 border-[var(--sint)] bg-[var(--sint)]/25 p-4">
            <p className="text-xs font-black uppercase tracking-widest text-red-200">🌿 De Roe goes to</p>
            <p className="text-xl font-black">
              {loser.avatar} {loser.name}
            </p>
            <p className="mt-1 text-sm">{res.punishment}</p>
            {res.loserCard && (
              <p className="mt-1 text-xs opacity-80">
                Consolation card: {CARDS[res.loserCard].emoji} {CARDS[res.loserCard].name}
              </p>
            )}
          </div>
        )}
      </div>

      <SintSays text={lines[(view.roundIndex + 1) % lines.length]} />
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-white/70">
          Next stop in <b className="text-[var(--gold)]">{remaining}s</b> · play your power cards now! ↓
        </p>
        {isHost && (
          <button className="btn btn-orange !py-2" onClick={() => send({ type: "skip" })}>
            Next stop ▶
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------- Finale ----------------
function Finale({ view, isHost, send }: { view: StateView; isHost: boolean; send: Send }) {
  const sorted = [...view.players].sort((a, b) => b.score - a.score);
  const top = sorted[0];
  const last = sorted[sorted.length - 1];
  const thief = [...view.players].sort((a, b) => b.stealCount - a.stealCount)[0];
  const punished = [...view.players].sort((a, b) => b.punishCount - a.punishCount)[0];
  const podium = [sorted[1], sorted[0], sorted[2]].filter(Boolean) as PlayerView[];
  const heights: Record<number, string> = { 0: "h-32", 1: "h-44", 2: "h-24" };
  return (
    <div className="space-y-5">
      <div className="paper p-6 text-center">
        <p className="text-5xl">🎁</p>
        <h1 className="title-glow mt-1 text-4xl font-black text-[var(--sint)]">Gezellige Pakjesavond!</h1>
        <p className="mt-1 font-bold">The boat docked at De Dam. Sint hands out the gold chocolate letter to...</p>
        <p className="mt-3 text-3xl font-black">
          {top.avatar} {top.name} 🏆
        </p>
        <p className="text-sm opacity-70">{top.score} points · Sint&apos;s Beste Piet</p>
      </div>

      <div className="flex items-end justify-center gap-3">
        {podium.map((p) => {
          const rank = sorted.indexOf(p);
          return (
            <div key={p.id} className="anim-slide w-28 text-center">
              <p className="text-3xl">{p.avatar}</p>
              <p className="truncate font-black">{p.name}</p>
              <div
                className={`mt-1 flex items-start justify-center rounded-t-xl pt-2 text-3xl font-black ${heights[rank]} ${
                  rank === 0 ? "bg-[var(--gold)] text-[#3a2300]" : rank === 1 ? "bg-slate-300 text-slate-800" : "bg-[#c58b4d] text-[#3a2300]"
                }`}
              >
                {rank + 1}
                <span className="ml-1 text-sm font-bold">{p.score}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="panel p-4 text-center">
          <p className="text-3xl">🧀</p>
          <p className="text-xs font-black uppercase tracking-widest text-[var(--gold)]">Grootste Kaaskop</p>
          <p className="font-black">{last.name}</p>
          <p className="text-xs text-white/60">Last place. Sint is disappointed, but still loves you.</p>
        </div>
        <div className="panel p-4 text-center">
          <p className="text-3xl">🚲</p>
          <p className="text-xs font-black uppercase tracking-widest text-[var(--gold)]">Fietsendief</p>
          <p className="font-black">{thief.stealCount > 0 ? `${thief.name} (${thief.stealCount}×)` : "Nobody. Boring!"}</p>
        </div>
        <div className="panel p-4 text-center">
          <p className="text-3xl">🌿</p>
          <p className="text-xs font-black uppercase tracking-widest text-[var(--gold)]">Meest gestraft</p>
          <p className="font-black">{punished.punishCount > 0 ? `${punished.name} (${punished.punishCount}×)` : "Everyone was good!"}</p>
        </div>
      </div>

      {isHost ? (
        <button className="btn btn-red w-full text-lg" onClick={() => send({ type: "restart" })}>
          🔁 Nog een keertje!
        </button>
      ) : (
        <p className="text-center text-white/70">Waiting for the host to start another voyage...</p>
      )}
    </div>
  );
}

// ---------------- Side panels ----------------
function Scoreboard({ view }: { view: StateView }) {
  const sorted = [...view.players].sort((a, b) => b.score - a.score);
  return (
    <div className="panel p-3">
      <h2 className="mb-2 px-1 text-xs font-black uppercase tracking-widest text-[var(--gold)]">Scoreboard</h2>
      <ul className="space-y-1.5">
        {sorted.map((p, i) => (
          <li
            key={p.id}
            className={`flex items-center gap-2 rounded-xl px-2 py-1.5 ${p.id === view.me.id ? "bg-[var(--gold)]/15" : "bg-white/5"} ${
              p.connected ? "" : "opacity-40"
            }`}
          >
            <span className="w-5 text-center text-xs font-black text-white/50">{i + 1}</span>
            <span className="text-xl">{p.avatar}</span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-black">
                {p.name} {p.isHost && "👑"}
              </p>
              {p.nickname && (
                <p className="truncate text-[11px] font-bold text-[var(--oranje)]" title={p.nicknameEn ?? ""}>
                  🧀 &ldquo;{p.nickname}&rdquo; <span className="font-normal opacity-60">{p.nicknameEn}</span>
                </p>
              )}
            </div>
            <span className="flex items-center gap-1 text-xs">
              {p.shield && <span title="Stroopwafel Schild">🧇</span>}
              {p.boost === "double" && <span title="Gouden Eeuw ×2">👑</span>}
              {p.boost === "half" && <span title="Gracht Plons ½">💦</span>}
              {p.punishment && <span title="Has de Roe">🌿</span>}
              {p.handCount > 0 && <span className="rounded bg-white/10 px-1">🃏{p.handCount}</span>}
              {(view.phase === "play" || view.phase === "vote") && p.done && <span>✅</span>}
            </span>
            <span className="w-9 text-right text-lg font-black tabular-nums text-[var(--gold)]">{p.score}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Feed({ view }: { view: StateView }) {
  return (
    <div className="panel max-h-72 overflow-y-auto p-3">
      <h2 className="mb-2 px-1 text-xs font-black uppercase tracking-widest text-[var(--gold)]">Piet&apos;s logboek</h2>
      <ul className="space-y-1.5 text-[13px]">
        {view.events.map((e) => (
          <li
            key={e.id}
            className={`rounded-lg px-2 py-1 ${
              e.kind === "attack" || e.kind === "punish"
                ? "bg-[var(--sint)]/25"
                : e.kind === "win"
                  ? "bg-[var(--gold)]/20"
                  : e.kind === "block"
                    ? "bg-sky-400/20"
                    : "bg-white/5"
            }`}
          >
            {e.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Hand({ view, send }: { view: StateView; send: Send }) {
  const [pickCard, setPickCard] = useState<CardId | null>(null);
  const active = view.phase !== "lobby" && view.phase !== "finale";
  if (!active) return null;
  const others = view.players.filter((p) => p.id !== view.me.id);
  const play = async (card: CardId, target?: string) => {
    setPickCard(null);
    await send({ type: "card", card, target });
  };
  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/15 bg-[#0a1230]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 overflow-x-auto px-4 py-2">
          <span className="shrink-0 text-xs font-black uppercase tracking-widest text-[var(--gold)]">
            Pieten
            <br />
            Powers
          </span>
          {view.me.hand.length === 0 && <span className="text-sm text-white/50">No cards yet. Win a round (or come last!) to get one.</span>}
          {view.me.hand.map((c, i) => {
            const def = CARDS[c];
            return (
              <button
                key={`${c}-${i}`}
                onClick={() => (def.targeted ? setPickCard(c) : play(c))}
                className="paper anim-pop w-40 shrink-0 !rounded-xl px-3 py-2 text-left !shadow-[0_4px_0_#c9a45a] hover:-translate-y-1"
              >
                <p className="text-lg font-black leading-tight">
                  {def.emoji} {def.name}
                </p>
                <p className="text-[11px] font-bold italic text-[var(--sint)]">{def.nl}</p>
                <p className="text-[11px] leading-snug">{def.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
      {pickCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setPickCard(null)}>
          <div className="paper anim-pop w-full max-w-sm p-5" onClick={(e) => e.stopPropagation()}>
            <p className="text-2xl font-black">
              {CARDS[pickCard].emoji} {CARDS[pickCard].name}
            </p>
            <p className="text-sm">{CARDS[pickCard].desc}</p>
            <p className="mt-3 text-xs font-black uppercase tracking-widest opacity-60">Choose your victim</p>
            <div className="mt-2 grid gap-2">
              {others.map((p) => (
                <button key={p.id} className="btn btn-red !py-2 text-left" onClick={() => play(pickCard, p.id)}>
                  {p.avatar} {p.name} <span className="float-right opacity-80">{p.score} pts {p.shield ? "🧇" : ""}</span>
                </button>
              ))}
            </div>
            <button className="btn mt-3 w-full !bg-black/10 !text-[#3a2410] !shadow-none" onClick={() => setPickCard(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}
