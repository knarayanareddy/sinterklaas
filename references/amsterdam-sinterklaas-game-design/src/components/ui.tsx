"use client";

import { POWERS, WAITING_QUIPS } from "@/lib/game/content";
import type { FeedItem, PublicPlayer, PublicRoom } from "@/lib/game/types";

export function Avatar({ p, size = 44 }: { p: Pick<PublicPlayer, "avatar" | "away">; size?: number }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#fff4da] shadow-[0_3px_0_rgba(0,0,0,.3)] ${p.away ? "opacity-40 grayscale" : ""}`}
      style={{ width: size, height: size, fontSize: size * 0.58 }}
    >
      {p.avatar}
    </span>
  );
}

export function TimerBar({ startedAt, endsAt, now }: { startedAt: number; endsAt: number; now: number }) {
  const total = Math.max(1, endsAt - startedAt);
  const left = Math.max(0, endsAt - now);
  const pct = Math.min(100, (left / total) * 100);
  return (
    <div className="flex items-center gap-3">
      <div className="h-4 flex-1 overflow-hidden rounded-full bg-black/30">
        <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${pct}%`, background: pct < 25 ? "#d92b25" : "#ffc83d" }} />
      </div>
      <span className="w-10 text-right text-xl font-black tabular-nums">{Math.ceil(left / 1000)}</span>
    </div>
  );
}

export function WaitingOn({ state, now }: { state: PublicRoom; now: number }) {
  const r = state.round;
  if (!r) return null;
  const need = state.players.filter((p) => r.participants.includes(p.id) && !p.away);
  const waiting = need.filter((p) => !r.submitted.includes(p.id));
  const quip = WAITING_QUIPS[Math.floor(now / 6000) % WAITING_QUIPS.length];
  return (
    <div className="glass p-3">
      <div className="flex flex-wrap items-center gap-2">
        {need.map((p) => (
          <span key={p.id} className="relative">
            <Avatar p={p} size={36} />
            {r.submitted.includes(p.id) && <span className="absolute -right-1 -top-1 rounded-full bg-green-500 px-1 text-xs">✓</span>}
          </span>
        ))}
      </div>
      <p className="mt-2 text-sm opacity-80">
        {waiting.length === 0 ? "Iedereen is klaar! 🎉" : `${quip} (${waiting.map((p) => p.name).join(", ")})`}
      </p>
    </div>
  );
}

export function Scoreboard({ state, compact = false }: { state: PublicRoom; compact?: boolean }) {
  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  return (
    <div className={`glass ${compact ? "p-2" : "p-3"} space-y-1.5`}>
      {sorted.map((p, i) => (
        <div key={p.id} className={`flex items-center gap-2 rounded-xl px-2 py-1 ${p.id === state.me ? "bg-[#ffc83d]/20" : ""}`}>
          <span className="w-5 text-center text-sm font-black opacity-70">{i + 1}</span>
          <Avatar p={p} size={compact ? 30 : 38} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-bold leading-tight">
              {p.name}
              {p.id === state.hostId && <span className="ml-1 text-xs opacity-70">👑</span>}
            </div>
            {p.title && <div className="text-xs font-bold text-[#ffc83d]">“{p.title}”</div>}
          </div>
          <div className="flex items-center gap-0.5 text-base">
            {p.shield && <span title="Klompenschild">🥿</span>}
            {p.double && <span title="Dubbele Pepernoot">🍪×2</span>}
            {p.curse && <span title="Roetveeg">🌫️</span>}
            {p.powers.map((pw, k) => (
              <span key={k} title={POWERS[pw].name}>
                {POWERS[pw].emoji}
              </span>
            ))}
          </div>
          <span className="w-14 text-right text-lg font-black tabular-nums">{p.score}</span>
        </div>
      ))}
    </div>
  );
}

export function Feed({ items, n = 4 }: { items: FeedItem[]; n?: number }) {
  const last = items.slice(-n).reverse();
  if (!last.length) return null;
  return (
    <div className="space-y-1.5">
      {last.map((f, i) => (
        <div key={f.id} className={`glass flex gap-2 px-3 py-2 text-sm ${i === 0 ? "pop" : "opacity-80"}`}>
          <span className="text-lg">{f.emoji}</span>
          <div>
            <div className="font-bold leading-tight">{f.nl}</div>
            <div className="text-xs opacity-70">{f.en}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DareCard({ state, big = false }: { state: PublicRoom; big?: boolean }) {
  if (!state.dares.length) return null;
  return (
    <div className="space-y-3">
      {state.dares.map((d) => {
        const p = state.players.find((x) => x.id === d.to);
        return (
          <div key={d.id} className={`pop rounded-2xl border-4 ${d.blocked ? "border-sky-300 bg-sky-900/60" : "border-[#ffc83d] bg-[#d92b25]"} p-4 text-white shadow-xl ${big ? "text-xl" : ""}`}>
            <div className="mb-1 flex items-center gap-2 text-sm font-black uppercase tracking-wider">
              <span>{d.blocked ? "🥿 Geblokkeerd!" : d.source === "final" ? "👑 De Grote Straf" : "💀 Straf"}</span>
              <span className="opacity-80">{p ? `${p.avatar} ${p.name}` : ""}</span>
              {d.source !== "round" && d.source !== "final" && <span className="opacity-70">via {d.source}</span>}
            </div>
            <p className="title-font text-2xl leading-tight">“{d.nl}”</p>
            <p className={`mt-1 ${d.blocked ? "line-through opacity-60" : "font-semibold"}`}>{d.text}</p>
            {!d.blocked && d.pen < 0 && <p className="mt-1 text-sm font-black text-[#ffc83d]">{d.pen} punten</p>}
          </div>
        );
      })}
    </div>
  );
}
