/**
 * Optional OpenRouter text-to-speech for authored lines.
 *
 * API (verified against https://openrouter.ai/docs/guides/overview/multimodal/tts and the live
 * catalog at GET https://openrouter.ai/api/v1/audio/speech/models):
 *   POST https://openrouter.ai/api/v1/audio/speech
 *   { model, input, voice, response_format: "mp3" | "pcm" | "wav"(Gemini only), instructions? }
 *   → raw audio bytes (not JSON). Voice ids are model specific; the catalog lists them per model.
 *
 * Safety: the key stays on the server; only authored line ids and room-approved custom phrases are accepted; authored results are cached
 * (memory + disk); per-room and per-day budgets cap paid calls; failure = silent fallback.
 */
import fs from "node:fs";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { getLine, isLineAllowed, type VoiceRole } from "./lines";

const API = "https://openrouter.ai/api/v1";
// OpenRouter lists this model as free; availability, Dutch and voice quality must be auditioned.
export const DEFAULT_MODEL = "fish-audio/s3-pro:free";
export const DEMO_MODELS = [DEFAULT_MODEL, "fish-audio/s2.1-pro-free:free", "heygen/heygen-voice-1-turbo:free"] as const;
const HEYGEN = DEMO_MODELS[2];
// Empty means use the provider's default voice. Configure a provider-supported voice ID to
// keep the same persona across all authored announcements and roasts.
export const DEFAULT_VOICES: Record<VoiceRole, string> = { sint: "", piet: "", oma: "", narrator: "", meeuw: "" };
const SINT_STYLE = "Speak Dutch (Nederlands, nl-NL) as a warm, jolly, kindly older Sinterklaas character, with playful teasing and clear pronunciation.";

export function ttsConfig() {
  const sintVoice = process.env.OPENROUTER_SINT_VOICE?.trim() || "";
  let voices = Object.fromEntries(Object.keys(DEFAULT_VOICES).map(role => [role, sintVoice])) as Record<VoiceRole, string>;
  try {
    if (process.env.OPENROUTER_TTS_VOICES) voices = { ...voices, ...JSON.parse(process.env.OPENROUTER_TTS_VOICES) };
  } catch { /* ignore bad JSON, keep defaults */ }
  return {
    configured: !!process.env.OPENROUTER_API_KEY,
    model: process.env.OPENROUTER_TTS_MODEL || DEFAULT_MODEL,
    voices,
    maxPerRoom: Number(process.env.OPENROUTER_TTS_MAX_PER_ROOM || 60),
    maxPerDay: Number(process.env.OPENROUTER_TTS_MAX_PER_DAY || 300),
  };
}

interface ModelCaps { voices: string[] | null; formats: string[]; instructions: boolean }
let capsCache: { at: number; models: Map<string, ModelCaps> } | null = null;

/** Reads the public catalog (no key needed) so we never guess which voices/formats a model accepts. */
export async function getModelCaps(model: string): Promise<ModelCaps | null> {
  const now = Date.now();
  if (!capsCache || now - capsCache.at > 3_600_000) {
    try {
      const r = await fetch(`${API}/audio/speech/models`, { signal: AbortSignal.timeout(6000) });
      if (!r.ok) throw new Error(String(r.status));
      const j = (await r.json()) as { data: { id: string; endpoints?: { output_modalities?: { type: string; supported_parameters?: Record<string, { values?: string[] }> }[] }[] }[] };
      const models = new Map<string, ModelCaps>();
      for (const m of j.data ?? []) {
        const sp = m.endpoints?.[0]?.output_modalities?.find((o) => o.type === "speech")?.supported_parameters ?? {};
        models.set(m.id, { voices: sp.voice?.values ?? null, formats: sp.response_format?.values ?? [], instructions: "instructions" in sp });
      }
      capsCache = { at: now, models };
    } catch {
      return capsCache?.models.get(model) ?? null;
    }
  }
  return capsCache.models.get(model) ?? null;
}

// ---- cache + budgets ----
const mem = new Map<string, { bytes: Buffer; type: string }>();
const pending = new Map<string, Promise<{ bytes: Buffer; type: string } | null>>();
const roomSpend = new Map<string, number>();
let dayKey = "", daySpend = 0;
const cacheDir = process.env.TTS_CACHE_DIR || path.join(os.tmpdir(), "pakjesrace-tts");

function readDisk(key: string) {
  try {
    const f = path.join(cacheDir, key + ".bin"), meta = path.join(cacheDir, key + ".type");
    if (fs.existsSync(f)) return { bytes: fs.readFileSync(f), type: fs.readFileSync(meta, "utf8") };
  } catch { /* cache is best effort */ }
  return null;
}
function writeDisk(key: string, v: { bytes: Buffer; type: string }) {
  try {
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(path.join(cacheDir, key + ".bin"), v.bytes);
    fs.writeFileSync(path.join(cacheDir, key + ".type"), v.type);
  } catch { /* ignore */ }
}

export type TtsResult =
  | { ok: true; bytes: Buffer; type: string; cached: boolean }
  | { ok: false; status: number; reason: string };

export async function synthesizeLine(roomCode: string, lineId: string, spicy: boolean, requestedModel?: string, temporaryKey?: string, bypassCache = false, customText?: string): Promise<TtsResult> {
  const cfg = ttsConfig();
  if (!cfg.configured && !temporaryKey) return { ok: false, status: 204, reason: "no_key" };
  const line = customText ? { role: "sint" as const, nl: customText, spicy: true } : getLine(lineId);
  if (!line || (customText ? (!spicy || customText.length > 100) : !isLineAllowed(line as NonNullable<ReturnType<typeof getLine>>, spicy))) return { ok: false, status: 400, reason: "unknown_line" };
  if (requestedModel && !DEMO_MODELS.includes(requestedModel as typeof DEMO_MODELS[number])) return { ok: false, status: 400, reason: "invalid_model" };
  if (requestedModel) cfg.model = requestedModel;
  // Never route to a paid model, even if the configured model is mistyped.
  if (!cfg.model.endsWith(":free")) return { ok: false, status: 400, reason: "free_model_required" };
  const voice = cfg.model === HEYGEN ? (process.env.OPENROUTER_HEYGEN_VOICE || "bram") : (cfg.voices[line.role] || "");

  const key = createHash("sha256").update(JSON.stringify([cfg.model, voice, line.nl, SINT_STYLE])).digest("hex");
  const hit = bypassCache || customText ? null : (mem.get(key) ?? readDisk(key));
  if (hit) { mem.set(key, hit); return { ok: true, ...hit, cached: true }; }

  // Request budgets apply to uncached requests, including free models.
  const today = new Date().toISOString().slice(0, 10);
  if (dayKey !== today) { dayKey = today; daySpend = 0; }
  if (daySpend >= cfg.maxPerDay) return { ok: false, status: 429, reason: "daily_budget" };
  if ((roomSpend.get(roomCode) ?? 0) >= cfg.maxPerRoom) return { ok: false, status: 429, reason: "room_budget" };

  const pendingKey = bypassCache || customText ? `${key}__test__${roomCode}` : key;
  let p = pending.get(pendingKey);
  if (!p) {
    daySpend++; roomSpend.set(roomCode, (roomSpend.get(roomCode) ?? 0) + 1);
    p = callProvider(cfg.model, voice, line.nl, temporaryKey || process.env.OPENROUTER_API_KEY || "").finally(() => pending.delete(pendingKey));
    pending.set(pendingKey, p);
  }
  const res = await p;
  if (!res) return { ok: false, status: 502, reason: "provider_failed" };
  if (!customText) {
    mem.set(key, res);
    if (mem.size > 80) mem.delete(mem.keys().next().value as string);
    writeDisk(key, res);
  }
  return { ok: true, ...res, cached: false };
}

async function callProvider(model: string, voice: string, text: string, apiKey: string) {
  try {
    const caps = await getModelCaps(model);
    if (voice && caps?.voices && !caps.voices.includes(voice)) {
      console.warn(`[tts] voice "${voice}" is not listed for ${model}; not guessing. Valid: ${caps.voices.slice(0, 12).join(", ")}…`);
      return null;
    }
    const format = model === HEYGEN ? "pcm" : caps?.formats.includes("mp3") ? "mp3" : caps?.formats.includes("wav") ? "wav" : caps?.formats[0] ?? "mp3";
    if (format === "pcm" && model !== HEYGEN) return null;
    const body: Record<string, unknown> = { model, input: text, response_format: format };
    if (voice) body.voice = voice;
    if (caps?.instructions) body.instructions = SINT_STYLE;
    const r = await fetch(`${API}/audio/speech`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "X-Title": "Pakjesrace" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) { console.warn("[tts] provider error", r.status); return null; }
    const bytes = Buffer.from(await r.arrayBuffer());
    if (bytes.length < 200 || bytes.length > 4_000_000) return null;
    if (model === HEYGEN && format === "pcm") {
      // HeyGen documents mono signed PCM16 at 44.1 kHz. Browser decoders need a WAV header.
      const h = Buffer.alloc(44); h.write("RIFF", 0); h.writeUInt32LE(36 + bytes.length, 4); h.write("WAVEfmt ", 8);
      h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
      h.writeUInt32LE(44100, 24); h.writeUInt32LE(88200, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
      h.write("data", 36); h.writeUInt32LE(bytes.length, 40);
      return { bytes: Buffer.concat([h, bytes]), type: "audio/wav" };
    }
    return { bytes, type: r.headers.get("content-type") || (format === "wav" ? "audio/wav" : "audio/mpeg") };
  } catch (e) {
    console.warn("[tts] request failed", (e as Error).message);
    return null;
  }
}
