"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { act, openStream, CLASS_INFO, fmtTime, type RoomView, type StreamStatus, type PlayerView } from "@/lib/race/client";
import { getLine } from "@/lib/race/lines";
import { EARN, OBJECTIVES, RACE } from "@/lib/race/config";

interface Session { code: string; hostToken: string; joinUrl: string; baseUrl: string; baseUrlSource: string; warnings: string[]; lanIps: string[] }
interface Mixer { music: number; sfx: number; voice: number; mm: boolean; ms: boolean; mv: boolean }
const DEFAULT_MIXER: Mixer = { music: 0.5, sfx: 0.7, voice: 1, mm: false, ms: false, mv: false };
const SLOT_COLOR = ["#ff7a45", "#3fb6ff", "#a98bff", "#60d394"];
const REASONS: Record<string, string> = {
  all_finished: "All players made it to the boat.", grace_expired: "Time ran out for the remaining runners.", time_cap: "The 7-minute cap was reached.",
  forfeit: "A player left the race.", aborted: "The TV reconnected mid-race, so the match was closed.", host_lost: "The TV disappeared for too long.", abandoned: "All players left.",
};

const PGx = (): any => (window as any).PG;
const laneRace = (el: HTMLIFrameElement | null): any => { try { return (el?.contentWindow as any)?.PG?.race ?? null; } catch { return null; } };

function loadScript(src: string) {
  return new Promise<void>((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) return res();
    const s = document.createElement("script");
    s.src = src; s.onload = () => res(); s.onerror = () => rej(new Error("script " + src));
    document.head.appendChild(s);
  });
}

export default function TvClient() {
  const [boot, setBoot] = useState<"loading" | "ready" | "error">("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<RoomView | null>(null);
  const [stream, setStream] = useState<StreamStatus>("connecting");
  const [feed, setFeed] = useState<{ id: number; text: string; kind: string }[]>([]);
  const [sub, setSub] = useState<{ nl: string; en: string; who: string } | null>(null);
  const [audioOn, setAudioOn] = useState(false);
  const [mixer, setMixer] = useState<Mixer>(DEFAULT_MIXER);
  const [tts, setTts] = useState<{ configured: boolean; model?: string } | null>(null);
  const [neural, setNeural] = useState(true);
  const [voiceStatus, setVoiceStatus] = useState("");
  const [voiceModel, setVoiceModel] = useState("fish-audio/s3-pro:free");
  const voiceModelRef = useRef(voiceModel);
  voiceModelRef.current = voiceModel;
  const [showHow, setShowHow] = useState(true);
  const [qr, setQr] = useState("");
  const [baseDraft, setBaseDraft] = useState("");
  const [laneReady, setLaneReady] = useState([false, false, false, false]);
  const [error, setError] = useState("");

  const laneRefs = useRef<(HTMLIFrameElement | null)[]>([null, null, null, null]);
  const lanes = useCallback(() => laneRefs.current, []);
  const sessionRef = useRef<Session | null>(null);
  const viewRef = useRef<RoomView | null>(null);
  const simMatch = useRef(0);
  const abortedFor = useRef(0);
  const resultsFor = useRef(0);
  const queue = useRef<any[]>([]);
  const sabUntil = useRef(0);
  const neuralRef = useRef(true);
  const ttsRef = useRef<any>(null);
  const feedId = useRef(0);
  const subTimer = useRef<any>(null);
  const lastCountSec = useRef(-1);
  neuralRef.current = neural; ttsRef.current = tts; sessionRef.current = session;

  // ---------------------------------------------------------------- subtitles + voice
  const showSub = useCallback((nl: string, en: string, who: string) => {
    setSub({ nl, en, who });
    if (subTimer.current) clearTimeout(subTimer.current);
    subTimer.current = setTimeout(() => setSub(null), Math.max(3500, nl.length * 85));
  }, []);

  /** Authored line: subtitle always; spoken via OpenRouter TTS if configured, else the browser's Dutch voice, else silence. */
  const speak = useCallback(async (lineId: string, test = false) => {
    const line = getLine(lineId);
    if (!line) return;
    showSub(line.nl, line.en, line.role);
    const PG = PGx(), s = sessionRef.current;
    if (!PG?.audio || !s) return;
    if (neuralRef.current && ttsRef.current?.configured) {
      try {
        const r = await fetch("/api/race/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room: s.code, token: s.hostToken, lineId, model: voiceModelRef.current, test }), signal: AbortSignal.timeout(20000) });
        if (r.status === 200) { const buf = await r.arrayBuffer(); if (await PG.audio.playVoiceBytes(buf)) { setVoiceStatus("OpenRouter voice played"); return; } }
        setVoiceStatus(`OpenRouter unavailable (${r.status}); using browser voice`);
      } catch { setVoiceStatus("OpenRouter unavailable; using browser voice"); }
    }
    try { PG.tts?.speak(line.nl, line.role === "narrator" ? "henk" : line.role, 2); } catch { /* subtitles already shown */ }
  }, [showSub]);

  // Custom phrases are room-scoped, only accepted in spicy mode, and sent to OpenRouter
  // only if the host enabled neural speech. They are never written to the speech cache.
  const speakCustom = useCallback(async (text: string) => {
    showSub(text, "", "sint");
    const PG = PGx(), s = sessionRef.current;
    if (!PG?.audio || !s) return;
    if (neuralRef.current && ttsRef.current?.configured) {
      try {
        const r = await fetch("/api/race/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({room:s.code, token:s.hostToken, customText:text, model:voiceModelRef.current}), signal:AbortSignal.timeout(20000) });
        if (r.ok && r.status === 200 && await PG.audio.playVoiceBytes(await r.arrayBuffer())) return;
      } catch { /* fall back */ }
    }
    try { PG.tts?.speak(text, "sint", 2); } catch { /* subtitles */ }
  }, [showSub]);

  // ---------------------------------------------------------------- boot: scripts, mixer, room
  const createRoom = useCallback(async (): Promise<Session> => {
    const base = localStorage.getItem("race_base") || undefined;
    const r = await fetch("/api/race/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ baseUrl: base }) });
    if (!r.ok) throw new Error(r.status === 429 ? "Too many rooms created. Wait a minute." : "Could not create a room.");
    const j = await r.json();
    const s: Session = { code: j.code, hostToken: j.hostToken, joinUrl: j.joinUrl, baseUrl: j.baseUrl, baseUrlSource: j.baseUrlSource, warnings: j.warnings, lanIps: j.lanIps };
    sessionStorage.setItem("race_host", JSON.stringify(s));
    return s;
  }, []);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        await loadScript("/game/js/data.js");
        await loadScript("/game/js/audio.js");
        const PG = PGx();
        let m = DEFAULT_MIXER;
        try { m = { ...DEFAULT_MIXER, ...JSON.parse(localStorage.getItem("race_mixer") || "{}") }; } catch { /* defaults */ }
        setMixer(m);
        PG.audio.setMusicVol(m.music); PG.audio.setSfxVol(m.sfx); PG.audio.setVoiceVol(m.voice);
        PG.audio.setMute("music", m.mm); PG.audio.setMute("sfx", m.ms); PG.audio.setMute("voice", m.mv);
        PG.settings = { spicy: false, tts: true };
        PG.tts.enabled = true;
        fetch("/api/race/tts").then((r) => r.json()).then((j) => !dead && setTts(j)).catch(() => setTts({ configured: false }));
        let s: Session | null = null;
        try {
          const saved = JSON.parse(sessionStorage.getItem("race_host") || "null") as Session | null;
          if (saved) { const r = await fetch(`/api/race/rooms/${saved.code}`); if (r.ok) s = saved; }
        } catch { /* create new */ }
        if (!s) s = await createRoom();
        if (dead) return;
        setSession(s); setBaseDraft(s.baseUrl); setBoot("ready");
      } catch (e) { if (!dead) { setError((e as Error).message); setBoot("error"); } }
    })();
    return () => { dead = true; };
  }, [createRoom]);

  useEffect(() => { if (session) QRCode.toDataURL(session.joinUrl, { margin: 1, width: 560, errorCorrectionLevel: "M", color: { dark: "#1b1030", light: "#ffffff" } }).then(setQr).catch(() => setQr("")); }, [session]);

  // ---------------------------------------------------------------- server stream
  useEffect(() => {
    if (!session) return;
    const lane = (slot: number) => laneRace(lanes()[slot]);
    const st = openStream({
      code: session.code, role: "host", token: session.hostToken, onStatus: setStream,
      on: {
        snapshot: (v: RoomView) => { viewRef.current = v; setView(v); },
        input: (d: any) => lane(d.slot)?.input(d.s),
        phase: (d: any) => {
          if (d.phase === "practice" || d.phase === "countdown") {
            for (const p of d.players) {
              const r = lane(p.slot);
              if (!r) continue;
              r.init({ lane: p.slot, name: p.name, cls: p.cls, language: d.language, prank: p.prank });
              r.onEvent = (e: any) => { if (viewRef.current?.phase === "playing") queue.current.push(e); };
              r.setPhase(d.phase, { countdownMs: RACE.COUNTDOWN_MS });
            }
            for (const i of d.inputs ?? []) lane(i.slot)?.rebase(i.s);
            simMatch.current = d.matchNo;
            PGx().settings.spicy = d.language === "spicy";
            lastCountSec.current = -1;
            queue.current = [];
            if (d.phase === "countdown") speak("a_countdown");
          } else if (d.phase === "playing") {
            for (const i of d.inputs ?? []) lane(i.slot)?.rebase(i.s);
            for (const s of [0, 1, 2, 3]) lane(s)?.setPhase("playing", {});
            PGx().audio.sfx("go"); speak("a_go");
          } else if (d.phase === "results") {
            for (const s of [0, 1, 2, 3]) lane(s)?.setPhase("over", {});
          }
        },
        encourage: (d: any) => { if (d.lineId) speak(d.lineId); else if (d.customText) speakCustom(d.customText); },
        fx: (d: any) => {
          if (!d.vocalOnly) lane(d.to)?.effect(d);
          const PG = PGx();
          if (!d.defence && !d.blocked && !d.vocalOnly) sabUntil.current = Date.now() + (d.telegraphMs || 0) + (d.durationMs || 0) + 1500;
          const map: Record<string, string> = { slow: "r_slip", gull: "r_gull", slip: "r_slip", bomb: "r_bomb", shield: "r_shield", bell: "r_bell" };
          if (d.blocked) speak("r_blocked");
          else if (d.kind === "roast" && d.lineId) speak(d.lineId);
          else if (map[d.kind]) speak(map[d.kind]);
          if (d.defence) PG.audio.sfx("heal", 0.6);
        },
        finish: (d: any) => { const r = lane(d.slot); if (r) r.finishRank = d.rank; PGx().audio.sfx("fanfare"); if (d.rank === 1) speak("a_first"); },
        objective: () => PGx().audio.sfx("gold", 0.6),
        feed: (d: any) => setFeed((f) => [...f.slice(-5), { id: ++feedId.current, text: d.text, kind: d.kind }]),
        pause: () => speak("a_pause"),
      },
    });
    return () => st.close();
  }, [session, lanes, speak, speakCustom]);

  // batch lane facts to the server; heartbeat so the server knows the TV is alive
  useEffect(() => {
    if (!session) return;
    let last = 0;
    const iv = setInterval(() => {
      const list = queue.current.splice(0, 60);
      if (list.length) { last = Date.now(); act(session.code, session.hostToken, "events", { list }); }
      else if (Date.now() - last > 2000) { last = Date.now(); act(session.code, session.hostToken, "ping"); }
    }, 200);
    return () => clearInterval(iv);
  }, [session]);

  // ---------------------------------------------------------------- sync lanes with server snapshot
  useEffect(() => {
    if (!view || !session) return;
    const names = view.players.map((p) => p?.name ?? "");
    const paused = !!view.pause;
    const pauseText = view.pause ? (view.pause.reason === "host" ? "TV reconnecting…" : `${names[view.pause.slot ?? 0]} is reconnecting… ${Math.ceil(view.pause.msLeft / 1000)}s`) : null;
    const live = view.phase === "practice" || view.phase === "countdown" || view.phase === "playing";
    if (live && simMatch.current !== view.matchNo) {
      // The lanes were never initialised for this match (the TV page was reloaded mid-race): close it cleanly.
      if (abortedFor.current !== view.matchNo) { abortedFor.current = view.matchNo; act(session.code, session.hostToken, "abort"); }
      return;
    }
    if (!live) return;
    view.players.forEach((p, i) => {
      const r = laneRace(lanes()[i]);
      if (!r || !p) return;
      r.setPhase(view.phase, { countdownMs: view.countdownMs, paused, pauseText });
      if (p.finishRank) r.finishRank = p.finishRank;
    });
    if (view.phase === "countdown" && view.countdownMs != null) {
      const sec = Math.ceil(view.countdownMs / 1000);
      if (sec !== lastCountSec.current && sec > 0) { lastCountSec.current = sec; PGx().audio.sfx("count"); }
    }
  }, [view, session, lanes]);

  useEffect(() => {
    if (view?.phase === "results" && view.results && resultsFor.current !== view.matchNo) {
      resultsFor.current = view.matchNo;
      speak(view.results.draw ? "a_draw" : "a_win");
      PGx()?.audio.sfx("fanfare");
    }
    if (view?.phase === "lobby" && !view.players.some(Boolean) && boot === "ready") speak("a_lobby");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view?.phase, view?.matchNo]);

  // ---------------------------------------------------------------- music moods
  useEffect(() => {
    const iv = setInterval(() => {
      const PG = PGx(), v = viewRef.current;
      if (!PG?.audio || !v) return;
      let mood = "hub";
      if (v.phase === "results") mood = v.results?.draw ? "hub" : "party";
      else if (v.phase === "playing" || v.phase === "countdown" || v.phase === "practice") {
        const best = Math.max(...v.players.map((p) => p?.best ?? 0));
        const anyFin = v.players.some((p) => p?.finished);
        if (Date.now() < sabUntil.current) mood = "sabotage";
        else if (best > 0.78 || anyFin) mood = "finale";
        else if (best < 0.1) mood = "hub";
        else mood = "battle";
      }
      PG.audio.playRaceMusic(mood);
    }, 700);
    return () => clearInterval(iv);
  }, []);

  // ---------------------------------------------------------------- audio controls
  const applyMixer = useCallback((m: Mixer) => {
    setMixer(m); localStorage.setItem("race_mixer", JSON.stringify(m));
    const A = PGx()?.audio; if (!A) return;
    A.setMusicVol(m.music); A.setSfxVol(m.sfx); A.setVoiceVol(m.voice); A.setMute("music", m.mm); A.setMute("sfx", m.ms); A.setMute("voice", m.mv);
  }, []);
  const unlockAudio = useCallback(() => {
    const A = PGx()?.audio; if (!A || audioOn) return;
    A.init(); A.resume(); A.playRaceMusic("hub"); setAudioOn(true);
    for (const el of lanes()) { try { (el?.contentWindow as any)?.PG?.audio?.resume?.(); } catch { /* ignore */ } }
  }, [audioOn, lanes]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      unlockAudio();
      const s = sessionRef.current;
      if (e.key === "m" || e.key === "M") applyMixer({ ...mixer, mm: !mixer.mm });
      if (e.key === "n" || e.key === "N") applyMixer({ ...mixer, ms: !mixer.ms });
      if (e.key === "v" || e.key === "V") applyMixer({ ...mixer, mv: !mixer.mv });
      if (e.key === "f" || e.key === "F") { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
      if (e.key === "Enter" && s && viewRef.current?.phase === "lobby") act(s.code, s.hostToken, "start");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mixer, applyMixer, unlockAudio]);

  const hostAct = (type: string, payload: Record<string, unknown> = {}) => session && act(session.code, session.hostToken, type, payload);
  const newRoom = async () => { sessionStorage.removeItem("race_host"); simMatch.current = 0; setView(null); setFeed([]); try { const s = await createRoom(); setSession(s); setBaseDraft(s.baseUrl); } catch (e) { setError((e as Error).message); } };
  const applyBase = async () => {
    if (!session) return;
    const r = await fetch(`/api/race/rooms?code=${session.code}&baseUrl=${encodeURIComponent(baseDraft)}`);
    const j = await r.json();
    localStorage.setItem("race_base", j.baseUrl);
    const s = { ...session, joinUrl: j.joinUrl, baseUrl: j.baseUrl, baseUrlSource: j.baseUrlSource, warnings: j.warnings, lanIps: j.lanIps };
    sessionStorage.setItem("race_host", JSON.stringify(s)); setSession(s);
  };

  // ---------------------------------------------------------------- render
  const phase = view?.phase ?? "lobby";
  const inRace = phase === "practice" || phase === "countdown" || phase === "playing";
  const showLanes = inRace || phase === "results";
  const players = view?.players ?? [null, null, null, null];
  const playerLimit = view?.playerLimit ?? 2;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[radial-gradient(ellipse_at_top,#2d1458,#0d0720_70%)] text-white select-none" onPointerDown={unlockAudio}>
      {/* Lane iframes stay mounted so scripts are loaded before the match; hidden in the lobby. */}
      <div className={showLanes ? `mx-auto grid w-full grid-cols-2 gap-2 px-2 pt-2 ${playerLimit > 2 ? "max-w-[min(100vw,145vh)]" : "max-w-[1920px]"}` : "pointer-events-none fixed -left-[4000px] top-0 grid w-[1800px] grid-cols-2 gap-4"}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={i >= playerLimit ? "hidden" : ""}>
            {showLanes && <PlayerPanel p={players[i] ?? null} slot={i} view={view!} />}
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border-4 bg-black shadow-2xl" style={{ borderColor: SLOT_COLOR[i] }}>
              <iframe ref={(el) => { laneRefs.current[i] = el; }} src={`/game/race.html?lane=${i}`} title={`Lane ${i + 1}`} className="h-full w-full border-0" onLoad={() => setLaneReady((l) => l.map((x, j) => (j === i ? true : x)))} />
            </div>
          </div>
        ))}
      </div>

      {boot === "loading" && <Center><p className="text-3xl">Pakjes inpakken…</p></Center>}
      {boot === "error" && <Center><p className="text-3xl text-red-300">{error || "Something went wrong"}</p><button className="mt-6 rounded-xl bg-white/20 px-6 py-3 text-xl" onClick={() => location.reload()}>Try again</button></Center>}

      {boot === "ready" && session && phase === "lobby" && (
        <Lobby session={session} view={view} qr={qr} stream={stream} mixer={mixer} applyMixer={applyMixer} tts={tts} neural={neural} setNeural={setNeural} voiceModel={voiceModel} setVoiceModel={setVoiceModel} voiceStatus={voiceStatus} setTts={setTts} setVoiceStatus={setVoiceStatus}
          baseDraft={baseDraft} setBaseDraft={setBaseDraft} applyBase={applyBase} hostAct={hostAct} showHow={showHow} setShowHow={setShowHow} lanesReady={laneReady.every(Boolean)} speak={speak} />
      )}

      {boot === "ready" && inRace && view && (
        <>
          <div className="mx-auto mt-3 max-w-[1920px] px-4">{view.phase === "practice" ? <div className="rounded-xl bg-violet-600 p-2 text-center text-xl font-bold">Practice: {Math.ceil((view.practiceMs ?? 0) / 1000)}s — test controls! Race resets at the countdown.</div> : <RaceTrack view={view} />}</div>
          <div className="mx-auto mt-2 flex max-w-[1920px] items-center gap-3 px-4 text-lg">
            <span className="rounded-lg bg-white/10 px-3 py-1 font-mono text-xl">⏱ {fmtTime(view.elapsedMs)}</span>
            {view.graceLeftMs !== null && <span className="rounded-lg bg-amber-500/80 px-3 py-1 font-bold">⏳ Remaining runners have {fmtTime(view.graceLeftMs)} to finish. Finishers can send free vocal roasts.</span>}
            <div className="flex flex-1 flex-wrap justify-end gap-2 overflow-hidden">
              {feed.slice(-3).map((f) => (<span key={f.id} className={`rounded-full px-3 py-1 text-base ${f.kind === "sabotage" ? "bg-red-600/70" : f.kind === "blocked" || f.kind === "defence" ? "bg-sky-600/70" : f.kind === "finish" || f.kind === "objective" ? "bg-emerald-600/70" : "bg-white/15"}`}>{f.text}</span>))}
            </div>
          </div>
        </>
      )}

      {boot === "ready" && phase === "results" && view?.results && <Results view={view} hostAct={hostAct} newRoom={newRoom} />}

      {/* subtitles: shown whether or not speech is available */}
      {sub && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-6">
          <div className="max-w-4xl rounded-2xl bg-black/80 px-8 py-4 text-center shadow-2xl ring-2 ring-amber-300/60">
            <div className="text-3xl font-bold text-amber-200">{sub.nl}</div>
            <div className="mt-1 text-xl italic text-violet-200">{sub.en}</div>
          </div>
        </div>
      )}

      {/* non-blocking sound banner + mini mixer */}
      <div className="fixed right-3 top-3 z-50 flex items-center gap-2 text-sm">
        {!audioOn && <button onClick={unlockAudio} className="animate-pulse rounded-full bg-amber-400 px-4 py-2 font-bold text-black">🔊 Click or press a key to enable sound</button>}
        {stream !== "open" && <span className="rounded-full bg-red-600 px-3 py-2 font-bold">TV link: {stream}</span>}
        {inRace && (<>
          <MuteBtn on={!mixer.mm} label="🎵" title="Music (M)" onClick={() => applyMixer({ ...mixer, mm: !mixer.mm })} />
          <MuteBtn on={!mixer.ms} label="💥" title="Effects (N)" onClick={() => applyMixer({ ...mixer, ms: !mixer.ms })} />
          <MuteBtn on={!mixer.mv} label="🗣️" title="Voices (V)" onClick={() => applyMixer({ ...mixer, mv: !mixer.mv })} />
        </>)}
      </div>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0d0720]/90">{children}</div>;
}
function MuteBtn({ on, label, title, onClick }: { on: boolean; label: string; title: string; onClick: () => void }) {
  return <button title={title} onClick={onClick} className={`rounded-full px-3 py-2 text-lg ${on ? "bg-white/20" : "bg-red-600/80 line-through"}`}>{label}</button>;
}

function PlayerPanel({ p, slot, view }: { p: PlayerView | null; slot: number; view: RoomView }) {
  if (!p) return <div className="h-[84px]" />;
  const info = CLASS_INFO[p.cls];
  return (
    <div className="mb-2 flex h-[76px] items-center gap-4 rounded-2xl px-4" style={{ background: `linear-gradient(90deg, ${SLOT_COLOR[slot]}55, #0000)` }}>
      <div className="text-4xl">{info?.icon}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 truncate text-2xl font-extrabold">
          <span className={`inline-block h-3 w-3 rounded-full ${p.connected ? "bg-emerald-400" : "bg-red-500 animate-pulse"}`} />{p.name}
          {p.finished && <span className="rounded bg-emerald-500 px-2 text-base">🏁 #{p.finishRank}</span>}
          {p.forfeited && <span className="rounded bg-red-600 px-2 text-base">left</span>}
        </div>
        <div className="flex flex-wrap gap-1.5 text-sm">
          {p.shieldMs > 0 && <Chip c="bg-sky-600">🛡️ shield</Chip>}
          {p.immuneMs > 0 && <Chip c="bg-yellow-600">🔔 alarm</Chip>}
          {p.trailing && <Chip c="bg-fuchsia-600">💨 comeback ×{RACE.CATCHUP_MULT}</Chip>}
          {p.effectivePrank !== "full" && <Chip c="bg-slate-600">😇 pranks {p.effectivePrank}</Chip>}
          {Object.entries(p.objectives).map(([k, o]) => <Chip key={k} c={o.done ? "bg-emerald-600" : "bg-white/15"}>{o.done ? "✓" : "•"} {OBJECTIVES[k].nl} {o.n}/{o.need}</Chip>)}
        </div>
      </div>
      <div className="text-right">
        <div className="text-4xl font-black tabular-nums text-amber-300">🌰 {p.balance}</div>
        <div className="text-sm text-white/70">score {p.score} {view.phase === "playing" && p.spent > 0 ? `· spent ${p.spent}` : ""}</div>
      </div>
    </div>
  );
}
function Chip({ c, children }: { c: string; children: React.ReactNode }) { return <span className={`rounded-full px-2 py-0.5 ${c}`}>{children}</span>; }

/** The shared race-progress indicator: both runners on one track, readable from the couch. */
function RaceTrack({ view }: { view: RoomView }) {
  const marks = [0.27, 0.55, 0.77];
  return (
    <div className="relative h-16 rounded-full bg-black/50 px-8 ring-2 ring-white/20">
      <div className="absolute inset-x-8 top-1/2 h-3 -translate-y-1/2 rounded-full bg-white/15" />
      {marks.map((m) => <div key={m} className="absolute top-1/2 h-6 w-1 -translate-y-1/2 bg-white/40" style={{ left: `calc(2rem + (100% - 4rem) * ${m})` }} />)}
      <div className="absolute right-2 top-1/2 -translate-y-1/2 text-4xl">🏁</div>
      {view.players.map((p, i) => p && (
        <div key={i} className="absolute top-1/2 -translate-y-1/2 transition-[left] duration-300 ease-linear" style={{ left: `calc(2rem + (100% - 4rem) * ${p.finished ? 1 : p.progress} - 22px)`, top: `${15 + i * 23}%` }}>
          <div className="flex h-11 w-11 items-center justify-center rounded-full border-4 text-2xl shadow-lg" style={{ borderColor: SLOT_COLOR[i], background: "#1b1030" }}>{CLASS_INFO[p.cls]?.icon}</div>
          <div className="absolute left-12 top-1 whitespace-nowrap text-sm font-bold" style={{ color: SLOT_COLOR[i] }}>{p.name} {Math.round((p.finished ? 1 : p.progress) * 100)}%</div>
        </div>
      ))}
    </div>
  );
}

function Lobby(props: any) {
  const [keyDraft, setKeyDraft] = useState("");
  const [keyBusy, setKeyBusy] = useState(false);
  const [phraseDraft, setPhraseDraft] = useState("");
  const saveKey = async (clear = false) => {
    setKeyBusy(true);
    try {
      const r = await fetch("/api/race/tts", { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify({ room: props.session.code, token: props.session.hostToken, action: clear ? "clear_key" : "set_key", ...(clear ? {} : { key: keyDraft }) }) });
      if (!r.ok) { props.setVoiceStatus(`Key not saved (${r.status}). Use HTTPS and check the key format.`); return; }
      const data = await r.json();
      props.setTts((prev: any) => ({ ...prev, configured: data.configured }));
      if (!clear) { props.setNeural(true); props.setVoiceModel("fish-audio/s3-pro:free"); }
      props.setVoiceStatus(clear ? "Temporary key removed." : "Key saved for up to one hour. Press Test voice to verify with OpenRouter.");
    } catch { props.setVoiceStatus("Could not save key. Check your connection."); }
    finally { setKeyDraft(""); setKeyBusy(false); }
  };

  const { session, view, qr, stream, mixer, applyMixer, tts, neural, setNeural, voiceModel, setVoiceModel, voiceStatus, setTts, setVoiceStatus, baseDraft, setBaseDraft, applyBase, hostAct, showHow, setShowHow, lanesReady, speak } = props;
  const players = (view?.players ?? [null, null, null, null]) as (PlayerView | null)[];
  const limit = view?.playerLimit ?? 2;
  const participating = players.slice(0, limit);
  const bothReady = participating.every((p) => p?.ready);
  return (
    <div className="relative z-20 mx-auto grid min-h-screen max-w-[1800px] grid-cols-[minmax(420px,34%)_1fr] gap-8 p-8">
      <div className="flex flex-col items-center">
        <h1 className="text-center text-5xl font-black leading-tight text-amber-300">🎅 Pakjesrace</h1>
        <p className="text-center text-xl text-violet-200">Up to four phones. One TV. Plenty of mischief.</p>
        <div className="mt-6 rounded-3xl bg-white p-4 shadow-[0_0_60px_#ffcf3a55]">
          {qr ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={qr} alt="QR code to join" className="h-[min(38vh,380px)] w-[min(38vh,380px)]" /> : <div className="h-[300px] w-[300px]" />}
        </div>
        <p className="mt-4 text-xl text-violet-200">Scan with your phone camera, or open</p>
        <p className="break-all text-center text-2xl font-bold text-white">{session.joinUrl.replace(/\/p\/[A-Z]+$/, "")}<span className="text-amber-300">/p/{session.code}</span></p>
        <p className="mt-2 text-xl text-violet-200">Room code</p>
        <div className="rounded-2xl bg-black/50 px-8 py-2 font-mono text-[clamp(4rem,9vw,7rem)] font-black leading-none tracking-[0.25em] text-amber-300">{session.code}</div>
        {session.warnings.map((w: string) => <p key={w} className="mt-3 max-w-md rounded-lg bg-amber-600/80 p-3 text-center text-base">⚠ {w}</p>)}
        <details className="mt-4 w-full max-w-md rounded-xl bg-white/10 p-3 text-base">
          <summary className="cursor-pointer font-bold">Phones can’t connect? Change the address ({session.baseUrlSource})</summary>
          <div className="mt-2 flex gap-2"><input value={baseDraft} onChange={(e) => setBaseDraft(e.target.value)} className="min-w-0 flex-1 rounded bg-black/50 px-3 py-2" placeholder="http://192.168.1.20:3000" /><button onClick={applyBase} className="rounded bg-amber-400 px-4 font-bold text-black">Use</button></div>
          <div className="mt-2 flex flex-wrap gap-2">{session.lanIps.map((ip: string) => { const port = (session.baseUrl.match(/:(\d+)$/) || [])[1]; const u = `http://${ip}${port ? ":" + port : ""}`; return <button key={ip} onClick={() => setBaseDraft(u)} className="rounded-full bg-white/20 px-3 py-1">{u}</button>; })}</div>
          <p className="mt-2 text-sm text-white/70">Phones and TV must be on the same Wi-Fi, or set PUBLIC_BASE_URL to a public/HTTPS address. See docs/RACE.md.</p>
        </details>
      </div>

      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-5">
          {Array.from({length: limit}, (_, i) => i).map((i) => {
            const p = players[i];
            return (
              <div key={i} className="rounded-3xl border-4 p-5" style={{ borderColor: p ? SLOT_COLOR[i] : "#ffffff30", background: p ? SLOT_COLOR[i] + "22" : "#ffffff08" }}>
                <div className="text-lg text-white/70">Player {i + 1}</div>
                {p ? (
                  <>
                    <div className="flex items-center gap-3 text-4xl font-black"><span>{CLASS_INFO[p.cls]?.icon}</span><span className="truncate">{p.name}</span></div>
                    <div className="mt-1 text-xl text-violet-200">{CLASS_INFO[p.cls]?.name}</div>
                    <div className="mt-3 flex items-center gap-3 text-xl">
                      <span className={`rounded-full px-4 py-1 font-bold ${p.ready ? "bg-emerald-500" : "bg-white/20"}`}>{p.ready ? "✓ Ready" : "Not ready"}</span>
                      <span className={p.connected ? "text-emerald-300" : "text-red-300"}>{p.connected ? "● connected" : "● reconnecting…"}</span>
                    </div>
                    <button onClick={() => hostAct("kick", { slot: i })} className="mt-3 text-sm text-white/60 underline">Remove player</button>
                  </>
                ) : (<div className="py-6 text-3xl font-bold text-white/50">📱 Waiting for a phone…</div>)}
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-black/40 p-4 text-center text-2xl">
          {view?.autoStartMs != null ? <b className="text-amber-300">Starting in {Math.ceil(view.autoStartMs / 1000)}…</b>
            : participating.filter(Boolean).length < limit ? `Waiting for ${limit} players to scan the QR code`
            : bothReady ? "Starting…" : "All players tap READY on their phone"}
          {participating.filter(Boolean).length === limit && !bothReady && <button className="ml-4 rounded-xl bg-amber-400 px-5 py-2 text-lg font-bold text-black" onClick={() => hostAct("start")}>Start anyway (Enter)</button>}
          {!lanesReady && <div className="text-base text-white/60">Loading the game…</div>}
        </div>

        <div className="grid grid-cols-2 gap-5">
          <div className="rounded-2xl bg-white/10 p-4">
            <div className="mb-2 text-xl font-bold">👥 Players</div>
            <div className="mb-3 flex gap-2">{[2, 3, 4].map((n) => <button key={n} onClick={() => hostAct("settings", { playerLimit: n })} className={`rounded-lg px-4 py-2 font-bold ${limit === n ? "bg-amber-400 text-black" : "bg-white/20"}`}>{n}</button>)}</div>
            <p className="mb-3 text-sm text-white/70">Choose player count before everyone joins. Remove occupied seats before lowering it.</p>
            <div className="mb-2 text-xl font-bold">🗣️ Language</div>
            <Seg value={view?.language ?? "family"} opts={[["family", "Familie (clean)"], ["spicy", "Amsterdams (spicy 🌶️)"]]} onChange={(v) => hostAct("settings", { language: v, prankLevel: view?.prankLevel })} />
            <div className="mt-4 text-xl font-bold">🗣️ Custom encouragement</div>
            <p className="text-sm text-white/70">Up to 10 phrases, 100 characters each. Spoken only in Amsterdams mode. Everyone in the room can see them; if neural voice is enabled they are sent to OpenRouter. Do not include secrets or personal data.</p>
            <div className="mt-2 flex gap-2"><input maxLength={100} value={phraseDraft} onChange={(e) => setPhraseDraft(e.target.value)} className="min-w-0 flex-1 rounded bg-black/50 p-2" placeholder="A cheeky encouraging phrase" /><button onClick={() => { const text = phraseDraft.trim(); if (text && (view?.customPhrases?.length ?? 0) < 10) { hostAct("settings", {customPhrases:[...(view?.customPhrases ?? []), text]}); setPhraseDraft(""); } }} className="rounded bg-white/20 px-3">Add</button></div>
            <div className="mt-2 text-sm">{(view?.customPhrases ?? []).map((text: string, i: number) => <div key={i} className="flex gap-2"><span className="flex-1 break-all">{text}</span><button onClick={() => hostAct("settings", {customPhrases:view.customPhrases.filter((_: string, j: number) => j !== i)})}>✕</button></div>)}</div>
            <div className="mb-2 mt-4 text-xl font-bold">😈 Pranks allowed</div>
            <Seg value={view?.prankLevel ?? "full"} opts={[["off", "Off"], ["mild", "Mild"], ["full", "Full"]]} onChange={(v) => hostAct("settings", { language: view?.language, prankLevel: v })} />
            <p className="mt-2 text-sm text-white/70">Each player can also lower pranks aimed at themselves on their phone. The gentlest setting wins.</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <div className="mb-2 flex items-center justify-between text-xl font-bold"><span>🔊 Sound</span><button className="rounded-lg bg-white/20 px-3 py-1 text-base" onClick={() => speak("a_lobby", true)}>Test voice</button></div>
            {([["music", "mm", "🎵 Music"], ["sfx", "ms", "💥 Effects"], ["voice", "mv", "🗣️ Voices"]] as const).map(([k, m, label]) => (
              <div key={k} className="mb-1 flex items-center gap-3 text-lg">
                <button onClick={() => applyMixer({ ...mixer, [m]: !mixer[m] })} className={`w-36 rounded-lg px-2 py-1 text-left ${mixer[m] ? "bg-red-600/80 line-through" : "bg-white/20"}`}>{label}</button>
                <input type="range" min={0} max={1} step={0.05} value={mixer[k]} onChange={(e) => applyMixer({ ...mixer, [k]: +e.target.value })} className="flex-1" />
              </div>
            ))}
            <label className="mt-2 flex items-center gap-2 text-base"><input type="checkbox" checked={neural} onChange={(e) => setNeural(e.target.checked)} disabled={!tts?.configured} />
              Neural Dutch voices {tts?.configured ? <span className="text-emerald-300">(OpenRouter configured)</span> : <span className="text-white/60">(not configured: using the browser voice + subtitles)</span>}</label>
            <div className="mt-3 rounded-lg bg-black/20 p-3">
              <label htmlFor="openrouter-key" className="block text-sm">OpenRouter API key (temporary)</label>
              <div className="mt-1 flex flex-wrap gap-2">
                <input id="openrouter-key" type="password" autoComplete="off" value={keyDraft} onChange={(e) => setKeyDraft(e.target.value)} className="min-w-0 flex-1 rounded bg-slate-800 p-2 text-sm" placeholder="Enter your OpenRouter key" />
                <button type="button" disabled={keyBusy || !keyDraft} onClick={() => saveKey()} className="rounded bg-white/20 px-3 py-1 disabled:opacity-50">Use key</button>
                <button type="button" disabled={keyBusy} onClick={() => saveKey(true)} className="rounded bg-white/20 px-3 py-1">Remove</button>
              </div>
              <p className="mt-1 text-xs text-white/70">Temporary demo key: kept in server memory for up to one hour. For a lasting key, set OPENROUTER_API_KEY in Render Environment; remove it there when finished. Anyone with the TV host session can use it.</p>
            </div>
            <label className="mt-2 block text-sm">Free voice model
              <select className="ml-2 rounded bg-slate-800 p-2" value={voiceModel} onChange={(e) => setVoiceModel(e.target.value)}>
                <option value="fish-audio/s3-pro:free">Fish Audio S3 Pro</option>
                <option value="fish-audio/s2.1-pro-free:free">Fish Audio S2.1 Pro</option>
                <option value="heygen/heygen-voice-1-turbo:free">HeyGen Voice Turbo</option>
              </select>
            </label>
            {voiceStatus && <p role="status" className="text-sm text-white/70">{voiceStatus}</p>}
            <p className="text-sm text-white/60">Keys: M music · N effects · V voices · F fullscreen</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white/10 p-4">
          <button className="text-xl font-bold" onClick={() => setShowHow(!showHow)}>📖 How scoring works {showHow ? "▾" : "▸"}</button>
          {showHow && (
            <div className="mt-2 grid grid-cols-2 gap-x-8 gap-y-1 text-lg leading-snug">
              <p>🌰 <b>Earn pepernoten:</b> pepernoot +{EARN.coin}, gift +{EARN.gift}, secret gift +{EARN.secret}, waffle iron +{EARN.wafel}, enemies +2 to +4, defuse a bomb +{EARN.defuse}, objectives +15 to +20.</p>
              <p>😈 <b>Spend them on mischief</b> (phone): every pepernoot spent is gone from your final score. Shields block pranks but cost too.</p>
              <p>🏁 <b>Finish bonus:</b> 1st +{RACE.FINISH_BONUS[0]}, 2nd +{RACE.FINISH_BONUS[1]}, 3rd +{RACE.FINISH_BONUS[2]}, 4th +{RACE.FINISH_BONUS[3]}. Not finished: up to +{RACE.DNF_PROGRESS_CREDIT} for distance run.</p>
              <p>⚖️ <b>Fair play:</b> after the first finisher, the remaining players have {RACE.FINISH_GRACE_MS / 1000}s. Finished players can send free vocal roasts, but no gameplay sabotage. Knocked out = −{RACE.KO_PENALTY} 🌰 and a checkpoint respawn. 25% behind? Earn ×{RACE.CATCHUP_MULT}.</p>
              <p>📶 <b>Phone drops?</b> The race pauses {RACE.DISCONNECT_PAUSE_MS / 1000}s for them to come back, then their score is locked.</p>
              <p>🥇 <b>Winner = highest final score</b> = pepernoten left + finish bonus (+ distance credit).</p>
            </div>
          )}
        </div>
        {stream !== "open" && <p className="text-red-300">Connecting to the game server… ({stream})</p>}
      </div>
    </div>
  );
}

function Seg({ value, opts, onChange }: { value: string; opts: [string, string][]; onChange: (v: string) => void }) {
  return <div className="flex overflow-hidden rounded-xl ring-2 ring-white/20">{opts.map(([v, l]) => <button key={v} onClick={() => onChange(v)} className={`flex-1 px-3 py-2 text-lg font-bold ${value === v ? "bg-amber-400 text-black" : "bg-black/30"}`}>{l}</button>)}</div>;
}

function Results({ view, hostAct, newRoom }: { view: RoomView; hostAct: (t: string) => any; newRoom: () => void }) {
  const res = view.results!;
  const winner = res.winnerSlot !== null ? res.players.find((p) => p.slot === res.winnerSlot) : null;
  const votes = view.players.filter(Boolean).map((p) => p?.rematch);
  return (
    <div className="fixed inset-0 z-30 overflow-auto bg-[#0d0720]/95 p-8">
      <div className="mx-auto max-w-5xl text-center">
        <div className="text-7xl">{res.draw ? "🤝" : "🏆"}</div>
        <h1 className="text-6xl font-black text-amber-300">{res.draw ? "Gelijkspel! It’s a draw" : `${winner?.name} wint!`}</h1>
        <p className="mt-2 text-xl text-violet-200">{REASONS[res.reason] ?? res.reason} · race time {fmtTime(res.durationMs)}</p>
        <div className="mt-8 grid grid-cols-2 gap-6">
          {res.players.map((r) => (
            <div key={r.slot} className="rounded-3xl border-4 p-6 text-left" style={{ borderColor: SLOT_COLOR[r.slot], background: SLOT_COLOR[r.slot] + "22" }}>
              <div className="flex items-center justify-between"><div className="text-3xl font-black">{CLASS_INFO[r.cls]?.icon} {r.name}</div><div className="text-2xl">{r.rank === 1 && res.draw ? "🤝" : (["🥇", "🥈", "🥉"][r.rank - 1] ?? `#${r.rank}`)}</div></div>
              <table className="mt-4 w-full text-xl">
                <tbody>
                  <Row l="🌰 Earned" v={`+${r.earned}`} /><Row l="😈 Spent on mischief" v={`−${r.spent}`} /><Row l="💫 Knock-out losses" v={`−${r.lost}`} />
                  <Row l="🏁 Finish bonus" v={r.finished ? `+${r.finishBonus}` : "—"} /><Row l="📏 Distance credit (didn’t finish)" v={r.finished ? "—" : `+${r.progressCredit}`} />
                  <tr className="border-t-2 border-white/30 text-3xl font-black text-amber-300"><td className="pt-2">Final score</td><td className="pt-2 text-right tabular-nums">{r.total}</td></tr>
                </tbody>
              </table>
              <div className="mt-3 text-base text-white/80">{r.finished ? `Finished in ${fmtTime(r.finishTimeMs ?? 0)}` : r.forfeited ? "Left the race" : `Reached ${Math.round(r.progress * 100)}% of the course`}{r.objectives.length ? ` · objectives: ${r.objectives.map((k) => OBJECTIVES[k]?.nl).join(", ")}` : ""}</div>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-col items-center gap-3">
          <p className="text-2xl">Rematch? All players tap <b className="text-amber-300">Rematch</b> on their phone {votes.map((v, i) => <span key={i}>{v ? "✅" : "⬜"} </span>)}</p>
          <div className="flex gap-4">
            <button onClick={() => hostAct("rematch")} className="rounded-2xl bg-amber-400 px-8 py-4 text-2xl font-black text-black">🔁 Back to lobby</button>
            <button onClick={newRoom} className="rounded-2xl bg-white/20 px-8 py-4 text-2xl font-bold">🆕 New room (new players)</button>
          </div>
        </div>
      </div>
    </div>
  );
}
function Row({ l, v }: { l: string; v: string }) { return <tr><td className="py-0.5 text-white/80">{l}</td><td className="py-0.5 text-right tabular-nums">{v}</td></tr>; }
