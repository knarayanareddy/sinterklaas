"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CARDS, ROUND_META, type RoundType } from "@/lib/shared";
import { PepernotenRain, Skyline, Steamboat } from "./Scenery";
import { AVATAR_KEY, AvatarPicker, NAME_KEY, SintAvatar, pidKey } from "./ui";

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("🧀");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    setName(localStorage.getItem(NAME_KEY) ?? "");
    setAvatar(localStorage.getItem(AVATAR_KEY) ?? "🧀");
  }, []);

  const go = async (mode: "create" | "join") => {
    setErr("");
    if (!name.trim()) return setErr("Fill in your name first, kaaskop!");
    if (mode === "join" && code.trim().length !== 4) return setErr("Room codes have 4 letters.");
    setBusy(true);
    const url = mode === "create" ? "/api/rooms" : `/api/rooms/${code.trim().toUpperCase()}/join`;
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, avatar }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Failed");
      localStorage.setItem(NAME_KEY, name);
      localStorage.setItem(AVATAR_KEY, avatar);
      localStorage.setItem(pidKey(j.code), j.playerId);
      router.push(`/room/${j.code}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Oeps!");
      setBusy(false);
    }
  };

  return (
    <div className="night-bg relative min-h-screen overflow-x-hidden">
      <PepernotenRain count={22} />
      <div className="flag-bar relative z-10" />

      <section className="relative z-10 mx-auto max-w-6xl px-4 pt-8">
        <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div className="text-center lg:text-left">
            <p className="inline-block rounded-full bg-white/10 px-4 py-1 text-xs font-black uppercase tracking-[0.25em] text-[var(--gold)]">
              Het Grote Sinterklaas Party Spel
            </p>
            <h1 className="title-glow mt-4 text-5xl font-black leading-[1.02] sm:text-7xl">
              Pakjesboot
              <br />
              <span className="text-[var(--oranje)]">Panic!</span>
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-lg font-semibold text-white/85 lg:mx-0">
              Sail Sinterklaas&apos; steamboat from Spain to Amsterdam with your friends. Win trivia, roast each other in
              rhyme, steal bikes, brand rivals <i>kaaskop</i> — and survive <b>de Roe</b>.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 text-sm font-bold lg:justify-start">
              {["2–12 players", "Phones as controllers", "~15 min", "🍬 Zoet or 🌶️ Pittig"].map((t) => (
                <span key={t} className="rounded-full border border-white/20 bg-white/10 px-3 py-1">
                  {t}
                </span>
              ))}
            </div>
            <div className="mt-6 hidden items-end gap-4 lg:flex">
              <SintAvatar size={70} />
              <div className="rounded-2xl rounded-bl-sm bg-white px-4 py-3 font-bold text-[#3a2410]">
                &ldquo;Wie zoet is krijgt lekkers... wie stout is, de roe!&rdquo;
              </div>
            </div>
          </div>

          <div className="paper p-6">
            <h2 className="text-2xl font-black">Stap aan boord!</h2>
            <label className="mt-3 block text-xs font-black uppercase tracking-widest opacity-60">Your name</label>
            <input
              value={name}
              maxLength={14}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Fietsenfreek"
              className="mt-1 w-full rounded-xl border-2 border-[#e0c37a] bg-white px-4 py-3 text-lg font-bold outline-none focus:border-[var(--oranje)]"
            />
            <label className="mt-4 block text-xs font-black uppercase tracking-widest opacity-60">Your mascot</label>
            <div className="mt-1">
              <AvatarPicker value={avatar} onChange={setAvatar} />
            </div>
            {err && <p className="mt-3 font-bold text-[var(--sint)]">{err}</p>}
            <button className="btn btn-red mt-5 w-full text-lg" disabled={busy} onClick={() => go("create")}>
              🚢 Start a new boat
            </button>
            <div className="my-4 flex items-center gap-3 text-xs font-black uppercase tracking-widest opacity-50">
              <span className="h-px flex-1 bg-current" /> or join <span className="h-px flex-1 bg-current" />
            </div>
            <div className="flex gap-2">
              <input
                value={code}
                maxLength={4}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="CODE"
                className="w-28 rounded-xl border-2 border-[#e0c37a] bg-white px-3 py-3 text-center font-mono text-xl font-black uppercase tracking-widest outline-none focus:border-[var(--oranje)]"
              />
              <button className="btn btn-orange flex-1" disabled={busy} onClick={() => go("join")}>
                Join the crew
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-10 mt-6">
        <div className="relative mx-auto h-[190px] max-w-6xl overflow-hidden sm:h-[260px]">
          <Skyline className="absolute inset-x-0 bottom-0 h-full w-full" />
          <Steamboat size={170} className="anim-bob absolute bottom-[10px] left-[8%] sm:bottom-[16px]" />
        </div>
      </div>

      <section className="relative z-10 bg-[#070d20]/90 px-4 py-12">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-3xl font-black">
            Hoe werkt het? <span className="text-[var(--gold)]">How it works</span>
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {(Object.keys(ROUND_META) as RoundType[]).map((t) => (
              <div key={t} className="panel p-5">
                <p className="text-4xl">{ROUND_META[t].emoji}</p>
                <h3 className="mt-2 text-xl font-black">{ROUND_META[t].title}</h3>
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--gold)]">{ROUND_META[t].subtitle}</p>
                <p className="mt-2 text-sm text-white/80">{ROUND_META[t].blurb}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-12 text-center text-3xl font-black">
            Pieten Powers <span className="text-[var(--gold)]">· play them on your friends</span>
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.values(CARDS).map((c) => (
              <div key={c.id} className="paper p-4">
                <p className="text-xl font-black">
                  {c.emoji} {c.name}
                </p>
                <p className="text-sm font-bold italic text-[var(--sint)]">&ldquo;{c.nl}&rdquo;</p>
                <p className="mt-1 text-sm">{c.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border-2 border-[var(--gold)]/50 bg-[var(--gold)]/10 p-5">
              <h3 className="text-xl font-black">🍬 Zoet mode</h3>
              <p className="mt-1 text-sm text-white/80">
                Family-friendly. Insults like <b>Mafkees</b>, <b>Pannenkoek</b> and <b>Kaaskop</b>. Dares like the
                imaginary herring and the Cruijff turn.
              </p>
            </div>
            <div className="rounded-2xl border-2 border-[var(--sint)] bg-[var(--sint)]/20 p-5">
              <h3 className="text-xl font-black">🌶️ Pittig mode</h3>
              <p className="mt-1 text-sm text-white/80">
                Adults only. Real Dutch exclamations (<b>Verdomme!</b>, <b>Flikker op!</b>, <b>Kutfiets!</b>) and nastier
                dares. Every swear comes with an English translation.
              </p>
            </div>
          </div>

          <div className="mt-10 text-center">
            <Link href="/sint" className="btn btn-gold inline-block">
              📖 Read the Sinterklaas encyclopedia
            </Link>
            <p className="mt-6 text-xs text-white/40">
              Pieten in this game are shown as feathered caps and soot smudges only. We keep it gezellig and respectful.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
