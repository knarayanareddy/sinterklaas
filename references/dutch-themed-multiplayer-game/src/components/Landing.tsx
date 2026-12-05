"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GAMES, POWERS } from "@/game/meta";
import { AvatarPicker } from "./ui";
import { Bunting, RidingBike, Skyline } from "./Scenery";

const PHRASES = [
  { nl: "Doe maar gewoon, dan doe je al gek genoeg.", en: "Just act normal, that's crazy enough." },
  { nl: "Sodemieter op, maar wel gezellig.", en: "Buzz off, but cozily." },
  { nl: "Mallemoer, wat een kaaskop!", en: "Holy moly, what a cheesehead!" },
  { nl: "Elk nadeel heb z'n voordeel.", en: "Every disadvantage has its advantage. (Cruijff)" },
  { nl: "Jemig de pemig, mijn fiets is weg!", en: "Gosh almighty, my bike is gone!" },
  { nl: "Hoge Heren, het regent pijpenstelen!", en: "Good heavens, it's pouring!" },
];

export default function Landing() {
  const router = useRouter();
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("fietser");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [phrase, setPhrase] = useState(0);

  useEffect(() => {
    const saved = localStorage.getItem("pp:name");
    if (saved) setName(saved);
    const iv = setInterval(() => setPhrase((p) => (p + 1) % PHRASES.length), 4000);
    return () => clearInterval(iv);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Vul eerst je naam in! (Enter your name first)");
    if (mode === "join" && code.trim().length !== 4) return setError("Room codes have 4 letters.");
    setBusy(true);
    try {
      localStorage.setItem("pp:name", name.trim());
      const url = mode === "create" ? "/api/rooms" : `/api/rooms/${code.trim().toUpperCase()}/join`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, avatar }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      localStorage.setItem(`pp:${data.code}`, JSON.stringify({ token: data.token, pid: data.playerId }));
      router.push(`/room/${data.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Er ging iets mis.");
      setBusy(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden pb-64">
      <Bunting count={22} />
      <div className="mx-auto max-w-5xl px-4 pt-4">
        <header className="text-center">
          <div className="anim-floaty inline-block text-6xl">🎅</div>
          <h1 className="font-display mt-1 text-4xl leading-[0.95] text-[#ff6b00] drop-shadow-[0_4px_0_#000] sm:text-6xl">
            Pakjesavond
            <br />
            <span className="text-[#fff4dc]">Pandemonium</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-lg font-bold text-[#ffe7b3]">
            The multiplayer Sinterklaas party game of roasts, rhymes, powers &amp; punishments.
            <br />
            <span className="text-[#ffc933]">Gezellig, gemeen en gek.</span>
          </p>
          <div className="mx-auto mt-3 h-14 max-w-xl">
            <div key={phrase} className="anim-rise rounded-xl bg-white/10 px-4 py-2 text-sm">
              <div className="font-extrabold italic">&ldquo;{PHRASES[phrase].nl}&rdquo;</div>
              <div className="text-xs opacity-70">{PHRASES[phrase].en}</div>
            </div>
          </div>
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <form onSubmit={submit} className="card relative z-10 p-5">
            <div className="mb-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode("create")}
                className={`btn !py-2 ${mode === "create" ? "btn-gold" : "btn-cream"}`}
              >
                🎉 Nieuw feestje
              </button>
              <button
                type="button"
                onClick={() => setMode("join")}
                className={`btn !py-2 ${mode === "join" ? "btn-gold" : "btn-cream"}`}
              >
                🚪 Doe mee
              </button>
            </div>

            {mode === "join" && (
              <label className="mb-3 block">
                <span className="mb-1 block text-sm font-extrabold">Room code</span>
                <input
                  className="input font-display text-center text-3xl tracking-[0.4em] uppercase"
                  value={code}
                  maxLength={4}
                  autoCapitalize="characters"
                  onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase())}
                  placeholder="ABCD"
                />
              </label>
            )}

            <label className="mb-3 block">
              <span className="mb-1 block text-sm font-extrabold">Jouw naam (your name)</span>
              <input
                className="input"
                value={name}
                maxLength={14}
                onChange={(e) => setName(e.target.value)}
                placeholder="Bijv. Henk, Fenna, Kaaskop..."
              />
            </label>

            <div className="mb-4">
              <span className="mb-1 block text-sm font-extrabold">Kies je Hollander (pick your character)</span>
              <AvatarPicker value={avatar} onChange={setAvatar} />
            </div>

            {error && (
              <div className="mb-3 rounded-xl border-2 border-[#d62828] bg-[#d62828]/10 px-3 py-2 text-sm font-bold text-[#a01818]">
                {error}
              </div>
            )}
            <button className="btn btn-red w-full text-lg" disabled={busy}>
              {busy ? "Even geduld..." : mode === "create" ? "Start het feest!" : "Naar binnen!"}
            </button>
            <p className="mt-3 text-center text-xs font-bold text-[#1a1a2e]/70">
              2–10 players · phones only · about 15 minutes · best with friends who can take a roast
            </p>
          </form>

          <div className="relative z-10 space-y-4">
            <section className="card-dark p-4">
              <h2 className="font-display mb-2 text-xl text-[#ffc933]">5 mini-games, 1 evening</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {Object.values(GAMES).map((g) => (
                  <li key={g.kind} className="rounded-xl bg-white/10 p-2.5">
                    <div className="font-extrabold">
                      {g.emoji} {g.nl}
                    </div>
                    <div className="text-xs opacity-75">{g.en}</div>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card-dark p-4">
              <h2 className="font-display mb-2 text-xl text-[#ffc933]">Powers (pakjes) you can play</h2>
              <div className="flex flex-wrap gap-2">
                {Object.values(POWERS).map((p) => (
                  <span
                    key={p.id}
                    title={p.desc}
                    className="rounded-full border-2 border-white/20 bg-white/10 px-3 py-1 text-sm font-bold"
                  >
                    {p.emoji} {p.name}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-sm opacity-80">
                Lose a round and you eat a <b>punishment</b> <i>and</i> a Dutch insult as your new title. Win and
                the Sint is pleased. Win too much and everyone throws a Pepernoot-Bom at you.
              </p>
            </section>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64">
        <Skyline className="h-full w-full" />
        <RidingBike />
      </div>
    </main>
  );
}
