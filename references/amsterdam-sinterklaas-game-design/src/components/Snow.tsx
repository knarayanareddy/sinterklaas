const ITEMS = ["🍪", "🎁", "✨", "🍪", "🧦", "🍪", "⭐", "🎁", "🍪", "✨", "🥿", "🍪"];

export default function Snow() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      {ITEMS.map((e, i) => (
        <span
          key={i}
          className="fall"
          style={{
            left: `${(i * 8.7 + 3) % 100}%`,
            fontSize: `${14 + ((i * 7) % 16)}px`,
            animationDuration: `${14 + ((i * 5) % 12)}s`,
            animationDelay: `-${(i * 3.1) % 14}s`,
            opacity: 0.5,
          }}
        >
          {e}
        </span>
      ))}
    </div>
  );
}
