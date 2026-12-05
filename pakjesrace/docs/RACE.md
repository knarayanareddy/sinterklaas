> **Four-player update:** The TV lobby now lets the host choose 2, 3, or 4 players (default 2). Choose 4 before players join. The race uses a 2×2 TV grid for 3–4 players, each with an independent phone and lane. With more than two players, choose a rival in the Mischief menu before buying a prank. Finished players can send free vocal-only roasts to unfinished rivals (unless the recipient or room turns pranks off), but cannot use gameplay sabotage or be targeted; other runners may prank each other. Finish bonuses are 60/35/20/10. All participants must vote for a rematch. The older two-player description below predates this update. Four real phones and TV performance have not yet been verified.

# Two-player Pakjesrace (shared TV + two phones)

> **Voice setup update:** The current default is the free `fish-audio/s3-pro:free` model. Configure `OPENROUTER_API_KEY` and optionally `OPENROUTER_SINT_VOICE` in `.env.local`; only `:free` model IDs are accepted. See the root README for current setup. The older TTS examples below describe the original build and may be outdated.

A new mode built on the existing brawler engine. **It is not the old Pakjesjacht arena** (that one is still there, untouched, on the polling API).

> **Status: complete vertical slice, verified headlessly and over real HTTP, *not yet verified on real phones or a real TV*.** See [What was tested](#what-was-tested) and the [manual checklist](#manual-device-checklist-still-to-do). I would not call it "finished" until that checklist has been run once.

## Try it with a TV and two phones

1. On the machine that runs the game (a laptop plugged into the TV is fine):
   ```bash
   npm install
   npx drizzle-kit push        # creates tables (scores/saves/arena + race_matches)
   npm run build && npm start  # or: npm run dev
   ```
2. Open `http://<that machine>:3000/race/tv` **in the TV's browser** (or press the "Two-player Pakjesrace" button on the game's title screen). Press **F** for fullscreen.
3. The TV shows a QR code, a 4-letter room code and a URL. **Both phones must be on the same Wi-Fi as the host** (guest/"client isolation" Wi-Fi blocks this; use a phone hotspot or a normal home network).
4. Each player scans the QR code, types a nickname, picks a hero, taps **I'M READY**. When both are ready the race auto-starts (3 s, then a 4 s countdown).
5. Play. The TV shows two views side by side; phones show controls only. Results and a rematch vote appear at the end.

### Making the QR code reachable (important)

Phones can never open `localhost`/`127.0.0.1` on the TV. The server decides the QR URL like this:

| Priority | Source | When to use |
|---|---|---|
| 1 | `PUBLIC_BASE_URL` env var (e.g. `https://race.example.com`) | Deployed hosting, tunnels (cloudflared/ngrok), fixed LAN IP |
| 2 | Address typed into the TV's "Phones can't connect?" box | Quick fix without restarting |
| 3 | The `Host` header of the TV's request; if it is `localhost`/`127.x`/`::1` it is replaced by the machine's first LAN IPv4 + the same port | Default: just opening `http://localhost:3000/race/tv` works if a LAN IP exists |

If no LAN IP can be found, the TV shows a warning telling you to set `PUBLIC_BASE_URL`. Behind a reverse proxy, forward `X-Forwarded-Proto` and `X-Forwarded-Host`.

**HTTPS:** plain `http://192.168.x.x:3000` works for everything essential (touch, SSE, fetch). Features that need a secure context are optional extras: *screen wake-lock* (keeps the phone awake while racing) and orientation lock/fullscreen helpers. For those, serve over HTTPS (a tunnel is the easiest way). iOS Safari never allows vibration and ignores orientation lock; the game does not depend on either.

**Orientation:** *landscape is the recommended default* (thumbs on the outside, powers in the middle, nothing hidden behind the keyboard-sized controls). Portrait works too (powers on top, move pad bottom-left, jump/hit bottom-right) and shows a one-time "turn your phone sideways" tip.

## Rules and scoring

* **Earn 🌰 pepernoten:** pepernoot +1, gift +8, secret gift +15 (needs a double jump), waffle iron +12, enemies +2…+4, defusing a prank bomb +3. Objective bonuses (once each): *Kutfiets Kwaad* (5 rogue bikes) +20, *Oma's Wafelijzers* (3 irons) +20, *Selfie-stop* (3 tourists) +15.
* **Spend them** on mischief on your phone. Every pepernoot spent leaves your final score one-for-one. Shields cost too.
* **Final score = pepernoten left + finish bonus (+ distance credit).** Finish bonus: 1st home **+60**, 2nd **+35**. Anyone who did not finish gets up to **+30** proportional to the distance they ran. Highest score wins; a tie is broken by the earlier finish time, otherwise it is a draw.
* **Fairness:**
  * Same level for both. Independent cameras. Equalised stats (all powers unlocked, same HP/MP pools).
  * *Catch-up:* more than 25 % of the course behind → earnings ×1.5 (shown on the TV).
  * *First finisher:* the other runner gets **60 s** to finish and may receive free vocal-only roasts from finishers (no mana or other gameplay effect); normal sabotage remains possible between unfinished runners.
  * *Knock-out:* back to the last checkpoint after 2.5 s with 2.5 s of protection, −3 🌰 (never below 0). No elimination.
  * Hard match cap: 7 minutes.
* **Disconnects:** if a phone drops, the race **pauses for both** for up to 30 s. If it returns (same token) the race resumes; if not, that player forfeits (score locked) and the other can keep racing. If the TV drops, the race pauses for up to 90 s, then ends. A reloaded TV mid-race closes the match cleanly (the simulation lives in the TV's page).
* **Reconnecting never lets someone else take over:** the seat is bound to a secret token stored on the phone. A stranger cannot join a running race or a full room.

### Mischief menu (phone, centre panel, usable while you keep moving)

| Prank / defence | Cost | Cooldown | How it is telegraphed | How to counter |
|---|---|---|---|---|
| 🐦 Meeuwenaanval (gull attack) | 14 | 22 s | 2 s red banner + gull shadows | Smack the gulls (they pay nothing), Klompschild |
| 🧊 Gladde Gracht-plas (slippery patch) | 8 | 12 s | 1.5 s warning, shimmering outline | Jump over it (airborne = no slide), Fietsbel-alarm |
| 📦 Pakketbom (parcel bomb) | 16 | 18 s | Warning, visible 3 s fuse + blast ring | Run away, or **smack it to defuse (+3 for you)** |
| 🗣️ De Grote Roast | 6 | 10 s | Banner + Sinterklaas speaks; drains 30 mana | Klompschild |
| 🛡️ Klompschild (clog shield) | 10 | 20 s | Blue ring | Blocks the *next* prank for 15 s (attacker still pays) and absorbs enemy hits |
| 🔔 Fietsbel-alarm | 7 | 20 s | Bell sound | Clears active pranks, 5 s immunity |

Rate limits (server-enforced): 7 s global gap between pranks per buyer, per-kind cooldowns, the victim gets a *mercy window* (effect duration + 5 s) after any prank, at most **3 pranks per minute** on one victim, no effect can stack. No prank removes progress, scores or controls for long: nothing stuns, nothing is permanent.

**Family / spicy:** the TV lobby has *Familie* vs *Amsterdams (spicy)* (spicy adds playful Dutch swearing such as "kutfiets" and "godverdomme"; family mode never receives those lines, also not through TTS). **Prank intensity:** room level Off/Mild/Full on the TV, *and* each player can set "pranks aimed at me" to Full/Mild/None on their phone. The gentlest setting wins. "Mild" = 60 % duration/damage and one gull. A refused prank is never charged.

## Architecture: who decides what

```
phone ──POST input/ready/buy──▶  Node server (rooms in memory)  ◀──POST facts──  TV page
phone ◀──SSE snapshots/notices──   authoritative ledger + rules  ──SSE input/fx──▶  (two canvas lanes)
```

* **Server (`src/lib/race/room.ts`) is authoritative** for: seats and tokens, phase and timers, the pepernoten ledger, purchases and their validation, prank rules, finish order, final scores and results. It is a pure class with an injectable clock, which is why it is thoroughly unit-tested.
* **Phones are untrusted.** They send input state (held buttons + tap counters), ready votes, profile settings and *requests* to buy. A phone cannot change a score. Purchases carry a request id, so a double tap or a retried request returns the first answer and is never charged twice. Balance can never go negative (the server charges once, and only after every check passes).
* **The TV runs the physics/combat** for both lanes (one iframe per lane, each running the real brawler engine plus `public/game/js/race.js`) and reports *facts*: "picked up coin #12", "killed mob #7", "reached the finish". The server accepts each fact at most once, at fixed point values, only while the race is live, with range-checked ids and a no-teleport check on progress. **Limitation:** a malicious *TV* page could lie about kills, but the TV belongs to the room's host, and no phone can.
* **Why SSE + POST instead of WebSockets?** Next.js route handlers cannot accept WebSocket upgrades; WebSockets would require replacing `next start` with a custom server (and I may not change the start script here). SSE (server→client) plus small POSTs (client→server) runs inside the normal Next server, passes through most proxies/firewalls, auto-reconnects, and measured **~30 ms phone→TV on localhost** in the e2e test (expect roughly 20-60 ms on home Wi-Fi). Input is edge-triggered, with tap counters so a dropped packet never loses a jump, and a 250 ms heartbeat. If you later need lower latency or many rooms, swap the transport (`client.ts` + the three routes); `room.ts` doesn't care.
* **Input safety:** phone buttons release on `pointerup/cancel/lostpointercapture`, page `blur`, `pagehide` and `visibilitychange`; the TV releases any held button not refreshed for 0.9 s (phone locked / signal lost); the server zeroes a disconnected player's input; stale taps from before the start are discarded (`rebase`).

### Hosting requirements

* **One long-lived Node process** (`next start`, a VM, a container, a home laptop). Rooms live in memory, so **do not** run it on serverless platforms (Vercel functions etc.) and **do not** put several instances behind a round-robin load balancer without sticky routing to one instance.
* The TV and both phones must reach the **same** service URL (LAN IP, or a public/HTTPS URL via `PUBLIC_BASE_URL`).
* Reverse proxies: allow long-lived responses on `/api/race/rooms/*/events`, disable response buffering (`X-Accel-Buffering: no` is already sent; for nginx also `proxy_buffering off;`), and don't gzip that route (`compress: false` is set in `next.config.ts`).
* Postgres is only used for match history (`race_matches`, best effort) and the baseline's saves/scores/arena. The race still plays if the DB is down (a warning is logged).
* A server restart loses live rooms; the TV notices on reload and creates a new one.

### Room lifecycle

`lobby` (QR, seats, ready, settings) → `countdown` (4 s) → `playing` (pause/resume overlay possible) → `results` (rematch votes) → back to `lobby` with clean ledgers → … Rooms expire after 30 minutes without activity; lobby seats of players who vanish are freed after ~27 s; at most 200 rooms exist at once; creating rooms, joining and looking up rooms are rate-limited per IP; every action is rate-limited per token.

## Audio, music and voices

* **Music (WebAudio synth, original code):** `hub` waltz (lobby, early race, calm) → `battle` polka (racing) → `sabotage` (new, sneaky minor drive, plays while a prank is active) → `finale` (new, fast party polka from 78 % progress or after the first finish) → `party` on the winner screen.
* **Mixer:** separate music / effects / voice volume **and** mute (lobby panel; in-game 🎵 💥 🗣️ buttons or keys **M / N / V**), saved in the TV's localStorage. Browsers block audio until a gesture: the TV shows a non-blocking "click or press a key" banner; everything is playable and subtitled with sound off.
* **Subtitles:** every authored line shows Dutch + English on the TV whether or not anything is spoken.
* **Voices:** by default the browser's Dutch speech (`nl-NL`, free). Optionally **OpenRouter TTS** for Sinterklaas, Piet, Oma, the narrator and the gull.

### OpenRouter TTS (optional)

API verified against the current docs (<https://openrouter.ai/docs/guides/overview/multimodal/tts>) and the live public catalog (`GET https://openrouter.ai/api/v1/audio/speech/models`, no key needed): `POST /api/v1/audio/speech` with `{model, input, voice, response_format, instructions?}` returns raw audio bytes; voice ids are **model-specific**.

```bash
OPENROUTER_API_KEY=sk-or-...                      # server only. Never NEXT_PUBLIC_, never committed
OPENROUTER_TTS_MODEL=google/gemini-2.5-flash-tts  # default; any speech model from the catalog
OPENROUTER_TTS_VOICES='{"sint":"Charon","piet":"Puck","oma":"Sulafat","narrator":"Kore","meeuw":"Fenrir"}'
OPENROUTER_TTS_MAX_PER_ROOM=60                    # paid (uncached) calls per room
OPENROUTER_TTS_MAX_PER_DAY=300                    # paid calls per server per UTC day
TTS_CACHE_DIR=/var/cache/pakjesrace-tts           # optional, default OS tmp dir
```

* The browser never sees the key: it POSTs `{room, token, lineId}` to `/api/race/tts`. **Only authored line ids are accepted** (`src/lib/race/lines.ts`); free text and nicknames are never synthesised, and spicy lines are refused in family mode. Results are cached in memory and on disk, identical in-flight requests are merged, and per-token, per-room and per-day budgets cap the paid calls.
* Before every provider call the server checks the catalog: if the configured voice is **not listed for that model** it does **not guess**: it logs the valid voices and the game falls back to the browser voice. It also picks an output format the model actually supports (mp3, else wav).
* **I could not test real synthesis (no key in this environment).** I also have not verified how good any voice's Dutch pronunciation is. Run `OPENROUTER_API_KEY=... node scripts/tts-probe.mjs` to synthesise every authored line with every configured voice into `./tts-samples/` and *listen* before trusting a voice; swap voices via the env var. Voices are generic character personas; nothing clones or imitates real people.
* No key, a failed request, a slow request (6 s timeout) or a budget cap → subtitles + browser voice. Gameplay never waits for speech.

## Baseline audit (what I checked, not just trusted)

* The roadmap's "done" phases were exercised through the original headless smoke test, which covers maps, quests, both bosses, ending, saves and arena logic against a stubbed DOM. After the fix it **passes** (all sections). Visual/audio behaviour and the Postgres-backed arena over HTTP were **not** checked in a real browser.
* **Smoke test failure:** `ReferenceError: location is not defined` at `ui.js:543`. Root cause: the game's boot code read `location.hash` unconditionally while the test sandbox had no `location`. Fixed in **both** places: `ui.js` now guards the access (`window.location && …`), and the sandbox got a realistic `location` stub, with a comment, so URL-dependent paths remain testable.
* **Polling arena:** ~8 Hz Postgres polling through `/api/rooms/sync`: acceptable for a relaxed score-grab arena, unsuitable for responsive controllers (every input would wait for a poll plus a DB round trip). That is why the race uses push streams and in-memory state. The arena was left as is.
* Not changed: solo campaign, keyboard controls, saves, leaderboards (`/api/save`, `/api/scores`), the arena.

## What was tested

| Layer | How | Result |
|---|---|---|
| Rules engine (pairing, tokens, scoring, purchases, sabotage, shields, finish, grace, disconnect/forfeit, rematch, input sanitising) | `npx vitest run`: 48 tests incl. level-vs-rules consistency, registry access control, rate limiter, base-URL logic, TTS safeguards | pass |
| Lane engine (real brawler engine + `race.js`): phases, held/tap/simultaneous input, stuck-input watchdog, pause, pickups reported once, kills, every prank and defence, KO/respawn, checkpoint, finish, 3 classes under a mash test, rendering with a stub canvas | `node scripts/race-lane-test.js` | pass |
| Original game | `node scripts/smoke-test.js` | pass |
| Full stack over HTTP + SSE: one TV client + **two independent phone clients**: create, QR URL shape, join, third-phone refusal, forbidden tokens, rejoin, auto-start, input routing (TV only), ledger, purchase + idempotency, telegraph to victim, **disconnect → pause → reconnect to same character**, finish, results, rematch, DB persistence | `BASE=http://localhost:3000 node scripts/e2e-race.mjs` against a production build | pass |
| TypeScript, `next build` | CI-style commands | pass |

**Not tested (no hardware / no key here):** real phones (iOS Safari, Android Chrome), touch feel and button sizes, real TV rendering and couch readability, actual audio output and music balance, OpenRouter synthesis and Dutch pronunciation, Wi-Fi latency/roaming, a real browser rendering the TV page (a headless Chromium could not start here: missing system libraries). The lane renderer ran only against a stub canvas.

## Manual device checklist (still to do)

1. TV browser opens `/race/tv`; QR scans from 3 m away; URL is a LAN/public address, not localhost.
2. iOS Safari **and** Android Chrome: join, rotate, play with both thumbs (move + jump + hit at once), no zooming/long-press menus, no stuck direction when a finger slides off the pad.
3. Lock a phone mid-race for 10 s, then unlock: race paused, then resumed with the same character. Turn Wi-Fi off/on on a phone.
4. Mischief: telegraph visible on the TV in time? Is a 2 s warning fair? Are costs balanced? Shield/bell counters feel good?
5. Sound: music moods change; mixer mutes work; sound-off is fully playable with subtitles; with an API key, Dutch voices are intelligible and acceptably funny; spicy/family difference.
6. Couch readability at 1080p and 4K: panel text, progress track, subtitles.
7. Tune: course length (~2–3 min per run is the target), enemy density, costs, finish bonuses.

## Known limitations

* Not verified on real devices/TV/OpenRouter (above).
* Rooms are in memory (single instance; lost on restart).
* The TV is trusted for kills/pickups (phones are not). Reloading the TV mid-race ends that match.
* One level, one theme (Amsterdam canals → Albert Cuyp → Pakjesboot finish). No boss in the race, no new maps, no seasonal content (as scoped).
* Phone audio feedback is vibration only (Android); iOS has none. The TV is where the sound is.
* Room codes are 4 letters: fine for living rooms (rate-limited joins, only open seats can be taken, the TV can remove a player), not meant to be secret for hours on the open internet.
* The `Tailwind` landscape/portrait layout has only been type-checked and built, not seen on a phone.
* No automated test drives a real browser, because none could run here.
* Phone and TV audio contexts need one user gesture each (a click on the TV, a tap on the phone join form).
