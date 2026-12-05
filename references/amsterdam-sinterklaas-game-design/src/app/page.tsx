import Image from "next/image";
import LandingForms from "@/components/LandingForms";
import Skyline from "@/components/Skyline";
import { KIND_INFO, POWERS } from "@/lib/game/content";
import { topFame } from "@/lib/game/store";

export const dynamic = "force-dynamic";

const FLOW = [
  { e: "📱", t: "Join", d: "Everyone opens the site on their phone and enters the 4-letter code." },
  { e: "🎲", t: "Round", d: "A random mini-game. 10 to 55 seconds of chaos each." },
  { e: "🏆", t: "Winner", d: "The winner gets a random Power card." },
  { e: "💀", t: "Loser", d: "The loser gets a Dutch-flavoured dare, out loud, in real life." },
  { e: "⚡", t: "Powermoment", d: "Everyone plays their Power cards: steal, curse, swap, pass the dare." },
  { e: "👑", t: "Final", d: "After 4 to 10 rounds one player is crowned Sint van Amsterdam." },
];

const LEXICON = [
  { nl: "Nou breekt mijn klomp!", en: "Well I'll be darned! (lit. now my clog breaks)", lvl: "😇" },
  { nl: "Lekker puh!", en: "Nyah nyah, serves you right!", lvl: "😇" },
  { nl: "Tering, wat een sukkel!", en: "Damn, what a dummy!", lvl: "🌶️" },
  { nl: "Eikel", en: "Acorn (also: jerk)", lvl: "🌶️" },
  { nl: "Kut met peren", en: "A total mess (lit. rude fruit salad)", lvl: "🔥" },
  { nl: "Flikker op met je pakjes!", en: "Piss off with your presents!", lvl: "🔥" },
];

export default async function Home() {
  let fame: Awaited<ReturnType<typeof topFame>> = [];
  try {
    fame = await topFame(6);
  } catch {
    fame = [];
  }
  return (
    <main className="relative pb-40">
      <section className="relative mx-auto max-w-5xl px-4 pt-6">
        <div className="relative overflow-hidden rounded-[2rem] border-4 border-[#ffc83d] shadow-2xl">
          <Image src="/images/hero.jpg" alt="Sinterklaas arriving by steamboat on an Amsterdam canal at night" width={1536} height={1024} priority className="h-[420px] w-full object-cover sm:h-[520px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b1530] via-[#0b1530]/40 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
            <p className="chip mb-3 !bg-[#d92b25]">🎅 2–10 spelers · telefoons als controllers</p>
            <h1 className="title-font text-5xl leading-[0.95] drop-shadow-lg sm:text-7xl">
              Pakjesavond
              <br />
              <span className="text-[#ffc83d]">Pandemonium</span>
            </h1>
            <p className="mt-3 max-w-xl text-lg font-semibold sm:text-xl">
              The teasing Amsterdam × Sinterklaas party game. Roast your friends in rhyme, steal their points, dodge the dares, and learn Dutch swear words the gezellige way.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-6 max-w-5xl px-4">
        <LandingForms />
      </section>

      <section className="mx-auto mt-14 max-w-5xl px-4">
        <h2 className="title-font mb-4 text-3xl">Zo werkt het</h2>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {FLOW.map((f, i) => (
            <div key={f.t} className="glass p-4">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#d92b25] px-2.5 py-0.5 text-sm font-black">{i + 1}</span>
                <span className="text-3xl">{f.e}</span>
                <span className="title-font text-xl">{f.t}</span>
              </div>
              <p className="mt-2 text-sm opacity-85">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-5xl px-4">
        <h2 className="title-font mb-4 text-3xl">5 mini-games</h2>
        <div className="grid gap-3 md:grid-cols-5">
          {(Object.keys(KIND_INFO) as (keyof typeof KIND_INFO)[]).map((k) => (
            <div key={k} className="paper p-4">
              <div className="text-4xl">{KIND_INFO[k].emoji}</div>
              <h3 className="title-font mt-1 text-lg leading-tight">{KIND_INFO[k].nl}</h3>
              <p className="mt-1 text-xs font-bold uppercase text-[#d92b25]">{KIND_INFO[k].name}</p>
              <p className="mt-2 text-sm">{KIND_INFO[k].rules}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-5xl px-4">
        <h2 className="title-font mb-1 text-3xl">Powers ⚡ &amp; Straffen 💀</h2>
        <p className="mb-4 opacity-80">Win a round, get a power. Lose a round, get a dare. Powers can be played on anyone, anytime between rounds.</p>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {Object.values(POWERS).map((p) => (
            <div key={p.name} className="glass p-3">
              <div className="text-3xl">{p.emoji}</div>
              <h3 className="title-font text-lg leading-tight">{p.name}</h3>
              <p className="text-sm opacity-85">{p.desc}</p>
              <p className="mt-1 text-xs italic text-[#ffc83d]">“{p.nl}”</p>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-2xl border-4 border-[#ffc83d] bg-[#d92b25] p-5 shadow-xl">
          <p className="text-sm font-black uppercase tracking-wider">💀 Voorbeeld straf</p>
          <p className="title-font text-3xl">“Hoe is &rsquo;t, mokkel?”</p>
          <p className="font-semibold">Speak in an over-the-top Amsterdam accent until the next round starts. (−50 punten)</p>
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-5xl px-4">
        <h2 className="title-font mb-1 text-3xl">Drie pittigheidsniveaus</h2>
        <p className="mb-4 opacity-80">The host picks the heat. Every swear comes with a translation, so you learn Dutch while you lose.</p>
        <div className="grid gap-3 md:grid-cols-2">
          {LEXICON.map((l) => (
            <div key={l.nl} className="glass flex items-center gap-3 p-3">
              <span className="text-2xl">{l.lvl}</span>
              <div>
                <p className="title-font text-xl">{l.nl}</p>
                <p className="text-sm opacity-75">{l.en}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-5xl px-4">
        <h2 className="title-font mb-4 text-3xl">🏛️ Eregalerij</h2>
        {fame.length === 0 ? (
          <p className="glass p-4 opacity-80">Nog geen winnaars. Wees de eerste Sint van Amsterdam!</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {fame.map((f) => (
              <div key={f.id} className="paper flex items-center gap-3 p-3">
                <span className="text-4xl">{f.avatar}</span>
                <div>
                  <p className="title-font text-lg leading-tight">{f.winner}</p>
                  <p className="text-sm">
                    {f.score} pts · {f.players} spelers
                  </p>
                  {f.loser && <p className="text-xs opacity-60">Sukkel van de avond: {f.loser}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="mt-8 text-center text-xs opacity-60">
          Helpers in this game are the modern <b>Roetveegpieten</b> (soot-streak helpers), a respectful take on the tradition. No blackface, all gezelligheid.
        </p>
      </section>

      <Skyline className="pointer-events-none fixed inset-x-0 bottom-0 -z-0 h-40 w-full opacity-70" />
    </main>
  );
}
