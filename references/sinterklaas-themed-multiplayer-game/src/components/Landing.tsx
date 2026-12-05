"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AVATARS } from "@/lib/game/types";

type Hall = { id: number; name: string; avatar: string; score: number; playerCount: number }[];

export default function Landing({ hall }: { hall: Hall }) {
  const router = useRouter();
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [spicy, setSpicy] = useState(false);
  const [rounds, setRounds] = useState(8);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setBusy(true);
    setErr("");
    try {
      if (mode === "create") {
        const r = await fetch("/api/rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, avatar, spicy, totalRounds: rounds }),
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        localStorage.setItem(`sint:${j.code}`, j.token);
        router.push(`/r/${j.code}`);
      } else {
        const c = code.trim().toUpperCase();
        const r = await fetch(`/api/rooms/${c}/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, avatar }),
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        localStorage.setItem(`sint:${c}`, j.token);
        router.push(`/r/${c}`);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong");
      setBusy(false);
    }
  };

  const ok = name.trim() && (mode === "create" || code.trim().length === 4);

  return (
    <div className="relative z-10">
      <section className="relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero.jpg" alt="Sinterklaas arriving by steamboat in Amsterdam" className="h-[44vh] min-h-[280px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#14246b]/30 via-transparent to-[#0f1a4d]" />
        <div className="absolute inset-x-0 bottom-0 px-4 pb-6 text-center">
          <h1 className="title-font text-5xl text-white drop-shadow-[0_4px_0_rgba(0,0,0,0.5)] sm:text-7xl">
            Sint <span className="text-orange-400">Ahoy!</span>
          </h1>
          <p className="mt-1 text-lg font-bold text-amber-100 drop-shadow">
            De Grote Pakjesavond Party · powers, punishments &amp; Dutch scheldwoorden
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-5xl gap-6 p-4 lg:grid-cols-[420px_1fr]">
        <div className="card space-y-4 p-5">
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-200 p-1">
            {(["create", "join"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-xl py-2 font-extrabold ${mode === m ? "bg-blue-900 text-white" : "text-slate-600"}`}
              >
                {m === "create" ? "🚢 Nieuw spel" : "🎟️ Meedoen"}
              </button>
            ))}
          </div>
          <input className="input" placeholder="Je naam / your name" maxLength={14} value={name} onChange={(e) => setName(e.target.value)} />
          <div className="flex flex-wrap justify-center gap-2">
            {AVATARS.map((a) => (
              <button
                key={a}
                onClick={() => setAvatar(a)}
                className={`h-11 w-11 rounded-xl text-2xl ${avatar === a ? "bg-orange-400 ring-4 ring-orange-600" : "bg-slate-200"}`}
              >
                {a}
              </button>
            ))}
          </div>
          {mode === "join" ? (
            <input
              className="input text-center text-3xl uppercase tracking-[0.4em]"
              placeholder="CODE"
              maxLength={4}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          ) : (
            <div className="space-y-2 text-sm font-bold text-slate-700">
              <div className="flex items-center gap-2">
                <span>Lengte:</span>
                {[5, 8].map((n) => (
                  <button key={n} onClick={() => setRounds(n)} className={`rounded-lg px-3 py-1 ${rounds === n ? "bg-orange-500 text-white" : "bg-slate-200"}`}>
                    {n === 5 ? "Kort · 5" : "Normaal · 8"}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="h-5 w-5 accent-orange-500" checked={spicy} onChange={(e) => setSpicy(e.target.checked)} />
                🌶️ Pittig modus (18+): echte Nederlandse vloeken
              </label>
            </div>
          )}
          {err && <p className="text-center font-bold text-red-600">{err}</p>}
          <button className="btn w-full text-lg" disabled={!ok || busy} onClick={go}>
            {mode === "create" ? "Maak kamer ⚓" : "Aan boord! 🎉"}
          </button>
          <div className="flex justify-center gap-4 text-sm font-bold text-blue-800">
            <a className="underline" href="/plan">
              📐 Het plan
            </a>
            <a className="underline" href="/woordenboek">
              📖 Scheldwoordenboek
            </a>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card-dark p-5">
            <h2 className="title-font mb-3 text-2xl">Hoe werkt het?</h2>
            <ol className="space-y-2 text-sm">
              <li>
                <b>1. Pak je telefoon.</b> Eén iemand maakt een kamer, de rest typt de 4-letter code. 2 tot 10 spelers.
              </li>
              <li>
                <b>2. Vaar van Spanje naar Amsterdam.</b> Elke ronde is een hoofdstuk: roeien, quiz, Nederlandse uitdrukkingen bluffen, plagende gedichten.
              </li>
              <li>
                <b>3. Win pepernoten 🍪 en kracht.</b> De beste van de ronde kiest een cadeau: Fiets Gejat, Cruijff-draai, Wim Hof IJsbad...
              </li>
              <li>
                <b>4. Wie laatste is krijgt de roe.</b> Straf, scheldwoord en een dare. Wie op het eind laatste staat gaat in de zak naar Spanje.
              </li>
            </ol>
          </div>
          <div className="card-dark p-5">
            <h2 className="title-font mb-3 text-2xl">🏆 Hall of Fame</h2>
            {hall.length === 0 ? (
              <p className="text-sm opacity-70">Nog niemand. Wees de eerste Sinterklaas van Amsterdam!</p>
            ) : (
              <div className="space-y-1">
                {hall.map((h, i) => (
                  <div key={h.id} className="flex items-center gap-2 text-sm">
                    <span className="w-5 font-black text-orange-300">{i + 1}</span>
                    <span className="text-xl">{h.avatar}</span>
                    <span className="flex-1 font-bold">{h.name}</span>
                    <span className="text-xs opacity-60">{h.playerCount} spelers</span>
                    <span className="font-black">{h.score} 🍪</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className="px-2 text-xs text-amber-100/60">
            Pieten in dit spel zijn kleurrijke roetveegpieten: geen blackface, wel schoorsteenroet en veel plezier.
          </p>
        </div>
      </div>
    </div>
  );
}
