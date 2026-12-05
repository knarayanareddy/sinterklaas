"use client";

import Link from "next/link";
import { useState } from "react";
import { avatarEmoji, POWERS } from "@/game/meta";
import type { PowerId, PublicPlayer, RoomView } from "@/game/types";
import type { Act } from "./RoomClient";
import { Confetti } from "./Scenery";
import { nameOf, Seconds, TimerBar } from "./ui";

/* ------------------------------ hand of powers ------------------------------ */

export function Hand({ v, act, active }: { v: RoomView; act: Act; active: boolean }) {
  const [sel, setSel] = useState<PowerId | null>(null);
  const [msg, setMsg] = useState("");
  const others = v.players.filter((p) => p.id !== v.me);
  const used = v.me && v.reveal ? (v.reveal.usedPowers[v.me] ?? 0) : 0;

  async function play(power: PowerId, target?: string) {
    const err = await act({ type: "power", power, target });
    setMsg(err ?? "");
    setSel(null);
  }

  return (
    <section className={`card-dark p-3 ${active ? "ring-4 ring-[#ffc933]/70" : ""}`}>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-display text-lg text-[#ffc933]">🎁 Jouw pakjes</h3>
        <span className="text-xs font-bold opacity-80">
          {active ? `Speel nu! (${used}/2 gebruikt)` : "Speel ze tijdens de uitslag"}
        </span>
      </div>
      {v.hand.length === 0 ? (
        <p className="text-sm opacity-70">Nog geen pakjes. Win of verlies een ronde, dan krijg je er een.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {v.hand.map((id, i) => {
            const d = POWERS[id];
            return (
              <button
                key={`${id}-${i}`}
                disabled={!active}
                onClick={() => {
                  setMsg("");
                  if (d.target) setSel(id);
                  else play(id);
                }}
                className={`rounded-xl border-[3px] border-[#1a1a2e] p-2 text-left text-[#1a1a2e] transition ${
                  d.hostile ? "bg-[#ffd0cc]" : "bg-[#d5f2dc]"
                } ${active ? "shadow-[0_4px_0_#1a1a2e] hover:-translate-y-0.5" : "opacity-70"}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{d.emoji}</span>
                  <div className="leading-tight">
                    <div className="text-sm font-extrabold">{d.name}</div>
                    <div className="text-[10px] font-bold opacity-60">{d.en}</div>
                  </div>
                </div>
                <div className="mt-1 text-[11px] font-semibold leading-snug">{d.desc}</div>
              </button>
            );
          })}
        </div>
      )}
      {msg && <p className="mt-2 text-sm font-bold text-[#ffc933]">{msg}</p>}

      {sel && (
        <div className="anim-pop mt-3 rounded-2xl border-[3px] border-[#1a1a2e] bg-[#fff4dc] p-3 text-[#1a1a2e]">
          <div className="mb-2 font-extrabold">
            {POWERS[sel].emoji} {POWERS[sel].name}: kies je slachtoffer!
          </div>
          <div className="grid grid-cols-2 gap-2">
            {others.map((p) => (
              <button key={p.id} onClick={() => play(sel, p.id)} className="opt !py-2">
                <span className="text-2xl">{avatarEmoji(p.avatar)}</span>
                <span className="leading-tight">
                  {p.name}
                  <span className="block text-[11px] opacity-60">{p.score} pt {p.shield && "🧇"}</span>
                </span>
              </button>
            ))}
          </div>
          <button onClick={() => setSel(null)} className="btn btn-cream mt-2 w-full !py-2 text-sm">
            Toch maar niet
          </button>
        </div>
      )}
    </section>
  );
}

/* ------------------------------ reveal ------------------------------ */

function Detail({ v }: { v: RoomView }) {
  const rv = v.reveal!;
  const d = rv.detail;
  const pl = (id: string) => v.players.find((p) => p.id === id);
  const chip = (p?: PublicPlayer) => (p ? `${avatarEmoji(p.avatar)} ${p.name}` : "?");

  if (rv.kind === "quiz" || rv.kind === "fakereal")
    return (
      <div className="card p-4">
        <div className="text-xs font-extrabold uppercase tracking-widest text-[#1a1a2e]/60">Het juiste antwoord</div>
        <div className="font-display text-2xl text-[#2e9e5b]">✅ {d.correct}</div>
        <p className="mt-1 text-sm font-semibold">{d.fact}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {v.players.map((p) => {
            const ok = (rv.deltas[p.id] ?? 0) > 0;
            return (
              <span
                key={p.id}
                className={`rounded-full border-2 border-[#1a1a2e] px-2 py-0.5 text-xs font-extrabold ${
                  ok ? "bg-[#d5f2dc]" : "bg-[#ffd0cc]"
                }`}
              >
                {chip(p)}: {d.picks?.[p.id]}
              </span>
            );
          })}
        </div>
      </div>
    );

  if (rv.kind === "likely") {
    const counts = d.counts ?? {};
    const sorted = [...v.players].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0));
    const max = Math.max(1, ...Object.values(counts));
    return (
      <div className="card p-4">
        <div className="mb-2 text-xs font-extrabold uppercase tracking-widest text-[#1a1a2e]/60">De stemmen</div>
        <div className="space-y-1.5">
          {sorted.map((p) => (
            <div key={p.id} className="flex items-center gap-2">
              <span className="w-28 truncate text-sm font-extrabold">{chip(p)}</span>
              <div className="h-6 flex-1 overflow-hidden rounded-full border-2 border-[#1a1a2e] bg-white">
                <div
                  className={`h-full transition-all duration-700 ${p.id === rv.loserId ? "bg-[#d62828]" : "bg-[#2b4c9b]"}`}
                  style={{ width: `${((counts[p.id] ?? 0) / max) * 100}%` }}
                />
              </div>
              <span className="w-5 text-right font-display">{counts[p.id] ?? 0}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (rv.kind === "poem" && d.poem) {
    return (
      <div className="card p-4">
        <div className="text-xs font-extrabold uppercase tracking-widest text-[#1a1a2e]/60">
          Het gedicht voor {nameOf(v.players, d.poem.targetId)}
        </div>
        <p className="font-display text-lg leading-snug">&ldquo;{d.poem.start}&rdquo;</p>
        <div className="mt-3 space-y-2">
          {d.poem.lines.length === 0 && <p className="font-bold">Niemand schreef iets. Luie dichters!</p>}
          {d.poem.lines.map((l, i) => (
            <div
              key={i}
              className={`rounded-xl border-[3px] border-[#1a1a2e] p-2 ${
                i === d.poem!.winnerIdx ? "bg-[#ffc933]" : "bg-white"
              }`}
            >
              <div className="font-bold leading-snug">&ldquo;{l.text}&rdquo;</div>
              <div className="mt-1 flex justify-between text-xs font-extrabold">
                <span>
                  {i === d.poem!.winnerIdx && "🏆 "}
                  {chip(pl(l.pid))}
                </span>
                <span>
                  {l.votes} stem{l.votes === 1 ? "" : "men"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (rv.kind === "bike" && d.ranking) {
    const medals = ["🥇", "🥈", "🥉"];
    return (
      <div className="card p-4">
        <div className="mb-2 text-xs font-extrabold uppercase tracking-widest text-[#1a1a2e]/60">De uitslag</div>
        <ol className="space-y-1">
          {d.ranking.map((r, i) => (
            <li key={r.pid} className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 font-extrabold">
              <span>
                {medals[i] ?? `${i + 1}.`} {chip(pl(r.pid))}
              </span>
              <span className="font-display">{r.taps} trappen</span>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  return null;
}

export function Revealed({
  v,
  now,
  isHost,
  act,
}: {
  v: RoomView;
  now: number;
  isHost: boolean;
  act: Act;
}) {
  const rv = v.reveal!;
  const left = v.phaseEndsAt - now;
  const total = v.phaseEndsAt - v.phaseStartedAt;

  return (
    <div className="stage-in space-y-4">
      <TimerBar left={left} total={total} />

      <section className="card p-5 text-center">
        {rv.headline ? (
          <>
            <div className="anim-shake text-6xl">🤡</div>
            <h2 className="font-display mt-1 text-2xl leading-tight text-[#d62828]">{rv.headline.nl}</h2>
            <p className="text-sm font-bold italic text-[#1a1a2e]/60">{rv.headline.en}</p>
          </>
        ) : (
          <>
            <div className="text-6xl">😴</div>
            <h2 className="font-display text-2xl">Geen slachtoffer deze ronde. Saai!</h2>
            <p className="text-sm font-bold italic text-[#1a1a2e]/60">No victim this round. Boring!</p>
          </>
        )}
      </section>

      <Detail v={v} />

      {rv.punishments.map((pu) => {
        const who = v.players.find((p) => p.id === pu.pid);
        const from = v.players.find((p) => p.id === pu.from);
        const isMe = pu.pid === v.me;
        return (
          <section
            key={pu.id}
            className={`anim-pop rounded-2xl border-[3px] border-[#1a1a2e] bg-[#d62828] p-4 text-[#fff4dc] shadow-[0_6px_0_#1a1a2e] ${
              isMe ? "anim-shake" : ""
            }`}
          >
            <div className="text-xs font-extrabold uppercase tracking-widest text-[#ffc933]">
              ⚠️ Straf voor {who?.name}
              {isMe && " (DAT BEN JIJ!)"}
              {from && ` · cadeautje van ${from.name}`}
            </div>
            <div className="font-display text-2xl">{pu.text.nl}</div>
            <p className="font-bold">{pu.text.en}</p>
            {who && who.titles.length > 0 && (
              <p className="mt-2 inline-block rounded-full bg-black/30 px-3 py-1 text-xs font-extrabold">
                Nieuwe titel: &ldquo;{who.titles[who.titles.length - 1].nl}&rdquo; (
                {who.titles[who.titles.length - 1].en})
              </p>
            )}
          </section>
        );
      })}

      {rv.events.length > 0 && (
        <section className="card-dark space-y-2 p-3">
          <h3 className="font-display text-lg text-[#ffc933]">Chaos-logboek</h3>
          {rv.events.map((e) => (
            <div key={e.id} className="anim-pop flex items-start gap-3 rounded-xl bg-white/10 p-2">
              <span className="text-3xl">{e.emoji}</span>
              <div className="leading-snug">
                <div className="font-extrabold">{e.text}</div>
                {e.sub && <div className="text-sm font-bold italic text-[#ffc933]">{e.sub}</div>}
              </div>
            </div>
          ))}
        </section>
      )}

      <Hand v={v} act={act} active={true} />

      <div className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-2 text-sm font-extrabold">
        <span>
          Volgende ronde over <Seconds ms={left} />s
        </span>
        {isHost && (
          <button onClick={() => act({ type: "skip" })} className="btn btn-gold !px-4 !py-2 text-sm">
            Volgende ▶
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ final ------------------------------ */

export function Final({ v, isHost, act }: { v: RoomView; isHost: boolean; act: Act }) {
  const f = v.final!;
  const sorted = [...v.players].sort((a, b) => b.score - a.score);
  const podium = [sorted[1], sorted[0], sorted[2]].filter(Boolean) as PublicPlayer[];
  const heights: Record<number, string> = { 0: "h-28", 1: "h-40", 2: "h-20" };
  const loser = v.players.find((p) => p.id === f.loserId);

  return (
    <div className="stage-in space-y-4">
      <Confetti />
      <section className="card p-5 text-center">
        <div className="text-sm font-extrabold uppercase tracking-widest text-[#1a1a2e]/60">Einde van het feest</div>
        <h1 className="font-display text-4xl text-[#d62828]">Het Podium</h1>
        <div className="mt-4 flex items-end justify-center gap-2">
          {podium.map((p, i) => {
            const rank = sorted.indexOf(p);
            const order = i;
            return (
              <div key={p.id} className="flex w-1/3 flex-col items-center">
                <div className={rank === 0 ? "anim-floaty text-6xl" : "text-5xl"}>{avatarEmoji(p.avatar)}</div>
                <div className="max-w-full truncate font-extrabold">{p.name}</div>
                <div
                  className={`mt-1 flex w-full items-start justify-center rounded-t-xl border-[3px] border-[#1a1a2e] pt-2 ${
                    heights[order] ?? "h-16"
                  } ${rank === 0 ? "bg-[#ffc933]" : rank === 1 ? "bg-[#d9dde8]" : "bg-[#d99a5b]"}`}
                >
                  <div className="text-center">
                    <div className="text-2xl">{["🥇", "🥈", "🥉"][rank]}</div>
                    <div className="font-display">{p.score}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="anim-pop rounded-2xl border-[3px] border-[#1a1a2e] bg-[#d62828] p-5 text-center text-[#fff4dc] shadow-[0_6px_0_#1a1a2e]">
        <div className="text-xs font-extrabold uppercase tracking-widest text-[#ffc933]">
          ⚖️ Het Grote Vonnis voor {loser?.name}
          {loser?.id === v.me && " (JIJ!)"}
        </div>
        <div className="anim-shake text-6xl">{loser ? avatarEmoji(loser.avatar) : "🧀"}</div>
        <h2 className="font-display text-3xl">{f.punishment.nl}</h2>
        <p className="mt-1 font-bold">{f.punishment.en}</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        {f.awards.map((a) => (
          <div key={a.title.nl} className="card p-3">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{a.emoji}</span>
              <div className="leading-tight">
                <div className="font-display text-lg">{a.title.nl}</div>
                <div className="text-xs font-bold text-[#1a1a2e]/60">{a.title.en}</div>
                <div className="mt-1 font-extrabold">
                  {nameOf(v.players, a.pid)} <span className="text-sm opacity-60">· {a.note}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="card-dark p-4 text-center">
        <div className="text-xs font-extrabold uppercase tracking-widest text-[#ffc933]">Wijsheid van de avond</div>
        <p className="mt-1 text-lg font-extrabold italic">&ldquo;{f.wisdom.nl}&rdquo;</p>
        <p className="text-sm opacity-75">{f.wisdom.en}</p>
      </section>

      <section className="card-dark divide-y divide-white/10 overflow-hidden">
        {sorted.map((p, i) => (
          <div key={p.id} className="flex items-center gap-3 px-3 py-2">
            <span className="w-5 text-center font-display text-[#ffc933]">{i + 1}</span>
            <span className="text-2xl">{avatarEmoji(p.avatar)}</span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate font-extrabold">{p.name}</div>
              {p.titles.length > 0 && (
                <div className="truncate text-[11px] font-bold italic text-[#ffc933]">
                  {p.titles.map((t) => t.nl).join(" · ")}
                </div>
              )}
            </div>
            <span className="font-display text-lg">{p.score}</span>
          </div>
        ))}
      </section>

      <div className="flex flex-col gap-2">
        {isHost ? (
          <button onClick={() => act({ type: "again" })} className="btn btn-red text-xl">
            🔁 Nog een keer!
          </button>
        ) : (
          <p className="text-center font-bold opacity-80">Wachten tot de host een nieuw feest start...</p>
        )}
        <Link href="/" className="btn btn-cream text-sm">
          Naar het beginscherm
        </Link>
      </div>
    </div>
  );
}
