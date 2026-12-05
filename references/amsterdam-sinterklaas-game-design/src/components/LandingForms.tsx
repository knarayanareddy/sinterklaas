"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AVATARS } from "@/lib/game/content";

export default function LandingForms() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("🎅");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/rooms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, avatar }) });
    const data = (await res.json()) as { code?: string; pid?: string; error?: string };
    if (!res.ok || !data.code || !data.pid) {
      setErr(data.error ?? "Er ging iets mis.");
      setBusy(false);
      return;
    }
    localStorage.setItem(`sk-pid-${data.code}`, data.pid);
    localStorage.setItem("sk-name", name);
    router.push(`/room/${data.code}`);
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="paper space-y-3 p-5">
        <h2 className="title-font text-2xl">🎉 Start een feestje</h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={14}
          placeholder="Jouw naam"
          className="w-full rounded-xl border-2 border-[#2a1a10]/20 bg-white p-3 text-lg outline-none focus:border-[#d92b25]"
        />
        <div className="grid grid-cols-8 gap-1">
          {AVATARS.map((a) => (
            <button key={a} onClick={() => setAvatar(a)} className={`rounded-lg p-1 text-xl ${avatar === a ? "bg-[#ffc83d] ring-2 ring-[#d92b25]" : "bg-black/5"}`}>
              {a}
            </button>
          ))}
        </div>
        {err && <p className="font-bold text-[#d92b25]">{err}</p>}
        <button className="btn btn-red w-full" disabled={!name.trim() || busy} onClick={create}>
          Maak een kamer 🚢
        </button>
      </div>
      <div className="paper space-y-3 p-5">
        <h2 className="title-font text-2xl">🚪 Join een kamer</h2>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))}
          placeholder="CODE"
          className="w-full rounded-xl border-2 border-[#2a1a10]/20 bg-white p-3 text-center text-4xl font-black tracking-[0.3em] outline-none focus:border-[#d92b25]"
        />
        <button className="btn btn-gold w-full" disabled={code.length !== 4} onClick={() => router.push(`/room/${code}`)}>
          Spring erin ⛵
        </button>
        <p className="text-sm opacity-70">Tip: open <b>/tv/CODE</b> op een laptop of tv voor het grote scherm.</p>
      </div>
    </div>
  );
}
