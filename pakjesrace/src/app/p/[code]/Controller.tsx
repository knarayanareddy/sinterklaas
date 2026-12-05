"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useRef, useState } from "react";
import { act, openStream, CLASS_INFO, fmtTime, type RoomView, type StreamStatus } from "@/lib/race/client";
import { POWERS, POWER_KINDS, RACE, type PowerKind } from "@/lib/race/config";

interface Creds { token: string; slot: number; name: string }
const POWER_UI = [["🌰", "Storm"], ["🔔", "Dash"], ["🥞", "Heal"], ["🪵", "Stomp"], ["🐟", "Haring"], ["💥", "ULT"]];
const SLOT_COLOR = ["#ff7a45", "#3fb6ff", "#a98bff", "#60d394"];
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* iOS has no vibration */ } };

export default function Controller({ code }: { code: string }) {
  const [stage, setStage] = useState<"boot" | "join" | "in">("boot");
  const [creds, setCreds] = useState<Creds | null>(null);
  const [view, setView] = useState<RoomView | null>(null);
  const [stream, setStream] = useState<StreamStatus>("connecting");
  const [name, setName] = useState("");
  const [cls, setCls] = useState("fietsenmaker");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: string } | null>(null);
  const [phraseDraft, setPhraseDraft] = useState("");
  const [targetSlot, setTargetSlot] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const [lat, setLat] = useState<number | null>(null);
  const [lastOk, setLastOk] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const [gain, setGain] = useState<{ id: number; amount: number; label: string } | null>(null);
  const [buying, setBuying] = useState<PowerKind | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [rotateHint, setRotateHint] = useState(true);
  const snapAt = useRef(Date.now());
  const credsRef = useRef<Creds | null>(null);
  credsRef.current = creds;
  const tRef = useRef<any>(null);

  const say = useCallback((text: string, tone = "info") => {
    setToast({ text, tone });
    if (tRef.current) clearTimeout(tRef.current);
    tRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  // ---------------------------------------------------------------- joining / resuming
  const join = useCallback(async (token?: string) => {
    setBusy(true); setErr("");
    try {
      const r = await fetch(`/api/race/rooms/${code}/join`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, cls, token }) });
      const j = await r.json();
      if (!r.ok) {
        if (token) { localStorage.removeItem(`race_player_${code}`); setStage("join"); setErr(j.error === "in_progress" ? "This race already started. Only the phones that joined can reconnect." : j.message || "Could not rejoin."); }
        else setErr(j.message || "Could not join.");
        return;
      }
      const c: Creds = { token: j.token, slot: j.slot, name: name || (JSON.parse(localStorage.getItem(`race_player_${code}`) || "{}").name ?? "") };
      localStorage.setItem(`race_player_${code}`, JSON.stringify(c));
      if (name) localStorage.setItem("race_last_name", name);
      setCreds(c); setStage("in");
    } catch { setErr("Network problem. Are you on the same Wi-Fi as the TV?"); }
    finally { setBusy(false); }
  }, [code, name, cls]);

  useEffect(() => {
    setName(localStorage.getItem("race_last_name") || "");
    try {
      const saved = JSON.parse(localStorage.getItem(`race_player_${code}`) || "null") as Creds | null;
      if (saved?.token) { setName(saved.name || ""); join(saved.token); return; }
    } catch { /* ignore */ }
    fetch(`/api/race/rooms/${code}`).then(async (r) => { if (!r.ok) setErr("Room not found. Check the code on the TV."); else { const j = await r.json(); if (!j.joinable) setErr(j.phase !== "lobby" ? "A race is already running in this room." : "This room is full."); } }).catch(() => setErr("Cannot reach the game. Same Wi-Fi as the TV?"));
    setStage("join");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // ---------------------------------------------------------------- stream
  useEffect(() => {
    if (stage !== "in" || !creds) return;
    const st = openStream({
      code, role: "player", token: creds.token, onStatus: (s) => { setStream(s); if (s === "denied") { localStorage.removeItem(`race_player_${code}`); setCreds(null); setStage("join"); setErr("You were removed from this room. Join again."); } },
      on: {
        snapshot: (v: RoomView) => { snapAt.current = Date.now(); setLastOk(Date.now()); setView(v); },
        notice: (d: any) => { say(d.text, d.tone); buzz(d.tone === "bad" ? [90, 50, 90] : 40); setFlash(d.tone); setTimeout(() => setFlash(null), 600); },
        gain: (d: any) => { setGain({ id: Date.now(), amount: d.amount, label: d.label }); if (d.amount > 0) buzz(12); },
        finish: (d: any) => { if (d.slot === credsRef.current?.slot) buzz([60, 40, 60, 40, 200]); },
      },
    });
    return () => st.close();
  }, [stage, creds, code, say]);

  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(iv); }, []);
  useEffect(() => { if (gain) { const t = setTimeout(() => setGain(null), 1400); return () => clearTimeout(t); } }, [gain]);

  // ---------------------------------------------------------------- input: edge-triggered state + tap counters
  const base = useRef(Math.floor((Date.now() - 1.7e12) / 1000));
  const inp = useRef({ l: false, r: false, jh: false, ah: false, jc: base.current, ac: base.current, pc: [0, 1, 2, 3, 4, 5].map(() => base.current) });
  const inflight = useRef(false);
  const dirty = useRef(false);
  const flush = useCallback(async () => {
    const c = credsRef.current; if (!c) return;
    if (inflight.current) { dirty.current = true; return; }
    inflight.current = true; dirty.current = false;
    const t0 = performance.now();
    const r = await act(code, c.token, "input", { s: inp.current }, 2500);
    inflight.current = false;
    if (r.status === 200) { setLat((l) => (l == null ? performance.now() - t0 : l * 0.7 + (performance.now() - t0) * 0.3)); setLastOk(Date.now()); }
    if (r.status === 403) { localStorage.removeItem(`race_player_${code}`); setCreds(null); setStage("join"); setErr("Session expired. Join again."); return; }
    if (dirty.current) flush();
  }, [code]);
  const setHold = useCallback((k: "l" | "r" | "jh" | "ah", v: boolean) => {
    if (inp.current[k] === v) return;
    inp.current = { ...inp.current, [k]: v };
    if (k === "l" && v) inp.current.r = false; if (k === "r" && v) inp.current.l = false;
    flush();
  }, [flush]);
  const tap = useCallback((k: "jc" | "ac" | number) => {
    if (typeof k === "number") { const pc = inp.current.pc.slice(); pc[k]++; inp.current = { ...inp.current, pc }; }
    else inp.current = { ...inp.current, [k]: inp.current[k] + 1 };
    buzz(10); flush();
  }, [flush]);
  const releaseAll = useCallback(() => { inp.current = { ...inp.current, l: false, r: false, jh: false, ah: false }; flush(); }, [flush]);

  useEffect(() => {
    if (stage !== "in") return;
    // heartbeat: repeats the held state (the TV lets go of any button it hasn't heard about for ~1 s) and proves we're alive
    const hb = setInterval(() => flush(), 250);
    const off = () => releaseAll();
    const vis = () => { if (document.visibilityState !== "visible") off(); };
    window.addEventListener("blur", off); window.addEventListener("pagehide", off); document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(hb); window.removeEventListener("blur", off); window.removeEventListener("pagehide", off); document.removeEventListener("visibilitychange", vis); };
  }, [stage, flush, releaseAll]);

  // keep the screen awake while racing (needs HTTPS or localhost; silently skipped otherwise)
  const phase = view?.phase;
  useEffect(() => {
    if (phase !== "playing" && phase !== "countdown") return;
    let lock: any = null;
    const get = async () => { try { lock = await (navigator as any).wakeLock?.request("screen"); } catch { /* unsupported */ } };
    get();
    const re = () => { if (document.visibilityState === "visible") get(); };
    document.addEventListener("visibilitychange", re);
    return () => { document.removeEventListener("visibilitychange", re); try { lock?.release(); } catch { /* ignore */ } };
  }, [phase]);

  const send = async (type: string, payload: Record<string, unknown> = {}) => { const c = credsRef.current; if (!c) return null; const r = await act(code, c.token, type, payload); if (r.status === 200) setLastOk(Date.now()); return r; };

  const buy = async (kind: PowerKind) => {
    if (buying) return;
    setBuying(kind);
    const r = await send("buy", { kind, req: rid(), ...(targetSlot !== null ? { targetSlot } : {}) });
    setBuying(null);
    if (!r || r.status !== 200) { say("Not sent: connection problem. Try again.", "bad"); return; }
    const b = r.body as any;
    if (b.ok) { say(`✓ ${b.message}`, b.status === "blocked" ? "info" : "good"); buzz(b.status === "applied" ? [30, 30, 30] : 25); setMenu(false); }
    else { say(`✗ ${b.message}`, "bad"); buzz(120); }
  };

  const me = creds && view ? view.players[creds.slot] : null;
  const rivals = creds && view ? view.players.filter((p) => p && p.slot !== creds.slot) : [];
  const rival = rivals.find((p) => p?.slot === targetSlot) ?? (rivals.length === 1 ? rivals[0] : null);
  const online = stream === "open" && now - lastOk < 6000;
  const sinceSnap = (now - snapAt.current) / 1000;

  // ---------------------------------------------------------------- screens
  if (stage === "boot") return <Shell><p className="m-auto text-2xl">Verbinden…</p></Shell>;

  if (stage === "join") {
    return (
      <Shell scroll>
        <div className="mx-auto w-full max-w-md p-5">
          <h1 className="text-center text-4xl font-black text-amber-300">🎅 Pakjesrace</h1>
          <p className="text-center text-violet-200">Room <b className="font-mono text-2xl tracking-widest text-white">{code.toUpperCase()}</b></p>
          <label className="mt-5 block text-lg font-bold">Your nickname</label>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={RACE.NAME_MAX} autoComplete="off" autoCapitalize="words" placeholder="e.g. Sinterkees" className="mt-1 w-full rounded-xl bg-white/10 px-4 py-3 text-2xl outline-none ring-2 ring-white/20 focus:ring-amber-300" />
          <label className="mt-5 block text-lg font-bold">Pick your hero</label>
          <div className="mt-1 grid gap-2">
            {Object.entries(CLASS_INFO).map(([id, c]) => (
              <button key={id} onClick={() => setCls(id)} className={`flex items-center gap-3 rounded-2xl p-3 text-left ring-2 ${cls === id ? "bg-white/20 ring-amber-300" : "bg-white/5 ring-white/10"}`}>
                <span className="text-4xl">{c.icon}</span><span><b className="text-xl" style={{ color: c.color }}>{c.name}</b><br /><span className="text-sm text-white/70">{c.en}: {c.blurb}</span></span>
              </button>
            ))}
          </div>
          {err && <p className="mt-4 rounded-xl bg-red-600/80 p-3 text-center">{err}</p>}
          <button disabled={busy || !name.trim()} onClick={() => join()} className="mt-5 w-full rounded-2xl bg-amber-400 py-4 text-2xl font-black text-black disabled:opacity-40">{busy ? "Joining…" : "Join the race 🚲"}</button>
          <p className="mt-4 text-center text-sm text-white/60">No app needed. Keep this page open; if your phone sleeps you can come back to the same character.</p>
        </div>
      </Shell>
    );
  }

  const header = (
    <div className="flex items-center gap-2 px-3 py-1.5 text-sm" style={{ background: SLOT_COLOR[creds?.slot ?? 0] + "55" }}>
      <span className={`h-3 w-3 shrink-0 rounded-full ${online ? "bg-emerald-400" : "animate-pulse bg-red-500"}`} />
      <b className="min-w-0 truncate">{me?.name ?? creds?.name}</b>
      <span className="text-white/60">{online ? (lat ? `${Math.round(lat)} ms` : "online") : stream === "open" ? "weak signal…" : "reconnecting…"}</span>
      <span className="ml-auto text-lg font-black tabular-nums text-amber-300">🌰 {me?.balance ?? 0}</span>
      <span className="text-white/70">score {me?.score ?? 0}</span>
      <button className="rounded bg-white/15 px-2 py-0.5" onClick={() => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().then(() => (screen.orientation as any)?.lock?.("landscape")).catch(() => {}); }} aria-label="fullscreen">⛶</button>
    </div>
  );

  if (!view || !me) return <Shell>{header}<p className="m-auto text-xl">Waiting for the TV…</p></Shell>;

  // ---- lobby
  if (view.phase === "lobby") {
    return (
      <Shell scroll>{header}
        <div className="mx-auto w-full max-w-md p-5 text-center">
          <div className="text-6xl">{CLASS_INFO[me.cls]?.icon}</div>
          <h2 className="text-3xl font-black">{me.name}</h2>
          <p className="text-violet-200">{CLASS_INFO[me.cls]?.name}</p>
          <p className="mt-3 text-white/70">{rivals.length ? `Rivals: ${rivals.map((p) => `${p?.name}${p?.ready ? " ✓" : ""}`).join(", ")}` : "Waiting for other players to scan the QR code…"}</p>
          <p className="mt-1 text-sm text-white/60">Language: {view.language === "spicy" ? "Amsterdams 🌶️" : "Familie"} · Pranks on TV: {view.prankLevel}</p>
          <button onClick={() => send("ready", { v: !me.ready })} className={`mt-5 w-full rounded-3xl py-6 text-4xl font-black ${me.ready ? "bg-emerald-500" : "bg-amber-400 text-black"}`}>{me.ready ? "✓ READY (tap to undo)" : "I'M READY"}</button>
          {view.autoStartMs != null && <p className="mt-3 text-2xl font-bold text-amber-300">Starting in {Math.ceil(view.autoStartMs / 1000)}…</p>}
          <div className="mt-5 rounded-xl bg-white/10 p-3 text-left">
            <label className="font-bold">Add a cheeky encouragement</label>
            <p className="text-xs text-white/70">Only spoken in Amsterdams mode. Shared with the room and, if enabled, OpenRouter. No secrets or personal information. Up to 100 characters.</p>
            <input value={phraseDraft} maxLength={100} onChange={(e) => setPhraseDraft(e.target.value)} className="mt-2 w-full rounded bg-black/50 p-2" placeholder="Your phrase" />
            <button onClick={async () => { const r = await send("phrase", {text:phraseDraft.trim()}); if (r?.body.ok) { setPhraseDraft(""); say("Phrase added!", "good"); } else say("Could not add phrase (maximum 10, no duplicates).", "bad"); }} className="mt-2 rounded bg-white/20 px-4 py-2">Add phrase</button>
            <div className="mt-2 text-sm">{view.customPhrases.map((p, i) => <div key={i}>{p}</div>)}</div>
          </div>
          <div className="mt-6 text-left">
            <div className="font-bold">😇 Pranks aimed at me</div>
            <div className="mt-1 flex overflow-hidden rounded-xl ring-2 ring-white/20">
              {(["full", "mild", "off"] as const).map((l) => <button key={l} onClick={() => send("profile", { prank: l })} className={`flex-1 py-3 text-lg font-bold ${me.prank === l ? "bg-amber-400 text-black" : "bg-black/30"}`}>{l === "full" ? "Full" : l === "mild" ? "Mild" : "None"}</button>)}
            </div>
            <p className="mt-1 text-sm text-white/60">Mild = shorter, softer pranks. None = rivals can’t prank you (you can still earn and race).</p>
          </div>
          <div className="mt-5 text-left">
            <div className="font-bold">Change hero</div>
            <div className="mt-1 grid grid-cols-3 gap-2">{Object.entries(CLASS_INFO).map(([id, c]) => <button key={id} onClick={() => send("profile", { cls: id })} className={`rounded-xl p-2 text-center ring-2 ${me.cls === id ? "bg-white/20 ring-amber-300" : "bg-white/5 ring-white/10"}`}><div className="text-3xl">{c.icon}</div><div className="text-xs">{c.name}</div></button>)}</div>
          </div>
          {!online && <p className="mt-4 rounded-lg bg-red-600/80 p-2">Connection lost. Reconnecting automatically…</p>}
        </div>
      </Shell>
    );
  }

  // ---- results
  if (view.phase === "results" && view.results) {
    const mine = view.results.players.find((p) => p.slot === creds!.slot)!;
    const won = view.results.winnerSlot === creds!.slot;
    return (
      <Shell scroll>{header}
        <div className="mx-auto w-full max-w-md p-5 text-center">
          <div className="text-7xl">{view.results.draw && mine.rank === 1 ? "🤝" : won ? "🏆" : `#${mine.rank}`}</div>
          <h2 className="text-4xl font-black text-amber-300">{view.results.draw && mine.rank === 1 ? "Gelijkspel!" : won ? "Je wint!" : "Volgende keer beter!"}</h2>
          <p className="mt-2 text-6xl font-black tabular-nums">{mine.total}</p><p className="text-white/70">final score</p>
          <p className="mt-2 text-sm text-white/70">🌰 {mine.balance} left · 🏁 +{mine.finishBonus + mine.progressCredit} · spent on pranks {mine.spent}</p>
          <button onClick={() => send("ready", { v: !me.rematch })} className={`mt-6 w-full rounded-3xl py-6 text-4xl font-black ${me.rematch ? "bg-emerald-500" : "bg-amber-400 text-black"}`}>{me.rematch ? "✓ Waiting for players…" : "🔁 REMATCH"}</button>
        </div>
      </Shell>
    );
  }

  // ---- controller (countdown / playing)
  const paused = !!view.pause;
  const live = (view.phase === "playing" || view.phase === "practice") && !paused;
  const v = me.vitals;
  const cdLeft = (i: number) => Math.max(0, (v.cds[i] ?? 0) - sinceSnap);
  const whyNot = (k: PowerKind): string | null => {
    const d = POWERS[k];
    const freeRoast = me.finished && k === "roast";
    if (view.phase === "practice") return "Available when race starts";
    if (me.finished && !freeRoast) return "You finished 🏁";
    if (!freeRoast && me.cooldowns[k] > 0) return `⏱ ${Math.ceil(me.cooldowns[k] / 1000)}s`;
    if (!freeRoast && d.type === "sabotage" && me.prankCooldownMs > 0) return `⏱ ${Math.ceil(me.prankCooldownMs / 1000)}s`;
    if (!freeRoast && me.balance < d.cost) return `Need ${d.cost - me.balance} more 🌰`;
    if (d.type === "sabotage") {
      if (!rival) return rivals.length ? "Choose a rival" : "No rival";
      if (rival.finished) return "Rival finished";
      if (rival.effectivePrank === "off") return "Rival: pranks off";
      if (!freeRoast && rival.mercyMs > 0) return `Rival recovering ${Math.ceil(rival.mercyMs / 1000)}s`;
    }
    if (k === "shield" && me.shieldMs > 0) return "Already active";
    return null;
  };

  const pad = <MovePad onL={(x) => setHold("l", x)} onR={(x) => setHold("r", x)} />;
  const buttons = (
    <div className="flex h-full w-full items-stretch gap-2">
      <HoldBtn className="flex-1 bg-sky-500/80 text-3xl" onDown={() => { setHold("jh", true); tap("jc"); }} onUp={() => setHold("jh", false)}>⬆<small className="block text-sm">JUMP</small></HoldBtn>
      <HoldBtn className="flex-1 bg-red-500/80 text-3xl" onDown={() => { setHold("ah", true); tap("ac"); }} onUp={() => setHold("ah", false)}>⚔<small className="block text-sm">HIT</small></HoldBtn>
    </div>
  );

  return (
    <Shell>
      {header}
      <div className="flex h-1.5 gap-px"><div className="bg-red-500" style={{ width: `${(v.hp / v.maxhp) * 50}%` }} /><div className="bg-blue-500" style={{ width: `${(v.mp / v.maxmp) * 50}%` }} /></div>
      <div className="relative h-1 bg-white/10"><div className="h-full bg-amber-300" style={{ width: `${(me.finished ? 1 : me.progress) * 100}%` }} /></div>
      {toast && <div className={`pointer-events-none absolute inset-x-3 top-14 z-30 rounded-xl px-4 py-3 text-center text-lg font-bold shadow-xl ${toast.tone === "bad" ? "bg-red-600" : toast.tone === "good" ? "bg-emerald-600" : "bg-slate-700"}`}>{toast.text}</div>}
      {gain && <div key={gain.id} className="pointer-events-none absolute right-16 top-9 z-30 animate-bounce text-2xl font-black text-amber-300 drop-shadow">{gain.amount > 0 ? "+" : ""}{gain.amount} 🌰</div>}
      {flash && <div className={`pointer-events-none absolute inset-0 z-20 ${flash === "bad" ? "bg-red-500/30" : "bg-sky-400/25"}`} />}
      {(paused || view.phase === "countdown") && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/70 p-6 text-center">
          {paused ? (<><div className="text-5xl">⏸</div><p className="mt-2 text-2xl font-bold">Race paused</p><p className="text-lg text-amber-200">{view.pause!.reason === "host" ? "Waiting for the TV…" : view.pause!.slot === creds!.slot ? "Your connection dropped. Hang on!" : `Waiting for ${view.players[view.pause!.slot ?? -1]?.name ?? "player"}…`}</p></>)
            : (<><p className="text-8xl font-black text-amber-300">{Math.max(1, Math.ceil((view.countdownMs ?? 0) / 1000))}</p><p className="text-xl">Look at the TV!</p></>)}
        </div>
      )}
      {view.phase === "practice" && <div className="bg-violet-700 py-1 text-center font-bold">Practice {Math.ceil((view.practiceMs ?? 0) / 1000)}s — try controls! Race resets afterwards.</div>}
      {me.finished && <div className="bg-emerald-600/80 py-1 text-center font-bold">🏁 Finished #{me.finishRank}! Free vocal roasts are available in Mischief.{view.graceLeftMs != null ? ` (${fmtTime(view.graceLeftMs)} left for runners)` : ""}</div>}
      {rotateHint && <button onClick={() => setRotateHint(false)} className="hidden bg-sky-900/80 py-1 text-xs portrait:block">💡 Tip: turn your phone sideways for bigger buttons (tap to hide)</button>}

      <div className="flex min-h-0 flex-1 gap-2 p-2 portrait:flex-col landscape:flex-row">
        <div className="min-h-0 flex-1 landscape:order-2">
          {!menu ? (
            <div className="flex h-full flex-col gap-2">
              <div className="grid flex-1 grid-cols-3 gap-2">
                {POWER_UI.map(([icon, label], i) => {
                  const cd = cdLeft(i), lowMp = v.mp < 8 && i > 0;
                  return <TapBtn key={i} disabled={!live} onTap={() => tap(i)} className="bg-violet-700/70" >
                    <span className="text-3xl">{icon}</span><span className="text-xs font-bold">{label}</span>
                    {cd > 0.05 && <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/65 text-2xl font-black">{cd.toFixed(1)}</span>}
                    {lowMp && cd <= 0.05 && <span className="absolute right-1 top-1 text-xs">💧</span>}
                  </TapBtn>;
                })}
              </div>
              <button onClick={() => { releaseAll(); setMenu(true); }} className="rounded-2xl bg-gradient-to-r from-fuchsia-600 to-red-600 py-3 text-2xl font-black shadow-lg active:scale-95">😈 MISCHIEF <span className="text-amber-200">🌰 {me.balance}</span></button>
            </div>
          ) : (
            <div className="flex h-full flex-col gap-1.5">
              <div className="flex items-center justify-between"><b className="text-lg">😈 Mischief <span className="text-amber-300">🌰 {me.balance}</span></b><button onClick={() => setMenu(false)} className="rounded-lg bg-white/20 px-3 py-1 font-bold">← Back</button></div>
              <p className="text-xs text-white/60">The race keeps running. Costs come off your final score.</p>
              {rivals.length > 1 && <div className="flex flex-wrap gap-1 text-sm"><span>Target:</span>{rivals.map((p) => p && <button key={p.slot} onClick={() => setTargetSlot(p.slot)} className={`rounded px-2 py-1 ${targetSlot === p.slot ? "bg-amber-400 text-black" : "bg-white/20"}`}>{p.name}</button>)}</div>}
              <div className="grid flex-1 grid-cols-2 gap-1.5 overflow-auto landscape:grid-cols-2">
                {POWER_KINDS.map((k) => {
                  const d = POWERS[k], why = whyNot(k);
                  return (
                    <button key={k} disabled={!!why || !live || !!buying} onClick={() => buy(k)} className={`relative rounded-xl p-2 text-left ring-2 ${d.type === "defence" ? "bg-sky-800/60 ring-sky-400/50" : "bg-red-900/50 ring-red-400/40"} disabled:opacity-45`}>
                      <div className="flex items-center justify-between"><span className="text-2xl">{d.icon}</span><span className="rounded-full bg-black/50 px-2 text-sm font-bold text-amber-300">{me.finished && k === "roast" ? "FREE" : `🌰 ${d.cost}`}</span></div>
                      <div className="text-sm font-bold leading-tight">{d.nl}</div><div className="text-[11px] leading-tight text-white/70">{d.en}</div>
                      <div className="mt-0.5 text-[10px] leading-tight text-white/60">{me.finished && k === "roast" ? "Free vocal insult only; no mana drain." : d.blurb}</div>
                      {d.counter && <div className="text-[10px] leading-tight text-sky-200">Counter: {d.counter}</div>}
                      {why && <div className="absolute inset-x-0 bottom-0 rounded-b-xl bg-black/70 px-1 text-center text-[11px] font-bold text-amber-200">{why}</div>}
                      {buying === k && <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/60 text-lg">sending…</div>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <div className="flex gap-2 portrait:h-[36%] landscape:contents">
          <div className="flex-1 landscape:order-1 landscape:flex-none landscape:basis-[28%]">{pad}</div>
          <div className="flex-1 landscape:order-3 landscape:flex-none landscape:basis-[28%]">{buttons}</div>
        </div>
      </div>
      {!online && <div className="bg-red-600 py-1 text-center text-sm font-bold">Connection weak: reconnecting… (your character is safe)</div>}
    </Shell>
  );
}

function Shell({ children, scroll }: { children: React.ReactNode; scroll?: boolean }) {
  return (
    <div className={`fixed inset-0 flex flex-col bg-[radial-gradient(ellipse_at_top,#2d1458,#120a24_70%)] text-white select-none ${scroll ? "overflow-y-auto" : "overflow-hidden"}`}
      style={{ touchAction: scroll ? "pan-y" : "none", WebkitTouchCallout: "none", WebkitUserSelect: "none", paddingLeft: "env(safe-area-inset-left)", paddingRight: "env(safe-area-inset-right)", paddingBottom: "env(safe-area-inset-bottom)" }}
      onContextMenu={(e) => e.preventDefault()}>
      {children}
    </div>
  );
}

/** Press-and-hold button: always releases on up / cancel / lost capture, so a finger sliding off or a system gesture can't leave it stuck. */
function HoldBtn({ onDown, onUp, className, children }: { onDown: () => void; onUp: () => void; className: string; children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  const active = useRef(false);
  const end = () => { if (!active.current) return; active.current = false; setOn(false); onUp(); };
  return (
    <button type="button" className={`${className} rounded-3xl font-black shadow-lg ${on ? "scale-95 brightness-125" : ""}`} style={{ touchAction: "none" }}
      onPointerDown={(e) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } if (active.current) return; active.current = true; setOn(true); onDown(); }}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onContextMenu={(e) => e.preventDefault()}>{children}</button>
  );
}

function TapBtn({ onTap, className, children, disabled }: { onTap: () => void; className: string; children: React.ReactNode; disabled?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <button type="button" disabled={disabled} className={`${className} relative flex flex-col items-center justify-center rounded-2xl font-bold shadow ${on ? "scale-90 bg-violet-400" : ""} disabled:opacity-40`} style={{ touchAction: "none" }}
      onPointerDown={(e) => { e.preventDefault(); setOn(true); setTimeout(() => setOn(false), 140); onTap(); }}>{children}</button>
  );
}

/** One wide pad: slide the thumb left/right without lifting. Release / cancel / lost capture = stop. */
function MovePad({ onL, onR }: { onL: (v: boolean) => void; onR: (v: boolean) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const [dir, setDir] = useState<-1 | 0 | 1>(0);
  const pid = useRef<number | null>(null);
  const apply = (x: number) => {
    const r = el.current!.getBoundingClientRect();
    const f = (x - r.left) / r.width;
    const d = f < 0.42 ? -1 : f > 0.58 ? 1 : 0;
    setDir(d); onL(d === -1); onR(d === 1);
  };
  const end = () => { if (pid.current === null) return; pid.current = null; setDir(0); onL(false); onR(false); };
  return (
    <div ref={el} className="relative flex h-full w-full items-center justify-between overflow-hidden rounded-3xl bg-white/10 px-4 text-5xl ring-2 ring-white/20" style={{ touchAction: "none" }}
      onPointerDown={(e) => { e.preventDefault(); if (pid.current !== null) return; pid.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } apply(e.clientX); }}
      onPointerMove={(e) => { if (pid.current === e.pointerId) apply(e.clientX); }}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onContextMenu={(e) => e.preventDefault()}>
      <div className={`absolute inset-y-0 left-0 w-[42%] ${dir === -1 ? "bg-amber-300/40" : ""}`} /><div className={`absolute inset-y-0 right-0 w-[42%] ${dir === 1 ? "bg-amber-300/40" : ""}`} />
      <span className="relative">◀</span><span className="relative text-sm text-white/50">slide</span><span className="relative">▶</span>
    </div>
  );
}
