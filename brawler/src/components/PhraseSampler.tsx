"use client";

import { useEffect, useState } from "react";

type Phrase = { nl: string; en: string; spicy?: boolean; who: string };

const PHRASES: Phrase[] = [
  { nl: "Nou breekt mijn klomp!", en: "Well, break my clog!", who: "Everyone, when something goes wrong" },
  { nl: "Wie zoet is krijgt lekkers, wie stout is de roe.", en: "Sweet kids get treats, naughty ones get the rod.", who: "Sinterklaas" },
  { nl: "Ring ring, opzij, sukkel!", en: "Ring ring, move it, dummy!", who: "Kutfiets (rogue bike)" },
  { nl: "Mijn patatje!", en: "My fries!", who: "Amsterdamse Meeuw" },
  { nl: "Doe maar gewoon, dan doe je al gek genoeg.", en: "Act normal, that's crazy enough.", who: "Ultimate shout" },
  { nl: "Waar is het Heineken museum?", en: "Where is the Heineken museum?", who: "Verdwaalde Toerist" },
  { nl: "Zelfs mijn fietsslot heeft meer ruggengraat.", en: "Even my bike lock has more backbone.", who: "De Grote Roast card" },
  { nl: "Godverdomme!", en: "Goddammit!", spicy: true, who: "You, after a hit (spicy)" },
  { nl: "Je hebt het talent van een kutfiets: veel lawaai, geen vooruitgang.", en: "You have the talent of a crappy bike: all noise, no progress.", spicy: true, who: "De Grote Roast card (spicy)" },
  { nl: "Hou je bek en geef die fiets!", en: "Shut your trap and hand over the bike!", spicy: true, who: "Fietsendief Frits (spicy)" },
  { nl: "Krijg de tering, nietige mens!", en: "Get the plague, puny human!", spicy: true, who: "Meeuwenkoning (spicy)" },
];

export default function PhraseSampler() {
  const [spicy, setSpicy] = useState(true);
  const [voiceName, setVoiceName] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      setSupported(false);
      return;
    }
    const pick = () => {
      const v = window.speechSynthesis.getVoices().find((x) => /^nl/i.test(x.lang));
      setVoiceName(v ? v.name : null);
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", pick);
  }, []);

  function speak(text: string, pitch: number) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "nl-NL";
    const v = window.speechSynthesis.getVoices().find((x) => /^nl/i.test(x.lang));
    if (v) u.voice = v;
    u.pitch = pitch;
    u.rate = 1;
    window.speechSynthesis.speak(u);
  }

  const list = PHRASES.filter((p) => spicy || !p.spicy);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <label className="flex cursor-pointer items-center gap-2 rounded-full border border-orange-400/40 bg-white/5 px-4 py-2 text-sm">
          <input type="checkbox" checked={spicy} onChange={(e) => setSpicy(e.target.checked)} className="accent-orange-500" />
          <span>
            <b>Amsterdams (spicy)</b> mode
          </span>
        </label>
        <span className="text-xs text-indigo-200/80">
          {!supported
            ? "Speech not supported in this browser."
            : voiceName
              ? `Dutch voice detected: ${voiceName}`
              : "No Dutch voice installed: your default voice will butcher it, which is funny too."}
        </span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((p) => (
          <button
            key={p.nl}
            onClick={() => speak(p.nl, p.spicy ? 0.7 : 1.1)}
            className="group rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-900/70 to-indigo-950/70 p-4 text-left transition hover:-translate-y-0.5 hover:border-orange-400/70"
          >
            <div className="flex items-start gap-3">
              <span className="mt-1 text-xl">🔊</span>
              <div>
                <div className="text-lg font-bold text-amber-200 group-hover:text-amber-100">
                  {p.nl}
                  {p.spicy && <span className="ml-2 rounded bg-red-600 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase">spicy</span>}
                </div>
                <div className="text-sm italic text-sky-200">{p.en}</div>
                <div className="mt-1 text-xs text-indigo-300/70">{p.who}</div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
