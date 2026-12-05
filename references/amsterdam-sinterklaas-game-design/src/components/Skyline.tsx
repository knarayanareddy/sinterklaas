// Amsterdam canal houses (trapgevel / halsgevel / klokgevel), generated deterministically.
const COLORS = ["#7a2e2a", "#5b3a52", "#2b3f6b", "#8a4a2a", "#3d5a6c", "#6b2f3d", "#4a3f73", "#7d5a2e"];

type Gable = "step" | "spout" | "bell" | "neck";
const GABLES: Gable[] = ["step", "neck", "bell", "spout", "step", "bell", "neck", "step", "spout"];

function houseShape(g: Gable, x: number, w: number, base: number, top: number): string {
  const cx = x + w / 2;
  switch (g) {
    case "step": {
      const s = w * 0.13;
      return `M${x},${base} L${x},${top + 36} L${x + s},${top + 36} L${x + s},${top + 24} L${x + 2 * s},${top + 24} L${x + 2 * s},${top + 12} L${x + 3 * s},${top + 12} L${x + 3 * s},${top} L${x + w - 3 * s},${top} L${x + w - 3 * s},${top + 12} L${x + w - 2 * s},${top + 12} L${x + w - 2 * s},${top + 24} L${x + w - s},${top + 24} L${x + w - s},${top + 36} L${x + w},${top + 36} L${x + w},${base} Z`;
    }
    case "spout":
      return `M${x},${base} L${x},${top + 30} L${cx},${top} L${x + w},${top + 30} L${x + w},${base} Z`;
    case "bell":
      return `M${x},${base} L${x},${top + 34} Q${x + w * 0.1},${top + 22} ${x + w * 0.25},${top + 20} Q${cx - 6},${top + 18} ${cx - 4},${top} L${cx + 4},${top} Q${cx + 6},${top + 18} ${x + w * 0.75},${top + 20} Q${x + w * 0.9},${top + 22} ${x + w},${top + 34} L${x + w},${base} Z`;
    case "neck":
      return `M${x},${base} L${x},${top + 28} L${x + w * 0.22},${top + 28} L${x + w * 0.22},${top + 10} L${x + w * 0.78},${top + 10} L${x + w * 0.78},${top + 28} L${x + w},${top + 28} L${x + w},${base} Z`;
  }
}

export default function Skyline({ className = "", lit = true }: { className?: string; lit?: boolean }) {
  const base = 230;
  const houses: React.ReactNode[] = [];
  let x = -10;
  let i = 0;
  while (x < 1210) {
    const w = 64 + ((i * 17) % 28);
    const h = 120 + ((i * 41) % 70);
    const top = base - h;
    const g = GABLES[i % GABLES.length];
    const color = COLORS[(i * 3) % COLORS.length];
    const wins: React.ReactNode[] = [];
    const cols = 2;
    const rows = Math.floor((h - 50) / 34);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const on = lit && (i * 7 + r * 3 + c * 5) % 4 !== 0;
        wins.push(
          <rect
            key={`${r}-${c}`}
            x={x + w * (0.2 + c * 0.42)}
            y={top + 48 + r * 34}
            width={w * 0.2}
            height={20}
            rx={2}
            fill={on ? "#ffc83d" : "#121a33"}
            opacity={on ? 0.95 : 0.8}
          />,
        );
      }
    }
    houses.push(
      <g key={i}>
        <path d={houseShape(g, x, w, base, top)} fill={color} stroke="#0b1530" strokeWidth={1.5} />
        {g === "neck" && <circle cx={x + w / 2} cy={top + 4} r={3} fill="#fff4da" opacity={0.7} />}
        {wins}
        <rect x={x + w * 0.4} y={base - 22} width={w * 0.2} height={22} rx={3} fill="#2a1a10" />
      </g>,
    );
    x += w + 3;
    i++;
  }
  return (
    <svg viewBox="0 0 1200 270" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <defs>
        <linearGradient id="canal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2c5e" />
          <stop offset="1" stopColor="#0b1530" />
        </linearGradient>
      </defs>
      {houses}
      <rect x="0" y={base} width="1200" height="40" fill="url(#canal)" />
      {Array.from({ length: 24 }).map((_, k) => (
        <rect key={k} x={k * 52 + ((k * 13) % 20)} y={base + 8 + (k % 3) * 9} width={26} height={2.5} rx={1.5} fill="#ffc83d" opacity={0.35} />
      ))}
    </svg>
  );
}
