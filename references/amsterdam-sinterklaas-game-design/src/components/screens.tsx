"use client";

import { useEffect, useState } from "react";
import { KIND_INFO, POWERS } from "@/lib/game/content";
import type { PowerId, PublicRoom, Spice } from "@/lib/game/types";
import { Avatar, DareCard, Feed, Scoreboard } from "./ui";
import type { Act } from "./useRoom";

interface P {
  state: PublicRoom;
  act: Act;
  now: number;
  tv: boolean;
}

const SPICES: { v: Spice; emoji: string; name: string; desc: string }[] = [
  { v: 0, emoji: "😇", name: "Gezellig", desc: "Clean fun. Mild dares, zero swearing." },
  { v: 1, emoji: "🌶️", name: "Pittig", desc: "Tering! Sukkel! Eikel! Mild Dutch swears." },
  { v: 2, emoji: "🔥", name: "Smerig", desc: "Godverdomme. Kut met peren. Full Dutch, 18+ vibes." },
];

export function Lobby({ state, act, tv }: P) {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const isHost = state.me === state.hostId;
  return (
    <div className="space-y-5">
      <div className="paper p-5 text-center">
        <p className="text-sm font-black uppercase tracking-widest text-[#d92b25]">Kamercode</p>
        <p className="title-font text-7xl tracking-[0.2em] sm:text-8xl">{state.code}</p>
        <p className="mt-1 text-sm opacity-70">
          Join op <b>{origin || "…"}</b> met deze code
        </p>
        {!tv && (
          <a href={`/tv/${state.code}`} target="_blank" className="mt-2 inline-block text-sm font-bold text-[#d92b25] underline">
            📺 Open the big-screen (TV) view
          </a>
        )}
      </div>

      <div className="glass p-4">
        <p className="mb-3 font-black">Spelers ({state.players.length}/10)</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {state.players.map((p) => (
            <div key={p.id} className="pop flex flex-col items-center gap-1 rounded-2xl bg-white/10 p-3 text-center">
              <Avatar p={p} size={56} />
              <span className="font-bold leading-tight">{p.name}</span>
              {p.id === state.hostId && <span className="chip">👑 host</span>}
              {isHost && p.id !== state.me && (
                <button className="text-xs underline opacity-70" onClick={() => act({ type: "kick", target: p.id })}>
                  eruit
                </button>
              )}
            </div>
          ))}
        </div>
        {state.players.length < 2 && <p className="mt-3 text-center text-sm opacity-80">Alleen is maar saai. Stuur de code naar je vrienden!</p>}
      </div>

      <div className="glass space-y-3 p-4">
        <p className="font-black">Pittigheid (spice level)</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {SPICES.map((s) => (
            <button
              key={s.v}
              disabled={!isHost}
              onClick={() => act({ type: "settings", spice: s.v })}
              className={`rounded-2xl border-4 p-3 text-left transition ${state.spice === s.v ? "border-[#ffc83d] bg-[#d92b25]" : "border-transparent bg-white/10"} ${isHost ? "hover:bg-white/20" : ""}`}
            >
              <div className="text-2xl">{s.emoji}</div>
              <div className="font-black">{s.name}</div>
              <div className="text-xs opacity-80">{s.desc}</div>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-black">Rondes:</span>
          {[4, 6, 8, 10].map((n) => (
            <button key={n} disabled={!isHost} onClick={() => act({ type: "settings", rounds: n })} className={`chip ${state.totalRounds === n ? "!bg-[#ffc83d] text-[#2a1a10]" : ""}`}>
              {n}
            </button>
          ))}
        </div>
      </div>

      {isHost && !tv ? (
        <button className="btn btn-red w-full py-5 text-2xl" onClick={() => act({ type: "start" })}>
          🚢 Laat de stoomboot varen!
        </button>
      ) : (
        <p className="text-center font-bold opacity-80">⏳ Wachten tot de host het spel start…</p>
      )}
    </div>
  );
}

export function Intro({ state, now }: P) {
  const r = state.round!;
  const info = KIND_INFO[r.kind];
  const left = Math.max(0, Math.ceil(((state.phaseEndsAt ?? now) - now) / 1000));
  return (
    <div className="space-y-4 text-center">
      <p className="chip">
        Ronde {state.roundNo} / {state.totalRounds}
      </p>
      <div className="pop paper space-y-3 p-8">
        <div className="bob text-8xl">{info.emoji}</div>
        <h2 className="title-font text-4xl">{info.nl}</h2>
        <p className="text-sm font-bold uppercase tracking-wider text-[#d92b25]">{info.name}</p>
        <p className="text-lg">{info.rules}</p>
        <div className="title-font text-6xl text-[#d92b25]">{left}</div>
      </div>
      <DareCard state={state} />
    </div>
  );
}

export function RevealScreen({ state, act, tv }: P) {
  const rev = state.reveal!;
  const by = (id: string | null) => state.players.find((p) => p.id === id);
  const winner = by(rev.winnerId);
  const loser = by(rev.loserId);
  const rows = [...rev.rows].sort((a, b) => b.pts - a.pts);
  const isHost = state.me === state.hostId;
  return (
    <div className="space-y-4">
      {winner && (
        <div className="pop paper flex items-center gap-4 p-4">
          <div className="bob text-6xl">🏆</div>
          <Avatar p={winner} size={64} />
          <div>
            <p className="title-font text-3xl leading-tight">{winner.name}</p>
            <p className="text-lg font-bold text-[#d92b25]">“{rev.headline.nl}”</p>
            <p className="text-xs opacity-60">{rev.headline.en}</p>
            {rev.wonPower && (
              <p className="mt-1 inline-block rounded-full bg-[#ffc83d] px-3 py-1 text-sm font-black">
                wint {POWERS[rev.wonPower].emoji} {POWERS[rev.wonPower].name}!
              </p>
            )}
          </div>
        </div>
      )}

      {loser && (
        <div className="space-y-2">
          <p className="text-center font-black">
            💀 {loser.avatar} {loser.name}: <span className="text-[#ffc83d]">“{rev.loserQuip.nl}”</span> <span className="text-xs opacity-70">({rev.loserQuip.en})</span>
          </p>
          <DareCard state={state} big={tv} />
        </div>
      )}

      <div className="glass space-y-1 p-3">
        <p className="mb-1 text-sm font-black uppercase tracking-wider opacity-70">Rondepunten</p>
        {rows.map((r) => {
          const p = by(r.id)!;
          return (
            <div key={r.id} className="flex items-center gap-2">
              <Avatar p={p} size={30} />
              <span className="flex-1 truncate font-bold">{p.name}</span>
              <span className="truncate text-xs opacity-70">{r.note}</span>
              <span className="w-16 text-right font-black text-[#ffc83d]">+{r.pts}</span>
            </div>
          );
        })}
      </div>

      {rev.detail.length > 0 && (
        <div className="paper space-y-2 p-4 text-sm">
          {rev.detail.map((d, i) => (
            <p key={i} className={rev.kind === "poem" ? "title-font text-base" : "font-semibold"}>
              {d}
            </p>
          ))}
        </div>
      )}

      <Scoreboard state={state} compact />
      {isHost && !tv && (
        <button className="btn btn-gold w-full" onClick={() => act({ type: "skip" })}>
          Volgende ➜
        </button>
      )}
    </div>
  );
}

export function PowersScreen({ state, act, now, tv }: P) {
  const me = state.players.find((p) => p.id === state.me);
  const [sel, setSel] = useState<PowerId | null>(null);
  const left = Math.max(0, Math.ceil(((state.phaseEndsAt ?? now) - now) / 1000));
  const ready = me ? state.powersReady.includes(me.id) : false;
  const others = state.players.filter((p) => p.id !== state.me);
  const myDare = state.dares.some((d) => d.to === state.me && !d.blocked);

  const play = async (power: PowerId, target?: string) => {
    const err = await act({ type: "power", power, target });
    if (!err) setSel(null);
  };

  return (
    <div className="space-y-4">
      <div className="paper flex items-center justify-between p-4">
        <div>
          <p className="title-font text-3xl">⚡ Powermoment</p>
          <p className="text-sm opacity-70">Speel je kaarten, steel, pest, doe wat je niet laten kan. Powers: {state.players.reduce((n, p) => n + p.powers.length, 0)}</p>
        </div>
        <div className="title-font text-5xl text-[#d92b25]">{left}</div>
      </div>

      <DareCard state={state} big={tv} />

      {!tv && me && (
        <div className="glass space-y-3 p-4">
          <p className="font-black">Jouw powers</p>
          {me.powers.length === 0 && <p className="text-sm opacity-70">Geen kaarten. Win een ronde om een power te pakken 🏆</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {me.powers.map((pw, i) => {
              const info = POWERS[pw];
              const active = sel === pw;
              return (
                <div key={i} className={`paper p-3 ${active ? "ring-4 ring-[#ffc83d]" : ""}`}>
                  <div className="flex items-center gap-2">
                    <span className="text-3xl">{info.emoji}</span>
                    <div>
                      <p className="title-font text-lg leading-tight">{info.name}</p>
                      <p className="text-xs italic opacity-70">“{info.nl}”</p>
                    </div>
                  </div>
                  <p className="my-2 text-sm">{info.desc}</p>
                  {info.target ? (
                    <button className="btn btn-red w-full !py-2 !text-base" disabled={pw === "pass" && !myDare} onClick={() => setSel(active ? null : pw)}>
                      {pw === "pass" && !myDare ? "Geen straf om door te geven" : active ? "Kies een slachtoffer ↓" : "Speel…"}
                    </button>
                  ) : (
                    <button className="btn btn-red w-full !py-2 !text-base" onClick={() => play(pw)}>
                      Speel!
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {sel && (
            <div className="pop rounded-2xl bg-black/30 p-3">
              <p className="mb-2 font-black">
                {POWERS[sel].emoji} {POWERS[sel].name} → wie?
              </p>
              <div className="flex flex-wrap gap-2">
                {others.map((p) => (
                  <button key={p.id} className="btn btn-gold !px-3 !py-2 !text-base" onClick={() => play(sel, p.id)}>
                    {p.avatar} {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button className="btn btn-ghost w-full" disabled={ready} onClick={() => act({ type: "ready" })}>
            {ready ? "Wachten op de anderen…" : "Klaar ✓"}
          </button>
        </div>
      )}

      <Scoreboard state={state} compact />
      <Feed items={state.feed} n={tv ? 6 : 4} />
      {state.me === state.hostId && !tv && (
        <button className="btn btn-gold w-full" onClick={() => act({ type: "skip" })}>
          Sla over ➜
        </button>
      )}
    </div>
  );
}

export function Final({ state, act, tv }: P) {
  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const winner = sorted[0];
  const isHost = state.me === state.hostId;
  return (
    <div className="space-y-5 text-center">
      <div className="pop paper space-y-2 p-8">
        <div className="bob text-7xl">👑</div>
        <p className="text-sm font-black uppercase tracking-widest text-[#d92b25]">De Sint van Amsterdam</p>
        <div className="flex justify-center">
          <Avatar p={winner} size={96} />
        </div>
        <h2 className="title-font text-5xl">{winner.name}</h2>
        <p className="text-2xl font-black text-[#d92b25]">{winner.score} punten</p>
        <p className="italic opacity-70">“Je zult maar zo goed zijn.” (Imagine being this good.)</p>
      </div>
      <DareCard state={state} big={tv} />
      <div className="text-left">
        <Scoreboard state={state} />
      </div>
      <Feed items={state.feed} n={3} />
      {isHost && !tv ? (
        <button className="btn btn-red w-full py-5 text-2xl" onClick={() => act({ type: "again" })}>
          🔁 Nog een rondje!
        </button>
      ) : (
        <p className="font-bold opacity-80">De host kan een nieuw spel starten.</p>
      )}
    </div>
  );
}
