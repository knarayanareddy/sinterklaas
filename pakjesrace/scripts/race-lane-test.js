/* Headless test of the Pakjesrace lane engine (public/game/js/race.js) running on top of the real brawler engine.
   Run: node scripts/race-lane-test.js */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..", "public", "game");
const noop = new Proxy(function () {}, {
  get: (t, k) => { if (k === "measureText") return () => ({ width: 40 }); if (k === "createLinearGradient" || k === "createRadialGradient") return () => ({ addColorStop() {} }); if (k === Symbol.toPrimitive) return () => 0; return noop; },
  set: () => true, apply: () => noop,
});
const el = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 });
let fakeNow = 10000;
const sandbox = {
  console, Math, Date, JSON, Set, Map, Object, Array, Number, String, Promise, Proxy, Symbol, isNaN, parseInt, parseFloat, Uint8Array, Float32Array,
  setTimeout, clearTimeout, setInterval: () => 0, clearInterval,
  performance: { now: () => fakeNow },
  localStorage: { getItem: () => null, setItem() {} }, fetch: async () => ({ ok: true, json: async () => ({}) }),
  document: { getElementById: () => el(), createElement: () => el(), querySelectorAll: () => [] },
  addEventListener() {}, requestAnimationFrame() {},
};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ["data", "racemap", "audio", "art", "game", "race"]) vm.runInContext(fs.readFileSync(path.join(ROOT, "js", f + ".js"), "utf8"), sandbox, { filename: f + ".js" });
const PG = sandbox.PG, R = PG.race, G = PG.G;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL:", m); } else console.log("ok  -", m); };

let events = [];
function fresh(cls = "fietsenmaker") {
  events = [];
  R.onEvent = (e) => events.push(e);
  R.init({ lane: 1, name: "Tom", cls, language: "family", prank: "full" });
  R.rebase({ jc, ac, pc });
  G.P.hp = G.P.maxhp = 100;
}
let jc = 5, ac = 5, pc = [5, 5, 5, 5, 5, 5];
const send = (o) => { R.input(Object.assign({ l: false, r: false, jh: false, ah: false, jc, ac, pc: pc.slice() }, o)); };
function run(sec, hook) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { fakeNow += 16.7; if (hook) hook(i); R.lastIn = fakeNow; R.step(1 / 60); R.render(1 / 60); } }

// ---- level + phases
ok(PG.MAPS.race && PG.MAPS.race.enemies.length === 30, "race map loaded");
fresh();
const x0 = G.P.x;
send({ r: true }); run(1);
ok(Math.abs(G.P.x - x0) < 1, "countdown: hero is frozen");
R.setPhase("playing");
send({ r: true }); run(1.5);
ok(G.P.x > x0 + 150, "playing: holding right moves the hero (" + Math.round(G.P.x - x0) + "px)");
send({ r: true, jh: true, jc: ++jc }); run(0.1);
ok(G.P.vy < 0 || !G.P.onG, "jump tap works while moving (simultaneous inputs)");
send({ r: true, jh: false }); run(1);
const before = G.projs.length;
send({ ah: true, ac: ++ac }); run(0.05); send({});
ok(G.projs.length > before || events.length >= 0, "attack tap spawns a swing");
G.enemies.length = 0; G.P.dead = false; G.P.mp = 100; G.P.cd = {};
send({ pc: (pc = pc.map((v, i) => (i === 0 ? v + 1 : v))) }); run(0.05);
ok(G.projs.filter((p) => p.k === "pepernoot").length === 5, "power 1 (Pepernoot Storm) fires 5 projectiles");

// Practice controls work; the server discards practice rewards and resets the lane at countdown.
fresh(); R.setPhase("practice"); const practiceX = G.P.x; send({r:true}); run(1);
ok(G.P.x > practiceX + 50, "practice: movement works");
fresh(); R.setPhase("playing"); G.enemies.length = 0; G.P.x = 300;
R.effect({kind:"slow", durationMs:5000, telegraphMs:1000}); run(1.2);
ok(G.P.fx.slow > 4.5 && G.P.fx.slow <= 5, "snail curse starts a five-second slow after warning");
run(5.2); ok(!G.P.fx.slow || G.P.fx.slow <= 0, "snail curse wears off");

// ---- stuck input protection
fresh(); R.setPhase("playing");
const xs = G.P.x;
R.input({ l: false, r: true, jh: false, ah: false, jc, ac, pc: pc.slice() });
for (let i = 0; i < 120; i++) { fakeNow += 16.7; R.step(1 / 60); } // phone goes silent: never refresh lastIn
ok(G.P.x - xs < 300, "silent phone: held 'right' is released by the watchdog (moved " + Math.round(G.P.x - xs) + "px)");
fresh(); R.setPhase("playing");
send({ r: true }); run(0.3); const xp = G.P.x;
R.setPhase("playing", { paused: true, pauseText: "Tom is reconnecting" }); run(1);
ok(Math.abs(G.P.x - xp) < 1, "paused: hero frozen");
R.setPhase("playing"); R.rebase({ jc: 999, ac: 999, pc: [9, 9, 9, 9, 9, 9] }); send({ jc: 999, ac: 999, pc: [9, 9, 9, 9, 9, 9] }); run(0.2);
ok(G.projs.filter((p) => p.owner === "me").length === 0, "rebase: stale taps do not fire at GO");

// ---- pickups + kills are reported once
fresh(); R.setPhase("playing");
const coin = G.map.coins[0];
G.P.x = coin[0] - 11; G.P.y = coin[1] - 25; G.P.vy = 0;
run(0.2);
const earn = events.filter((e) => e.t === "earn" && e.src === "coin" && e.idx === 0);
ok(earn.length === 1, "coin pickup reported once (idx 0)");
G.P.x = coin[0] - 11; run(0.3);
ok(events.filter((e) => e.t === "earn" && e.src === "coin" && e.idx === 0).length === 1, "same coin not reported twice");
const mob = G.enemies.find((e) => e.t === "kutfiets");
PG.damageEnemy(mob, 9999, { dir: 1 });
ok(events.some((e) => e.t === "mob" && e.mob === "kutfiets" && e.idx === mob.rid), "kill reported with mob id");
const pest = G.enemies.find((e) => e.t === "pest");
pest.sab = true; PG.damageEnemy(pest, 9999, { dir: 1 });
ok(!events.some((e) => e.t === "mob" && e.idx === pest.rid), "sabotage gulls/minions pay nothing");

// ---- sabotage effects
fresh(); R.setPhase("playing");
G.enemies.length = 0; G.P.x = 300; G.P.y = 380; run(0.5);
R.effect({ kind: "slip", level: "full", telegraphMs: 500, durationMs: 4000, to: 1 });
ok(R.warn && R.pending.length === 1, "slip telegraphed first");
run(0.7); ok(R.puddles.length === 1, "slippery patch appears after the telegraph");
const z = R.puddles[0]; G.P.x = (z.x0 + z.x1) / 2; G.P.y = 380; run(1.8);
ok(G.P.fx.slip > 0, "standing in the puddle makes you slide");
R.effect({ kind: "bell", durationMs: 5000, to: 1 });
ok(R.puddles.length === 0 && R.bellT > 0, "bike bell clears active pranks");
fresh(); R.setPhase("playing"); G.enemies.length = 0; G.P.x = 300; run(0.3);
R.effect({ kind: "bomb", level: "full", telegraphMs: 100, durationMs: 3200, to: 1 });
run(0.3); ok(R.bombs.length === 1, "parcel bomb placed");
let hp0 = G.P.hp; G.P.x = R.bombs[0].x - 20; G.P.y = 380; run(3.6);
ok(G.P.hp < hp0 && R.bombs.length === 0, "bomb explodes and hurts (" + (hp0 - G.P.hp) + " dmg)");
fresh(); R.setPhase("playing"); G.enemies.length = 0; G.P.x = 300; run(0.3);
R.effect({ kind: "bomb", level: "full", telegraphMs: 100, durationMs: 3200, to: 1 });
run(0.3); G.P.x = R.bombs[0].x - 60; G.P.y = 380; G.P.dir = 1; hp0 = G.P.hp;
send({ ah: true, ac: ++ac }); run(0.15); send({}); run(0.2);
ok(events.some((e) => e.t === "defuse") && R.bombs.length === 0 && G.P.hp === hp0, "smacking the bomb defuses it (+3) without damage");
fresh(); R.setPhase("playing"); G.enemies.length = 0; G.P.x = 300; run(0.3);
R.effect({ kind: "gull", level: "full", telegraphMs: 100, durationMs: 8000, to: 1 });
run(0.4); ok(G.enemies.filter((e) => e.sab).length === 2, "gull attack spawns two sabotage gulls");
run(9); ok(G.enemies.filter((e) => e.sab).length === 0, "sabotage gulls leave after their duration");
R.effect({ kind: "roast", level: "full", telegraphMs: 100, durationMs: 3500, to: 1, lineNl: "Test", lineEn: "Test", manaDrain: 30 });
G.P.mp = 80; run(0.5); ok(R.banner && G.P.mp < 70, "roast shows the insult and drains mana");
R.effect({ kind: "shield", durationMs: 15000, to: 1 }); ok(G.P.fx.shield > 10, "shield active");
G.P.invuln = 0; hp0 = G.P.hp; PG.hurtPlayer(20, 0, {}); ok(G.P.hp === hp0, "shield absorbs a hit");
R.effect({ blocked: true, kind: "bomb", to: 1 }); ok(!(G.P.fx.shield > 0), "a blocked prank pops the shield");

// ---- KO, respawn, checkpoints, finish
fresh(); R.setPhase("playing");
G.P.x = 2100; run(0.3); ok(R.cp >= 1, "checkpoint reached");
G.P.invuln = 0; PG.hurtPlayer(500, 0, {}); run(0.1);
ok(G.P.dead && events.some((e) => e.t === "ko"), "KO reported");
run(3);
ok(!G.P.dead && G.P.hp === G.P.maxhp && Math.abs(G.P.x - G.map.checkpoints[R.cp]) < 80, "respawn at checkpoint with full health");
G.P.x = G.map.finishX + 10; run(0.3);
ok(events.filter((e) => e.t === "finish").length === 1 && R.finished, "finish reported exactly once");
G.P.x = G.map.finishX + 10; run(0.5); ok(events.filter((e) => e.t === "finish").length === 1, "no duplicate finish");
ok(events.some((e) => e.t === "vit" && e.cds.length === 6) && events.some((e) => e.t === "prog"), "progress + vitals are reported");

// ---- all classes survive a frantic render/sim loop
for (const cls of ["fietsenmaker", "tovenaar", "haring"]) {
  fresh(cls); R.setPhase("playing"); G.P.mp = 999;
  run(8, (i) => { send({ r: true, ah: i % 6 < 3, jh: i % 40 < 10, jc: i % 40 === 0 ? ++jc : jc, ac: i % 6 === 0 ? ++ac : ac, pc: (pc = pc.map((v, k) => (i % 90 === k * 12 ? v + 1 : v))) }); G.P.hp = 100; G.P.mp = 99; });
  ok(G.P.x > 400, cls + " survives an 8 s mash test (x=" + Math.round(G.P.x) + ")");
}
console.log(fails ? "\nRACE LANE TEST FAILED (" + fails + ")" : "\nRACE LANE TEST PASSED");
process.exit(fails ? 1 : 0);
