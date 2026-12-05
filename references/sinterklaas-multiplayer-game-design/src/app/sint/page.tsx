import Link from "next/link";
import { PHRASES, SPICY_PHRASES } from "@/lib/shared";
import { Skyline } from "@/components/Scenery";

export const metadata = { title: "Sinterklaas encyclopedia — Pakjesboot Panic" };

const TIMELINE = [
  { y: "c. 4th century", t: "Nicholas of Myra", d: "A bishop in Myra (today's Demre, Turkey), patron saint of children and sailors. He died on 6 December, which becomes his feast day." },
  { y: "Middle Ages", t: "A saint for the Low Countries", d: "As a patron of sailors he is adopted by Dutch port towns, including Amsterdam. 6 December becomes a day of gifts for children." },
  { y: "1848", t: "Schenkman's picture book", d: "Amsterdam headmaster Jan Schenkman publishes 'Sint Nikolaas en zijn knecht': the bishop in red with mitre, staff, white horse, sack, the steamboat from Spain and a helper." },
  { y: "1934", t: "The first real intocht", d: "Sinterklaas arrives in Amsterdam by boat for the very first time. Parents and kids shiver on the quay." },
  { y: "1945", t: "Liberation party", d: "After the war, Canadian soldiers help to revive the celebrations for Dutch children." },
  { y: "1985", t: "Pakjesboot 12", d: "The national arrival begins using the steamship Pakjesboot 12 (in daily life the Hydrograaf)." },
  { y: "2001", t: "Het Sinterklaasjournaal", d: "A daily kids' news show covers Sint's journey and Piet's slapstick disasters. The whole country watches." },
  { y: "2010s", t: "Roetveegpieten", d: "After years of debate about the old blackface Zwarte Piet, most towns and the national broadcaster switch to roetveegpieten (soot-smudged helpers). By 2019 the national intocht uses them exclusively." },
];

const TRADITIONS = [
  ["🚢 De intocht", "Sint arrives by steamboat on a Saturday in mid-November, the first one after Sint-Maarten (11 Nov), then rides a white horse through town."],
  ["👞 Schoen zetten", "Kids put a shoe by the fireplace or radiator with a carrot for the horse, and sing a song. Next morning: chocolate or sweets."],
  ["🍪 Strooigoed", "Kruidnoten (hard, spiced), pepernoten (soft, chewy), schuimpjes, tum-tummetjes. The Pieten throw handfuls into the crowd."],
  ["🔤 Chocoladeletter", "A chocolate letter of the first letter of your name. Also speculaas, taai-taai, marsepein and chocolate coins."],
  ["🎁 Pakjesavond", "On 5 December the big gift exchange. For little ones there's a loud knock and a sack on the doorstep."],
  ["🎭 De surprise", "A gift disguised in a handmade creation: a cardboard bike, a giant coffee cup. The more embarrassing the personal joke, the better."],
  ["📜 Het gedicht", "Every gift comes with a rhyming poem that teases the receiver. The meaner the rhyme, the warmer the love."],
  ["🎲 Lootjes trekken", "Among teens and adults: everybody draws a name and buys a gift for that person only. Secret Santa with poetry."],
];

const DUTCHIES = [
  "Johan Cruijff ⚽", "Max Verstappen 🏎️", "Rembrandt 🎨", "Vincent van Gogh 🌻", "Vermeer 🖼️", "Dick Bruna 🐰",
  "Armin van Buuren 🎧", "Epke Zonderland 🤸", "Dennis Bergkamp ✈️❌", "Koning Willem-Alexander 👑", "Máxima 🇦🇷", "Mark Rutte 🚲",
  "Anne Frank 📖", "Femke Bol 🏃‍♀️", "Ajax ⚽", "Het Sinterklaasjournaal 📺",
];

export default function SintPage() {
  return (
    <div className="night-bg min-h-screen">
      <div className="flag-bar" />
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Link href="/" className="btn btn-ghost inline-block !py-2 text-sm">
          ← Back to the boat
        </Link>
        <h1 className="title-glow mt-6 text-5xl font-black">
          Het Grote <span className="text-[var(--oranje)]">Sinterklaasboek</span>
        </h1>
        <p className="mt-2 text-lg text-white/80">
          Everything the game is built on: history, traditions and the Dutch you need to survive pakjesavond.
        </p>

        <h2 className="mt-10 text-2xl font-black text-[var(--gold)]">⏳ Timeline</h2>
        <ol className="mt-4 space-y-3 border-l-4 border-[var(--oranje)] pl-5">
          {TIMELINE.map((x) => (
            <li key={x.y} className="relative">
              <span className="absolute -left-[31px] top-1 h-4 w-4 rounded-full border-4 border-[var(--oranje)] bg-[var(--night)]" />
              <p className="text-xs font-black uppercase tracking-widest text-[var(--gold)]">{x.y}</p>
              <p className="font-black">{x.t}</p>
              <p className="text-sm text-white/80">{x.d}</p>
            </li>
          ))}
        </ol>

        <h2 className="mt-10 text-2xl font-black text-[var(--gold)]">🎅 Traditions</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {TRADITIONS.map(([t, d]) => (
            <div key={t} className="paper p-4">
              <p className="text-lg font-black">{t}</p>
              <p className="text-sm">{d}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-10 text-2xl font-black text-[var(--gold)]">🗣️ Dutch phrases</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {PHRASES.map((p) => (
            <div key={p.nl} className="panel p-3">
              <p className="font-black text-[var(--oranje)]">&ldquo;{p.nl}&rdquo;</p>
              <p className="text-sm font-semibold">{p.en}</p>
              <p className="text-xs text-white/60">{p.note}</p>
            </div>
          ))}
        </div>
        <h3 className="mt-6 text-lg font-black text-red-300">🌶️ Pittig (adult swearing)</h3>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {SPICY_PHRASES.map((p) => (
            <div key={p.nl} className="rounded-2xl border border-[var(--sint)]/60 bg-[var(--sint)]/15 p-3">
              <p className="font-black">&ldquo;{p.nl}&rdquo;</p>
              <p className="text-sm font-semibold">{p.en}</p>
              <p className="text-xs text-white/60">{p.note}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-10 text-2xl font-black text-[var(--gold)]">🇳🇱 Famous Dutchies in the game</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {DUTCHIES.map((d) => (
            <span key={d} className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-bold">
              {d}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-8 h-[200px] overflow-hidden">
        <Skyline className="h-full w-full" />
      </div>
    </div>
  );
}
