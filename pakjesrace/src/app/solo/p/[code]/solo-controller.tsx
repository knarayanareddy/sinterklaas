"use client";
import {useEffect,useRef,useState} from "react";
import {act, openStream} from "@/lib/race/client";
export default function SoloController({code}:{code:string}) {
  const [token,setToken]=useState(""); const [status,setStatus]=useState("Connecting…");
  const keys=useRef<Record<string,boolean>>({}); const tokenRef=useRef(""); tokenRef.current=token;
  useEffect(()=>{let dead=false; (async()=>{try {
    const saved=localStorage.getItem(`solo-phone-${code}`);
    const r=await fetch(`/api/race/rooms/${code}/join`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:"Player",cls:"fietsenmaker",token:saved || undefined})});
    const b=await r.json(); if(!r.ok) throw Error(b.message || "Could not join");
    if(!dead){localStorage.setItem(`solo-phone-${code}`,b.token);setToken(b.token);}
  }catch(e){if(!dead)setStatus((e as Error).message);}})();return()=>{dead=true;};},[code]);
  useEffect(()=>{if(!token)return;
    const send=()=>{void act(code,token,"solo",{kind:"held",value:keys.current});};
    const stream=openStream({code,role:"player",token,on:{},onStatus:s=>setStatus(s === "open" ? "Connected" : `Connection: ${s}`)});
    const timer=setInterval(send,250);
    const release=()=>{keys.current={};send();};
    window.addEventListener("blur",release);document.addEventListener("visibilitychange",release);
    return()=>{release();clearInterval(timer);stream.close();window.removeEventListener("blur",release);document.removeEventListener("visibilitychange",release);};
  },[code,token]);
  const tap=(value:string)=>{if(tokenRef.current) void act(code,tokenRef.current,"solo",{kind:"tap",value});};
  const hold=(id:string,label:string)=> <button className="touch-none select-none rounded-2xl bg-indigo-600 p-4 text-xl font-bold active:bg-indigo-400" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);keys.current={...keys.current,[id]:true};void act(code,tokenRef.current,"solo",{kind:"held",value:keys.current});}} onPointerUp={()=>{keys.current={...keys.current,[id]:false};void act(code,tokenRef.current,"solo",{kind:"held",value:keys.current});}} onPointerCancel={()=>{keys.current={...keys.current,[id]:false};}}>{label}</button>;
  const button=(id:string,label:string)=> <button onClick={()=>tap(id)} className="rounded-xl bg-white/15 p-3 font-semibold active:bg-amber-500">{label}</button>;
  return <main className="min-h-screen bg-[#130b25] p-3 text-white"><h1 className="text-xl font-bold">🎁 Solo controller · {code}</h1><p className="mb-3 text-sm">{status} · Watch the TV for the game</p>
    <div className="grid grid-cols-3 gap-2">{button("new","New adventure")}{button("continue","Continue save")}{button("start","Start")}{button("class-bike","🔧 Bike")}{button("class-wizard","🧙 Wizard")}{button("class-herring","🐟 Herring")}</div>
    <div className="my-3 grid grid-cols-4 gap-2">{hold("left","◀")}{hold("right","▶")}{hold("jump","Jump")}{hold("attack","Attack")}{hold("down","▼")}{button("interact","Talk / E")}{button("pause","Pause")}{button("resume","Resume")}</div>
    <h2 className="text-sm font-bold text-amber-300">Powers</h2><div className="my-2 grid grid-cols-6 gap-1">{[1,2,3,4,5,6].map(n=><span key={n}>{button(`p${n}`,String(n))}</span>)}</div>
    <div className="grid grid-cols-3 gap-2">{button("potion1","Potion Z")}{button("potion2","Potion X")}{button("potion3","Potion V")}{button("quests","Quests")}{button("codex","Words")}{button("close","Back")}{button("settings","Settings")}{button("settings-back","Settings back")}{button("class-back","Class back")}{button("help","Help")}{button("help-back","Help back")}{button("quit","Save & quit")}{button("ending-continue","Ending: continue")}{button("ending-quit","Ending: title")}</div>
  </main>;
}
