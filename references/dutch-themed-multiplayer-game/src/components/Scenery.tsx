// Decorative Amsterdam: canal houses with bell/step/spout/neck gables, bunting, a canal and a lost bike.

type Gable = "step" | "bell" | "spout" | "neck";

const HOUSES: { w: number; h: number; c: string; g: Gable }[] = [
  { w: 70, h: 120, c: "#8b2e2e", g: "step" },
  { w: 58, h: 150, c: "#d9a441", g: "bell" },
  { w: 66, h: 110, c: "#2b4c9b", g: "spout" },
  { w: 74, h: 140, c: "#b5532f", g: "neck" },
  { w: 60, h: 160, c: "#5c7f67", g: "step" },
  { w: 68, h: 125, c: "#c9513f", g: "bell" },
  { w: 62, h: 145, c: "#e6c16a", g: "neck" },
  { w: 72, h: 115, c: "#3b5ba5", g: "spout" },
  { w: 64, h: 155, c: "#8b2e2e", g: "bell" },
  { w: 70, h: 130, c: "#a8643a", g: "step" },
  { w: 58, h: 148, c: "#d9a441", g: "spout" },
  { w: 74, h: 120, c: "#4f7d6a", g: "neck" },
  { w: 66, h: 158, c: "#c9513f", g: "step" },
  { w: 62, h: 128, c: "#2b4c9b", g: "bell" },
  { w: 70, h: 142, c: "#b5532f", g: "bell" },
  { w: 60, h: 118, c: "#e6c16a", g: "step" },
  { w: 68, h: 150, c: "#8b2e2e", g: "neck" },
];

function gablePath(x: number, y: number, w: number, g: Gable): string {
  switch (g) {
    case "step":
      return `M${x},${y} L${x},${y - 10} L${x + w * 0.2},${y - 10} L${x + w * 0.2},${y - 20} L${x + w * 0.35},${y - 20} L${x + w * 0.35},${y - 30} L${x + w * 0.65},${y - 30} L${x + w * 0.65},${y - 20} L${x + w * 0.8},${y - 20} L${x + w * 0.8},${y - 10} L${x + w},${y - 10} L${x + w},${y} Z`;
    case "bell":
      return `M${x},${y} Q${x + w * 0.1},${y - 14} ${x + w * 0.3},${y - 18} Q${x + w * 0.4},${y - 42} ${x + w * 0.5},${y - 42} Q${x + w * 0.6},${y - 42} ${x + w * 0.7},${y - 18} Q${x + w * 0.9},${y - 14} ${x + w},${y} Z`;
    case "spout":
      return `M${x},${y} L${x + w / 2},${y - 36} L${x + w},${y} Z`;
    case "neck":
      return `M${x},${y} L${x},${y - 12} L${x + w * 0.25},${y - 12} L${x + w * 0.25},${y - 28} L${x + w * 0.75},${y - 28} L${x + w * 0.75},${y - 12} L${x + w},${y - 12} L${x + w},${y} Z`;
  }
}

export function Skyline({ className = "" }: { className?: string }) {
  const base = 230;
  let x = 0;
  const els: React.ReactNode[] = [];
  HOUSES.forEach((h, i) => {
    const top = base - h.h;
    const cols = Math.max(2, Math.floor(h.w / 22));
    const rows = Math.floor((h.h - 30) / 34);
    els.push(
      <g key={i}>
        <rect x={x} y={top} width={h.w} height={h.h} fill={h.c} stroke="#0d1438" strokeWidth="2" />
        <path d={gablePath(x, top, h.w, h.g)} fill={h.c} stroke="#0d1438" strokeWidth="2" />
        {Array.from({ length: rows }).map((_, r) =>
          Array.from({ length: cols }).map((__, c) => {
            const lit = (i * 7 + r * 3 + c * 5) % 4 !== 0;
            return (
              <rect
                key={`${r}-${c}`}
                x={x + 8 + c * ((h.w - 16) / cols) + 2}
                y={top + 14 + r * 34}
                width={(h.w - 16) / cols - 6}
                height={22}
                rx={2}
                fill={lit ? "#ffe08a" : "#25305e"}
                stroke="#0d1438"
                strokeWidth="1.5"
              />
            );
          }),
        )}
      </g>,
    );
    x += h.w;
  });
  const width = x;
  return (
    <svg
      viewBox={`0 0 ${width} 300`}
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden
    >
      {els}
      <rect x="0" y={base} width={width} height="70" fill="#1d3b7a" />
      {Array.from({ length: 24 }).map((_, i) => (
        <path
          key={i}
          d={`M${i * 52},${base + 18 + (i % 3) * 14} q13,-8 26,0 t26,0`}
          stroke="#7fa6e6"
          strokeWidth="2.5"
          fill="none"
          opacity="0.55"
        />
      ))}
    </svg>
  );
}

export function Bunting({ count = 14 }: { count?: number }) {
  const colors = ["#d62828", "#fff4dc", "#2b4c9b", "#ff6b00"];
  return (
    <div className="pointer-events-none flex w-full justify-between overflow-hidden px-1" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bunting-flag"
          style={{
            width: 0,
            height: 0,
            borderLeft: "16px solid transparent",
            borderRight: "16px solid transparent",
            borderTop: `28px solid ${colors[i % colors.length]}`,
            animationDelay: `${(i % 5) * 0.3}s`,
            marginTop: Math.abs(Math.sin(i / (count / Math.PI))) * -6,
          }}
        />
      ))}
    </div>
  );
}

export function RidingBike() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 overflow-hidden" aria-hidden>
      <div className="bike-ride text-4xl">🚲💨</div>
    </div>
  );
}

export function Confetti({ emojis = ["🎉", "🧇", "🌷", "🎁", "🍫", "🥁"], n = 18 }: { emojis?: string[]; n?: number }) {
  return (
    <>
      {Array.from({ length: n }).map((_, i) => (
        <span
          key={i}
          className="confetti"
          style={{
            left: `${(i * 53) % 100}%`,
            animationDuration: `${5 + (i % 5)}s`,
            animationDelay: `${(i % 7) * 0.6}s`,
          }}
        >
          {emojis[i % emojis.length]}
        </span>
      ))}
    </>
  );
}
