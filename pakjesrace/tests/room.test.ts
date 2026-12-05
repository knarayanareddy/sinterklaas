import { describe, expect, it } from "vitest";
import { RaceRoom, cleanName, sanitizeInput, type PlayerRecord } from "../src/lib/race/room";
import { EARN, LEVEL, OBJECTIVES, POWERS, RACE } from "../src/lib/race/config";

function fixture() {
  let now = 1_000_000;
  const alive: Record<number, boolean> = { 0: true, 1: true, 2: true, 3: true };
  let hostAlive = true;
  const room = new RaceRoom("ABCD", "host-secret", { now, rng: () => 0.42 });
  const beat = () => {
    if (hostAlive) room.touchHost(now);
    for (const p of room.players) if (p && alive[p.slot]) room.touchPlayer(p, now);
  };
  const step = (ms = 250) => { now += ms; beat(); room.tick(now); };
  const advance = (ms: number) => { for (let t = 0; t < ms; t += 250) step(250); };
  const join = (name: string, cls = "fietsenmaker") => {
    const r = room.join(name, cls, undefined, now);
    if (!r.ok) throw new Error(r.reason);
    return r;
  };
  const start = () => {
    if (!room.players[0]) join("Mila");
    if (!room.players[1]) join("Tom", "haring");
    room.ready(0, true); room.ready(1, true);
    advance(RACE.AUTO_START_MS + 500);
    advance(RACE.PRACTICE_MS + RACE.COUNTDOWN_MS + 500);
    expect(room.phase).toBe("playing");
  };
  const p = (slot: number) => room.players[slot] as PlayerRecord;
  const earn = (slot: number, src: string, idx: number) => room.hostEvents([{ t: "earn", slot, src, idx }], now);
  const progress = (slot: number, frac: number) => { room.hostEvents([{ t: "prog", slot, frac }], now); };
  /** walk a player to the line in realistic steps (best progress may only grow by 0.2 per report) */
  const finish = (slot: number) => { for (let f = 0.2; f < 1; f += 0.2) progress(slot, f); progress(slot, 0.98); room.hostEvents([{ t: "finish", slot }], now); };
  const give = (slot: number, n: number) => { for (let i = 0; i < n; i++) earn(slot, "coin", i); };
  return { room, step, advance, join, start, p, earn, progress, finish, give, setAlive: (s: number, v: boolean) => (alive[s] = v), setHost: (v: boolean) => (hostAlive = v), now: () => now };
}

describe("pairing", () => {
  it("sanitises nicknames and rejects empty ones", () => {
    expect(cleanName("  <b>Mila</b>  ")).toBe("bMilab");
    expect(cleanName("A".repeat(40))).toHaveLength(RACE.NAME_MAX);
    const f = fixture();
    expect(f.room.join("<<>>", "haring", undefined, f.now())).toMatchObject({ ok: false, reason: "bad_name" });
    expect(f.room.join("Mila", "dragon", undefined, f.now())).toMatchObject({ ok: false, reason: "bad_class" });
  });
  it("seats two players, rejects a third, and de-duplicates names", () => {
    const f = fixture();
    const a = f.join("Sam"), b = f.join("sam");
    expect([a.slot, b.slot]).toEqual([0, 1]);
    expect(f.p(1).name).not.toBe(f.p(0).name);
    expect(f.room.join("Eve", "haring", undefined, f.now())).toMatchObject({ ok: false, reason: "full" });
  });
  it("lets a phone rejoin with its secret token but never lets a stranger take the seat", () => {
    const f = fixture();
    const a = f.join("Sam"); f.join("Eli");
    expect(f.room.join("Sam", "haring", a.token, f.now())).toMatchObject({ ok: true, slot: 0, resumed: true });
    expect(f.room.join("Sam", "haring", "guessed-token", f.now())).toMatchObject({ ok: false, reason: "full" });
  });
  it("refuses new players once the race started, but still accepts reconnects", () => {
    const f = fixture(); f.start();
    expect(f.room.join("Late", "haring", undefined, f.now())).toMatchObject({ ok: false, reason: "in_progress" });
    expect(f.room.join("x", "haring", f.p(0).token, f.now())).toMatchObject({ ok: true, slot: 0, resumed: true });
  });
  it("auto-starts only when both are ready and connected, and cancels if someone un-readies", () => {
    const f = fixture(); f.join("A"); f.join("B");
    f.room.ready(0, true); f.advance(1000);
    expect(f.room.phase).toBe("lobby");
    f.room.ready(1, true); f.advance(1000);
    expect(f.room.autoStartLeft).not.toBeNull();
    f.room.ready(1, false); f.advance(500);
    expect(f.room.autoStartLeft).toBeNull();
    f.room.ready(1, true); f.advance(RACE.AUTO_START_MS + 500);
    expect(f.room.phase).toBe("practice");
  });
  it("frees a disconnected lobby seat so a replacement can join", () => {
    const f = fixture(); f.join("A"); f.join("B");
    f.setAlive(1, false); f.advance(RACE.PRESENCE_TIMEOUT_MS + RACE.LOBBY_SEAT_FREE_MS + 2000);
    expect(f.room.players[1]).toBeNull();
    expect(f.room.join("C", "tovenaar", undefined, f.now())).toMatchObject({ ok: true, slot: 1 });
  });
});

describe("scoring ledger (TV facts)", () => {
  it("awards each pickup exactly once and rejects out-of-range ids", () => {
    const f = fixture(); f.start();
    expect(f.earn(0, "coin", 3)).toBe(1);
    expect(f.earn(0, "coin", 3)).toBe(0);
    expect(f.earn(0, "coin", LEVEL.coins)).toBe(0);
    expect(f.earn(0, "coin", -1)).toBe(0);
    expect(f.earn(0, "diamond", 1)).toBe(0);
    expect(f.p(0).earned).toBe(EARN.coin);
    f.earn(0, "gift", 0); f.earn(0, "secret", 0);
    expect(f.p(0).earned).toBe(EARN.coin + EARN.gift + EARN.secret);
    // the same coin index for the other player is independent
    expect(f.earn(1, "coin", 3)).toBe(1);
  });
  it("ignores facts outside the live match and from finished players", () => {
    const f = fixture(); f.join("A"); f.join("B");
    expect(f.earn(0, "coin", 0)).toBe(0);
    f.start(); f.finish(0);
    expect(f.earn(0, "coin", 1)).toBe(0);
  });
  it("pays mob kills by type and completes objectives once", () => {
    const f = fixture(); f.start();
    for (let i = 0; i < OBJECTIVES.kutfiets.need + 2; i++) f.room.hostEvents([{ t: "mob", slot: 0, mob: "kutfiets", idx: i }], f.now());
    expect(f.p(0).earned).toBe((OBJECTIVES.kutfiets.need + 2) * EARN.mob.kutfiets + OBJECTIVES.kutfiets.bonus);
    expect(f.p(0).objectivesDone.has("kutfiets")).toBe(true);
    for (let i = 0; i < LEVEL.wafels; i++) f.earn(0, "wafel", i);
    expect(f.p(0).objectivesDone.has("wafel")).toBe(true);
  });
  it("applies the catch-up multiplier only to a player far behind", () => {
    const f = fixture(); f.start();
    f.progress(1, 0.2); f.progress(1, 0.4); f.progress(1, 0.6);
    f.earn(0, "gift", 0);
    expect(f.p(0).earned).toBe(Math.ceil(EARN.gift * RACE.CATCHUP_MULT));
    f.earn(1, "gift", 0);
    expect(f.p(1).earned).toBe(EARN.gift);
  });
  it("KO penalty is idempotent and can never push the balance below zero", () => {
    const f = fixture(); f.start();
    f.earn(0, "coin", 0);
    f.room.hostEvents([{ t: "ko", slot: 0, id: "1" }, { t: "ko", slot: 0, id: "1" }, { t: "ko", slot: 0, id: "2" }], f.now());
    expect(f.room.balance(f.p(0))).toBe(0);
    expect(f.p(0).lost).toBe(1);
  });
  it("progress cannot teleport forward", () => {
    const f = fixture(); f.start();
    f.progress(0, 1);
    expect(f.p(0).best).toBeLessThanOrEqual(0.2);
    f.room.hostEvents([{ t: "finish", slot: 0 }], f.now());
    expect(f.p(0).finished).toBe(false); // a lane that hasn't really travelled cannot finish
  });
});

describe("mischief: purchases, sabotage, defence", () => {
  it("charges exactly once, is idempotent per request id and refuses when broke", () => {
    const f = fixture(); f.start();
    const broke = f.room.buy(0, "slip", "req-aaaaaa", f.now());
    expect(broke).toMatchObject({ ok: false, reason: "broke" });
    expect(f.p(0).spent).toBe(0);
    f.give(0, POWERS.slip.cost + 3);
    const first = f.room.buy(0, "slip", "req-bbbbbb", f.now());
    const again = f.room.buy(0, "slip", "req-bbbbbb", f.now());
    expect(first.ok).toBe(true);
    expect(again).toBe(first);
    expect(f.p(0).spent).toBe(POWERS.slip.cost);
    expect(f.room.balance(f.p(0))).toBe(3);
  });
  it("enforces cooldowns, the global prank cooldown, victim mercy and the per-minute cap", () => {
    const f = fixture(); f.start();
    f.give(0, 40);
    expect(f.room.buy(0, "slip", "req-000001", f.now()).ok).toBe(true);
    expect(f.room.buy(0, "slip", "req-000002", f.now())).toMatchObject({ ok: false, reason: "cooldown" });
    expect(f.room.buy(0, "roast", "req-000003", f.now())).toMatchObject({ ok: false, reason: "global_cooldown" });
    f.advance(RACE.PRANK_GLOBAL_COOLDOWN_MS + 500);
    expect(f.room.buy(0, "roast", "req-000004", f.now())).toMatchObject({ ok: false, reason: "mercy" });
    f.advance(POWERS.slip.telegraphMs + POWERS.slip.durationMs + RACE.MERCY_AFTER_MS);
    expect(f.room.buy(0, "roast", "req-000005", f.now()).ok).toBe(true);
  });
  it("caps pranks per victim per minute", () => {
    const f = fixture(); f.start();
    f.p(1).hits = [f.room.t - 1000, f.room.t - 2000, f.room.t - 3000];
    f.give(0, 40);
    expect(f.room.buy(0, "slip", "req-capped1", f.now())).toMatchObject({ ok: false, reason: "cap" });
    expect(f.p(0).spent).toBe(0);
  });
  it("a klomp shield blocks the next prank (the buyer still pays) and is consumed", () => {
    const f = fixture(); f.start();
    f.give(0, 30); f.give(1, 30);
    expect(f.room.buy(1, "shield", "req-shield1", f.now())).toMatchObject({ ok: true, status: "activated" });
    expect(f.room.buy(1, "shield", "req-shield2", f.now())).toMatchObject({ ok: false, reason: "cooldown" });
    const r = f.room.buy(0, "bomb", "req-bomb001", f.now());
    expect(r).toMatchObject({ ok: true, status: "blocked" });
    expect(f.p(0).spent).toBe(POWERS.bomb.cost);
    expect(f.p(1).shieldUntil).toBe(0);
    const fx = f.room.drain().filter((m) => m.type === "fx" && m.data.kind === "bomb");
    expect(fx[0].data.blocked).toBe(true);
  });
  it("the bike-bell gives temporary immunity", () => {
    const f = fixture(); f.start();
    f.give(0, 30); f.give(1, 30);
    f.room.buy(1, "bell", "req-bell001", f.now());
    expect(f.room.buy(0, "slip", "req-slip001", f.now())).toMatchObject({ ok: true, status: "blocked" });
    f.advance(RACE.BELL_IMMUNITY_MS + 3000);
    expect(f.room.buy(0, "roast", "req-roast01", f.now())).toMatchObject({ ok: true, status: "applied" });
  });
  it("respects the victim's prank setting and never charges for a refused prank", () => {
    const f = fixture(); f.start(); f.give(0, 30);
    f.room.setProfile(1, { prank: "off" });
    expect(f.room.buy(0, "gull", "req-gull001", f.now())).toMatchObject({ ok: false, reason: "pranks_off" });
    expect(f.p(0).spent).toBe(0);
    f.room.setProfile(1, { prank: "mild" });
    f.room.buy(0, "slip", "req-slip002", f.now());
    const fx = f.room.drain().find((m) => m.type === "fx" && m.data.kind === "slip")!;
    expect(fx.data.level).toBe("mild");
    expect(fx.data.durationMs).toBe(Math.round(POWERS.slip.durationMs * RACE.MILD_SCALE));
  });
  it("the room-level prank switch overrides everything", () => {
    const f = fixture(); f.join("A"); f.join("B");
    f.room.setHostSettings({ prankLevel: "off" });
    f.room.ready(0, true); f.room.ready(1, true); f.advance(RACE.AUTO_START_MS + RACE.PRACTICE_MS + RACE.COUNTDOWN_MS + 1000);
    f.give(0, 30);
    expect(f.room.buy(0, "slip", "req-room001", f.now())).toMatchObject({ ok: false, reason: "pranks_off" });
  });
  it("fair-finish rule: a finished player cannot buy, and a finished victim cannot be pranked", () => {
    const f = fixture(); f.start(); f.give(0, 30); f.give(1, 30);
    f.finish(1);
    expect(f.room.buy(1, "slip", "req-fin0001", f.now())).toMatchObject({ ok: false, reason: "finished" });
    expect(f.room.buy(0, "slip", "req-fin0002", f.now())).toMatchObject({ ok: false, reason: "target_finished" });
    expect(f.p(0).spent).toBe(0);
  });
  it("rejects malformed purchases and never leaves a negative balance, whatever is spammed", () => {
    const f = fixture(); f.start(); f.give(0, 25);
    expect(f.room.buy(0, "nuke", "req-badkind", f.now())).toMatchObject({ ok: false, reason: "bad_request" });
    expect(f.room.buy(0, "slip", "x", f.now())).toMatchObject({ ok: false, reason: "bad_request" });
    for (let i = 0; i < 200; i++) { f.room.buy(i % 2 as 0 | 1, ["gull", "slip", "bomb", "roast", "shield", "bell"][i % 6], "req-spam" + i + "xyz", f.now()); f.step(250); }
    for (const pl of f.room.players.filter(Boolean)) expect(f.room.balance(pl!)).toBeGreaterThanOrEqual(0);
  });
  it("roasts use an authored line and respect family/spicy mode", () => {
    for (const lang of ["family", "spicy"] as const) {
      const f = fixture(); f.room.setHostSettings({ language: lang }); f.start(); f.give(0, 30);
      f.room.buy(0, "roast", "req-roasty1", f.now());
      const fx = f.room.drain().find((m) => m.type === "fx" && m.data.kind === "roast")!;
      expect(typeof fx.data.lineId).toBe("string");
      if (lang === "family") expect(String(fx.data.lineNl)).not.toMatch(/kut|verdomme|tering|flikker/i);
    }
  });
});

describe("finishing, fairness and results", () => {
  it("awards 60/35 finish bonuses by rank and ends when both are home", () => {
    const f = fixture(); f.start(); f.give(0, 10); f.give(1, 10);
    f.finish(1);
    expect(f.room.phase).toBe("playing");
    expect(f.room.view(f.now()).graceLeftMs).toBe(RACE.FINISH_GRACE_MS);
    f.finish(0);
    expect(f.room.phase).toBe("results");
    const r = f.room.results!;
    expect(r.players.find((x) => x.slot === 1)!.finishBonus).toBe(RACE.FINISH_BONUS[0]);
    expect(r.players.find((x) => x.slot === 0)!.finishBonus).toBe(RACE.FINISH_BONUS[1]);
    expect(r.winnerSlot).toBe(1);
    expect(r.reason).toBe("all_finished");
  });
  it("gives the second runner the grace period, then ends with distance credit", () => {
    const f = fixture(); f.start(); f.give(1, 5);
    f.progress(0, 0.2); f.progress(0, 0.4); f.progress(0, 0.5);
    f.finish(1);
    f.advance(RACE.FINISH_GRACE_MS - 1000);
    expect(f.room.phase).toBe("playing");
    f.advance(2000);
    expect(f.room.phase).toBe("results");
    const dnf = f.room.results!.players.find((x) => x.slot === 0)!;
    expect(dnf.finished).toBe(false);
    expect(dnf.progressCredit).toBe(Math.floor(0.5 * RACE.DNF_PROGRESS_CREDIT));
    expect(f.room.results!.reason).toBe("grace_expired");
  });
  it("spending on pranks lowers the final score one-for-one", () => {
    const f = fixture(); f.start(); f.give(0, 20);
    const before = f.room.liveScore(f.p(0));
    f.room.buy(0, "slip", "req-score01", f.now());
    expect(f.room.liveScore(f.p(0))).toBe(before - POWERS.slip.cost);
  });
  it("detects a draw", () => {
    const f = fixture(); f.start();
    f.room.abort();
    expect(f.room.results!.draw).toBe(true);
    expect(f.room.results!.winnerSlot).toBeNull();
  });
  it("has a hard time cap", () => {
    const f = fixture(); f.start();
    f.advance(RACE.MATCH_CAP_MS + 1000);
    expect(f.room.phase).toBe("results");
    expect(f.room.results!.reason).toBe("time_cap");
  });
});

describe("disconnects", () => {
  it("pauses the race (play time stops) when a phone drops, and resumes on reconnect", () => {
    const f = fixture(); f.start();
    f.advance(2000);
    f.setAlive(1, false);
    f.advance(RACE.PRESENCE_TIMEOUT_MS + 1000);
    expect(f.room.pause).toMatchObject({ reason: "player", slot: 1 });
    const t = f.room.t; f.advance(5000);
    expect(f.room.t).toBe(t);
    expect(f.room.buy(0, "slip", "req-pause01", f.now())).toMatchObject({ ok: false, reason: "paused" });
    f.setAlive(1, true); f.advance(500);
    expect(f.room.pause).toBeNull();
    f.advance(1000);
    expect(f.room.t).toBeGreaterThan(t);
  });
  it("forfeits a player after the pause window, locks their score and lets the other finish", () => {
    const f = fixture(); f.start(); f.give(1, 7);
    f.setAlive(1, false);
    f.advance(RACE.PRESENCE_TIMEOUT_MS + RACE.DISCONNECT_PAUSE_MS + 2000);
    expect(f.p(1).forfeited).toBe(true);
    expect(f.room.phase).toBe("playing");
    f.finish(0);
    expect(f.room.phase).toBe("results");
    expect(f.room.results!.reason).toBe("forfeit");
    expect(f.room.results!.players.find((x) => x.slot === 1)!.balance).toBe(7);
  });
  it("zeroes a dropped phone's held buttons so the character cannot run away forever", () => {
    const f = fixture(); f.start();
    f.room.receiveInput(0, { l: false, r: true, jh: false, ah: false, jc: 1, ac: 1, pc: [0, 0, 0, 0, 0, 0] }, f.now());
    f.room.drain();
    f.setAlive(0, false); f.advance(RACE.PRESENCE_TIMEOUT_MS + 500);
    const out = f.room.drain().filter((m) => m.type === "input" && m.data.slot === 0);
    expect(out.length).toBeGreaterThan(0);
    expect((out[out.length - 1].data.s as { r: boolean }).r).toBe(false);
  });
  it("pauses when the TV disappears and aborts if it never returns", () => {
    const f = fixture(); f.start();
    f.setHost(false); f.advance(RACE.PRESENCE_TIMEOUT_MS + 1000);
    expect(f.room.pause?.reason).toBe("host");
    f.advance(RACE.HOST_LOST_MS + 1000);
    expect(f.room.phase).toBe("results");
    expect(f.room.results!.reason).toBe("host_lost");
  });
  it("ends as abandoned when both players left", () => {
    const f = fixture(); f.start();
    f.setAlive(0, false); f.setAlive(1, false);
    f.advance(RACE.PRESENCE_TIMEOUT_MS + (RACE.DISCONNECT_PAUSE_MS + 2000) * 2 + 1000);
    expect(f.room.phase).toBe("results");
  });
});

describe("rematch", () => {
  it("returns to the lobby with clean ledgers once both vote, then auto-starts again", () => {
    const f = fixture(); f.start(); f.give(0, 9); f.finish(0); f.finish(1);
    expect(f.room.phase).toBe("results");
    f.room.ready(0, true);
    expect(f.room.phase).toBe("results");
    f.room.ready(1, true);
    expect(f.room.phase).toBe("lobby");
    expect(f.p(0).earned).toBe(0); expect(f.p(0).finished).toBe(false);
    expect(f.p(0).ready).toBe(true);
    f.advance(RACE.AUTO_START_MS + 500);
    expect(f.room.phase).toBe("practice");
    expect(f.room.matchNo).toBe(2);
    // the same coin can be earned again in the new match
    f.advance(RACE.PRACTICE_MS + RACE.COUNTDOWN_MS + 500);
    expect(f.earn(0, "coin", 0)).toBe(1);
  });
});

describe("input sanitising", () => {
  it("drops contradictory directions and clamps counters", () => {
    expect(sanitizeInput({ l: true, r: true })).toMatchObject({ l: false, r: false });
    expect(sanitizeInput({ jc: 1e15, pc: [-5, "x"] })).toMatchObject({ jc: 1e9, pc: [0, 0, 0, 0, 0, 0] });
    expect(sanitizeInput(null)).toBeNull();
  });
  it("only forwards input to the TV during the live race", () => {
    const f = fixture(); f.join("A"); f.join("B");
    expect(f.room.receiveInput(0, { r: true }, f.now())).toBeNull();
    f.start(); f.room.drain();
    expect(f.room.receiveInput(0, { r: true }, f.now())).not.toBeNull();
    expect(f.room.drain().some((m) => m.type === "input")).toBe(true);
  });
});


describe("four-player race", () => {
  it("seats four, waits for all, targets the chosen rival, scores and rematches", () => {
    const f = fixture();
    expect(f.room.setHostSettings({ playerLimit: 4 })).toBe(true);
    const joined = ["Sam", "Sam", "Sam", "Sam"].map((n) => f.join(n));
    expect(joined.map((p) => p.slot)).toEqual([0, 1, 2, 3]);
    expect(new Set(f.room.players.map((p) => p!.name.toLowerCase())).size).toBe(4);
    expect(f.room.setHostSettings({playerLimit: 2})).toBe(false);
    expect(f.room.join("Fifth", "haring", undefined, f.now())).toMatchObject({ok:false, reason:"full"});
    for (let i = 0; i < 3; i++) f.room.ready(i, true);
    f.advance(5000); expect(f.room.phase).toBe("lobby");
    f.room.ready(3, true); f.advance(RACE.AUTO_START_MS + RACE.PRACTICE_MS + RACE.COUNTDOWN_MS + 1000);
    expect(f.room.phase).toBe("playing");
    f.give(0, 8); f.room.drain();
    expect(f.room.buy(0, "slip", "choose-target", f.now())).toMatchObject({ok:false, reason:"choose_target"});
    expect(f.room.buy(0, "slip", "invalid-target", f.now(), 0)).toMatchObject({ok:false, reason:"no_target"});
    expect(f.room.buy(0, "slip", "valid-target", f.now(), 3)).toMatchObject({ok:true});
    expect(f.room.drain().find((e) => e.type === "fx")?.data).toMatchObject({from:0,to:3});
    for (let i = 0; i < 4; i++) f.finish(i);
    expect(f.room.phase).toBe("results");
    expect(f.room.results!.players.map((p) => p.finishBonus)).toEqual([60, 35, 20, 10]);
    for (let i = 0; i < 3; i++) f.room.ready(i, true);
    expect(f.room.phase).toBe("results");
    f.room.ready(3, true); expect(f.room.phase).toBe("lobby");
  });
  it("pauses and resumes if the fourth controller disconnects", () => {
    const f = fixture(); f.room.setHostSettings({playerLimit:4});
    for (let i=0;i<4;i++) { f.join(`Player ${i}`); f.room.ready(i,true); }
    f.advance(RACE.AUTO_START_MS + RACE.PRACTICE_MS + RACE.COUNTDOWN_MS + 1000);
    f.setAlive(3,false); f.advance(RACE.PRESENCE_TIMEOUT_MS + 500);
    expect(f.room.pause).toMatchObject({reason:"player", slot:3});
    f.setAlive(3,true); f.step(); expect(f.room.pause).toBeNull();
  });
});

describe("finish-line vocal roasts", () => {
  it("lets a finisher repeat free vocal-only roasts without affecting gameplay or balances", () => {
    const f = fixture(); f.start(); f.finish(0); f.room.drain();
    const before = f.room.view(f.now()).players[1]!;
    for (let i = 0; i < 10; i++) {
      expect(f.room.buy(0, "roast", `finish-roast-${i}`, f.now())).toMatchObject({ok:true, status:"applied", balance:0});
    }
    const fx = f.room.drain().filter(e => e.type === "fx");
    expect(fx).toHaveLength(10);
    expect(fx.every(e => e.data.vocalOnly === true && e.data.to === 1 && e.data.manaDrain === undefined)).toBe(true);
    expect(f.p(0).spent).toBe(0);
    expect(f.room.view(f.now()).players[1]).toMatchObject({vitals:before.vitals, mercyMs:before.mercyMs, shieldMs:before.shieldMs});
    for (const kind of ["slip", "gull", "bomb", "shield", "bell"]) expect(f.room.buy(0, kind, `no-${kind}-123`, f.now())).toMatchObject({ok:false, reason:"finished"});
  });
  it("respects prank opt-outs and does not target finished players", () => {
    const f=fixture(); f.start(); f.finish(0);
    f.room.setProfile(1, {prank:"off"});
    expect(f.room.buy(0,"roast","roast-opt-out",f.now())).toMatchObject({ok:false, reason:"pranks_off"});
    expect(f.room.buy(0,"roast","roast-self-123",f.now(),0)).toMatchObject({ok:false, reason:"no_target"});
  });
});

describe("practice, encouragement, and snail curse", () => {
  it("allows 35 seconds of practice input without awarding score, then starts fresh", () => {
    const f = fixture(); f.join("A"); f.join("B"); f.room.ready(0,true); f.room.ready(1,true);
    f.advance(RACE.AUTO_START_MS + 250); expect(f.room.phase).toBe("practice");
    expect(f.room.receiveInput(0, {r:true}, f.now())).not.toBeNull();
    expect(f.earn(0,"coin",0)).toBe(0); expect(f.p(0).earned).toBe(0);
    const left = f.room.practiceLeft; f.setAlive(1,false); f.advance(RACE.PRESENCE_TIMEOUT_MS + 500);
    expect(f.room.pause?.slot).toBe(1);
    const frozen = f.room.practiceLeft; f.advance(1000); expect(f.room.practiceLeft).toBe(frozen);
    f.setAlive(1,true); f.step(); expect(f.room.pause).toBeNull();
    f.advance(left + RACE.COUNTDOWN_MS + 1000); expect(f.room.phase).toBe("playing");
    expect(f.earn(0,"coin",0)).toBe(1);
  });
  it("emits encouragement every 30 seconds of active play and restricts custom phrases to lobby", () => {
    const f = fixture(); f.join("A"); f.join("B");
    expect(f.room.addCustomPhrase(0,"Lekker bezig, verdomme!")).toBe(true);
    expect(f.room.addCustomPhrase(0,"x".repeat(101))).toBe(false);
    f.start(); f.room.drain();
    expect(f.room.addCustomPhrase(0,"later")).toBe(false);
    f.advance(29_000); expect(f.room.drain().filter(e=>e.type==="encourage")).toHaveLength(0);
    f.advance(31_000); const msgs = f.room.drain().filter(e=>e.type==="encourage");
    expect(msgs).toHaveLength(2); expect(msgs.every(m => String(m.data.lineId).startsWith("enc_clean_"))).toBe(true);
  });
  it("delivers a timed half-speed effect with normal cost and protections", () => {
    const f=fixture(); f.start(); f.give(0, 12); f.room.drain();
    expect(f.room.buy(0,"slow","slow-request-1",f.now())).toMatchObject({ok:true});
    expect(f.room.drain().find(e=>e.type==="fx")?.data).toMatchObject({kind:"slow",to:1,durationMs:5000});
    expect(f.p(0).spent).toBe(12);
  });
});
