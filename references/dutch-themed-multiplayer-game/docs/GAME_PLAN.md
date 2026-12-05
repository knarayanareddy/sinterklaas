# Pakjesavond Pandemonium: Game Plan

A Jackbox-style phone party game for 2–10 players. Dutch to the bone: Sinterklaas, Amsterdam,
famous Dutchies, mild swearing, roast poems, powers and punishments.

## Why not copy Whispering Grove exactly?

Whispering Grove is a single-player canvas RPG with a Next.js shell, a roadmap doc and Postgres
for saves/leaderboards. We keep the *methodology* (docs-first, content bible, phased roadmap, Next.js +
Drizzle/Postgres backend) but swap the engine: a party game needs rooms, a server-authoritative state
machine, and phones as controllers rather than a canvas platformer.

## Architecture

| Layer | Choice |
| --- | --- |
| Frontend | Next.js App Router, Tailwind v4, mobile-first, SVG canal-house scenery |
| Realtime | 1 s polling of `GET /api/rooms/[code]` (zero infra, works on any host) |
| State | One `rooms` row, `jsonb` state, mutated under `SELECT ... FOR UPDATE` |
| Engine | `src/game/engine.ts`: phases `lobby → intro → play → (vote) → reveal → ... → final` |
| Clock | Lazy server ticks: any poll or action advances the phase if its timer has expired |
| Secrets | Quiz answers live only on the server (`content.ts`); views never include them |

## Game loop

1. Host creates a room, friends join with a 4-letter code.
2. N rounds (3–10). Each round is a random mini-game.
3. Reveal: points, a roast from the Sint, the round loser's **straf** and a Dutch insult **title**.
4. During the reveal everyone can play **pakjes** (powers). New pakjes are dealt after every round.
5. Podium: awards + the **Grote Vonnis** for last place.

## Mini-games

| Game | Mechanic | Loser is |
| --- | --- | --- |
| Wie Weet Het? | Dutch trivia (people, Amsterdam, swearing, idioms) | lowest score (slowest/wrongest) |
| Echt of Nep? | Real Dutch saying or invented by Pieten | lowest score |
| Wie Is Het Meest...? | Anonymous vote on a friend | most-voted player |
| Het Surprise-Gedicht | Everyone completes a rhyming roast line about the target; vote for the funniest | non-writers, then least-voted |
| Fiets Frenzy | Alternate LEFT/RIGHT taps for 10 s, live race lanes | last place |

## Powers (pakjes)

🧇 Stroopwafel-Schild (block) · 🚲 Fietsendief (steal 150) · 💥 Pepernoot-Bom (give punishment) ·
🍫 Hagelslag-Jackpot (x2 next round) · 🥿 Klompenwissel (swap scores) · 🎁 Pakjesruil (pass your punishment) ·
🌷 Gouden Tulp (+200) · 🪄 De Roe van Sint (-100 and a new insult title)

## Dutch flavour checklist

- Narrator quips: *Sodemieter nou toch!*, *Krijg de pip!*, *Mallemoer!*, *Jemig de pemig!*, *Hoge Heren!*
- Insult titles with translations: Sukkel, Kaaskop, Pannenkoek, Kluns, Klootviool, Lulhannes...
- Personalities in trivia: Cruijff, Verstappen, Van Gogh, Rembrandt, Vermeer, Mata Hari, Máxima,
  Epke Zonderland, Armin van Buuren, Dick Bruna, Escher, Gullit/Van Basten/Rijkaard
- Culture: gezellig, hagelslag, zoute drop, verjaardagskring, Koningsdag, Elfstedentocht, NS delays, tulipmania
- Cruijff wisdom quotes on the podium
- Sinterklaas: Pakjesavond, Amerigo, shoes with carrots, surprise poems. Pieten are drawn as gift couriers, with no blackface.

## Roadmap

- **Phase 1 (built):** rooms, 5 mini-games, 8 powers, 20 punishments, 18 insult titles, awards, rematch.
- **Phase 2:** TV/host screen (`/tv/[code]`) with big scoreboard, sound effects and a Sint voice-over.
- **Phase 3:** more mini-games (Stamppot Showdown memory game, Grachten-Gokken bidding, Pieten Dak-Parkour reaction game).
- **Phase 4:** "Spicy mode" (full Dutch curses, host-toggled), custom punishments, accounts + leaderboard, PWA, WebSockets/SSE.
