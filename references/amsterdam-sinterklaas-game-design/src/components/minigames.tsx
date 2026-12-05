"use client";

import { useEffect, useRef, useState } from "react";
import { KIND_INFO } from "@/lib/game/content";
import type { PublicRoom } from "@/lib/game/types";
import { Avatar, TimerBar, WaitingOn } from "./ui";
import { useNow, type Act } from "./useRoom";

export interface GameProps {
  state: PublicRoom;
  act: Act;
  now: number;
  getNow: () => number;
  tv: boolean;
}

function Head({ state, now, label }: { state: PublicRoom; now: number; label?: string }) {
  const r = state.round!;
  const info = KIND_INFO[r.kind];
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-3xl">{info.emoji}</span>
        <div>
          <div className="title-font text-xl leading-tight">{info.name}</div>
          {label && <div className="text-xs font-bold uppercase tracking-wider opacity-70">{label}</div>}
        </div>
      </div>
      <TimerBar startedAt={r.startedAt} endsAt={r.endsAt} now={now} />
    </div>
  );
}

function Spectating() {
  return <div className="glass p-4 text-center font-bold">👀 Jij kijkt deze ronde toe (you joined mid-round).</div>;
}

// ------------------------------------------------------------------ poem
function PoemWrite({ state, act, now, tv }: GameProps) {
  const r = state.round!;
  const [text, setText] = useState("");
  const mine = r.myAssignment;
  const done = r.myEntry !== undefined;
  const parts = mine?.prompt.split("____");
  return (
    <div className="space-y-4">
      <Head state={state} now={now} label="Schrijf je rijm" />
      {tv || !mine ? (
        <div className="paper p-6 text-center">
          <p className="title-font text-3xl">Iedereen schrijft een roast-rijm…</p>
          <p className="mt-2 opacity-70">Everyone is roasting someone. Look at your phones!</p>
        </div>
      ) : (
        <div className="paper space-y-3 p-4">
          <p className="text-xs font-black uppercase tracking-wider text-[#d92b25]">Jouw doelwit: {mine.target} 🎯</p>
          <p className="title-font text-2xl leading-snug">
            {parts?.[0]}
            <span className="rounded bg-[#ffc83d] px-2">{done ? r.myEntry : "…"}</span>
            {parts?.[1]}
          </p>
          {done ? (
            <p className="font-bold text-green-700">Ingeleverd ✓ Wacht op de anderen.</p>
          ) : (
            <>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={140}
                rows={3}
                placeholder="Vul de lege plek in… wees gemeen (maar gezellig)."
                className="w-full rounded-xl border-2 border-[#2a1a10]/20 bg-white p-3 text-lg outline-none focus:border-[#d92b25]"
              />
              <button className="btn btn-red w-full" disabled={text.trim().length < 2} onClick={() => act({ type: "poem", text })}>
                Lever in 📜
              </button>
            </>
          )}
        </div>
      )}
      <WaitingOn state={state} now={now} />
    </div>
  );
}

function PoemVote({ state, act, now, tv }: GameProps) {
  const r = state.round!;
  const voted = r.myVote !== undefined;
  return (
    <div className="space-y-4">
      <Head state={state} now={now} label={tv ? "Stem op je telefoon!" : "Stem op de grappigste"} />
      <div className="grid gap-3 md:grid-cols-2">
        {r.entries!.map((e, i) => {
          const txt = e.prompt.replace("____", e.text);
          const chosen = r.myVote === i;
          return (
            <button
              key={i}
              disabled={tv || voted || e.mine}
              onClick={() => act({ type: "vote", index: i })}
              className={`paper pop p-4 text-left transition ${chosen ? "ring-4 ring-[#ffc83d]" : ""} ${e.mine ? "opacity-60" : ""} ${!tv && !voted && !e.mine ? "hover:-translate-y-1" : ""}`}
            >
              <p className="title-font text-lg leading-snug">“{txt}”</p>
              {e.mine && <p className="mt-1 text-xs font-bold text-[#d92b25]">dit is van jou 😏</p>}
              {chosen && <p className="mt-1 text-xs font-bold text-green-700">jouw stem ✓</p>}
            </button>
          );
        })}
      </div>
      <WaitingOn state={state} now={now} />
    </div>
  );
}

// ------------------------------------------------------------------ tap
function Tap({ state, act, now, tv }: GameProps) {
  const r = state.round!;
  const [count, setCount] = useState(0);
  const sent = useRef(false);
  const [pressed, setPressed] = useState(false);
  const pre = r.startedAt - now;
  const live = now >= r.startedAt && now < r.endsAt;
  const over = now >= r.endsAt;
  const isPlayer = !tv && state.me && r.participants.includes(state.me);

  useEffect(() => {
    if (isPlayer && over && !sent.current) {
      sent.current = true;
      act({ type: "tap", count });
    }
  }, [isPlayer, over, count, act]);

  return (
    <div className="space-y-4">
      <Head state={state} now={Math.min(now, r.endsAt)} label="Tik tik tik!" />
      <div className="paper flex flex-col items-center gap-3 p-6 text-center">
        {pre > 0 ? (
          <div className="title-font text-8xl text-[#d92b25]">{Math.ceil(pre / 1000)}</div>
        ) : (
          <div className="title-font text-6xl tabular-nums">{live ? count : over ? `${count} 🍪` : count}</div>
        )}
        {isPlayer ? (
          <button
            disabled={!live}
            onPointerDown={() => {
              setCount((c) => c + 1);
              setPressed(true);
              setTimeout(() => setPressed(false), 70);
            }}
            className={`flex h-56 w-56 select-none items-center justify-center rounded-full border-8 border-[#8a4a2a] bg-[#c47a3d] text-9xl shadow-[0_10px_0_#6b3a1c] transition-transform ${pressed ? "scale-90" : ""} ${live ? "glow" : "opacity-50"}`}
            style={{ touchAction: "manipulation" }}
          >
            🍪
          </button>
        ) : (
          <div className="text-8xl wiggle">🍪</div>
        )}
        <p className="font-bold opacity-70">{over ? "Tijd! Even wachten op de rest…" : live ? "TIK ZO SNEL ALS JE KUNT!" : "Maak je klaar…"}</p>
      </div>
      <WaitingOn state={state} now={now} />
    </div>
  );
}

// ------------------------------------------------------------------ stop
function Stop({ state, act, getNow, tv }: GameProps) {
  const now = useNow(getNow, 40);
  const r = state.round!;
  const [mine, setMine] = useState<number | null>(null);
  const el = now - r.startedAt;
  const visible = el < (r.visibleMs ?? 2500);
  const target = r.targetMs ?? 8000;
  const isPlayer = !tv && state.me && r.participants.includes(state.me);
  const over = el > target + 4000;
  const secs = Math.max(0, el / 1000);
  return (
    <div className="space-y-4">
      <Head state={state} now={Math.min(now, r.endsAt)} label="Stop de stoomboot" />
      <div className="paper space-y-3 p-6 text-center">
        <p className="text-sm font-black uppercase tracking-wider text-[#d92b25]">Doel / target</p>
        <p className="title-font text-6xl">{(target / 1000).toFixed(2)}s</p>
        <div className="relative mx-auto h-24 w-full overflow-hidden rounded-xl bg-[#14234d] text-white">
          <div className="absolute bottom-0 h-6 w-full bg-[#1b2c5e]" />
          <div className="absolute bottom-2 text-5xl" style={{ left: `${Math.min(88, Math.max(0, (el / (target + 3000)) * 100))}%` }}>
            ⛵
          </div>
          {el < 0 && <div className="absolute inset-0 flex items-center justify-center title-font text-6xl">{Math.ceil(-el / 1000)}</div>}
        </div>
        <div className="title-font text-6xl tabular-nums">
          {el < 0 ? "…" : visible ? secs.toFixed(2) : <span className="opacity-40">🌫️ ?.??</span>}
        </div>
        {isPlayer ? (
          mine === null && !r.submitted.includes(state.me!) ? (
            <button
              className="btn btn-red w-full py-6 text-3xl"
              disabled={el < 0 || over}
              onPointerDown={() => {
                const ms = getNow() - r.startedAt;
                setMine(ms);
                act({ type: "stop", ms });
              }}
            >
              🛑 STOP!
            </button>
          ) : (
            <p className="title-font text-2xl text-green-700">Vastgezet! {mine !== null && `${(mine / 1000).toFixed(2)}s`} ✓</p>
          )
        ) : null}
      </div>
      <WaitingOn state={state} now={now} />
    </div>
  );
}

// ------------------------------------------------------------------ quiz
function Quiz({ state, act, now, tv }: GameProps) {
  const r = state.round!;
  const q = r.question!;
  const reveal = r.stage === "answer";
  const locked = r.myAnswer !== undefined || reveal || tv;
  return (
    <div className="space-y-4">
      <Head state={state} now={now} label={`Vraag ${(r.qIndex ?? 0) + 1} / ${r.qTotal}`} />
      <div className="paper p-5">
        <p className="title-font text-2xl leading-snug">{q.q}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {q.options.map((o, i) => {
          const correct = reveal && r.correct === i;
          const wrong = reveal && r.myAnswer === i && r.correct !== i;
          const who = reveal ? state.players.filter((p) => r.choices?.[p.id] === i) : [];
          return (
            <button
              key={i}
              disabled={locked}
              onClick={() => act({ type: "answer", choice: i })}
              className={`rounded-2xl border-4 p-4 text-left text-lg font-bold shadow-[0_5px_0_rgba(0,0,0,.3)] transition ${
                correct ? "border-green-400 bg-green-100 text-green-900" : wrong ? "border-red-400 bg-red-100 text-red-900 shake" : r.myAnswer === i ? "border-[#ffc83d] bg-[#fff4da] text-[#2a1a10]" : "border-transparent bg-[#fff4da] text-[#2a1a10]"
              } ${!locked ? "hover:-translate-y-1" : ""}`}
            >
              <span className="mr-2 inline-block w-7 rounded-full bg-[#d92b25] text-center text-white">{"ABCD"[i]}</span>
              {o}
              {who.length > 0 && <span className="mt-2 flex gap-1">{who.map((p) => <Avatar key={p.id} p={p} size={26} />)}</span>}
            </button>
          );
        })}
      </div>
      {reveal && q.hint && <div className="glass pop p-3 text-sm font-semibold">💡 {q.hint}</div>}
      {!reveal && <WaitingOn state={state} now={now} />}
    </div>
  );
}

// ------------------------------------------------------------------ likely
function Likely({ state, act, now, tv }: GameProps) {
  const r = state.round!;
  const done = r.myPick !== undefined;
  const cands = state.players.filter((p) => r.participants.includes(p.id));
  return (
    <div className="space-y-4">
      <Head state={state} now={now} label="Wie het meest?" />
      <div className="paper p-5">
        <p className="title-font text-3xl leading-snug">{r.prompt}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cands.map((p) => {
          const self = p.id === state.me;
          return (
            <button
              key={p.id}
              disabled={tv || done || self}
              onClick={() => act({ type: "pick", target: p.id })}
              className={`flex flex-col items-center gap-1 rounded-2xl border-4 bg-[#fff4da] p-3 font-black text-[#2a1a10] shadow-[0_5px_0_rgba(0,0,0,.3)] transition ${r.myPick === p.id ? "border-[#d92b25]" : "border-transparent"} ${self ? "opacity-40" : !tv && !done ? "hover:-translate-y-1" : ""}`}
            >
              <Avatar p={p} size={56} />
              {p.name}
              {r.myPick === p.id && <span className="text-xs text-[#d92b25]">jouw keuze 👈</span>}
            </button>
          );
        })}
      </div>
      <WaitingOn state={state} now={now} />
    </div>
  );
}

export function Play(props: GameProps) {
  const { state, tv } = props;
  const r = state.round!;
  const isPart = tv || (state.me && r.participants.includes(state.me));
  if (!isPart) return <Spectating />;
  switch (r.kind) {
    case "poem":
      return r.stage === "write" ? <PoemWrite {...props} /> : <PoemVote {...props} />;
    case "tap":
      return <Tap key={state.roundNo} {...props} />;
    case "stop":
      return <Stop key={state.roundNo} {...props} />;
    case "quiz":
      return <Quiz {...props} />;
    case "likely":
      return <Likely {...props} />;
  }
}
