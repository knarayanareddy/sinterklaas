"use client";

import { useEffect, useRef, useState } from "react";
import { avatarEmoji, BIKE_TAP_MS, GAMES, POWERS } from "@/game/meta";
import type { RoomView } from "@/game/types";
import type { Act } from "./RoomClient";
import { Chip, nameOf, Seconds, TimerBar } from "./ui";
import { Skyline } from "./Scenery";

interface P {
  v: RoomView;
  now: number;
  act: Act;
}

const OPT_COLORS = ["#d62828", "#2b4c9b", "#2e9e5b", "#ff6b00"];
const TIPS = [
  { nl: "Doe maar gewoon, dan doe je al gek genoeg.", en: "Just act normal, that's crazy enough." },
  { nl: "Gezellig!", en: "Cozy, convivial, together." },
  { nl: "Tja...", en: "The Dutch shrug. Means everything." },
  { nl: "Mallemoer!", en: "Holy cow!" },
  { nl: "Sodemieter op!", en: "Buzz off!" },
  { nl: "Nou ja, 't is wat 't is.", en: "Well, it is what it is." },
];

/* ------------------------------ lobby ------------------------------ */

export function Lobby({ v, act, isHost }: { v: RoomView; act: Act; isHost: boolean }) {
  const [copied, setCopied] = useState(false);
  const [tip, setTip] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setTip((t) => (t + 1) % TIPS.length), 3500);
    return () => clearInterval(iv);
  }, []);

  async function copy() {
    const url = `${window.location.origin}/room/${v.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  return (
    <div className="stage-in space-y-4">
      <section className="card p-5 text-center">
        <div className="text-sm font-extrabold uppercase tracking-widest text-[#1a1a2e]/60">
          Room code · vertel het je vrienden
        </div>
        <div className="font-display text-7xl tracking-[0.25em] text-[#d62828] sm:text-8xl">{v.code}</div>
        <button onClick={copy} className="btn btn-gold mt-2 !py-2 text-sm">
          {copied ? "✅ Gekopieerd!" : "🔗 Kopieer uitnodiging"}
        </button>
      </section>

      <section className="card-dark p-4">
        <h2 className="font-display mb-3 text-xl text-[#ffc933]">
          Spelers ({v.players.length}/10)
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {v.players.map((p, i) => (
            <div
              key={p.id}
              className="anim-pop rounded-2xl border-2 border-white/20 bg-white/10 p-3 text-center"
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <div className="anim-floaty text-5xl" style={{ animationDelay: `${i * 0.2}s` }}>
                {avatarEmoji(p.avatar)}
              </div>
              <div className="mt-1 font-extrabold">
                {p.name} {p.id === v.hostId && "👑"}
              </div>
              {p.id === v.me && <div className="text-xs font-bold text-[#ffc933]">(jij)</div>}
            </div>
          ))}
        </div>
        {v.players.length < 3 && (
          <p className="mt-3 text-center text-sm font-bold text-[#ffe7b3]">
            2 kan, maar 3+ is veel gezelliger (and much crueller).
          </p>
        )}
      </section>

      {isHost ? (
        <section className="card p-4">
          <div className="mb-2 text-sm font-extrabold">Hoeveel rondes? (rounds)</div>
          <div className="mb-3 flex flex-wrap gap-2">
            {[3, 5, 6, 8, 10].map((n) => (
              <button
                key={n}
                onClick={() => act({ type: "rounds", value: n })}
                className={`btn !px-4 !py-2 ${v.totalRounds === n ? "btn-gold" : "btn-cream"}`}
              >
                {n}
              </button>
            ))}
          </div>
          <button
            className="btn btn-red w-full text-xl"
            disabled={v.players.length < 2}
            onClick={() => act({ type: "start" })}
          >
            🎅 Start het feest!
          </button>
        </section>
      ) : (
        <section className="card-dark p-4 text-center">
          <div className="anim-wobble text-4xl">⏳</div>
          <p className="font-extrabold">Wachten op de host om te starten...</p>
          <p className="text-sm opacity-70">{v.totalRounds} rondes</p>
        </section>
      )}

      <section className="card-dark p-4">
        <h2 className="font-display mb-2 text-lg text-[#ffc933]">Hoe werkt het? (How it works)</h2>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm">
          <li>Each round is a random mini-game: trivia, real-or-fake sayings, roast votes, poems or a bike race.</li>
          <li>Points get you glory. The round&apos;s loser gets a <b>straf</b> (punishment) to perform in real life, plus a Dutch insult title.</li>
          <li>After every round you collect <b>pakjes</b> (powers): {Object.values(POWERS).slice(0, 4).map((p) => p.emoji).join(" ")} and more. Play them on the results screen. Be gemeen.</li>
          <li>Last place at the end gets the <b>Grote Vonnis</b>. Everyone shares the fun, nobody shares the shame.</li>
        </ol>
      </section>

      <div key={tip} className="anim-rise rounded-xl bg-white/10 px-4 py-2 text-center">
        <div className="font-extrabold italic">&ldquo;{TIPS[tip].nl}&rdquo;</div>
        <div className="text-xs opacity-70">{TIPS[tip].en}</div>
      </div>
      <div className="pointer-events-none -mx-3 h-40 overflow-hidden">
        <Skyline className="h-full w-full" />
      </div>
    </div>
  );
}

/* ------------------------------ intro ------------------------------ */

export function Intro({ v, now, isHost, act }: P & { isHost: boolean }) {
  const g = v.game!;
  const info = GAMES[g.kind];
  const left = v.phaseEndsAt - now;
  const target = v.players.find((p) => p.id === g.targetId);
  return (
    <section className="card anim-pop p-6 text-center">
      <div className="text-sm font-extrabold uppercase tracking-widest text-[#1a1a2e]/60">
        Ronde {v.round} van {v.totalRounds}
      </div>
      <div className="anim-wobble my-2 text-8xl">{info.emoji}</div>
      <h1 className="font-display text-4xl leading-none text-[#d62828]">{info.nl}</h1>
      <div className="font-bold text-[#1a1a2e]/70">{info.en}</div>
      <p className="mx-auto mt-3 max-w-md font-bold">{info.rules}</p>
      {g.kind === "poem" && target && (
        <div className="mx-auto mt-4 w-fit rounded-2xl border-[3px] border-[#1a1a2e] bg-[#ffc933] px-4 py-2 font-extrabold">
          🎯 Het doelwit: {avatarEmoji(target.avatar)} {target.name}
          {target.id === v.me && " (JIJ!)"}
        </div>
      )}
      <div className="mt-4 text-5xl">
        <Seconds ms={left} />
      </div>
      {isHost && (
        <button onClick={() => act({ type: "skip" })} className="btn btn-cream mt-3 !py-2 text-sm">
          Overslaan ▶
        </button>
      )}
    </section>
  );
}

/* ------------------------------ quiz / fake-real ------------------------------ */

export function QuizGame({ v, now, act }: P) {
  const g = v.game!;
  const left = v.phaseEndsAt - now;
  const total = v.phaseEndsAt - v.phaseStartedAt;
  const picked = typeof g.myAnswer === "number" ? g.myAnswer : null;
  const [local, setLocal] = useState<number | null>(null);
  const mine = picked ?? local;
  const isFake = g.kind === "fakereal";

  function choose(i: number) {
    if (mine !== null) return;
    setLocal(i);
    act({ type: "answer", value: i });
  }

  return (
    <section className="space-y-3">
      <TimerBar left={left} total={total} />
      <div className="card p-5 text-center">
        <div className="text-xs font-extrabold uppercase tracking-widest text-[#1a1a2e]/60">
          {GAMES[g.kind].emoji} {GAMES[g.kind].nl} · <Seconds ms={left} />s
        </div>
        {isFake ? (
          <>
            <p className="mt-2 text-sm font-bold">Is dit een echte Nederlandse uitdrukking?</p>
            <h2 className="font-display mt-2 text-3xl leading-tight">&ldquo;{g.q}&rdquo;</h2>
          </>
        ) : (
          <h2 className="mt-2 text-xl font-extrabold leading-snug">{g.q}</h2>
        )}
      </div>
      <div className={`grid gap-3 ${isFake ? "grid-cols-2" : "grid-cols-1"}`}>
        {g.options?.map((o, i) => (
          <button
            key={i}
            className={`opt ${mine === i ? "picked" : ""} ${isFake ? "!flex-col !justify-center !py-6 !text-center !text-lg" : ""}`}
            disabled={mine !== null}
            onClick={() => choose(i)}
          >
            {!isFake && (
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 border-[#1a1a2e] font-display text-white"
                style={{ background: OPT_COLORS[i] }}
              >
                {"ABCD"[i]}
              </span>
            )}
            <span>{o}</span>
          </button>
        ))}
      </div>
      {mine !== null && (
        <p className="anim-pop text-center font-extrabold text-[#ffc933]">
          Vergrendeld! 🔒 Wachten op de rest... (Locked in)
        </p>
      )}
    </section>
  );
}

/* ------------------------------ most likely ------------------------------ */

export function LikelyGame({ v, now, act }: P) {
  const g = v.game!;
  const left = v.phaseEndsAt - now;
  const total = v.phaseEndsAt - v.phaseStartedAt;
  const picked = typeof g.myAnswer === "string" ? g.myAnswer : null;
  const [local, setLocal] = useState<string | null>(null);
  const mine = picked ?? local;
  const others = v.players.filter((p) => p.id !== v.me);

  return (
    <section className="space-y-3">
      <TimerBar left={left} total={total} />
      <div className="card p-5 text-center">
        <div className="text-xs font-extrabold uppercase tracking-widest text-[#1a1a2e]/60">
          👀 Wie is het meest... · <Seconds ms={left} />s
        </div>
        <p className="mt-2 text-sm font-bold">Who is most likely to...</p>
        <h2 className="font-display mt-1 text-2xl leading-tight text-[#d62828]">{g.text}?</h2>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {others.map((p) => (
          <button
            key={p.id}
            disabled={mine !== null}
            onClick={() => {
              setLocal(p.id);
              act({ type: "answer", value: p.id });
            }}
            className={`opt !flex-col !items-center !py-4 ${mine === p.id ? "picked" : ""}`}
          >
            <span className="text-4xl">{avatarEmoji(p.avatar)}</span>
            <span>{p.name}</span>
          </button>
        ))}
      </div>
      {mine !== null && (
        <p className="anim-pop text-center font-extrabold text-[#ffc933]">
          Stem uitgebracht! 🗳️ Ze zullen het nooit weten... (nobody will know)
        </p>
      )}
    </section>
  );
}

/* ------------------------------ poem ------------------------------ */

export function PoemGame({ v, now, act }: P) {
  const g = v.game!;
  const left = v.phaseEndsAt - now;
  const total = v.phaseEndsAt - v.phaseStartedAt;
  const isTarget = g.targetId === v.me;
  const target = v.players.find((p) => p.id === g.targetId);
  const done = typeof g.myAnswer === "string";
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const submitted = done || sent;

  return (
    <section className="space-y-3">
      <TimerBar left={left} total={total} />
      <div className="card p-5">
        <div className="text-center text-xs font-extrabold uppercase tracking-widest text-[#1a1a2e]/60">
          📜 Het Surprise-Gedicht · <Seconds ms={left} />s
        </div>
        <p className="mt-3 text-center font-display text-2xl leading-snug">&ldquo;{g.start}&rdquo;</p>
        {!isTarget && (
          <p className="mt-2 text-center text-sm font-bold">
            Maak de regel af! Rijm op: <span className="rounded bg-[#ffc933] px-2 py-0.5">{g.hint}</span>
          </p>
        )}
      </div>
      {isTarget ? (
        <div className="card-dark p-5 text-center">
          <div className="anim-shake text-6xl">🎯</div>
          <p className="mt-2 font-extrabold">Jij bent het doelwit, {target?.name}!</p>
          <p className="text-sm opacity-80">
            Iedereen schrijft nu gemene dingen over jou. Kijk onschuldig. (Look innocent.)
          </p>
        </div>
      ) : submitted ? (
        <div className="card-dark p-5 text-center">
          <div className="anim-pop text-5xl">✍️</div>
          <p className="font-extrabold text-[#ffc933]">Ingeleverd! Wachten op de andere dichters...</p>
        </div>
      ) : (
        <div className="card p-4">
          <textarea
            className="input min-h-24 resize-none"
            maxLength={140}
            placeholder={`Maak de regel af... (bijv. rijm op "${g.hint?.split("·")[0].trim()}")`}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="mt-1 flex items-center justify-between text-xs font-bold">
            <span>{text.length}/140</span>
            <span>Wees creatief. Wees gemeen. Wees gezellig.</span>
          </div>
          <button
            className="btn btn-red mt-3 w-full"
            disabled={!text.trim()}
            onClick={async () => {
              setSent(true);
              const err = await act({ type: "line", text });
              if (err) setSent(false);
            }}
          >
            Verstuur naar de Sint 📮
          </button>
        </div>
      )}
    </section>
  );
}

/* ------------------------------ poem vote ------------------------------ */

export function VoteGame({ v, now, act }: P) {
  const g = v.game!;
  const left = v.phaseEndsAt - now;
  const total = v.phaseEndsAt - v.phaseStartedAt;
  const [local, setLocal] = useState<number | null>(null);
  const mine = g.myVote ?? local;
  const target = v.players.find((p) => p.id === g.targetId);

  return (
    <section className="space-y-3">
      <TimerBar left={left} total={total} />
      <div className="card p-4 text-center">
        <div className="text-xs font-extrabold uppercase tracking-widest text-[#1a1a2e]/60">
          🗳️ Stem op de grappigste regel · <Seconds ms={left} />s
        </div>
        <p className="mt-2 font-display text-xl leading-snug">&ldquo;{g.start}&rdquo;</p>
        <p className="text-sm font-bold">... voor {target?.name}</p>
      </div>
      <div className="space-y-3">
        {g.lines?.map((l, i) => (
          <button
            key={i}
            disabled={mine !== null || l.mine}
            onClick={() => {
              setLocal(i);
              act({ type: "vote", index: i });
            }}
            className={`opt !block ${mine === i ? "picked" : ""} ${l.mine ? "!opacity-60" : ""}`}
          >
            <span className="block text-lg leading-snug">&ldquo;{l.text}&rdquo;</span>
            {l.mine && <span className="text-xs font-bold text-[#d62828]">(jouw meesterwerk, niet stemmen!)</span>}
          </button>
        ))}
      </div>
      {mine !== null && (
        <p className="anim-pop text-center font-extrabold text-[#ffc933]">Stem geteld! 🗳️</p>
      )}
    </section>
  );
}

/* ------------------------------ bike race ------------------------------ */

export function BikeGame({ v, now, act }: P) {
  const g = v.game!;
  const endAt = g.startedAt + BIKE_TAP_MS;
  const over = now >= endAt;
  const left = Math.max(0, endAt - now);
  const [taps, setTaps] = useState(0);
  const [wrong, setWrong] = useState(0);
  const tapsRef = useRef(0);
  const last = useRef<"L" | "R" | null>(null);
  const sent = useRef(0);
  const overRef = useRef(false);

  useEffect(() => {
    overRef.current = over;
  }, [over]);

  useEffect(() => {
    const iv = setInterval(() => {
      if (tapsRef.current !== sent.current) {
        sent.current = tapsRef.current;
        act({ type: "tap", count: tapsRef.current });
      }
    }, 450);
    return () => clearInterval(iv);
  }, [act]);

  useEffect(() => {
    if (over && tapsRef.current !== sent.current) {
      sent.current = tapsRef.current;
      act({ type: "tap", count: tapsRef.current });
    }
  }, [over, act]);

  function tap(side: "L" | "R") {
    if (overRef.current) return;
    if (last.current === side) {
      setWrong((w) => w + 1);
      return;
    }
    last.current = side;
    tapsRef.current += 1;
    setTaps(tapsRef.current);
  }

  const MAX = 70;
  const lanes = v.players.map((p) => {
    const count = p.id === v.me ? taps : (g.progress?.[p.id] ?? 0);
    return { p, count, pct: Math.min(1, count / MAX) * 82 };
  });

  return (
    <section className="space-y-3">
      <TimerBar left={left} total={BIKE_TAP_MS} />
      <div className="card p-3 text-center">
        <div className="font-display text-2xl text-[#d62828]">
          {over ? "Foto-finish! 🏁" : <>Trap! Links-Rechts-Links-Rechts! <Seconds ms={left} /></>}
        </div>
        <div className="text-sm font-bold">
          {wrong > 0 && !over ? "Wissel van been, sukkel! (alternate your legs!)" : "Pas op voor de toeristen! 🚶‍♂️📸"}
        </div>
      </div>
      <div className="card-dark space-y-1.5 p-3">
        {lanes.map(({ p, count, pct }) => (
          <div key={p.id} className="relative h-9 rounded-lg bg-[#3a3a4e]">
            <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-white/30" />
            <div className="absolute right-1 top-1 text-lg">🏁</div>
            <div
              className="absolute top-0 flex items-center text-2xl transition-[left] duration-500 ease-linear"
              style={{ left: `${pct}%` }}
            >
              <span style={{ transform: "scaleX(-1)" }}>🚲</span>
              <span className="ml-1 whitespace-nowrap rounded bg-black/40 px-1 text-[10px] font-extrabold">
                {avatarEmoji(p.avatar)} {p.name} · {count}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 select-none">
        {(["L", "R"] as const).map((s) => (
          <button
            key={s}
            onPointerDown={(e) => {
              e.preventDefault();
              tap(s);
            }}
            disabled={over}
            className={`btn !h-40 !text-3xl ${s === "L" ? "btn-blue" : "btn-red"}`}
          >
            {s === "L" ? "◀ LINKS" : "RECHTS ▶"}
          </button>
        ))}
      </div>
      <p className="text-center text-sm font-bold text-[#ffe7b3]">
        Jouw trappen: <span className="font-display text-2xl text-[#ffc933]">{taps}</span>
      </p>
    </section>
  );
}

export { Chip, nameOf };
