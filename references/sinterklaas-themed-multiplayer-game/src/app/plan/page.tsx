import Link from "next/link";
import { POWERS, PUNISHMENTS } from "@/lib/content/powers";

export const metadata = { title: "Sint Ahoy! The Plan" };

const timeline = [
  ["4th century", "Nicholas, bishop of Myra (today's Turkey), dies on 6 December. Feast day is born."],
  ["1427", "Archives show shoes set out at the Nicolaaskerk in Utrecht on 5 December. Rich citizens filled them, the poor shared the loot."],
  ["~1665", "Jan Steen paints 'Het Sint-Nicolaasfeest': gifts, shoe and a crying kid with a roe."],
  ["1850", "Amsterdam teacher Jan Schenkman publishes the picture book that gives us the steamboat from Spain, the white horse, the sack and a helper."],
  ["1888", "First recorded local intocht, in Venray."],
  ["1934", "First big Amsterdam intocht. National TV from 1952."],
  ["1985", "'Pakjesboot 12' (steamship Hydrograaf) becomes Sint's national ship."],
  ["2014-2019", "Public debate leads to the Roetveegpiet. Since 2019 the national intocht shows only soot-smudged, colourful Pieten."],
];

const mapping: [string, string, string][] = [
  ["Intocht (arrival by steamboat from Spain)", "Opening chapter + the voyage lane on every screen", "Tap-race: row the boat into the harbour"],
  ["Schoen zetten (put out your shoe)", "Round reward: the winner opens Sint's sack", "Pick 1 of 3 powers"],
  ["Strooigoed (thrown pepernoten)", "The score currency: pepernoten 🍪", "Steal, swap, shave"],
  ["De roe & het zakje zout", "Punishment for last place each round", "Points loss + effect + insult + dare"],
  ["In de zak naar Spanje", "End-of-game fate of the loser", "Sack animation + award"],
  ["Het gedicht & de surprise", "Teasing round", "Write roast poems, vote the funniest"],
  ["Sinterklaasjournaal", "Hoofdpiet narrates everything in Dutch with English subtitles", "Narration feed"],
  ["Pakjesavond (5 Dec)", "Finale with doubled points", "Awards ceremony"],
];

const cameos = [
  ["🌀 Johan Cruijff", "Cruijff-draai: reflect the next punishment"],
  ["🏎️ Max Verstappen", "Turbo: double next round's points"],
  ["🧊 Wim Hof", "IJsbad: freeze a rival for 5 seconds"],
  ["🌷 Tulip Mania 1637", "Gamble: +6 or -3"],
  ["🧀 Gouda", "Kaasschaaf: shave points off everyone"],
  ["🚲 Amsterdam bike thieves", "Fiets Gejat: -4 to a target"],
  ["🎅 Sinterklaas himself", "Zegen: shield"],
  ["Next up", "Epke Zonderland (flying jump), Dick Bruna's Nijntje (cuddle shield), Armin van Buuren (the drop), Rembrandt's Night Watch (see who voted for you), Mata Hari (spy)"],
];

const roadmap = [
  ["Phase 1: Harbour (built)", "Rooms with 4-letter codes, lobby, 4 round types, 10 powers, 5 punishments, 30 quiz questions, 20 Dutch phrases, Hoofdpiet narrator, Hall of Fame, Scheldwoordenboek."],
  ["Phase 2: Big Screen", "A /tv/CODE projector view: giant steamboat sailing the canal, live scoreboard, power cinematics. Phones become controllers (Jackbox style)."],
  ["Phase 3: Amsterdam Map", "Chapters take place at Dam, Albert Cuyp, Jordaan, Vondelpark, Centraal. Each location adds a rule twist and a mini-game."],
  ["Phase 4: Live Pieten", "Real-time co-op chaos round (Whispering Grove style canvas): catch falling pepernoten while dodging the Grachtengordel tourists."],
  ["Phase 5: Surprise Studio", "Players write real surprise + poem for a Secret Santa lottery (lootjes trekken) and the game turns it into a roast roulette."],
  ["Phase 6: Season", "Daily trial, seasonal leaderboard from 15 Nov to 5 Dec, Sinterklaasjournaal-style daily news bulletin."],
];

export default function Plan() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 p-4 pb-20">
      <div className="flex items-center justify-between">
        <Link href="/" className="btn btn-ghost !py-2 text-sm">
          ← Haven
        </Link>
        <Link href="/woordenboek" className="btn btn-ghost !py-2 text-sm">
          📖 Scheldwoordenboek
        </Link>
      </div>

      <header className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero.jpg" alt="Key art" className="mb-4 w-full rounded-3xl border-4 border-white/20 object-cover" />
        <h1 className="title-font text-5xl">Het Plan</h1>
        <p className="mt-2 text-amber-100/80">From Whispering Grove&apos;s method to a Dutch multiplayer mayhem machine.</p>
      </header>

      <section className="card-dark space-y-3 p-5">
        <h2 className="title-font text-2xl">1. What we borrowed from Whispering Grove (and what we changed)</h2>
        <p className="text-sm">
          Whispering Grove is a single-player canvas RPG with story bible, data-driven content, boons, relics, a codex, daily trials and cloud leaderboards.
          A 2D side-scroller needs real-time netcode, which is heavy for a party. For a group that wants to tease each other, a
          <b> phone-as-controller party game</b> is better: join with a code, zero install, five seconds to learn.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 text-sm">
          <div className="rounded-xl bg-white/10 p-3">
            <b>Kept</b>
            <ul className="ml-4 list-disc">
              <li>Data-driven content packs (quiz, phrases, powers, punishments)</li>
              <li>Boons and relics become Powers and Effects</li>
              <li>A Codex (our Scheldwoordenboek)</li>
              <li>Chapters, a story bible and a roadmap</li>
              <li>Postgres + Drizzle for persistence and leaderboards</li>
            </ul>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <b>Changed</b>
            <ul className="ml-4 list-disc">
              <li>Canvas action becomes short social mini-games</li>
              <li>Solo save becomes shared rooms; the server runs the game as a state machine</li>
              <li>Bosses become friends (the round winner is the &quot;boss&quot; others fear)</li>
              <li>Difficulty modes become Family / Pittig (18+)</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="title-font text-2xl">2. Three game concepts</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="card p-4 ring-4 ring-orange-400">
            <div className="text-xs font-extrabold uppercase text-orange-600">Built now</div>
            <h3 className="title-font text-xl text-blue-900">A. Sint Ahoy!</h3>
            <p className="text-sm">Party game in chapters. Tap race, quiz, bluff and poem rounds. Winner picks a power, loser eats a punishment. Final: the last one goes to Spain in the sack.</p>
            <p className="mt-2 text-xs font-bold">Best for: 3-8 friends, living room or video call.</p>
          </div>
          <div className="card p-4">
            <div className="text-xs font-extrabold uppercase text-slate-500">Next</div>
            <h3 className="title-font text-xl text-blue-900">B. De Pakjesdief</h3>
            <p className="text-sm">Hidden-role game in Amsterdam. One or two thieves steal presents between the Pieten. Pieten do tasks at Dam, Jordaan, Albert Cuyp; emergency meetings are &quot;Sinterklaasjournaal specials&quot;. Voted-out players go in the zak.</p>
            <p className="mt-2 text-xs font-bold">Best for: 6-10 players, lots of lying.</p>
          </div>
          <div className="card p-4">
            <div className="text-xs font-extrabold uppercase text-slate-500">Later</div>
            <h3 className="title-font text-xl text-blue-900">C. Grachtenrace</h3>
            <p className="text-sm">Real-time canvas game à la Whispering Grove. Co-op or versus on bikes along the canals: dodge tourists, trams, geese; pepernoten as boosts; powers as pick-ups.</p>
            <p className="mt-2 text-xs font-bold">Needs websockets and more art.</p>
          </div>
        </div>
      </section>

      <section className="card-dark p-5">
        <h2 className="title-font mb-3 text-2xl">3. Research: how Sinterklaas works</h2>
        <div className="space-y-1 text-sm">
          {timeline.map(([y, t]) => (
            <div key={y} className="flex gap-3 border-b border-white/10 py-1.5 last:border-0">
              <span className="w-28 shrink-0 font-black text-orange-300">{y}</span>
              <span>{t}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-amber-100/70">
          Sint arrives by steamboat from Spain, rides the white horse Amerigo, kids put out a shoe with a carrot, Pieten throw strooigoed,
          the Sinterklaasjournaal reports it as real news, and on 5 December the families do surprises and roast poems.
        </p>
      </section>

      <section className="card-dark p-5">
        <h2 className="title-font mb-3 text-2xl">4. Tradition becomes mechanic</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-orange-300">
              <tr>
                <th className="p-2">Tradition</th>
                <th className="p-2">In the game</th>
                <th className="p-2">Mechanic</th>
              </tr>
            </thead>
            <tbody>
              {mapping.map((m) => (
                <tr key={m[0]} className="border-t border-white/10">
                  {m.map((c, i) => (
                    <td key={i} className="p-2 align-top">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="title-font text-2xl">5. Game loop (one chapter)</h2>
        <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
          {["🎬 Chapter intro", "🎮 Play the mini-game", "🗳️ Vote / reveal", "📊 Result + punishment", "🎁 Winner picks power", "💥 Power lands", "⛵ Boat sails on"].map((s, i, a) => (
            <span key={s} className="flex items-center gap-2">
              <span className="chip !text-sm !bg-orange-400/30">{s}</span>
              {i < a.length - 1 && <span>→</span>}
            </span>
          ))}
        </div>
        <p className="text-sm text-amber-100/80">8 chapters ≈ 25 minutes. Finale scores are doubled so no one is safe until the end.</p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card-dark p-5">
          <h2 className="title-font mb-3 text-2xl">6. Powers 🎁</h2>
          <div className="space-y-2 text-sm">
            {POWERS.map((p) => (
              <div key={p.id}>
                <b>
                  {p.emoji} {p.name}
                </b>{" "}
                <span className="text-xs text-orange-300">({p.cameo})</span>
                <div className="text-xs opacity-75">{p.en}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="card-dark p-5">
          <h2 className="title-font mb-3 text-2xl">7. Punishments 🌿</h2>
          <div className="space-y-2 text-sm">
            {PUNISHMENTS.map((p) => (
              <div key={p.id}>
                <b>
                  {p.emoji} {p.name}
                </b>
                <div className="text-xs opacity-75">{p.en}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-amber-100/70">
            Every punishment also delivers a Dutch insult with translation, and a dare for the victim. In Pittig mode, real Dutch curses are added.
          </p>
        </div>
      </section>

      <section className="card-dark p-5">
        <h2 className="title-font mb-3 text-2xl">8. Dutch icons as cameos</h2>
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          {cameos.map(([a, b]) => (
            <div key={a} className="rounded-xl bg-white/10 p-2">
              <b>{a}</b>
              <div className="text-xs opacity-75">{b}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="title-font text-2xl">9. How it looks (phone wireframes)</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { t: "Lobby", body: ["KAMER  XKQP", "🚲 Fleur ⭐   🧀 Daan", "🌷 Sanne   🐄 Joost", "[🌶️ Pittig modus]", "[ De stoomboot vertrekt! ]"] },
            { t: "Zeg Wat?", body: ["Hoofdstuk 3 / 8", "\"Zo gek als een deur\"", "Literally: crazy as a door", "[ It means... ........ ]", "[ Verstuur 📮 ]"] },
            { t: "Straf!", body: ["STRAF VOOR DAAN", "🌿 DE ROE  (-3 🍪)", "Je bent een KOEKWAUS", "(silly goose)", "🎭 Dare: Doe de Cruijff-draai"] },
          ].map((w) => (
            <div key={w.t} className="mx-auto w-52 rounded-[2rem] border-4 border-white/30 bg-[#0a1236] p-3">
              <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-white/30" />
              <div className="mb-2 text-center text-xs font-black text-orange-300">{w.t}</div>
              <div className="space-y-1.5 rounded-2xl bg-[#fff4dc] p-3 text-center text-[11px] font-bold text-slate-800">
                {w.body.map((l) => (
                  <div key={l}>{l}</div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card-dark p-5">
        <h2 className="title-font mb-3 text-2xl">10. Roadmap</h2>
        <div className="space-y-2 text-sm">
          {roadmap.map(([a, b]) => (
            <div key={a}>
              <b className="text-orange-300">{a}</b>
              <div className="opacity-80">{b}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card-dark space-y-2 p-5 text-sm">
        <h2 className="title-font text-2xl">11. Tech and responsible-content notes</h2>
        <ul className="ml-4 list-disc space-y-1">
          <li>Next.js App Router + Postgres/Drizzle. Rooms, players and entries are tables; one locked transaction advances the state machine, so every phone sees the same truth.</li>
          <li>Phones poll once a second. Swap to websockets or SSE later without touching the engine.</li>
          <li>All content is plain TypeScript arrays in <code>src/lib/content</code>: add a question or a curse in one line.</li>
          <li>Pieten are roetveegpieten: colourful costumes with soot smudges. No blackface, and the game says so. The debate is part of the real history; the game stays out of it and keeps the fun.</li>
          <li>Family mode by default. Pittig mode (18+) must be turned on by the host.</li>
        </ul>
      </section>
    </div>
  );
}
