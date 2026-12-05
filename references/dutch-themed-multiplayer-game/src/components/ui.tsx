"use client";

import { AVATARS, avatarEmoji } from "@/game/meta";
import type { PublicPlayer } from "@/game/types";

export function AvatarPicker({
  value,
  onChange,
  taken = [],
}: {
  value: string;
  onChange: (id: string) => void;
  taken?: string[];
}) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
      {AVATARS.map((a) => {
        const isTaken = taken.includes(a.id);
        const active = value === a.id;
        return (
          <button
            key={a.id}
            type="button"
            disabled={isTaken}
            onClick={() => onChange(a.id)}
            title={`${a.name} (${a.en})`}
            className={`flex flex-col items-center rounded-xl border-[3px] border-[#1a1a2e] px-1 py-2 text-[10px] font-extrabold leading-tight transition ${
              active
                ? "bg-[#ffc933] shadow-[0_3px_0_#1a1a2e] -translate-y-0.5"
                : "bg-white hover:bg-[#ffe7b3]"
            } ${isTaken ? "opacity-30" : ""} text-[#1a1a2e]`}
          >
            <span className="text-3xl">{a.emoji}</span>
            <span className="mt-1 hidden sm:block">{a.name.replace("De ", "")}</span>
          </button>
        );
      })}
    </div>
  );
}

export function TimerBar({ left, total }: { left: number; total: number }) {
  const pct = Math.max(0, Math.min(100, (left / total) * 100));
  const urgent = left < 4000;
  return (
    <div className="h-4 w-full overflow-hidden rounded-full border-[3px] border-[#1a1a2e] bg-[#0d1438]">
      <div
        className={`h-full rounded-full transition-[width] duration-200 ease-linear ${
          urgent ? "bg-[#d62828]" : "bg-[#ffc933]"
        }`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Seconds({ ms }: { ms: number }) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return (
    <span className={`font-display tabular-nums ${s <= 3 ? "text-[#d62828] anim-tick" : ""}`}>{s}</span>
  );
}

export function nameOf(players: PublicPlayer[], id: string | null | undefined) {
  return players.find((p) => p.id === id)?.name ?? "Iemand";
}

export function Chip({ p, size = "md" }: { p: PublicPlayer | undefined; size?: "sm" | "md" | "lg" }) {
  if (!p) return null;
  const sz = size === "lg" ? "text-4xl" : size === "sm" ? "text-lg" : "text-2xl";
  return (
    <span className="inline-flex items-center gap-1.5 font-extrabold">
      <span className={sz}>{avatarEmoji(p.avatar)}</span>
      <span>{p.name}</span>
    </span>
  );
}

export function Scoreboard({
  players,
  me,
  hostId,
  deltas,
  showAnswered,
}: {
  players: PublicPlayer[];
  me: string | null;
  hostId: string;
  deltas?: Record<string, number>;
  showAnswered?: boolean;
}) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return (
    <div className="card-dark divide-y divide-white/10 overflow-hidden">
      {sorted.map((p, i) => {
        const title = p.titles[p.titles.length - 1];
        const d = deltas?.[p.id] ?? 0;
        return (
          <div
            key={p.id}
            className={`flex items-center gap-3 px-3 py-2 ${p.id === me ? "bg-[#ff6b00]/20" : ""} ${
              p.connected ? "" : "opacity-50"
            }`}
          >
            <span className="w-5 text-center font-display text-sm text-[#ffc933]">{i + 1}</span>
            <span className="text-2xl">{avatarEmoji(p.avatar)}</span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="flex items-center gap-1 truncate font-extrabold">
                {p.name}
                {p.id === hostId && <span title="Host">👑</span>}
                {p.shield && <span title="Stroopwafel Shield">🧇</span>}
                {p.double && <span title="Double points next round">🍫</span>}
                {showAnswered && p.answered && <span title="Done">✅</span>}
              </div>
              {title && (
                <div className="truncate text-[11px] font-bold italic text-[#ffc933]" title={title.en}>
                  &ldquo;{title.nl}&rdquo; <span className="opacity-60">({title.en})</span>
                </div>
              )}
            </div>
            {d !== 0 && (
              <span
                className={`anim-pop rounded-full px-2 py-0.5 text-xs font-extrabold ${
                  d > 0 ? "bg-[#2e9e5b] text-white" : "bg-[#d62828] text-white"
                }`}
              >
                {d > 0 ? "+" : ""}
                {d}
              </span>
            )}
            <span className="w-14 text-right font-display text-lg tabular-nums">{p.score}</span>
          </div>
        );
      })}
    </div>
  );
}
