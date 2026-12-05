import Link from "next/link";
import {
  CURSES_SPICY,
  DARES,
  EXCLAMATIONS_FAMILY,
  INSULTS_FAMILY,
  INSULTS_SPICY,
  PHRASES,
} from "@/lib/content/phrases";

export const metadata = { title: "Scheldwoordenboek · Sint Ahoy!" };

function Pair({ nl, en }: { nl: string; en: string }) {
  return (
    <div className="rounded-xl bg-white/10 p-2 text-sm">
      <b className="text-orange-300">{nl}</b>
      <div className="text-xs opacity-80">{en}</div>
    </div>
  );
}

export default function Woordenboek() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 pb-20">
      <div className="flex justify-between">
        <Link href="/" className="btn btn-ghost !py-2 text-sm">
          ← Haven
        </Link>
        <Link href="/plan" className="btn btn-ghost !py-2 text-sm">
          📐 Het plan
        </Link>
      </div>
      <header className="text-center">
        <h1 className="title-font text-5xl">📖 Scheldwoordenboek</h1>
        <p className="text-amber-100/80">The Codex: every Dutch word, phrase and dare that can show up in the game.</p>
      </header>

      <section className="card-dark p-5">
        <h2 className="title-font mb-3 text-2xl">Zachte scheldwoorden (family)</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {INSULTS_FAMILY.map((i) => (
            <Pair key={i.nl} {...i} />
          ))}
        </div>
      </section>

      <section className="card-dark p-5">
        <h2 className="title-font mb-3 text-2xl">🌶️ Pittig (18+)</h2>
        <p className="mb-3 text-xs opacity-70">
          Fun fact: classic Dutch swearing loves diseases (tyfus, tering). Only used when the host switches on Pittig mode.
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          {[...INSULTS_SPICY, ...CURSES_SPICY].map((i) => (
            <Pair key={i.nl} {...i} />
          ))}
        </div>
      </section>

      <section className="card-dark p-5">
        <h2 className="title-font mb-3 text-2xl">Uitroepen (exclamations)</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {EXCLAMATIONS_FAMILY.map((i) => (
            <Pair key={i.nl} {...i} />
          ))}
        </div>
      </section>

      <section className="card-dark p-5">
        <h2 className="title-font mb-3 text-2xl">Uitdrukkingen (Zeg Wat? round)</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {PHRASES.map((p) => (
            <div key={p.nl} className="rounded-xl bg-white/10 p-2 text-sm">
              <b className="text-orange-300">{p.nl}</b>
              <div className="text-xs italic opacity-70">Literally: {p.literal}</div>
              <div className="text-xs">= {p.meaning}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card-dark p-5">
        <h2 className="title-font mb-3 text-2xl">Dares</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {DARES.map((d) => (
            <Pair key={d.nl} {...d} />
          ))}
        </div>
      </section>
    </div>
  );
}
