# Pakjesavond Pandemonium: plan & roadmap

An Amsterdam × Sinterklaas multiplayer party game. Phones are controllers, one host starts the room, 2–10 players.

## Methodology (borrowed from whispering-grove, adapted)

| whispering-grove | Pakjesavond Pandemonium |
| --- | --- |
| Canvas action RPG in a Next.js shell | Party game: phones + optional TV screen, Next.js App Router |
| Roadmap doc with phases | This file |
| Postgres for cloud saves + leaderboard | Postgres for live room state + Eregalerij (hall of fame) |
| Headless smoke test | `scripts/smoke-test.mjs` plays a full game against the engine |
| Content tables (quests, items) | `src/lib/game/content.ts` (dares, quips, quiz, prompts, powers) |

## Architecture

- **Server-authoritative**: the whole room is one JSON doc in `rooms.state`, mutated only inside a row-locked transaction (`src/lib/game/store.ts`).
- **Pure engine** (`src/lib/game/engine.ts`): `tick(room, now)` advances the clock lazily, `handleAction` validates input, `toPublic` hides secrets (other people's answers, poem authors) per player.
- **Polling, no websockets**: clients poll `GET /api/rooms/[code]` about once a second. Each poll also advances timers, so there is no worker process and no sticky sessions.
- **Clock sync**: every response carries `serverNow`; clients compute an offset so countdowns line up across phones.
- **Views**: `/room/CODE` (player), `/tv/CODE` (big-screen spectator, same state, no controls).

## Game loop

`lobby → (intro → play → reveal → powers) × N → final`

- **Scoring**: each mini-game yields points; a ×2 (Dubbele Pepernoot) or ½ (Roetveeg) modifier is applied.
- **Winner** gets a random Power card (max 3 held). **Loser** gets a Dutch dare (blocked by Klompenschild).
- **Final**: top score is the Sint van Amsterdam, last place gets De Grote Straf.

## Spice levels

0 Gezellig (clean) · 1 Pittig (tering, sukkel, eikel, verdorie) · 2 Smerig (godverdomme, kut met peren, flikker op, oetlul). All swears are playful, never slurs, and every one ships with an English translation.

## Content decision: Pieten

Helpers are **Roetveegpieten** (soot-streak helpers). No blackface imagery is used anywhere.

## Phases

1. **Done**: rooms, lobby, 5 mini-games, 7 powers, 20 dares, 24 quiz questions, 3 spice levels, TV view, hall of fame.
2. **Next**: more mini-games (Fiets Tetris, Haring Happen, Bluf de Sint, Kadootje Ruilen), team mode, sound effects and haptics.
3. **Later**: Amsterdam map progression (Intocht → Jordaan → Dam → Grachtengordel) with a per-district rule twist, custom dare packs, WebSocket/SSE upgrade, accounts and seasonal leaderboards, PWA install, NL/EN toggle.
