"use client";

import { useEffect, useRef, useState } from "react";
import type { ClientAction, PlayerView, View, VoteOptionView } from "@/lib/game/types";
import { KIND_META } from "@/lib/game/types";
import { POWERS, PUNISHMENTS, EFFECT_LABELS } from "@/lib/content/powers";

export type ScreenProps = {
  view: View;
  send: (a: ClientAction) => void;
  now: number;
};

export function pl(view: View, id: number | null | undefined): PlayerView | undefined {
  return view.players.find((p) => p.id === id);
}

export function TimerBar({ endsAt, total, now }: { endsAt: number | null; total: number; now: number }) {
  if (!endsAt) return null;
  const left = Math.max(0, endsAt - now);
  const pct = Math.min(100, (left / total) * 100);
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-black/30">
      <div
        className="h-full rounded-full"
        style={{
          width: `${pct}%`,
          background: pct < 25 ? "#c8102e" : "#ff7a1a",
          transition: "width 0.3s linear",
        }}
      />
    </div>
  );
}

function Who({ view }: { view: View }) {
  const act = view.players.filter((p) => p.active);
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {act.map((p) => (
        <span
          key={p.id}
          className={`chip ${p.submitted ? "!bg-green-500/80 text-white" : ""}`}
          title={p.name}
        >
          {p.avatar} {p.name} {p.submitted ? "✓" : "…"}
        </span>
      ))}
    </div>
  );
}

function Banner({ kind, round, total }: { kind: string; round: number; total: number }) {
  const m = KIND_META[kind];
  if (!m) return null;
  return (
    <div className="text-center">
      <div className="text-xs font-bold uppercase tracking-widest text-orange-300">
        Hoofdstuk {round + 1} / {total}
      </div>
      <div className="title-font text-3xl">
        {m.emoji} {m.title}
      </div>
      <div className="text-sm italic text-amber-100/80">{m.nl}</div>
    </div>
  );
}

// ---------------- TAP ----------------

export function TapScreen({ view, send, now }: ScreenProps) {
  const c = view.content;
  const startsAt = c.startsAt ?? 0;
  const endsAt = startsAt + (c.duration ?? 10000);
  const [count, setCount] = useState(0);
  const sent = useRef(false);
  const countRef = useRef(0);
  const frozen = view.me.effects.includes("frozen") && now < startsAt + 4000;
  const live = now >= startsAt && now < endsAt && !frozen;
  const countdown = Math.ceil((startsAt - now) / 1000);

  useEffect(() => {
    if (now >= endsAt && !sent.current) {
      sent.current = true;
      send({ type: "tap", count: countRef.current });
    }
  }, [now, endsAt, send]);

  const tap = () => {
    if (!live) return;
    countRef.current += 1;
    setCount(countRef.current);
  };

  const progress = Math.min(1, count / 70);

  return (
    <div className="space-y-4">
      <Banner kind="tap" round={view.round} total={view.totalRounds} />
      <div className="card p-4 text-center">
        <p className="font-bold">Tap the oar as fast as you can!</p>
        <p className="text-xs text-slate-500">Dutch tip: &quot;Ahoy, kapitein!&quot; counts as encouragement.</p>
        <div className="relative my-4 h-16 overflow-hidden rounded-xl bg-sky-700/90">
          <div className="absolute inset-x-0 bottom-0 h-3 bg-sky-900/40 wave" />
          <div
            className="absolute top-1 text-4xl bob"
            style={{ left: `calc(${progress * 82}% + 4px)`, transition: "left 0.1s" }}
          >
            🚢
          </div>
          <div className="absolute right-2 top-3 text-2xl">🏠</div>
        </div>
        {now < startsAt ? (
          <div className="title-font text-7xl text-orange-500 pop" key={countdown}>
            {countdown > 0 ? countdown : "GO!"}
          </div>
        ) : now < endsAt ? (
          <button
            onPointerDown={tap}
            className={`btn btn-red h-40 w-40 rounded-full text-3xl ${live ? "pulse-ring" : ""}`}
            disabled={frozen}
          >
            {frozen ? "🧊" : "ROEI!"}
          </button>
        ) : (
          <div className="title-font text-2xl">⛵ Aangemeerd!</div>
        )}
        <div className="mt-3 text-4xl font-black text-sky-900">{count}</div>
        {now < endsAt && now >= startsAt && (
          <div className="mt-2">
            <TimerBar endsAt={endsAt} total={c.duration ?? 10000} now={now} />
          </div>
        )}
      </div>
      {now >= endsAt && <Who view={view} />}
    </div>
  );
}

// ---------------- QUIZ ----------------

const OPTION_COLORS = [
  "bg-red-500 shadow-[0_5px_0_#7a0a1c]",
  "bg-blue-600 shadow-[0_5px_0_#0f2559]",
  "bg-orange-500 shadow-[0_5px_0_#b34700]",
  "bg-green-600 shadow-[0_5px_0_#14532d]",
];

export function QuizScreen({ view, send, now }: ScreenProps) {
  const c = view.content;
  const opts = (c.options ?? []) as string[];
  const [picked, setPicked] = useState<number | null>(c.myChoice ?? null);
  const reveal = view.phase === "reveal" ? c.reveal : undefined;
  const start = c.qStart ?? now;
  const frozen = view.me.effects.includes("frozen") && now < start + 5000;
  const soggy = view.me.effects.includes("blur") && now < start + 7000;
  const choice = picked ?? (c.myChoice ?? null);

  const choose = (i: number) => {
    if (choice !== null || reveal || frozen) return;
    setPicked(i);
    send({ type: "answer", choice: i });
  };

  return (
    <div className="space-y-4">
      <Banner kind="quiz" round={view.round} total={view.totalRounds} />
      <div className="text-center text-sm font-bold text-amber-200">
        Vraag {(c.qi ?? 0) + 1} / {c.total} · {c.cat === "sint" ? "🎅 Sinterklaas" : "🌷 Dutchies"}
      </div>
      {!reveal && <TimerBar endsAt={view.endsAt} total={16000} now={now} />}
      <div className={`card p-5 text-center text-lg font-bold ${soggy ? "soggy" : ""}`}>{c.q}</div>
      <div className={`grid gap-3 sm:grid-cols-2 ${soggy ? "soggy" : ""}`}>
        {opts.map((o, i) => {
          const isAnswer = reveal && reveal.answer === i;
          const wrongPick = reveal && choice === i && reveal.answer !== i;
          return (
            <button
              key={i}
              onClick={() => choose(i)}
              disabled={!!reveal || choice !== null || frozen}
              className={`rounded-2xl p-4 text-left text-base font-extrabold text-white transition active:translate-y-1 ${
                OPTION_COLORS[i]
              } ${choice === i && !reveal ? "ring-4 ring-white" : ""} ${
                reveal && !isAnswer ? "opacity-40" : ""
              } ${isAnswer ? "!bg-green-500 ring-4 ring-yellow-300 pop" : ""} ${wrongPick ? "shake" : ""}`}
            >
              <span className="mr-2 opacity-80">{"ABCD"[i]}</span>
              {o}
            </button>
          );
        })}
      </div>
      {frozen && <p className="text-center font-bold text-sky-200">🧊 Wim Hof froze you. Breathe...</p>}
      {choice !== null && !reveal && (
        <p className="text-center font-bold text-green-300">Vastgezet! Locked in. Waiting for the others...</p>
      )}
      {!reveal && <Who view={view} />}
      {reveal && (
        <div className="card slideup space-y-2 p-4">
          <p className="text-sm font-bold text-orange-600">💡 {reveal.fact}</p>
          <div className="flex flex-wrap gap-2">
            {view.players.map((p) => {
              const pk = reveal.picks[String(p.id)];
              return (
                <span key={p.id} className="chip !bg-slate-200 !text-slate-800">
                  {p.avatar} {p.name} {pk ? (pk.pts > 0 ? `+${pk.pts}` : "✗") : "💤"}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------- WRITE ----------------

export function WriteScreen({ view, send, now }: ScreenProps) {
  const c = view.content;
  const [text, setText] = useState("");
  const done = view.me.submitted;
  const kind = view.kind === "poem" ? "poem" : "bluff";
  const total = 50000;
  return (
    <div className="space-y-4">
      <Banner kind={kind} round={view.round} total={view.totalRounds} />
      <TimerBar endsAt={view.endsAt} total={total} now={now} />
      {kind === "bluff" ? (
        <div className="card p-5 text-center">
          <div className="text-xs font-bold uppercase text-slate-500">Dutch phrase</div>
          <div className="title-font my-2 text-3xl text-blue-900">&ldquo;{c.nl}&rdquo;</div>
          <div className="text-sm italic text-slate-600">Literally: {c.literal}</div>
          <p className="mt-3 font-bold text-orange-600">
            Write a convincing FAKE meaning. Everyone votes. Fool them for points!
          </p>
        </div>
      ) : (
        <div className="card p-5 text-center">
          <div className="text-xs font-bold uppercase text-slate-500">Sinterklaas gedicht</div>
          <div className="my-2 text-xl font-bold text-blue-900">{c.prompt}</div>
          <p className="text-sm text-slate-600">Be mean. Be funny. Be gezellig about it.</p>
        </div>
      )}
      {done ? (
        <div className="card-dark p-4 text-center font-bold">✅ Verstuurd! Waiting for the others...</div>
      ) : (
        <div className="space-y-3">
          <textarea
            className="input min-h-28"
            maxLength={140}
            placeholder={kind === "bluff" ? "It means..." : "Roses are red / ..."}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            className="btn w-full"
            disabled={!text.trim()}
            onClick={() => send({ type: "write", text })}
          >
            Verstuur 📮
          </button>
        </div>
      )}
      <Who view={view} />
    </div>
  );
}

// ---------------- VOTE ----------------

export function VoteScreen({ view, send, now }: ScreenProps) {
  const c = view.content;
  const opts = (c.options ?? []) as VoteOptionView[];
  const [picked, setPicked] = useState<string | null>(null);
  const done = view.me.submitted || picked !== null;
  const kind = view.kind === "poem" ? "poem" : "bluff";
  return (
    <div className="space-y-4">
      <Banner kind={kind} round={view.round} total={view.totalRounds} />
      <TimerBar endsAt={view.endsAt} total={30000} now={now} />
      <div className="card p-4 text-center font-bold">
        {kind === "bluff" ? (
          <>
            Which one is the REAL meaning of{" "}
            <span className="title-font text-blue-900">&ldquo;{c.nl}&rdquo;</span>?
          </>
        ) : (
          <>Vote for the funniest poem 🏆</>
        )}
      </div>
      <div className="space-y-3">
        {opts.map((o) => (
          <button
            key={o.id}
            disabled={done || o.mine}
            onClick={() => {
              setPicked(o.id);
              send({ type: "vote", optionId: o.id });
            }}
            className={`card w-full p-4 text-left font-bold transition active:translate-y-1 ${
              picked === o.id ? "ring-4 ring-orange-500" : ""
            } ${o.mine ? "opacity-50" : ""}`}
          >
            {o.about && <div className="text-xs font-extrabold uppercase text-orange-600">about {o.about}</div>}
            {o.text}
            {o.mine && <span className="ml-2 text-xs text-slate-500">(yours)</span>}
          </button>
        ))}
      </div>
      {done && <p className="text-center font-bold text-green-300">Stem uitgebracht! 🗳️</p>}
      <Who view={view} />
    </div>
  );
}

// ---------------- RESULT ----------------

export function ResultScreen({ view, send, now }: ScreenProps) {
  const r = view.result ?? {};
  const deltas = r.deltas ?? {};
  const sorted = [...view.players].sort(
    (a, b) => (deltas[String(b.id)]?.final ?? 0) - (deltas[String(a.id)]?.final ?? 0),
  );
  const winner = pl(view, r.winnerId);
  const pun = r.punishment;
  const victim = pl(view, pun?.victimId);
  const punDef = PUNISHMENTS.find((p) => p.id === pun?.id);
  const options = r.detail?.options ?? [];
  const tap = r.detail?.tap;

  return (
    <div className="space-y-4">
      <Banner kind={view.kind ?? "quiz"} round={view.round} total={view.totalRounds} />
      <div className="text-center title-font text-2xl text-amber-200">
        {r.isFinale ? "🎄 FINALE UITSLAG" : "📊 Uitslag"}
      </div>

      {options.length > 0 && (
        <div className="space-y-2">
          {view.content.meaning && (
            <div className="card pop p-3 text-center text-sm font-bold text-green-700">
              ✅ Real meaning: {view.content.meaning}
            </div>
          )}
          {options.map((o) => (
            <div key={o.id} className={`card p-3 text-sm font-bold ${o.real ? "ring-4 ring-green-500" : ""}`}>
              <div>{o.text}</div>
              <div className="mt-1 text-xs font-extrabold text-orange-600">
                {o.real ? "✅ THE TRUTH" : `✍️ ${pl(view, o.by)?.avatar ?? ""} ${pl(view, o.by)?.name ?? "?"}`}
                {o.about ? ` (about ${pl(view, o.about)?.name})` : ""}
                {" · "}
                {o.voters.length} vote{o.voters.length === 1 ? "" : "s"}:{" "}
                {o.voters.map((v) => pl(view, v)?.avatar).join(" ")}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card p-3">
        {sorted.map((p, i) => {
          const d = deltas[String(p.id)];
          return (
            <div
              key={p.id}
              className="flex items-center gap-2 border-b border-slate-200 py-2 last:border-0 slideup"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span className="text-2xl">{p.avatar}</span>
              <div className="flex-1">
                <div className="font-extrabold">
                  {p.name} {r.winnerId === p.id && "👑"}
                </div>
                {d?.notes?.length ? <div className="text-xs text-slate-500">{d.notes.join(" · ")}</div> : null}
                {tap && tap[String(p.id)] !== undefined && (
                  <div className="text-xs text-slate-500">{tap[String(p.id)]} taps</div>
                )}
              </div>
              <div className={`text-xl font-black ${(d?.final ?? 0) > 0 ? "text-green-600" : "text-slate-400"}`}>
                +{d?.final ?? 0} 🍪
              </div>
            </div>
          );
        })}
      </div>

      {pun && victim && punDef && (
        <div className="card pop border-4 border-red-500 p-4 text-center">
          <div className="text-xs font-extrabold uppercase text-red-600">Straf voor {victim.name}</div>
          <div className="my-1 text-5xl">{punDef.emoji}</div>
          <div className="title-font text-2xl text-red-700">{punDef.name}</div>
          {pun.outcome === "applied" && (
            <>
              <p className="text-sm italic text-slate-600">{punDef.nl}</p>
              <p className="mt-1 text-sm font-bold">{punDef.en}</p>
              <div className="mt-3 rounded-xl bg-red-50 p-3 text-left text-sm">
                <p>
                  🗣️ <b>{pun.curse ? pun.curse.nl : "Jij"}</b>{" "}
                  {pun.curse ? <span className="text-slate-500">({pun.curse.en})</span> : null}
                </p>
                <p>
                  Je bent een <b className="text-red-700">{pun.insult.nl}</b>{" "}
                  <span className="text-slate-500">({pun.insult.en})</span>
                </p>
                <p className="mt-2 border-t border-red-200 pt-2">
                  🎭 <b>Dare:</b> {pun.dare.nl}
                  <br />
                  <span className="text-slate-500">{pun.dare.en}</span>
                </p>
              </div>
            </>
          )}
          {pun.outcome === "blocked" && (
            <p className="mt-2 font-bold text-blue-700">🛡️ Geblokkeerd door Sint&apos;s Zegen! No punishment.</p>
          )}
          {pun.outcome === "reflected" && (
            <p className="mt-2 font-bold text-purple-700">
              🌀 Cruijff-draai! The punishment bounces back to {winner?.name ?? "the winner"}!
            </p>
          )}
        </div>
      )}

      {view.me.isHost && (
        <button className="btn btn-ghost w-full" onClick={() => send({ type: "skip" })}>
          Volgende ⏭️
        </button>
      )}
      <TimerBar endsAt={view.endsAt} total={14000} now={now} />
    </div>
  );
}

// ---------------- POWER ----------------

export function PowerScreen({ view, send, now }: ScreenProps) {
  const r = view.result ?? {};
  const winner = pl(view, r.winnerId);
  const mine = r.winnerId === view.me.id;
  const [sel, setSel] = useState<string | null>(null);
  const offer = (r.offer ?? []).map((id) => POWERS.find((p) => p.id === id)!).filter(Boolean);
  const selPower = POWERS.find((p) => p.id === sel);
  const targets = view.players.filter((p) => p.id !== view.me.id);

  return (
    <div className="space-y-4">
      <div className="text-center">
        <div className="text-xs font-bold uppercase tracking-widest text-orange-300">Cadeautjes uit de zak</div>
        <div className="title-font text-3xl">🎁 {mine ? "Kies je kracht!" : `${winner?.name ?? "Iemand"} kiest...`}</div>
      </div>
      <TimerBar endsAt={view.endsAt} total={25000} now={now} />
      {mine ? (
        <>
          <div className="grid gap-3">
            {offer.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setSel(p.id);
                  if (!p.needsTarget) send({ type: "pick", powerId: p.id });
                }}
                className={`card flex items-center gap-3 p-4 text-left transition active:translate-y-1 ${
                  sel === p.id ? "ring-4 ring-orange-500" : ""
                }`}
              >
                <span className="text-5xl">{p.emoji}</span>
                <span>
                  <span className="title-font block text-xl text-blue-900">{p.name}</span>
                  <span className="block text-xs font-bold uppercase text-orange-600">cameo: {p.cameo}</span>
                  <span className="block text-sm">{p.en}</span>
                  <span className="block text-xs italic text-slate-500">&ldquo;{p.nl}&rdquo;</span>
                </span>
              </button>
            ))}
          </div>
          {selPower?.needsTarget && (
            <div className="card-dark pop p-4">
              <p className="mb-2 text-center font-bold">Wie wordt het slachtoffer? 😈</p>
              <div className="flex flex-wrap justify-center gap-2">
                {targets.map((t) => (
                  <button
                    key={t.id}
                    className="btn btn-red !px-4 !py-2"
                    onClick={() => send({ type: "pick", powerId: selPower.id, targetId: t.id })}
                  >
                    {t.avatar} {t.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="card-dark p-6 text-center">
          <div className="bob text-6xl">🎅</div>
          <p className="mt-2 font-bold">Sint opens the sack for {winner?.name}...</p>
          <p className="text-sm text-amber-100/70">Pray it is not aimed at you.</p>
        </div>
      )}
    </div>
  );
}

// ---------------- ZAP ----------------

export function ZapScreen({ view }: ScreenProps) {
  const z = view.result?.zap;
  const power = POWERS.find((p) => p.id === z?.powerId);
  const sender = pl(view, z?.senderId);
  const target = pl(view, z?.targetId);
  if (!z || !power) return null;
  const iAmHit = z.outcomes.some((o) => o.pid === view.me.id);
  return (
    <div className="space-y-4 text-center">
      <div className="card pop p-6">
        <div className="text-xs font-extrabold uppercase text-orange-600">cameo: {power.cameo}</div>
        <div className="bob my-2 text-8xl">{power.emoji}</div>
        <div className="title-font text-3xl text-blue-900">{power.name}</div>
        <p className="italic text-slate-600">&ldquo;{power.nl}&rdquo;</p>
        <p className="mt-3 font-bold">
          {sender?.avatar} {sender?.name}
          {target ? (
            <>
              {" "}
              ➜ {target.avatar} {target.name}
            </>
          ) : null}
        </p>
        <p className="mt-1 text-sm text-slate-600">{power.en}</p>
        {z.flip !== null && (
          <p className={`mt-2 title-font text-2xl ${z.flip ? "text-green-600" : "text-red-600"}`}>
            {z.flip ? "📈 +6 winst!" : "📉 -3 bubbel!"}
          </p>
        )}
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {z.outcomes.map((o, i) => (
            <span key={i} className="chip !bg-slate-200 !text-slate-800">
              {pl(view, o.pid)?.name}:{" "}
              {o.kind === "applied" ? "💥 hit" : o.kind === "blocked" ? "🛡️ blocked" : "🌀 reflected"}
            </span>
          ))}
        </div>
      </div>
      {iAmHit && <p className="font-bold text-red-300">Au! Dat doet pijn, kind. 😬</p>}
    </div>
  );
}

// ---------------- FINAL ----------------

export function FinalScreen({ view, send }: ScreenProps) {
  const f = view.result?.final;
  const ranking = (f?.ranking ?? []).map((id) => pl(view, id)).filter(Boolean) as PlayerView[];
  const spain = pl(view, f?.spainId);
  const top = ranking[0];
  return (
    <div className="space-y-5 text-center">
      <div>
        <div className="text-xs font-bold uppercase tracking-widest text-orange-300">Het is pakjesavond!</div>
        <div className="title-font text-4xl">🎄 Eindstand</div>
      </div>
      {top && (
        <div className="card pop p-6">
          <div className="text-6xl bob">{top.avatar}</div>
          <div className="title-font text-3xl text-blue-900">🎅 {top.name}</div>
          <div className="font-bold text-orange-600">Sinterklaas van Amsterdam · {top.score} 🍪</div>
        </div>
      )}
      <div className="card p-3 text-left">
        {ranking.map((p, i) => (
          <div key={p.id} className="flex items-center gap-3 border-b border-slate-200 py-2 last:border-0">
            <span className="w-6 text-center font-black text-slate-400">{i + 1}</span>
            <span className="text-2xl">{p.avatar}</span>
            <span className="flex-1 font-extrabold">{p.name}</span>
            <span className="font-black">{p.score} 🍪</span>
          </div>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {(f?.awards ?? []).map((a, i) => (
          <div key={i} className="card slideup p-3 text-left" style={{ animationDelay: `${i * 120}ms` }}>
            <div className="text-3xl">{a.emoji}</div>
            <div className="title-font text-lg text-blue-900">{a.title}</div>
            <div className="text-sm font-bold">
              {pl(view, a.pid)?.avatar} {pl(view, a.pid)?.name}
            </div>
            <div className="text-xs text-slate-500">{a.note}</div>
          </div>
        ))}
      </div>
      {spain && (
        <div className="card-dark p-5">
          <div className="relative mx-auto h-28 w-28">
            <div className="spain absolute inset-0 flex items-center justify-center text-6xl">🎒</div>
            <div className="absolute inset-0 flex items-center justify-center text-4xl">{spain.avatar}</div>
          </div>
          <p className="title-font text-xl">{spain.name} gaat in de zak naar Spanje!</p>
          <p className="text-sm text-amber-100/70">Houdoe! Please send a postcard. Dare: say &quot;Ik heb spijt van niks!&quot; loudly.</p>
        </div>
      )}
      {view.me.isHost ? (
        <button className="btn w-full" onClick={() => send({ type: "restart" })}>
          Nog een keer! 🔁
        </button>
      ) : (
        <p className="text-sm text-amber-100/70">Waiting for the host to start another game...</p>
      )}
      <a href="/" className="btn btn-ghost">
        Terug naar de haven
      </a>
    </div>
  );
}

export function EffectBadges({ effects }: { effects: string[] }) {
  return (
    <>
      {effects.map((e) => (
        <span key={e} title={EFFECT_LABELS[e]?.label} className="text-sm">
          {EFFECT_LABELS[e]?.emoji}
        </span>
      ))}
    </>
  );
}
