import Image from "next/image";
import PhraseSampler from "@/components/PhraseSampler";

const IDEAS = [
  {
    badge: "BUILT · my recommendation",
    title: "Pakjesavond Pandemonium",
    tag: "Side-scrolling brawler-RPG + 2–6 player party arena",
    body: "Exactly the Whispering Grove recipe (canvas action RPG in plain JS, Next.js shell, Postgres saves) plus a real-time multiplayer mode. Solo story through Amsterdam, then 'De Pakjesjacht': grab gifts, play punishment cards on friends, get roasted out loud in Dutch.",
    hot: true,
  },
  {
    badge: "Idea B",
    title: "De Grote Fietsenroof",
    tag: "Co-op heist / stealth",
    body: "Your crew sneaks through Amsterdam at night to recover stolen bikes from Frits's gang. Roles (lockpicker, lookout, getaway rider), noisy bike bells give you away, Dutch guards shout at you.",
  },
  {
    badge: "Idea C",
    title: "Sint's Schoenzetten",
    tag: "Party mini-games (Mario Party style)",
    body: "Ten 20-second mini-games: herring-eating contest, canal-jump, pepernoot catch, 'Hoe laat is het?' trivia. Winner earns the best shoe-gift; losers get the Roe. Easiest to scale to 8+ players.",
  },
  {
    badge: "Idea D",
    title: "Wie is de Pakjesdief?",
    tag: "Social deduction (Among Us style)",
    body: "One player is secretly Frits and sabotages the gift sack while the others do chores around the canals. Meetings are loud Dutch shouting matches, and the roast engine is the star.",
  },
];

const CLASSES = [
  { name: "Fietsenmaker", en: "Bike Mechanic", ult: "Kutfiets Charge", text: "Tanky wrench-swinger. Ult: a runaway bike flattens everything." },
  { name: "Stroopwafel Tovenaar", en: "Stroopwafel Wizard", ult: "Mijterstraal", text: "Throws sticky waffle discs. Ult: a screen-long beam of bishop power." },
  { name: "Haringhooligan", en: "Herring Hooligan", ult: "Haringregen", text: "Fast, cheeky, smells. Ult: it's raining herring, hallelujah." },
];

const POWERS = [
  ["🍪", "Pepernoot Storm", "5-cookie fan"],
  ["🔔", "Fietsbel Dash", "Bell dash, brief invulnerability"],
  ["🧇", "Stroopwafel Heal", "Heal 35%"],
  ["👞", "Klompenstamp", "Clog shockwave that stuns"],
  ["🐟", "Haringhaak", "Stinky herring: slow + poison"],
  ["⭐", "Ultimate", "Class-specific finisher"],
];

const CARDS = [
  ["🧊", "Gladde Gracht", "Target slides like on ice"],
  ["🔄", "Omgekeerde Fiets", "Controls reversed"],
  ["🌫️", "Roet in het Eten", "Soot blinds the target"],
  ["🗣️", "De Grote Roast", "A Dutch insult is spoken to them by name"],
  ["💩", "Paardenpoep", "Amerigo's gift: slow + stink"],
  ["📦", "Pakketbom", "Hot parcel: touch someone to pass it on"],
  ["🧤", "Zakkenroller", "Steal 2 gifts"],
  ["🌿", "De Roe", "Whack! Damage + knockback"],
];

const PHASES = [
  { n: 1, name: "Foundation", done: true, items: "Canvas engine, physics, 3 classes, 6 powers, procedural Amsterdam art, WebAudio music + SFX, Dutch TTS" },
  { n: 2, name: "Solo RPG", done: true, items: "4 maps, 6 quests, 4 NPCs, shop & gear, XP/levels, 2 bosses, 3 difficulties, Woordenboek, ending" },
  { n: 3, name: "Pakjesjacht", done: true, items: "Rooms by code, polling sync, gifts, bikes, 8 punishment cards, roasts, taunts, results & leaderboard" },
  { n: 4, name: "Online", done: true, items: "Cloud saves and leaderboards via Postgres + Drizzle, smoke test, headless test coverage" },
  { n: 5, name: "More Amsterdam", done: false, items: "Jordaan, Vondelpark, Rijksmuseum, IJ ferry; Daily Trial; endless 'Wilds' expeditions" },
  { n: 6, name: "Real-time netcode", done: false, items: "WebSocket server (Colyseus) with authoritative physics, spectators, bots" },
  { n: 7, name: "Voices & music", done: false, items: "Pre-recorded Dutch voice packs, composed tracks, per-character sound design" },
  { n: 8, name: "Seasonal live-ops", done: false, items: "Kingsday + Sinterklaas seasons, cosmetics, tournaments" },
];

function Section({ id, title, kicker, children }: { id?: string; title: string; kicker?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mx-auto w-full max-w-6xl px-6 py-14">
      {kicker && <div className="mb-1 text-xs font-bold uppercase tracking-[0.25em] text-orange-300">{kicker}</div>}
      <h2 className="mb-6 font-serif text-3xl font-bold italic text-amber-200 md:text-4xl">{title}</h2>
      {children}
    </section>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#0b0720] text-indigo-50">
      {/* HERO */}
      <header className="relative isolate overflow-hidden">
        <Image src="/concept/hero.jpg" alt="Concept art: Amsterdam canal at dusk with the Sinterklaas steamboat" fill priority className="-z-10 object-cover" sizes="100vw" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#0b0720]/40 via-[#0b0720]/55 to-[#0b0720]" />
        <div className="mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-end px-6 pb-16 pt-24">
          <div className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-amber-200">Amsterdam · Sinterklaas · Chaos</div>
          <h1 className="font-serif text-6xl font-black italic leading-[0.95] text-orange-400 drop-shadow-[0_4px_0_#8a2a00] md:text-8xl">
            Pakjesavond
            <span className="block font-sans text-5xl not-italic tracking-[0.12em] text-red-500 drop-shadow-[0_4px_0_#4a0010] md:text-7xl">PANDEMONIUM</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-indigo-100">
            A playable Amsterdam brawler-RPG with powers, punishments, a Dutch-speaking cast that insults you by name, and a live multiplayer present-grab for up to six friends.
            Built on the Whispering Grove methodology: canvas game in plain JS, Next.js shell, Postgres cloud saves.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <a href="/game/index.html" className="rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-orange-400 to-orange-700 px-8 py-4 text-xl font-black text-white shadow-[0_6px_0_#7a2400] transition hover:-translate-y-0.5">
              ▶ Play solo RPG
            </a>
            <a href="/game/index.html#mp" className="rounded-2xl border-2 border-indigo-300 bg-gradient-to-b from-indigo-500 to-indigo-800 px-8 py-4 text-xl font-black text-white shadow-[0_6px_0_#1a1258] transition hover:-translate-y-0.5">
              🎁 Multiplayer: Pakjesjacht
            </a>
            <a href="#ideas" className="rounded-2xl border-2 border-white/30 px-6 py-4 text-lg font-bold text-white/90 transition hover:bg-white/10">
              See the plan ↓
            </a>
          </div>
          <p className="mt-4 text-sm text-indigo-200/80">Turn your sound on. Chrome, Edge or Safari recommended (needs Web Speech for the Dutch voices).</p>
        </div>
      </header>

      {/* IDEAS */}
      <Section id="ideas" kicker="Step 1 · Pitch" title="Four ways to do it (I built the first)">
        <div className="grid gap-5 md:grid-cols-2">
          {IDEAS.map((i) => (
            <article key={i.title} className={`rounded-3xl border p-6 ${i.hot ? "border-amber-300/80 bg-gradient-to-br from-orange-900/50 to-red-950/50 shadow-[0_0_40px_rgba(255,150,40,0.25)]" : "border-white/10 bg-white/5"}`}>
              <div className={`mb-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${i.hot ? "bg-amber-300 text-red-900" : "bg-white/10 text-indigo-200"}`}>{i.badge}</div>
              <h3 className="font-serif text-2xl font-bold italic text-amber-100">{i.title}</h3>
              <div className="mb-2 text-sm font-semibold text-orange-300">{i.tag}</div>
              <p className="text-indigo-100/90">{i.body}</p>
            </article>
          ))}
        </div>
        <div className="mt-6 rounded-2xl border border-sky-400/30 bg-sky-950/40 p-5 text-sm text-sky-100">
          <b>Is there something better than the Whispering Grove method?</b> For a single-player RPG, no: a plain-JS canvas game served as static files is the fastest thing to ship and debug.
          For <i>live multiplayer</i> the better industry method is an authoritative WebSocket server (Colyseus/Node). This sandbox only gives us request/response Next.js routes, so Pakjesjacht uses a
          Postgres-backed polling sync (~8 updates/s, victim-authoritative hit detection, server-side first-claim-wins for gifts). It feels live for 2–6 players, and the game code talks to a small
          <code className="mx-1 rounded bg-black/40 px-1">PG.net</code> layer, so swapping in WebSockets later is a contained change (Phase 6).
        </div>
      </Section>

      {/* LOOP */}
      <Section kicker="Step 2 · The game" title="How it plays">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <h3 className="mb-2 text-xl font-bold text-amber-200">🎒 Solo story RPG</h3>
            <ol className="list-decimal space-y-1 pl-5 text-indigo-100/90">
              <li><b>Centraal Station</b>: Sinterklaas says Fietsendief Frits nicked his sack. Meet Pepijn the Piet (shop), Oma Truus.</li>
              <li><b>De Grachtengordel</b>: smash rogue Kutfietsen, dodge gulls, fall in the canal (&quot;Plons!&quot;), find Oma&apos;s waffle irons.</li>
              <li><b>Albert Cuypmarkt</b>: shoo tourists from Henk&apos;s herring stall, then beat the <b>Meeuwenkoning</b>.</li>
              <li><b>De Pakjesboot</b>: face <b>Fietsendief Frits</b> (3 phases), reclaim the sack, save Pakjesavond.</li>
            </ol>
            <p className="mt-3 text-sm text-indigo-200/80">6 quests · 3 classes · levels 1–15 · gear shop · 3 difficulties · cloud save · Woordenboek (a codex of every Dutch phrase you hear).</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <h3 className="mb-2 text-xl font-bold text-amber-200">🎁 Multiplayer: De Pakjesjacht (2–6)</h3>
            <ol className="list-decimal space-y-1 pl-5 text-indigo-100/90">
              <li>Create a room, share the 4-letter code. Everyone picks a class.</li>
              <li>150 seconds on a three-tier canal arena. Gifts respawn constantly; golden ones are worth 3.</li>
              <li>Grab <b>❓ card pickups</b> and play punishments on rivals (7/8/9). Hit people to steal gifts.</li>
              <li>Dodge the <b>kutfiets traffic</b>, pass the hot Pakketbom, get roasted by name in a Dutch voice.</li>
              <li>Most gifts wins. Results, rematch and leaderboard.</li>
            </ol>
          </div>
        </div>
      </Section>

      {/* CLASSES */}
      <Section kicker="Step 3 · Heroes & powers" title="Classes, powers and punishments">
        <div className="grid items-center gap-6 md:grid-cols-2">
          <div className="relative aspect-video overflow-hidden rounded-3xl border border-white/10">
            <Image src="/concept/classes.jpg" alt="Concept art of the three hero classes" fill className="object-cover" sizes="(min-width: 768px) 50vw, 100vw" />
            <span className="absolute bottom-2 right-3 rounded bg-black/60 px-2 py-0.5 text-[11px]">concept art</span>
          </div>
          <div className="space-y-3">
            {CLASSES.map((c) => (
              <div key={c.name} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="font-bold text-amber-200">{c.name} <span className="text-sm font-normal text-indigo-300">· {c.en}</span></div>
                <div className="text-sm text-indigo-100/90">{c.text}</div>
                <div className="mt-1 text-xs font-bold uppercase tracking-wider text-orange-300">Ultimate: {c.ult}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="mb-3 text-xl font-bold text-amber-200">⚡ Powers [1–6]</h3>
            <div className="grid gap-2">
              {POWERS.map(([ic, n, d]) => (
                <div key={n} className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-2"><span className="text-2xl">{ic}</span><b className="text-amber-100">{n}</b><span className="text-sm text-indigo-200/80">{d}</span></div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-3 text-xl font-bold text-amber-200">😈 Punishment cards [7–9]</h3>
            <div className="grid gap-2">
              {CARDS.map(([ic, n, d]) => (
                <div key={n} className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-2"><span className="text-2xl">{ic}</span><b className="text-amber-100">{n}</b><span className="text-sm text-indigo-200/80">{d}</span></div>
              ))}
            </div>
          </div>
        </div>
        <div className="relative mt-8 aspect-[16/7] overflow-hidden rounded-3xl border border-white/10">
          <Image src="/concept/cards.jpg" alt="Concept art of the punishment cards" fill className="object-cover" sizes="100vw" />
          <span className="absolute bottom-2 right-3 rounded bg-black/60 px-2 py-0.5 text-[11px]">concept art</span>
        </div>
      </Section>

      {/* ARENA + BOSSES */}
      <Section kicker="Step 4 · Visualise it" title="Arena and bosses">
        <div className="grid gap-6 md:grid-cols-2">
          <figure>
            <div className="relative aspect-video overflow-hidden rounded-3xl border border-white/10">
              <Image src="/concept/arena.jpg" alt="Concept art of the Pakjesjacht arena" fill className="object-cover" sizes="(min-width: 768px) 50vw, 100vw" />
            </div>
            <figcaption className="mt-2 text-sm text-indigo-200/80">De Pakjesjacht: three tiers over the canal, gifts and card pickups, bikes patrolling the quay (concept art).</figcaption>
          </figure>
          <figure>
            <div className="relative aspect-video overflow-hidden rounded-3xl border border-white/10">
              <Image src="/concept/bosses.jpg" alt="Concept art of the Gull King and Bike Thief Frits" fill className="object-cover" sizes="(min-width: 768px) 50vw, 100vw" />
            </div>
            <figcaption className="mt-2 text-sm text-indigo-200/80">Meeuwenkoning (dives, poop rain, summons) and Fietsendief Frits (charges, lobs stolen bikes, calls Kutfietsen).</figcaption>
          </figure>
        </div>
        <p className="mt-4 text-sm text-indigo-200/80">The shipped game draws everything procedurally on canvas (gabled canal houses, Westertoren, Centraal, awnings, bikes, characters), so the in-game look is a flatter, cartoonier cousin of this concept art.</p>
      </Section>

      {/* DUTCH */}
      <Section kicker="Step 5 · Voice" title="Dutch phrases & swearing (click to hear)">
        <p className="mb-4 max-w-3xl text-indigo-100/90">
          Every character speaks through the browser&apos;s Dutch text-to-speech with its own pitch and speed (Sint is a growl, Piet is a squeak, the Meeuwenkoning is a rumbling thunder). The game ships
          140+ phrases. Toggle <b>Amsterdams (spicy)</b> for the swearing; <b>Gezellig</b> keeps it family-friendly. Everything you hear is stored in your Woordenboek with a translation.
        </p>
        <PhraseSampler />
      </Section>

      {/* ARCHITECTURE */}
      <Section kicker="Step 6 · Under the hood" title="Architecture (same method as Whispering Grove)">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h3 className="mb-2 font-bold text-amber-200">Browser: /game/index.html</h3>
            <ul className="space-y-1 text-sm text-indigo-100/90">
              <li>• Plain JS + canvas, no build step</li>
              <li>• <code>data.js</code> phrases, maps, quests</li>
              <li>• <code>art.js</code> procedural Amsterdam</li>
              <li>• <code>audio.js</code> WebAudio music, SFX, Dutch TTS</li>
              <li>• <code>game.js</code> physics, RPG, bosses</li>
              <li>• <code>arena.js</code> multiplayer client</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h3 className="mb-2 font-bold text-amber-200">Next.js API routes</h3>
            <ul className="space-y-1 text-sm text-indigo-100/90">
              <li>• <code>/api/rooms</code> create / join / start / rematch</li>
              <li>• <code>/api/rooms/sync</code> state + events (~8 Hz)</li>
              <li>• <code>/api/save</code> cloud saves</li>
              <li>• <code>/api/scores</code> leaderboards</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <h3 className="mb-2 font-bold text-amber-200">PostgreSQL (Drizzle)</h3>
            <ul className="space-y-1 text-sm text-indigo-100/90">
              <li>• <code>rooms</code>, <code>room_players</code></li>
              <li>• <code>room_events</code> with unique claim keys: first claim of a gift wins</li>
              <li>• <code>saves</code>, <code>scores</code></li>
            </ul>
          </div>
        </div>
        <p className="mt-4 text-sm text-indigo-200/80">Hits are victim-authoritative (the target&apos;s client decides if a projectile landed), hazards and gift spawns derive from the room seed and a server-synced clock, so every player sees the same arena.</p>
      </Section>

      {/* ROADMAP */}
      <Section kicker="Step 7 · Plan" title="Roadmap">
        <div className="grid gap-4 md:grid-cols-2">
          {PHASES.map((p) => (
            <div key={p.n} className={`rounded-2xl border p-5 ${p.done ? "border-emerald-400/40 bg-emerald-950/30" : "border-white/10 bg-white/5"}`}>
              <div className="mb-1 flex items-center gap-2 font-bold text-amber-200">
                <span className={`grid h-7 w-7 place-items-center rounded-full text-sm ${p.done ? "bg-emerald-500 text-emerald-950" : "bg-white/15"}`}>{p.done ? "✓" : p.n}</span>
                Phase {p.n}: {p.name}
              </div>
              <p className="text-sm text-indigo-100/90">{p.items}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-indigo-200/80">Full plan in <code>docs/ROADMAP.md</code>.</p>
      </Section>

      <footer className="border-t border-white/10 px-6 py-10 text-center">
        <a href="/game/index.html" className="inline-block rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-orange-400 to-orange-700 px-10 py-4 text-xl font-black text-white shadow-[0_6px_0_#7a2400]">
          Speel nu! 🚲
        </a>
        <p className="mt-6 text-sm text-indigo-300/70">Controls: ← → move · Space jump (x2) · J attack · 1–6 powers · 7–9 cards · E interact · T taunt · Esc pause · M mute</p>
        <p className="mt-2 text-xs text-indigo-300/50">Helpers in this game are chimney-sweep Pieten in colourful outfits with a soot smudge, a deliberate modern take on the tradition.</p>
      </footer>
    </main>
  );
}
