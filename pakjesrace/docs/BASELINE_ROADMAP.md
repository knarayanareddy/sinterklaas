# Pakjesavond Pandemonium: plan and status

An Amsterdam x Sinterklaas brawler-RPG with powers, punishments, Dutch voice lines (with swearing in spicy mode) and a live multiplayer present-grab arena. Same methodology as Whispering Grove: a plain HTML/JS canvas game in `public/game/`, a Next.js shell, Postgres + Drizzle for cloud saves and leaderboards, a headless smoke test.

## Pitches considered

| | Idea | Genre | Verdict |
|---|---|---|---|
| A | **Pakjesavond Pandemonium** | Side-scrolling brawler-RPG + 2-6 player arena | **Built.** Closest to Whispering Grove, solo-playable, multiplayer adds the teasing |
| B | De Grote Fietsenroof | Co-op stealth heist | Great theme, needs AI + level design time |
| C | Sint's Schoenzetten | Party mini-games | Easiest to scale, weaker RPG feel |
| D | Wie is de Pakjesdief? | Social deduction | Needs 5+ players to shine |

### Method: is there something better?
Single-player: no, static canvas JS is the fastest to ship and test. Live multiplayer: an authoritative WebSocket server (Colyseus, Node) is the better tool. In this Next.js sandbox there are only request/response routes, so multiplayer is a Postgres-backed poll sync (~8 Hz). The game only talks to `PG.net`, so Phase 6 can swap the transport.

## Story bible
Pakjesavond in Amsterdam. Fietsendief Frits nicked Sinterklaas' sack and the city's bikes went feral ("Kutfietsen"). You are a freshly recruited hero: Bike Mechanic, Stroopwafel Wizard or Herring Hooligan.

Helpers are chimney-sweep Pieten in colourful outfits with a soot smudge (no blackface, a deliberate modern take).

| # | Map | Content |
|---|---|---|
| 1 | Amsterdam Centraal Kade (hub) | Sint, Pepijn de Piet (shop), Oma Truus, pest tutorial |
| 2 | De Grachtengordel | Kutfietsen, gulls, canal gaps, Oma's waffle irons |
| 3 | Albert Cuypmarkt | Tourists, Henk's herring stall, **Meeuwenkoning** boss |
| 4 | De Pakjesboot | **Fietsendief Frits** boss (3 phases), Sint's sack, ending |
| A | De Pakjesjacht (multiplayer) | 3-tier canal arena with bike traffic |

Quests: De Zak is Weg! -> Kutfiets Kwaad -> Oma's Wafelijzers -> Verdwaalde Toeristen -> De Meeuwenkoning -> Fietsendief Frits.

## Systems
- **Classes:** Fietsenmaker (tank), Stroopwafel Tovenaar (ranged), Haringhooligan (fast). Each has its own ultimate.
- **Powers (1-6):** Pepernoot Storm, Fietsbel Dash, Stroopwafel Heal, Klompenstamp, Haringhaak, Ultimate. Unlock by level 1/1/2/3/4/5.
- **Punishment cards (7-9):** Gladde Gracht, Omgekeerde Fiets, Roet in het Eten, De Grote Roast (spoken insult), Paardenpoep, Pakketbom (hot potato), Zakkenroller, De Roe. In solo they hit enemies, in the arena they hit rivals.
- **RPG:** XP/levels 1-15, gold ("stuivers"), 3 potions, 5 gear items, 3 difficulties (Gezellig/Normaal/Pittig), Woordenboek codex that logs every Dutch phrase with translation.
- **Voice:** Web Speech API (`nl-NL`) with a per-character pitch/rate. Captions show Dutch + English. Spicy toggle ("Amsterdams") adds swearing and savage roasts.
- **Music:** WebAudio synth: draaiorgel waltz (hub), polka (battle), minor drive (boss), party polka (arena), carillon bells, accordion lead, oompah bass.
- **Multiplayer:** rooms by 4-letter code (max 6), seeded deterministic gifts/cards/bikes on a server-synced clock, first-claim-wins gifts (unique DB key), victim-authoritative projectile hits, hot-potato bomb, hit-to-steal, taunts, results + leaderboard.

## Phases
1. Foundation (done): engine, physics, art, audio, TTS.
2. Solo RPG (done): maps, quests, NPCs, bosses, shop, saves.
3. Pakjesjacht (done): lobby, sync, cards, hazards, results.
4. Online (done): `/api/save`, `/api/scores`, smoke test.
5. More Amsterdam (planned): Jordaan, Vondelpark, Rijksmuseum, IJ ferry, Daily Trial, endless "Wilds".
6. Real-time netcode (planned): WebSockets, authoritative sim, spectators, bots.
7. Voices and music (planned): recorded Dutch VO packs, composed tracks.
8. Seasonal live-ops (planned): Kingsday + Sinterklaas seasons, cosmetics.

## Controls
Arrows/WASD move, Space jump (x2), Down+Space drop through, J (or Ctrl) attack, 1-6 powers, 7-9 cards, E interact, Z/X/V potions, Q quests, C Woordenboek, T taunt (multiplayer), M mute, Esc pause.

## Development
- Serve: `npm run dev`, open `/` (landing) or `/game/index.html`.
- Smoke test: `node scripts/smoke-test.js` (stubbed DOM, covers maps, quests, both bosses, ending, saves, arena events).
- Schema: `src/db/schema.ts`, apply with `npx drizzle-kit push`.
