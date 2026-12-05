/* Listen before you trust: synthesise every authored Dutch line with the configured voices.
   Usage: OPENROUTER_API_KEY=... node scripts/tts-probe.mjs [model]
   Writes ./tts-samples/<role>-<lineId>.<ext>. Costs a few cents. Never run it in CI. */
import fs from "node:fs";
const key = process.env.OPENROUTER_API_KEY;
if (!key) { console.error("Set OPENROUTER_API_KEY (server-side secret)."); process.exit(1); }
const model = process.argv[2] || process.env.OPENROUTER_TTS_MODEL || "google/gemini-2.5-flash-tts";
const voices = { sint: "Charon", piet: "Puck", oma: "Sulafat", narrator: "Kore", meeuw: "Fenrir", ...(process.env.OPENROUTER_TTS_VOICES ? JSON.parse(process.env.OPENROUTER_TTS_VOICES) : {}) };
const cat = (await (await fetch("https://openrouter.ai/api/v1/audio/speech/models")).json()).data.find((m) => m.id === model);
if (!cat) { console.error("Model not in the speech catalog:", model); process.exit(1); }
const sp = cat.endpoints[0].output_modalities.find((o) => o.type === "speech").supported_parameters;
const valid = sp.voice?.values; const formats = sp.response_format?.values || [];
const format = formats.includes("mp3") ? "mp3" : formats.includes("wav") ? "wav" : formats[0];
console.log("model", model, "formats", formats.join(","), "voices", valid ? valid.length : "unpublished", "instructions:", "instructions" in sp);
const src = fs.readFileSync(new URL("../src/lib/race/lines.ts", import.meta.url), "utf8");
const lines = [...src.matchAll(/\{ id: "([^"]+)", role: "([^"]+)", nl: "([^"]+)"/g)].map((m) => ({ id: m[1], role: m[2], nl: m[3] }));
fs.mkdirSync("tts-samples", { recursive: true });
for (const l of lines) {
  const voice = voices[l.role];
  if (valid && !valid.includes(voice)) { console.warn(`skip ${l.id}: voice "${voice}" not valid for ${model}`); continue; }
  const r = await fetch("https://openrouter.ai/api/v1/audio/speech", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ model, input: l.nl, voice, response_format: format }) });
  if (!r.ok) { console.warn(l.id, "failed", r.status, (await r.text()).slice(0, 120)); continue; }
  const f = `tts-samples/${l.role}-${l.id}.${format}`; fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); console.log("wrote", f, "-", l.nl);
}
