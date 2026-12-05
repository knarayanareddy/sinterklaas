/* Headless smoke test: boots the game in a stubbed DOM and exercises maps, combat, quests, bosses, arena logic.
   Run: node scripts/smoke-test.js  (lane engine: node scripts/race-lane-test.js) */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..", "public", "game");
const noop = new Proxy(function () {}, {
  get: (t, k) => {
    if (k === "measureText") return () => ({ width: 40 });
    if (k === "createLinearGradient" || k === "createRadialGradient") return () => ({ addColorStop() {} });
    if (k === Symbol.toPrimitive) return () => 0;
    return noop;
  },
  set: () => true,
  apply: () => noop,
});
function el() {
  const e = {
    style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, toggle() {} },
    appendChild(c) { this.children.push(c); return c; }, remove() {}, querySelector: () => el(), querySelectorAll: () => [],
    addEventListener() {}, getContext: () => noop, set innerHTML(v) {}, set textContent(v) {}, set className(v) {}, set value(v) {}, get value() { return ""; },
    get firstChild() { return el(); }, offsetWidth: 0, click() {},
  };
  return e;
}
const store = {};
const sandbox = {
  console, Math, Date, JSON, Set, Map, Object, Array, Number, String, Promise, Proxy, Symbol, isNaN, parseInt, parseFloat, Uint8Array, Float32Array,
  setTimeout, clearTimeout, setInterval: () => 0, clearInterval,
  performance: { now: () => Date.now() },
  localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => (store[k] = String(v)) },
  sessionStorage: { getItem: () => null, setItem() {} },
  navigator: { sendBeacon() {} }, Blob: function () {},
  fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true, data: null, rows: [] }) }),
  document: { getElementById: () => el(), createElement: () => el(), querySelectorAll: () => [] },
  innerWidth: 1280, innerHeight: 720,
  addEventListener() {},
  // Real browsers always have `location`. The original harness omitted it, which exposed ui.js assuming it exists.
  // ui.js now guards the access; keep a realistic stub here so URL-dependent paths (e.g. #mp) stay testable.
  location: { hash: "", href: "http://localhost/game/index.html", search: "" },
};
let loopCb = null;
sandbox.requestAnimationFrame = (cb) => { loopCb = cb; };
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ["data", "audio", "art", "game", "ui", "arena"]) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js", f + ".js"), "utf8"), sandbox, { filename: f + ".js" });
}
const PG = sandbox.PG;
let fails = 0;
function ok(cond, msg) { if (!cond) { fails++; console.error("FAIL:", msg); } else console.log("ok  -", msg); }

let now = 1000;
function frames(n, hook) {
  for (let i = 0; i < n; i++) { now += 16.7; if (hook) hook(i); loopCb(now); }
}

PG.boot();
ok(typeof loopCb === "function", "boot starts render loop");
PG.ui.dialog = (lines, cb) => { PG.__lastDialog = lines; if (cb) cb(); };
PG.ui.shop = () => {};
PG.ui.ending = () => { PG.__ended = true; };

// data sanity
let phraseCount = 0;
for (const k in PG.PHRASES) PG.PHRASES[k].forEach((p) => { phraseCount++; if (typeof p[0] !== "string" || typeof p[1] !== "string") ok(false, "phrase shape " + k); });
ok(phraseCount > 120, "phrase count " + phraseCount);
for (const id in PG.MAPS) {
  const m = PG.MAPS[id];
  ok(m.ground.length > 0 && m.w > 900, "map " + id);
  for (const p of m.portals) ok(PG.MAPS[p.to], "portal target " + p.to);
}
ok(PG.ARENA.giftSlots.length >= 15, "arena gift slots " + PG.ARENA.giftSlots.length);

// ---- story ----
for (const cls of Object.keys(PG.CLASSES)) {
  PG.newGame(cls, "Test");
  ok(PG.G.state === "play" && PG.G.mapId === "station", "new game " + cls);
  PG.keys.right = true;
  frames(120, (i) => { if (i % 25 === 0) PG.pressed.jump = true; if (i % 10 === 0) PG.pressed.attack = true; if (i % 40 === 0) PG.pressed.p1 = true; });
  PG.keys.right = false;
  ok(PG.G.P.x > 200, "player moves " + Math.round(PG.G.P.x));
}
PG.newGame("fietsenmaker", "Test");
const G = PG.G, S = () => PG.save;
// quest chain
PG.talk("sint"); ok(S().quest.st === "active" && S().quest.i === 0, "q1 started");
PG.talk("piet"); ok(S().quest.st === "ready", "q1 ready after talking to piet");
PG.talk("sint"); ok(S().quest.i === 1, "q1 completed -> q2");
PG.talk("piet"); ok(S().quest.st === "active", "q2 started");
PG.loadMap("canal", 400);
ok(G.enemies.length >= 10, "canal enemies " + G.enemies.length);
G.P.hp = 99999;
PG.stats = (function (orig) { return function () { const s = orig(); s.maxhp = 99999; return s; }; })(PG.stats);
frames(300, (i) => { PG.keys.right = true; if (i % 30 === 0) PG.pressed.jump = true; if (i % 8 === 0) PG.pressed.attack = true; });
PG.keys.right = false;
for (let i = 0; i < 6; i++) { const e = G.enemies.find((x) => x.t === "kutfiets" && !x.dead); if (e) PG.damageEnemy(e, 9999, { dir: 1 }); }
ok(S().quest.st === "ready" || S().kills >= 5, "kutfiets quest progress kills=" + S().kills);
ok(S().lvl >= 2, "levelled up lvl=" + S().lvl);
// cards + potions + shop-ish
PG.giveCard("roast"); PG.pressed.p7 = true; frames(2);
S().inv.stroopwafel = 2; G.P.hp = 10; PG.usePotion("stroopwafel"); ok(G.P.hp > 10, "potion heals");
// all powers
S().lvl = 8; G.P.mp = 999;
for (let i = 0; i < 6; i++) { G.P.cd = {}; G.P.mp = 999; PG.castPower(i); frames(10); }
ok(G.projs.length >= 0, "powers cast without error");
// finish chain to unlock bosses
S().quest = { i: 3, st: "none", n: 0 };
PG.loadMap("market", 3100);
frames(5);
ok(G.boss && G.boss.t === "meeuwenkoning", "gull king spawns");
S().quest = { i: 4, st: "active", n: 0 };
let states = new Set();
frames(2400, (i) => { if (G.boss) states.add(G.boss.state); G.P.hp = 99999; G.P.dead = false; G.P.mp = 99; if (G.boss) { G.P.x += (G.boss.x - 100 - G.P.x) * 0.02; } PG.pressed.attack = i % 6 === 0; if (i % 50 === 0) PG.pressed.p1 = true; });
ok(states.size >= 3, "gull king uses several states: " + [...states].join(","));
if (G.boss) PG.damageEnemy(G.boss, 99999, { noKb: true }); frames(3);
ok(S().flags.meeuwenkoningDead === true, "gull king defeated flag");
ok(S().quest.st === "ready", "q5 ready after boss");
// boat + frits
S().quest = { i: 5, st: "none", n: 0 };
PG.loadMap("boat", 700); frames(5);
ok(S().quest.st === "active", "q6 auto-active on boat");
ok(G.boss && G.boss.t === "frits", "frits spawns");
states = new Set();
frames(3000, (i) => { if (G.boss) states.add(G.boss.state); G.P.hp = 99999; G.P.dead = false; if (G.boss) { G.P.x += (G.boss.x - 160 - G.P.x) * 0.02; } PG.pressed.attack = i % 6 === 0; });
ok(states.size >= 4, "frits uses several states: " + [...states].join(","));
if (G.boss) PG.damageEnemy(G.boss, 99999, { noKb: true }); frames(3);
ok(S().flags.fritsDead === true, "frits defeated");
ok(G.items.some((i) => i.t === "sack"), "sack appears");
G.P.x = 1790; PG.pressed.interact = true; frames(2);
ok(PG.__ended === true, "ending triggers");
// save / load
PG.persist();
const saved = PG.loadLocal();
ok(saved && saved.lvl === S().lvl, "local save roundtrip");
PG.continueGame(saved); ok(G.state === "play", "continue game");
// deaths
G.P.invuln = 0; G.P.hp = 1; PG.hurtPlayer(50, 0, {}); ok(G.P.dead, "player can die");
frames(200); ok(!G.P.dead, "player respawns");

// ---- arena ----
const net = PG.net, A = PG.arena;
net.pid = "me"; PG.mpName = "Tester"; PG.mpCls = "haring";
net.players = [{ id: "me", name: "Tester", cls: "haring", score: 0 }, { id: "r1", name: "Rival", cls: "tovenaar", score: 0 }];
net.remote.r1 = { id: "r1", name: "Rival", cls: "tovenaar", x: 600, y: 390, tx: 600, ty: 390, w: 22, h: 50, anim: 0, isRemote: true, dir: -1, hp: 100, fxl: [] };
net.room = { hostId: "me", status: "playing" };
A.startMatch({ startedAt: Date.now() + 4500, durationMs: 150000, seed: 4242 });
ok(G.mode === "arena" && A.active, "arena starts");
frames(5);
net.offset = 6000; // jump past countdown
frames(10);
ok(A.phase === "play", "arena phase play");
// stand on gift slot 0
const slot = PG.ARENA.giftSlots[0];
G.P.x = slot[0] - 11; G.P.y = slot[1] - 25; G.P.vy = 0;
net.outbox = [];
frames(2, () => { G.P.x = slot[0] - 11; G.P.y = slot[1] - 25; G.P.vy = -1; });
const claim = net.outbox.find((e) => e.kind === "claim");
ok(!!claim, "gift claim event emitted");
if (claim) { A.onAccepted([claim.key]); ok(A.score >= 1, "claim accepted -> score " + A.score); }
// card use sends event
G.cards = ["bomb", "roast", "steal"]; net.outbox = [];
PG.pressed.p8 = true; frames(2);
ok(net.outbox.some((e) => e.kind === "card" && e.to === "r1"), "card event sent to rival");
// receive every card
for (const id of PG.CARD_IDS) { G.P.dead = false; G.P.invuln = 0; G.P.hp = 100; A.onEvent({ id: 1, kind: "card", from: "r1", data: { c: id, i: 3, t: 4 } }); }
ok(true, "all cards receivable");
// remote projectile hits me
G.P.dead = false; G.P.hp = 100; G.P.invuln = 0; A.score = 4;
A.onEvent({ id: 2, kind: "proj", from: "r1", data: { k: "pepernoot", x: G.P.x - 10, y: G.P.y + 10, w: 14, h: 14, vx: 0, vy: 0, g: 0, life: 0.5, dmg: 15, dir: 1 } });
frames(3);
ok(G.P.hp < 100, "remote projectile hurts (hp " + G.P.hp + ")");
ok(net.outbox.some((e) => e.kind === "hit"), "hit event returned to attacker");
// own projectile emits event
net.outbox = []; G.P.cd = {}; G.P.fx = {}; G.P.mp = 99; PG.castPower(0);
ok(net.outbox.filter((e) => e.kind === "proj").length === 5, "pepernoten emit 5 proj events");
// bomb explodes
G.P.dead = false; G.P.invuln = 0; G.P.hp = 100; A.onEvent({ id: 3, kind: "card", from: "r1", data: { c: "bomb", t: 0.3 } });
G.P.bombPass = 5;
frames(180);
ok(!(G.P.fx.bomb > 0), "bomb fuse ended");
// KO flow
G.P.dead = false; G.P.invuln = 0; G.P.hp = 3; PG.hurtPlayer(40, 0, { from: "r1" });
ok(G.P.dead, "arena KO"); frames(200); ok(!G.P.dead, "arena respawn");
// taunt
PG.pressed.taunt = true; net.outbox = []; frames(2); ok(net.outbox.some((e) => e.kind === "taunt"), "taunt event");
// finish
net.offset = 6000 + 150000; frames(5);
ok(A.finished, "arena finishes");
net.offset = 6000 + 153000; A.endAt = 0; frames(120);
ok(A.endShown, "results shown");

console.log(fails ? "\nSMOKE TEST FAILED (" + fails + ")" : "\nSMOKE TEST PASSED");
process.exit(fails ? 1 : 0);
