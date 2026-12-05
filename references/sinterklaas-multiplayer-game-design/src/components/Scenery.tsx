"use client";

import { STOPS } from "@/lib/shared";

type Gable = "step" | "bell" | "spout" | "neck";
const HOUSES: { w: number; h: number; c: string; g: Gable }[] = [
  { w: 62, h: 120, c: "#8b2f2f", g: "step" },
  { w: 54, h: 142, c: "#c9a46a", g: "bell" },
  { w: 70, h: 112, c: "#5b6f8f", g: "spout" },
  { w: 58, h: 150, c: "#a1432e", g: "neck" },
  { w: 66, h: 126, c: "#d8b45e", g: "step" },
  { w: 56, h: 138, c: "#3f5a7a", g: "bell" },
  { w: 72, h: 118, c: "#9c3b3b", g: "spout" },
  { w: 58, h: 146, c: "#b78d52", g: "neck" },
  { w: 64, h: 124, c: "#6b4b6e", g: "step" },
  { w: 56, h: 152, c: "#c25d3a", g: "bell" },
  { w: 68, h: 116, c: "#46688a", g: "spout" },
  { w: 60, h: 140, c: "#a8453a", g: "neck" },
  { w: 62, h: 130, c: "#d1a959", g: "step" },
  { w: 56, h: 148, c: "#7a3a3a", g: "bell" },
  { w: 70, h: 120, c: "#506f93", g: "spout" },
  { w: 58, h: 144, c: "#b0502f", g: "neck" },
  { w: 64, h: 126, c: "#caa15f", g: "step" },
  { w: 54, h: 136, c: "#6a3f5f", g: "bell" },
];

function gablePath(g: Gable, x: number, y: number, w: number): string {
  const r = x + w;
  const m = x + w / 2;
  switch (g) {
    case "step":
      return `M${x},${y} L${x},${y - 10} L${x + w * 0.15},${y - 10} L${x + w * 0.15},${y - 20} L${x + w * 0.3},${y - 20} L${x + w * 0.3},${y - 30} L${m + w * 0.2},${y - 30} L${m + w * 0.2},${y - 20} L${r - w * 0.15},${y - 20} L${r - w * 0.15},${y - 10} L${r},${y - 10} L${r},${y} Z`;
    case "bell":
      return `M${x},${y} C${x},${y - 14} ${x + w * 0.25},${y - 12} ${x + w * 0.3},${y - 26} C${x + w * 0.34},${y - 38} ${m},${y - 36} ${m},${y - 38} C${m},${y - 36} ${r - w * 0.34},${y - 38} ${r - w * 0.3},${y - 26} C${r - w * 0.25},${y - 12} ${r},${y - 14} ${r},${y} Z`;
    case "spout":
      return `M${x},${y} L${x + w * 0.1},${y - 14} L${m},${y - 34} L${r - w * 0.1},${y - 14} L${r},${y} Z`;
    default:
      return `M${x},${y} L${x},${y - 8} L${x + w * 0.2},${y - 8} C${x + w * 0.2},${y - 24} ${m - 6},${y - 22} ${m - 6},${y - 38} L${m + 6},${y - 38} C${m + 6},${y - 22} ${r - w * 0.2},${y - 24} ${r - w * 0.2},${y - 8} L${r},${y - 8} L${r},${y} Z`;
  }
}

export function Skyline({ className = "" }: { className?: string }) {
  let x = 0;
  const baseY = 200;
  const els = HOUSES.map((h, i) => {
    const top = baseY - h.h;
    const cx = x;
    x += h.w + 2;
    const cols = Math.max(2, Math.floor(h.w / 22));
    const rows = Math.floor((h.h - 20) / 30);
    const windows = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = cx + 8 + c * ((h.w - 16) / cols) + 2;
        const wy = top + 14 + r * 30;
        const lit = (i * 7 + r * 3 + c * 5) % 4 !== 0;
        windows.push(
          <rect
            key={`${r}-${c}`}
            x={wx}
            y={wy}
            width={(h.w - 16) / cols - 6}
            height={18}
            rx={2}
            fill={lit ? "#ffd86b" : "#2a2f4a"}
            opacity={lit ? 0.95 : 0.8}
          />,
        );
      }
    }
    return (
      <g key={i}>
        <rect x={cx} y={top} width={h.w} height={h.h} fill={h.c} />
        <path d={gablePath(h.g, cx, top, h.w)} fill={h.c} />
        <path d={gablePath(h.g, cx, top, h.w)} fill="#0003" />
        {windows}
      </g>
    );
  });
  return (
    <svg
      viewBox={`0 0 ${x} 260`}
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden
    >
      {els}
      {/* gracht (canal) */}
      <rect x="0" y={baseY} width={x} height="60" fill="#12275a" />
      <g className="anim-wave" opacity="0.5">
        <path
          d={`M0 ${baseY + 14} ${Array.from({ length: 40 }, (_, i) => `q 20 -8 40 0 t 40 0`).join(" ")}`}
          stroke="#7aa6ff"
          strokeWidth="2"
          fill="none"
        />
      </g>
      <g className="anim-wave-slow" opacity="0.35">
        <path
          d={`M0 ${baseY + 34} ${Array.from({ length: 40 }, () => `q 20 -8 40 0 t 40 0`).join(" ")}`}
          stroke="#ffd34d"
          strokeWidth="2"
          fill="none"
        />
      </g>
    </svg>
  );
}

export function Steamboat({ size = 180, className = "" }: { size?: number; className?: string }) {
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size * 0.62 }}>
      <svg viewBox="0 0 300 186" width={size} height={size * 0.62} aria-hidden>
        {/* smoke */}
        <g fill="#e8e8f2">
          <circle className="anim-smoke" cx="104" cy="30" r="10" style={{ animationDelay: "0s" }} />
          <circle className="anim-smoke" cx="104" cy="30" r="10" style={{ animationDelay: "0.7s" }} />
          <circle className="anim-smoke" cx="104" cy="30" r="10" style={{ animationDelay: "1.4s" }} />
        </g>
        {/* funnel */}
        <rect x="90" y="36" width="28" height="48" fill="#1b1b24" />
        <rect x="90" y="52" width="28" height="9" fill="#ff7a00" />
        <rect x="86" y="32" width="36" height="8" rx="3" fill="#1b1b24" />
        {/* cabin */}
        <rect x="60" y="82" width="150" height="46" rx="6" fill="#fff6e0" />
        <rect x="70" y="92" width="22" height="20" rx="3" fill="#6fb1ff" />
        <rect x="100" y="92" width="22" height="20" rx="3" fill="#6fb1ff" />
        <rect x="130" y="92" width="22" height="20" rx="3" fill="#6fb1ff" />
        <rect x="160" y="92" width="22" height="20" rx="3" fill="#6fb1ff" />
        <rect x="190" y="92" width="14" height="20" rx="3" fill="#ffd34d" />
        {/* mast + flag */}
        <rect x="156" y="40" width="4" height="44" fill="#5a3a1a" />
        <path d="M160 42 L196 50 L160 60 Z" fill="#c8102e" />
        <path d="M160 52 L190 52 L160 60 Z" fill="#fff" opacity="0.9" />
        {/* hull */}
        <path d="M20 126 L280 126 L250 168 L56 168 Z" fill="#c8102e" />
        <path d="M32 140 L270 140 L262 150 L42 150 Z" fill="#fff6e0" opacity="0.9" />
        <circle cx="76" cy="156" r="5" fill="#ffd34d" />
        <circle cx="112" cy="156" r="5" fill="#ffd34d" />
        <circle cx="148" cy="156" r="5" fill="#ffd34d" />
        <circle cx="184" cy="156" r="5" fill="#ffd34d" />
        <circle cx="220" cy="156" r="5" fill="#ffd34d" />
        {/* gifts on deck */}
        <rect x="214" y="106" width="22" height="22" fill="#ffd34d" />
        <rect x="223" y="106" width="4" height="22" fill="#c8102e" />
        <rect x="236" y="112" width="18" height="16" fill="#21468b" />
        <rect x="243" y="112" width="4" height="16" fill="#fff" />
        {/* waves */}
        <path d="M0 172 q 18 -10 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0 t 36 0" stroke="#7aa6ff" strokeWidth="5" fill="none" />
      </svg>
    </div>
  );
}

const RAIN = ["🍪", "🌰", "🍬", "🧁", "🍪", "🥕", "🍊", "🍫"];
export function PepernotenRain({ count = 18, intensity = 1 }: { count?: number; intensity?: number }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="absolute select-none"
          style={{
            left: `${(i * 53) % 100}%`,
            top: 0,
            fontSize: `${14 + ((i * 7) % 16)}px`,
            opacity: 0.55,
            animation: `fall ${(7 + ((i * 3) % 7)) / intensity}s linear ${-((i * 1.3) % 9)}s infinite`,
          }}
        >
          {RAIN[i % RAIN.length]}
        </span>
      ))}
    </div>
  );
}

export function Journey({ stopIdx, compact = false }: { stopIdx: number; compact?: boolean }) {
  const pct = (stopIdx / (STOPS.length - 1)) * 100;
  return (
    <div className="w-full">
      <div className="relative mx-auto h-10 max-w-3xl px-3">
        <div className="absolute left-3 right-3 top-6 h-1.5 rounded-full bg-white/15" />
        <div
          className="absolute left-3 top-6 h-1.5 rounded-full bg-gradient-to-r from-[var(--oranje)] to-[var(--gold)] transition-all duration-1000"
          style={{ width: `calc((100% - 1.5rem) * ${pct / 100})` }}
        />
        {STOPS.map((s, i) => (
          <div
            key={s.nl}
            className="absolute top-[18px] -translate-x-1/2"
            style={{ left: `calc(0.75rem + (100% - 1.5rem) * ${i / (STOPS.length - 1)})` }}
            title={s.nl}
          >
            <div
              className={`h-3.5 w-3.5 rounded-full border-2 ${
                i <= stopIdx ? "border-[var(--gold)] bg-[var(--oranje)]" : "border-white/30 bg-[var(--night)]"
              }`}
            />
          </div>
        ))}
        <div
          className="absolute -top-1 -translate-x-1/2 text-2xl transition-all duration-1000"
          style={{ left: `calc(0.75rem + (100% - 1.5rem) * ${pct / 100})` }}
        >
          <span className="anim-bob inline-block">🚢</span>
        </div>
      </div>
      {!compact && (
        <p className="text-center text-xs text-[var(--gold)]/90">
          {STOPS[stopIdx].emoji} <b>{STOPS[stopIdx].nl}</b> — {STOPS[stopIdx].en}
        </p>
      )}
    </div>
  );
}

export function Confetti() {
  const cols = ["#c8102e", "#ff7a00", "#ffd34d", "#21468b", "#ffffff"];
  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden>
      {Array.from({ length: 60 }, (_, i) => (
        <span
          key={i}
          className="absolute block"
          style={{
            left: `${(i * 37) % 100}%`,
            top: 0,
            width: 8 + (i % 4) * 3,
            height: 12 + (i % 3) * 4,
            background: cols[i % cols.length],
            animation: `confetti ${3 + (i % 5) * 0.7}s linear ${-(i % 7) * 0.6}s infinite`,
          }}
        />
      ))}
    </div>
  );
}
