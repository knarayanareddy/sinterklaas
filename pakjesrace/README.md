# Pakjesavond Pandemonium: brawler + shared-TV Pakjesrace

* **Solo campaign, keyboard controls, Pakjesjacht arena:** `/game/index.html` (the original brawler, preserved).
* **Two-player Pakjesrace (one TV, two phones):** open `/race/tv` on the TV. Full guide, rules, hosting, audio/TTS setup, test report and limitations: **[docs/RACE.md](docs/RACE.md)**. Rights/attribution: [docs/ASSETS.md](docs/ASSETS.md). Original roadmap: [docs/BASELINE_ROADMAP.md](docs/BASELINE_ROADMAP.md).

```bash
npm install && npx drizzle-kit push
npm run build && npm start        # then open http://<this machine>:3000/race/tv on the TV
```

Tests (no test script is registered in package.json):

```bash
npx vitest run                    # rules engine, level consistency, access control, URLs, TTS safeguards
node scripts/smoke-test.js        # original game smoke test (repaired)
node scripts/race-lane-test.js    # race lane engine on the real brawler engine
BASE=http://localhost:3000 node scripts/e2e-race.mjs   # TV + two phone clients over HTTP/SSE (server running)
```

## Optional free OpenRouter voice

Copy `.env.example` to `.env.local`, set `OPENROUTER_API_KEY` **on the server**, and restart the server. Never put the key in browser code, Git, or chat. The default is `fish-audio/s3-pro:free`; only model IDs ending in `:free` are accepted (there is no automatic paid-model fallback). Free availability, quotas and provider terms can change; check OpenRouter before use. Rate limits and availability may prevent generation.

`OPENROUTER_SINT_VOICE` optionally selects one provider-supported voice for all authored race announcements and roasts; leave it blank to use the provider default. Where the model supports delivery instructions, the server requests a warm, playful Dutch Sinterklaas persona. The free model's available voice IDs, Dutch pronunciation, and ability to follow that direction have **not been verified**; setting a voice does not guarantee a Santa-like result. The baseline also supports per-role overrides via `OPENROUTER_TTS_VOICES`. Existing browser speech/subtitles are the fallback on failure. This integration covers the shared-TV race's authored lines, not the entire solo campaign. No key or real provider call is required for the automated tests.

### Demo model selector
In the TV lobby Sound panel, select Fish S3 Pro, Fish S2.1 Pro, or HeyGen Voice Turbo and use **Test voice**. All three are free model IDs; the server rejects any other model requested by a client. HeyGen uses its `bram` voice by default; change `OPENROUTER_HEYGEN_VOICE` on the server if desired. A provider failure falls back to the browser voice and subtitles, so a heard voice alone does not confirm the provider succeeded. HeyGen PCM conversion and all three real providers remain unverified without an actual API test.

### Temporary key in the TV lobby

On an HTTPS deployment (or localhost for development), open the TV lobby's Sound panel, enter your OpenRouter key in the password field and click **Use key**. The server keeps it in process memory for at most one hour, associated with that room; it is not persisted in a browser or file. The TV host can remove it, and restarting the server also clears it. This requires a trusted single-instance server: server operators can access process memory and anyone with the TV host session can use the key. Clicking **Test voice** bypasses cached audio so the current key is actually used. If the request fails, the game falls back to browser speech and reports that in the panel. Saving a key does not validate it. Do not enter a key on an untrusted deployment.
