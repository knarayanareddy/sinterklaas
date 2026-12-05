# Assets, rights and attribution

| Asset | Origin | Rights / notes |
|---|---|---|
| Game code (`public/game/js/*`, `src/*`) | Written for this project (the brawler baseline is the repository owner's own work: `knarayanareddy/sinterklaas/brawler`; the race mode code was written new for this task) | The baseline repo contains **no LICENSE file**, so no licence was inherited or granted. The owner should add one if the project is to be shared. |
| Graphics (characters, enemies, items, backgrounds, finish boat) | Drawn procedurally with Canvas 2D in `art.js` / `race.js` | No image files, no third-party art. **Placeholder-level art**, to be replaced by real art later. |
| Race music (`public/game/pakjesrace-suno.m4a`) | User-provided Suno-generated “Pakjesrace door Amsterdam” | User supplied the file; verify Suno plan and usage rights before public or commercial release. Browser playback and seamless looping remain to be auditioned. |
| Music (`hub`, `battle`, `boss`, `party`, `sabotage`, `finale`) | Generated live by the WebAudio synth in `audio.js` from short melody tables | Original; the melodies are simple folk-style patterns written for this game. `sabotage` and `finale` are new and **temporary**: no composer, no recordings. |
| Sound effects | Synthesised in `audio.js` | Original, no samples. |
| Voices | (a) The user's browser speech synthesis (`nl-NL`), (b) optional OpenRouter TTS of **authored** lines | No recorded voices are bundled. TTS voices are the generic presets of the chosen model (e.g. Gemini "Charon"); they are **not** clones or imitations of any real person. Check the licence/terms of the chosen TTS model/provider for commercial use of generated audio before publishing. |
| Dutch phrases, roasts, tongue twisters | Written for the game (`PG.PHRASES`, `src/lib/race/lines.ts`). Tongue twisters are traditional Dutch sayings or variations. | No third-party text. Spicy lines are optional and only used in the "Amsterdams" mode. |
| QR codes | `qrcode` npm package (MIT) | Generated locally in the browser. |
| Test tooling | `vitest` (MIT). A temporary Playwright install was attempted outside the project and is not a dependency. | |
| Whispering Grove | The roadmap says the baseline was *inspired by* <https://github.com/knarayanareddy/whispering-grove>. | **Nothing was copied from it** and it was not inspected for this work, so no attribution or licence assessment was required. If you later port code or assets from it, check its licence first. |

Temporary / placeholder items to replace before a public release: all art, procedural solo music and synthesised effects.

Characters: the helpers are chimney-sweep Pieten in colourful outfits with a soot smudge (a deliberate, modern take as stated in the baseline roadmap): no blackface.
