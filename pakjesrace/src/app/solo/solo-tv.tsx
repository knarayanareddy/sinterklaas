"use client";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { act, openStream } from "@/lib/race/client";

type Session = {code:string; hostToken:string; joinUrl:string};
type Held = Record<string, boolean>;
const KEY: Record<string,string> = {left:"ArrowLeft",right:"ArrowRight",down:"ArrowDown",jump:"Space",attack:"KeyJ"};
const TAP: Record<string,string> = {interact:"KeyE",p1:"Digit1",p2:"Digit2",p3:"Digit3",p4:"Digit4",p5:"Digit5",p6:"Digit6",potion1:"KeyZ",potion2:"KeyX",potion3:"KeyV",pause:"Escape",quests:"KeyQ",codex:"KeyC",close:"Escape"};
const CLICK: Record<string,string> = {settings:"#btn-settings",help:"#btn-help", "settings-back":"#btn-settings-back", "help-back":"#btn-help-back", "class-back":"#btn-class-back", quit:"#btn-quit", "ending-continue":"#btn-ending-cont", "ending-quit":"#btn-ending-quit", new:"#btn-new",continue:"#btn-continue",start:"#btn-class-go",resume:"#btn-resume","class-bike":'.ccard[data-cls="fietsenmaker"]',"class-wizard":'.ccard[data-cls="tovenaar"]',"class-herring":'.ccard[data-cls="haring"]'};
export default function SoloTV() {
  const [session,setSession] = useState<Session|null>(null);
  const [qr,setQr] = useState(""); const [status,setStatus] = useState("Starting…");
  const [connected,setConnected] = useState(false); const [voice,setVoice] = useState(false);
  const [configured,setConfigured] = useState(false); const [model,setModel] = useState("fish-audio/s3-pro:free");
  const frame = useRef<HTMLIFrameElement>(null), sess = useRef<Session|null>(null), voiceRef = useRef(false), modelRef = useRef(model);
  const held = useRef<Held>({}), lastInput = useRef(0), voiceBusy = useRef(false);
  sess.current=session; voiceRef.current=voice; modelRef.current=model;
  const applyHeld = (next: Held) => {
    const w = frame.current?.contentWindow; if (!w) return;
    for (const [key,code] of Object.entries(KEY)) {
      const old = !!held.current[key], value = !!next[key];
      if (old !== value) w.dispatchEvent(new KeyboardEvent(value ? "keydown" : "keyup", {code, key:code, bubbles:true}));
    }
    held.current={...next};
  };
  const handle = (d: {kind:string; value:unknown}) => {
    const w=frame.current?.contentWindow; if (!w) return;
    if (d.kind === "held" && d.value && typeof d.value === "object") { lastInput.current=Date.now(); applyHeld(d.value as Held); return; }
    if (d.kind !== "tap" || typeof d.value !== "string") return;
    const code=TAP[d.value];
    if (code) { w.dispatchEvent(new KeyboardEvent("keydown", {code,key:code,bubbles:true})); w.dispatchEvent(new KeyboardEvent("keyup", {code,key:code,bubbles:true})); return; }
    const selector=CLICK[d.value];
    if (selector) (w.document.querySelector(selector) as HTMLElement|null)?.click();
  };
  useEffect(() => {
    let dead=false;
    (async () => {
      try {
        let s: Session|null=null;
        try { s=JSON.parse(sessionStorage.getItem("solo_host") || "null"); if(s && !(await fetch(`/api/race/rooms/${s.code}`)).ok) s=null; } catch { s=null; }
        if(!s) { const r=await fetch("/api/race/rooms",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"solo"})}); if(!r.ok) throw Error("Could not create a controller room."); s=await r.json(); sessionStorage.setItem("solo_host",JSON.stringify(s)); }
        if(!dead && s) { setSession(s); setQr(await QRCode.toDataURL(s.joinUrl,{width:320,margin:1})); }
        const t=await fetch("/api/race/tts").then(r=>r.json()); if(!dead) {setConfigured(!!t.configured);setVoice(!!t.configured);}
      } catch(e) { if(!dead) setStatus((e as Error).message); }
    })(); return () => {dead=true;};
  },[]);
  useEffect(() => {
    if(!session) return;
    const stream=openStream({code:session.code,role:"host",token:session.hostToken,onStatus:s=>setStatus(s === "open" ? "TV connected" : `TV connection: ${s}`),on:{soloInput:handle,snapshot:(v:any)=>setConnected(!!v.players?.[0]?.connected)}});
    const timer=setInterval(()=>{ void act(session.code,session.hostToken,"ping"); if(Date.now()-lastInput.current>1100 && Object.values(held.current).some(Boolean)) applyHeld({}); },500);
    return ()=>{stream.close();clearInterval(timer);applyHeld({});};
  },[session]); // callbacks only use refs
  const attachVoice = () => {
    const w=frame.current?.contentWindow as any; const pg=w?.PG; if(!pg?.tts || pg.tts.__soloVoice) return;
    const original=pg.tts.speak.bind(pg.tts); pg.tts.__soloVoice=true;
    pg.tts.speak=(text:string,who:string,pri:number) => {
      if(!voiceRef.current || !sess.current || !pg.tts.enabled || pg.audio.muted || pg.audio.mute.voice) return original(text,who,pri);
      if (voiceBusy.current) return false;
      voiceBusy.current=true;
      const current=sess.current;
      void (async()=>{ try {
        const r=await fetch("/api/solo/voice",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({room:current.code,token:current.hostToken,text,model:modelRef.current,spicy:!!pg.settings.spicy}),signal:AbortSignal.timeout(15000)});
        if(r.status===200 && await pg.audio.playVoiceBytes(await r.arrayBuffer())) return;
      } catch { /* browser fallback */ } finally { voiceBusy.current=false; } original(text,who,pri); })();
      return true;
    };
  };
  return <main className="min-h-screen bg-[#130b25] p-3 text-white">
    <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-4 rounded-xl bg-white/10 p-3">
      <div><h1 className="text-xl font-bold">Solo adventure · phone controller</h1><p className="text-sm">{status} · {connected ? "Phone connected" : "Scan to connect one phone"}</p></div>
      {qr && <img src={qr} alt="Scan to open the solo phone controller" width={110} height={110} />}
      <div className="max-w-sm break-all text-sm">{session?.joinUrl}<br/><button className="underline" onClick={()=>{sessionStorage.removeItem("solo_host"); window.location.reload();}}>New pairing</button><br/>If the QR points to localhost, set PUBLIC_BASE_URL on the server.</div>
      <div className="ml-auto text-sm"><label><input type="checkbox" checked={voice} disabled={!configured} onChange={e=>setVoice(e.target.checked)} /> OpenRouter voice {configured ? "configured" : "(set OPENROUTER_API_KEY on server)"}</label><br/>
        <select className="mt-1 rounded bg-slate-800 p-2" value={model} onChange={e=>setModel(e.target.value)}><option value="fish-audio/s3-pro:free">Fish S3 Pro (free)</option><option value="fish-audio/s2.1-pro-free:free">Fish S2.1 (free)</option><option value="heygen/heygen-voice-1-turbo:free">HeyGen Turbo (free)</option></select>
        <p className="max-w-xs text-xs text-white/60">Known solo phrases use OpenRouter; other dialogue uses browser speech. Enable sound in the game.</p></div>
    </div>
    <iframe ref={frame} title="Solo adventure" src="/game/index.html" onLoad={attachVoice} className="mx-auto mt-3 block aspect-video w-full max-w-[1600px] rounded-xl border-0 bg-black" allow="autoplay" />
    <p className="mx-auto max-w-[1600px] py-2 text-sm text-white/70">Tap inside the game on the TV once to unlock sound. The original keyboard and local saves still work. Phone controllers can navigate the main game and pause menus.</p>
  </main>;
}
