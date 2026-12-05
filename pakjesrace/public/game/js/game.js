/* Pakjesavond Pandemonium - core engine: physics, player, combat, enemies, quests, saves */
(function () {
  const PG = window.PG;
  const W = PG.VIEW_W, H = PG.VIEW_H, GY = PG.GROUND;
  const GRAV = 1500, JUMP = 560;

  // ---------- settings ----------
  const defSettings = { spicy: true, tts: true, music: 0.5, sfx: 0.7, diff: "normaal" };
  try { PG.settings = Object.assign({}, defSettings, JSON.parse(localStorage.getItem("pp_settings") || "{}")); } catch (e) { PG.settings = Object.assign({}, defSettings); }
  PG.saveSettings = () => { try { localStorage.setItem("pp_settings", JSON.stringify(PG.settings)); } catch (e) {} };
  PG.playerKey = (function () {
    try {
      let k = localStorage.getItem("pp_key");
      if (!k) { k = "p" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem("pp_key", k); }
      return k;
    } catch (e) { return "p" + Math.random().toString(36).slice(2, 12); }
  })();

  PG.keys = {};
  PG.pressed = {};
  const G = (PG.G = {
    mode: "title", state: "title", t: 0, cam: 0, map: null, mapId: null, bg: null, P: null,
    enemies: [], projs: [], parts: [], floaters: [], items: [], npcs: [], bubbles: [], boss: null,
    wallX: null, shake: 0, banner: null, cards: [], ambT: 0, hint: null,
  });
  PG.save = null;

  // ---------- helpers ----------
  const ov = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const inGround = (cx) => { for (const s of G.map.ground) if (cx >= s[0] && cx <= s[1]) return true; return false; };
  PG.inGround = inGround;
  PG.overlap = ov;
  const diff = () => PG.DIFFS[PG.settings.diff] || PG.DIFFS.normaal;

  PG.emit = function (x, y, n, col, spd, life, g) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = (spd || 120) * (0.3 + Math.random() * 0.7);
      G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: (life || 0.6) * (0.6 + Math.random() * 0.6), age: 0, col: col || "#fff", size: 2 + Math.random() * 3, g: g === undefined ? 400 : g });
    }
  };
  PG.floater = function (x, y, txt, col, big) { G.floaters.push({ x, y, txt, col: col || "#fff", life: 1.0, age: 0, big }); };
  PG.bubble = function (ref, text, dur) { G.bubbles = G.bubbles.filter((b) => b.ref !== ref); G.bubbles.push({ ref, text, life: dur || 3.2, age: 0 }); };
  PG.shake = (v) => { G.shake = Math.max(G.shake, v); };

  // ---------- stats / player ----------
  PG.stats = function () {
    const s = PG.save, c = PG.CLASSES[s.cls];
    if (G.mode === "arena" || G.mode === "race") return { maxhp: 100, maxmp: 100, atk: 12 + (s.cls === "fietsenmaker" ? 2 : 0), spd: c.spd, lvl: 99 };
    const L = s.lvl - 1;
    const r = { maxhp: c.hp + c.hpG * L, maxmp: c.mp + c.mpG * L, atk: c.atk + c.atkG * L, spd: c.spd, lvl: s.lvl };
    for (const g of PG.GEAR) if (s.gear[g.id]) { const st = g.stat; r.maxhp += st.hp || 0; r.maxmp += st.mp || 0; r.atk += st.atk || 0; r.spd += st.spd || 0; }
    return r;
  };

  function makePlayer(cls) {
    return { cls, x: 0, y: 0, w: 22, h: 50, vx: 0, vy: 0, dir: 1, onG: false, onPlat: false, jumps: 0, coyote: 0, cd: {}, atkT: 0, atkCd: 0, invuln: 0, hp: 1, mp: 1, dropT: 0, fx: {}, dash: null, dead: false, deadT: 0, safe: { x: 100, y: 300 }, bombPass: 0, anim: 0, hurtT: 0 };
  }

  PG.makePlayer = makePlayer;
  PG.defaultSave = function (cls, name) {
    return { v: 1, cls, name: name || "Held", lvl: 1, xp: 0, gold: 20, gear: {}, inv: { stroopwafel: 2, chocomel: 1, pepernoten: 0 }, quest: { i: 0, st: "none", n: 0 }, flags: {}, got: {}, codex: {}, map: "station", kills: 0, playtime: 0, hp: 0, mp: 0 };
  };

  PG.newGame = function (cls, name) {
    PG.save = PG.defaultSave(cls, name);
    G.mode = "story";
    G.cards = [];
    G.P = makePlayer(cls);
    const st = PG.stats();
    G.P.hp = st.maxhp; G.P.mp = st.maxmp;
    PG.loadMap("station");
    G.state = "play";
  };
  PG.continueGame = function (data) {
    PG.save = Object.assign(PG.defaultSave(data.cls, data.name), data);
    PG.save.codex = PG.save.codex || {}; PG.save.got = PG.save.got || {}; PG.save.flags = PG.save.flags || {};
    G.mode = "story";
    G.cards = [];
    G.P = makePlayer(PG.save.cls);
    const st = PG.stats();
    G.P.hp = Math.max(1, Math.min(st.maxhp, PG.save.hp || st.maxhp)); G.P.mp = st.maxmp;
    PG.loadMap(PG.save.map || "station");
    G.state = "play";
  };

  PG.persist = function () {
    if (!PG.save || G.mode !== "story") return;
    PG.save.hp = Math.round(G.P.hp);
    PG.save.map = G.mapId;
    try { localStorage.setItem("pp_save_v1", JSON.stringify(PG.save)); } catch (e) {}
  };
  PG.loadLocal = function () { try { const s = localStorage.getItem("pp_save_v1"); return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  PG.cloudSave = async function () {
    if (!PG.save) return false;
    PG.persist();
    try {
      const r = await fetch("/api/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ playerKey: PG.playerKey, data: PG.save }) });
      return r.ok;
    } catch (e) { return false; }
  };
  PG.cloudLoad = async function () {
    try {
      const r = await fetch("/api/save?playerKey=" + encodeURIComponent(PG.playerKey));
      const j = await r.json();
      return j.data || null;
    } catch (e) { return null; }
  };
  PG.submitScore = async function (mode, score, meta) {
    try {
      await fetch("/api/scores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ playerKey: PG.playerKey, name: (PG.save && PG.save.name) || PG.mpName || "Speler", mode, score, meta }) });
    } catch (e) {}
  };

  // ---------- map loading ----------
  const bgCache = {};
  PG.loadMap = function (id, spawnX, opts) {
    const map = PG.getMap(id);
    G.map = map; G.mapId = id;
    if (!bgCache[id]) bgCache[id] = PG.art.makeBg(map);
    G.bg = bgCache[id];
    G.enemies = []; G.projs = []; G.items = []; G.npcs = []; G.parts = []; G.floaters = []; G.bubbles = [];
    G.boss = null; G.wallX = null; G.hint = null;
    const P = G.P;
    P.x = (spawnX === undefined ? map.start : spawnX); P.y = GY - P.h - 4; P.vx = 0; P.vy = 0; P.dash = null;
    P.safe = { x: P.x, y: P.y };
    G.cam = PG.clamp(P.x - W * 0.45, 0, Math.max(0, map.w - W));
    if (G.mode === "story") {
      const sv = PG.save;
      for (const n of map.npcs || []) G.npcs.push({ id: n.id, x: n.x, y: GY, dir: -1 });
      for (const e of map.enemies || []) spawnEnemy(e.t, e.x);
      (map.coins || []).forEach((c, i) => { if (!sv.got[id + "c" + i]) G.items.push({ t: "coin", x: c[0], y: c[1], key: id + "c" + i }); });
      (map.items || []).forEach((it, i) => {
        const q = PG.QUESTS[sv.quest.i];
        if (q && q.id === it.quest && sv.quest.st === "active" && !sv.got[id + "i" + i]) G.items.push({ t: it.t, x: it.x, y: it.y, key: id + "i" + i, quest: it.quest });
      });
      if (map.boss && sv.flags[map.boss.id + "Dead"] && map.boss.id === "frits") G.items.push({ t: "sack", x: 1800, y: GY - 30 });
      if (id === "boat" && sv.quest.i === 5 && sv.quest.st === "none") { sv.quest.st = "active"; sv.quest.n = 0; }
      G.banner = { text: map.name, t: 3 };
      if (!(opts && opts.keepMusic)) PG.audio.playMusic(map.music);
      PG.persist();
    }
  };

  // ---------- physics ----------
  function moveEntity(e, dt, o) {
    o = o || {};
    e.x += e.vx * dt;
    const minX = o.player && G.wallX != null ? G.wallX : 0;
    if (e.x < minX) { e.x = minX; e.vx = Math.max(0, e.vx); }
    if (e.x > G.map.w - e.w) { e.x = G.map.w - e.w; e.vx = Math.min(0, e.vx); }
    if (o.fly) { e.y += e.vy * dt; e.onG = false; return false; }
    const pb = e.y + e.h;
    e.vy = Math.min(900, e.vy + GRAV * dt);
    e.y += e.vy * dt;
    const nb = e.y + e.h;
    e.onG = false; e.onPlat = false;
    if (e.vy >= 0) {
      const cx = e.x + e.w / 2;
      if (pb <= GY + 2 && nb >= GY && inGround(cx)) { e.y = GY - e.h; e.vy = 0; e.onG = true; }
      else if (!(e.dropT > 0)) {
        for (const p of G.map.plats) {
          if (e.x + e.w > p[0] + 2 && e.x < p[0] + p[2] - 2 && pb <= p[1] + 3 && nb >= p[1]) { e.y = p[1] - e.h; e.vy = 0; e.onG = true; e.onPlat = true; break; }
        }
      }
    }
    return e.onG;
  }
  PG.moveEntity = moveEntity;

  // ---------- projectiles ----------
  PG.fire = function (s, local) {
    const p = Object.assign({ w: 14, h: 14, vx: 0, vy: 0, g: 0, life: 1, dmg: 10, pierce: false, dir: 1, fx: null, age: 0, owner: "me" }, s);
    p.hit = new Set();
    G.projs.push(p);
    if (G.mode === "arena" && p.owner === "me" && !local && PG.net) PG.net.emitProj(s);
    return p;
  };
  const dmgMul = () => (G.P.fx.buff > 0 ? 1.3 : 1);

  function updateProjs(dt) {
    const P = G.P;
    for (let i = G.projs.length - 1; i >= 0; i--) {
      const p = G.projs[i];
      p.age += dt;
      if (p.age >= p.life) { G.projs.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > H + 40 || p.x < -100 || p.x > G.map.w + 100) { G.projs.splice(i, 1); continue; }
      if (p.g > 0 && p.vy > 0 && !p.pierce && p.y + p.h >= GY && inGround(p.x + p.w / 2)) {
        PG.emit(p.x, GY, 5, p.k === "poop" ? "#fff" : "#c98a4a", 80, 0.4);
        G.projs.splice(i, 1); continue;
      }
      let dead = false;
      if (p.owner === "me") {
        for (const e of G.enemies) {
          if (e.dead || p.hit.has(e) || !ov(p, e)) continue;
          p.hit.add(e);
          damageEnemy(e, p.dmg, p);
          if (!p.pierce) { dead = true; break; }
        }
      } else if (!P.dead && !p.hit.has("P") && ov(p, P)) {
        if (P.invuln <= 0 && !(P.dash && P.dash.t > 0)) {
          p.hit.add("P");
          const m = p.owner === "enemy" && G.mode === "story" ? diff().dmgMul : 1;
          PG.hurtPlayer(p.dmg * m, p.x + p.w / 2, { fx: p.fx, from: p.owner === "enemy" ? null : p.owner, kb: p.kb });
          if (!p.pierce) dead = true;
        }
      }
      if (dead) { PG.emit(p.x, p.y, 6, "#fff", 120, 0.4); G.projs.splice(i, 1); }
    }
  }

  // ---------- player combat ----------
  PG.hurtPlayer = function (dmg, srcX, o) {
    const P = G.P;
    o = o || {};
    if (P.dead || P.invuln > 0) return;
    if (P.fx.shield > 0) { PG.floater(P.x, P.y - 10, "BLOCK", "#6ec6ff"); P.invuln = 0.3; return; }
    dmg = Math.max(1, Math.round(dmg));
    P.hp -= dmg;
    P.invuln = 0.9; P.hurtT = 0.3;
    const dir = P.x + P.w / 2 < srcX ? -1 : 1;
    P.vx = dir * 260 * (o.kb || 1); P.vy = -260 * (o.kb ? Math.min(1.4, o.kb) : 1);
    PG.floater(P.x + P.w / 2, P.y - 6, "-" + dmg, "#ff5a5a", true);
    PG.audio.sfx("hurt"); PG.shake(5);
    PG.emit(P.x + P.w / 2, P.y + 20, 8, "#ff5a5a", 160, 0.4);
    if (o.fx) PG.applyFx(o.fx);
    if (G.mode === "arena" && PG.net) PG.net.onHit(o.from, dmg);
    if (Math.random() < 0.45) hurtLine();
    if (P.hp <= 0) {
      P.hp = 0;
      if (G.mode === "arena") PG.arena.onKO(o.from);
      else if (G.mode === "race") PG.race.onKO(o.from);
      else die();
    }
  };
  let hurtCool = 0;
  function hurtLine() {
    if (G.t - hurtCool < 2.5) return;
    hurtCool = G.t;
    const r = PG.say("hurt", "hero", { pri: 1, silent: true });
    if (r) PG.bubble(G.P, r.nl, 1.8);
  }
  PG.applyFx = function (fx) {
    const P = G.P;
    for (const k in fx) {
      if (!fx[k]) continue;
      P.fx[k] = Math.max(P.fx[k] || 0, fx[k]);
      if (k === "bomb") P.bombMax = fx[k];
    }
  };

  function die() {
    const P = G.P;
    P.dead = true; P.deadT = 2.0;
    PG.audio.sfx("lose");
    const lost = Math.floor(PG.save.gold * 0.1);
    PG.save.gold -= lost;
    const r = PG.say("ko", "hero", { pri: 2 });
    if (r) PG.bubble(P, r.nl, 2);
    PG.emit(P.x + 11, P.y + 25, 24, "#ffd23f", 220, 0.9);
  }
  function respawn() {
    const P = G.P, st = PG.stats();
    P.dead = false; P.hp = st.maxhp; P.mp = st.maxmp; P.fx = {}; P.invuln = 2;
    PG.loadMap(G.mapId, G.map.start, { keepMusic: true });
    // restore boss encounters
  }

  function fallInWater() {
    const P = G.P, st = PG.stats();
    PG.audio.sfx("splash");
    PG.emit(P.x + 11, GY + 20, 22, "#9fd8ff", 220, 0.7);
    PG.shake(4);
    const r = PG.say("plons", "hero", { pri: 1, silent: true });
    if (r) PG.bubble(P, r.nl, 2);
    if (G.mode === "arena") { PG.arena.onWater(); }
    else {
      P.hp = Math.max(1, P.hp - Math.round(st.maxhp * 0.1));
      PG.floater(P.x, GY - 40, "PLONS!", "#9fd8ff", true);
    }
    P.x = P.safe.x; P.y = P.safe.y - 4; P.vx = 0; P.vy = 0; P.invuln = 1.4;
    if (G.mode === "arena") { const sp = PG.pick(G.map.spawns); P.x = sp[0]; P.y = sp[1] - P.h; }
  }

  function basicAttack() {
    const P = G.P, c = PG.CLASSES[P.cls], st = PG.stats();
    if (P.atkCd > 0 || P.fx.stun > 0 || P.dead) return;
    P.atkCd = c.basicCd; P.atkT = 0.001;
    PG.audio.sfx("swing");
    const dmg = st.atk * dmgMul();
    if (c.basic === "melee") {
      PG.fire({ k: "melee", x: P.dir > 0 ? P.x + P.w : P.x - c.reach, y: P.y - 2, w: c.reach, h: P.h + 4, life: 0.13, dmg, pierce: true, dir: P.dir, col: P.cls === "haring" ? "#bfe6ff" : "#fff6c8", fx: null, kb: 1 });
    } else {
      PG.fire({ k: "wafel", x: P.x + 6 + P.dir * 14, y: P.y + 10, w: 20, h: 20, vx: P.dir * 640, life: 0.75, dmg: dmg * 0.95, dir: P.dir });
    }
  }
  PG.basicAttack = basicAttack;

  PG.powerUnlocked = (p) => PG.stats().lvl >= p.unlock;
  PG.castPower = function (idx) {
    const P = G.P, p = PG.POWERS[idx], st = PG.stats();
    if (!p || P.dead || P.fx.stun > 0) return;
    if (!PG.powerUnlocked(p)) { PG.ui.toast("Unlocks at level " + p.unlock); return; }
    if ((P.cd[p.id] || 0) > 0) return;
    if (P.mp < p.mp) { PG.floater(P.x, P.y - 10, "Geen mana!", "#8ab4ff"); return; }
    P.mp -= p.mp; P.cd[p.id] = p.cd * (G.mode === "arena" ? 1.2 : 1);
    const dmg = st.atk * dmgMul(), d = P.dir, cx = P.x + P.w / 2;
    P.atkT = 0.001;
    let line = Math.random() < 0.7;
    if (p.id === "pepernoten") {
      PG.audio.sfx("cast");
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.14;
        PG.fire({ k: "pepernoot", x: cx - 7 + d * 16, y: P.y + 14, w: 14, h: 14, vx: Math.cos(a) * 540 * d, vy: Math.sin(a) * 540 - 40, g: 260, life: 0.9, dmg: dmg * 0.65, dir: d });
      }
    } else if (p.id === "bel") {
      PG.audio.sfx("bell");
      P.dash = { t: 0.22, d, tick: 0 }; P.invuln = Math.max(P.invuln, 0.35);
    } else if (p.id === "wafel") {
      PG.audio.sfx("heal");
      const heal = Math.round(st.maxhp * (G.mode === "arena" ? 0.3 : 0.35));
      P.hp = Math.min(st.maxhp, P.hp + heal);
      PG.floater(cx, P.y - 8, "+" + heal, "#6ee07a", true);
      PG.emit(cx, P.y + 20, 16, "#ffe18a", 120, 0.8, -60);
      if (G.mode === "arena" && PG.net) PG.net.emitFx("heal", cx, P.y);
    } else if (p.id === "klomp") {
      PG.audio.sfx("stomp"); PG.shake(8);
      PG.fire({ k: "shock", x: cx - 150, y: P.y + P.h - 40, w: 300, h: 50, life: 0.35, dmg: dmg * 1.1, pierce: true, fx: { stun: 1.2 }, kb: 1.3 });
      PG.emit(cx, GY, 20, "#e0b070", 260, 0.6);
    } else if (p.id === "haring") {
      PG.audio.sfx("herring");
      PG.fire({ k: "haring", x: cx - 14 + d * 18, y: P.y + 16, w: 30, h: 16, vx: d * 470, life: 1.0, dmg: dmg * 0.8, dir: d, fx: { slow: 4, poison: 4 } });
    } else if (p.id === "ult") {
      PG.audio.sfx("ult"); PG.shake(10);
      if (P.cls === "fietsenmaker") PG.fire({ k: "bike", x: d > 0 ? P.x + 10 : P.x - 80, y: P.y - 6, w: 90, h: 58, vx: d * 560, life: 1.4, dmg: dmg * 3.2, pierce: true, dir: d, kb: 1.8 });
      else if (P.cls === "tovenaar") PG.fire({ k: "beam", x: d > 0 ? P.x + P.w : P.x - 620, y: P.y + 4, w: 620, h: 46, life: 0.5, dmg: dmg * 3.5, pierce: true, dir: d, kb: 1.4 });
      else for (let i = 0; i < 10; i++) PG.fire({ k: "rain", x: cx - 420 + i * 84 + Math.random() * 40, y: -30 - Math.random() * 120, w: 22, h: 14, vy: 480 + Math.random() * 200, life: 1.6, dmg: dmg * 1.5, dir: d, kb: 0.8 });
    }
    if (line) {
      const cat = "cast_" + p.id;
      const r = PG.say(cat, "hero", { pri: 1, silent: true });
      if (r) PG.bubble(P, r.nl, 1.6);
    }
  };

  PG.usePotion = function (id) {
    const P = G.P, inv = PG.save.inv, st = PG.stats();
    if (G.mode !== "story" || P.dead) return;
    if (!inv[id] || inv[id] <= 0) { PG.ui.toast("Geen " + PG.ITEMS[id].name + " meer!"); return; }
    if (id === "stroopwafel") { if (P.hp >= st.maxhp) return; P.hp = Math.min(st.maxhp, P.hp + 60); PG.floater(P.x, P.y - 8, "+60", "#6ee07a", true); PG.audio.sfx("heal"); }
    if (id === "chocomel") { if (P.mp >= st.maxmp) return; P.mp = Math.min(st.maxmp, P.mp + 45); PG.floater(P.x, P.y - 8, "+45 MP", "#8ab4ff", true); PG.audio.sfx("heal"); }
    if (id === "pepernoten") { P.fx.buff = 60; PG.floater(P.x, P.y - 8, "+30% DMG", "#ffb347", true); PG.audio.sfx("cast"); }
    inv[id]--;
  };

  // ---------- RPG ----------
  PG.addXp = function (n) {
    const s = PG.save;
    if (G.mode !== "story" || s.lvl >= PG.MAX_LEVEL) return;
    s.xp += n;
    while (s.lvl < PG.MAX_LEVEL && s.xp >= PG.xpNeed(s.lvl)) {
      s.xp -= PG.xpNeed(s.lvl); s.lvl++;
      const st = PG.stats();
      G.P.hp = st.maxhp; G.P.mp = st.maxmp;
      PG.audio.sfx("level"); PG.emit(G.P.x + 11, G.P.y + 20, 30, "#ffd23f", 260, 1);
      PG.floater(G.P.x, G.P.y - 20, "LEVEL " + s.lvl + "!", "#ffd23f", true);
      const un = PG.POWERS.find((p) => p.unlock === s.lvl);
      PG.ui.toast("Level " + s.lvl + "!" + (un ? "  Unlocked: " + un.nl + " [" + un.key + "]" : ""));
      const r = PG.say("levelup", "hero", { pri: 2 });
      if (r) PG.bubble(G.P, r.nl, 2.5);
    }
  };
  PG.addGold = (n) => { PG.save.gold += n; };
  PG.giveCard = function (id) {
    id = id || PG.pick(PG.CARD_IDS);
    if (G.cards.length >= 3) { PG.ui.toast("Kaartenhand vol (3)"); return false; }
    G.cards.push(id);
    PG.audio.sfx("card");
    PG.ui.toast("Strafkaart: " + PG.CARDS[id].nl + " " + PG.CARDS[id].icon);
    return true;
  };

  // ---------- quests ----------
  PG.curQuest = () => PG.QUESTS[PG.save.quest.i] || null;
  PG.questEvent = function (type, target) {
    const s = PG.save.quest, q = PG.QUESTS[s.i];
    if (!q || s.st !== "active" || q.goal.type !== type || q.goal.target !== target) return;
    s.n++;
    if (s.n >= q.goal.n) {
      s.n = q.goal.n;
      if (q.giver === null) { completeQuest(); return; }
      s.st = "ready";
      PG.ui.toast("Quest klaar: " + q.name + " - keer terug naar " + PG.NPCS[q.giver].name);
      PG.audio.sfx("gold");
    } else PG.ui.toast(q.name + ": " + s.n + "/" + q.goal.n);
  };
  function completeQuest() {
    const s = PG.save.quest, q = PG.QUESTS[s.i];
    PG.addXp(q.reward.xp); PG.addGold(q.reward.gold);
    if (q.reward.card) PG.giveCard();
    PG.ui.toast("Beloning: " + q.reward.xp + " XP, " + q.reward.gold + " stuivers");
    PG.audio.sfx("fanfare");
    s.i++; s.st = "none"; s.n = 0;
    PG.persist();
  }
  PG.talk = function (npcId) {
    const sv = PG.save, s = sv.quest, q = PG.QUESTS[s.i], N = PG.NPCS[npcId];
    const after = [];
    let lines = null, onEnd = null;
    if (q && s.st === "ready" && q.giver === npcId) {
      lines = q.done.slice();
      onEnd = () => {
        completeQuest();
        const nq = PG.QUESTS[s.i];
        if (nq && nq.giver === npcId) startQuest(npcId);
      };
    } else if (q && s.st === "none" && q.giver === npcId) {
      return startQuest(npcId);
    } else if (q && s.st === "active" && q.goal.type === "talk" && q.goal.target === npcId) {
      lines = [["piet", "Ha, de Sint stuurt je! Neem deze stroopwafels en pepernoten mee.", "Ah, Sint sent you! Take these stroopwafels and pepernoten."], ["piet", "Kijk uit voor die kutfietsen, ze zijn zo gek als een deur!", "Watch out for those crappy bikes, they're crazy as a door!"]];
      onEnd = () => { sv.inv.stroopwafel += 2; sv.inv.pepernoten += 1; PG.questEvent("talk", npcId); PG.ui.toast("+2 Stroopwafel, +1 Zak Pepernoten"); if (N.shop) PG.ui.shop(); };
      return PG.ui.dialog(lines, onEnd);
    } else {
      const spicy = PG.settings.spicy;
      const pool = (PG.PHRASES[npcId] || []).filter((p) => spicy || !p[2]);
      const p = PG.pick(pool.length ? pool : [["Gezellig!", "Cozy!"]]);
      lines = [[npcId, p[0], p[1]]];
      onEnd = () => { if (N.shop) PG.ui.shop(); };
    }
    PG.ui.dialog(lines, onEnd);
  };
  function startQuest(npcId) {
    const s = PG.save.quest, q = PG.QUESTS[s.i];
    PG.ui.dialog(q.start, () => {
      s.st = "active"; s.n = 0;
      PG.ui.toast("Nieuwe quest: " + q.name);
      if (q.goal.type === "boss" && PG.save.flags[q.goal.target + "Dead"]) { s.n = q.goal.n; s.st = q.giver ? "ready" : "active"; }
      PG.audio.sfx("ui");
      // quest items appear after accepting
      if (q.goal.type === "item") PG.loadMap(G.mapId, G.P.x, { keepMusic: true });
      PG.persist();
    });
  }

  // ---------- enemies ----------
  function spawnEnemy(t, x, y, extra) {
    const d = PG.ENEMIES[t], df = diff();
    const e = { t, x: x - d.w / 2, y: y !== undefined ? y : d.fly ? 150 + Math.random() * 90 : GY - d.h, w: d.w, h: d.h, vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1, hp: Math.round(d.hp * df.hpMul), maxhp: Math.round(d.hp * df.hpMul), seed: Math.random() * 10, state: "idle", stT: Math.random() * 1.5, home: x, hitT: 0, hitCd: 0, stun: 0, slow: 0, poison: 0, y0: 0, flash: 0, dead: false, onG: false };
    e.y0 = e.y;
    if (extra) Object.assign(e, extra);
    G.enemies.push(e);
    return e;
  }
  PG.spawnEnemy = spawnEnemy;

  function damageEnemy(e, dmg, p) {
    if (e.dead) return;
    const d = PG.ENEMIES[e.t];
    let crit = Math.random() < 0.1;
    dmg = Math.round(dmg * (0.9 + Math.random() * 0.2) * (crit ? 1.7 : 1));
    e.hp -= dmg; e.hitT = 0.18;
    PG.floater(e.x + e.w / 2, e.y - 4, String(dmg) + (crit ? "!" : ""), crit ? "#ffd23f" : "#fff", crit);
    PG.audio.sfx("hit", 0.7);
    PG.emit(e.x + e.w / 2, e.y + e.h / 2, 5, "#fff6c8", 140, 0.35);
    if (p && p.fx) {
      if (!d.boss) { if (p.fx.stun) e.stun = Math.max(e.stun, p.fx.stun + 0.8); }
      if (p.fx.slow) e.slow = Math.max(e.slow, p.fx.slow);
      if (p.fx.poison) e.poison = Math.max(e.poison, p.fx.poison);
    }
    if (!d.boss && !(p && p.noKb)) { const dir = p && p.dir ? p.dir : e.x < G.P.x ? -1 : 1; e.vx = dir * 180 * ((p && p.kb) || 1); if (!e.fly && !d.fly) e.vy = -170; }
    if (e.hp <= 0) killEnemy(e);
  }
  PG.damageEnemy = damageEnemy;

  function killEnemy(e, silent) {
    e.dead = true;
    const d = PG.ENEMIES[e.t], sv = PG.save;
    PG.emit(e.x + e.w / 2, e.y + e.h / 2, d.boss ? 50 : 16, d.boss ? "#ffd23f" : "#ffb347", d.boss ? 360 : 200, 0.8);
    PG.audio.sfx(d.boss ? "boom" : "coin", 0.8);
    if (d.boss) PG.shake(14);
    if (silent) return;
    if (G.mode === "race") { PG.race.onKill(e); return; }
    sv.kills++;
    PG.addXp(d.xp); 
    const gold = Math.round(d.gold * (0.8 + Math.random() * 0.5));
    for (let i = 0; i < Math.min(5, Math.ceil(gold / 2)); i++) G.items.push({ t: "coin", x: e.x + e.w / 2 + (Math.random() - 0.5) * 40, y: Math.min(e.y + e.h / 2, GY - 14), gold: Math.ceil(gold / Math.min(5, Math.ceil(gold / 2))), drop: true, vx: (Math.random() - 0.5) * 120 });
    if (Math.random() < 0.22) G.items.push({ t: "stroopwafel", x: e.x + e.w / 2, y: Math.min(e.y + e.h / 2, GY - 14), drop: true, vx: 0 });
    if (Math.random() < 0.12 || d.boss) PG.giveCard();
    PG.questEvent("kill", e.t);
    if (d.boss) {
      sv.flags[e.t + "Dead"] = true;
      G.wallX = null; G.boss = null;
      PG.questEvent("boss", e.t);
      PG.audio.sfx("fanfare");
      PG.floater(e.x + e.w / 2, e.y - 20, "VICTORIE!", "#ffd23f", true);
      if (e.t === "meeuwenkoning") { PG.ui.toast("De Pakjesboot is bereikbaar! →"); }
      if (e.t === "frits") { G.items.push({ t: "sack", x: 1800, y: GY - 30 }); PG.ui.toast("Pak Sint's zak! [E]"); }
      PG.audio.playMusic(G.map.id === "boat" ? "hub" : "battle");
      for (const o of G.enemies) if (!o.dead && o !== e && o.minion) killEnemy(o, true);
    } else if (Math.random() < 0.35) {
      const r = PG.say("kill", "hero", { pri: 1, silent: true });
      if (r) PG.bubble(G.P, r.nl, 1.8);
    }
  }

  function enemySay(e, force) {
    if (G.t - G.ambT < 6 && !force) return;
    G.ambT = G.t;
    const r = PG.say("taunt_" + e.t, e.t, { pri: 1, silent: true });
    if (r) PG.bubble(e, r.nl, 3);
    if (r) PG.ui.caption(r.nl, r.en, e.t);
  }

  function fireAt(e, spec) { PG.fire(Object.assign({ owner: "enemy", dir: e.dir }, spec)); }

  function updateEnemy(e, dt) {
    const P = G.P, d = PG.ENEMIES[e.t];
    e.hitT = Math.max(0, e.hitT - dt); e.hitCd -= dt; e.stT -= dt; e.flash = Math.max(0, e.flash - dt);
    if (e.poison > 0) { e.poison -= dt; e.pT = (e.pT || 0) + dt; if (e.pT > 0.5) { e.pT = 0; damageEnemy(e, 3, { noKb: true }); if (e.dead) return; } }
    const px = P.x + P.w / 2, ex = e.x + e.w / 2, dx = px - ex, adx = Math.abs(dx);
    const sp = e.slow > 0 ? 0.5 : 1;
    if (e.slow > 0) e.slow -= dt;
    if (e.stun > 0) {
      e.stun -= dt; e.vx *= 0.9;
      if (!d.fly) moveEntity(e, dt); else { e.x += e.vx * dt; }
    } else {
      switch (e.t) {
        case "kutfiets": {
          const near = adx < 340 && Math.abs(P.y + P.h - (e.y + e.h)) < 90 && !P.dead;
          if (e.state === "idle" || e.state === "patrol") {
            e.state = "patrol";
            if (e.stT <= 0) { e.dir = Math.random() < 0.5 ? -1 : 1; e.stT = 1 + Math.random() * 2; }
            if (Math.abs(ex - e.home) > 160) e.dir = ex > e.home ? -1 : 1;
            e.vx = e.dir * d.speed * sp; e.moving = true;
            if (e.onG && !inGround(ex + e.dir * 36)) e.dir *= -1;
            if (near) { e.state = "wind"; e.stT = 0.55; e.dir = dx > 0 ? 1 : -1; e.vx = 0; enemySay(e); }
          } else if (e.state === "wind") {
            e.vx = 0;
            if (e.stT <= 0) { e.state = "charge"; e.stT = 1.3; PG.audio.sfx("bell", 0.6); }
          } else if (e.state === "charge") {
            e.vx = e.dir * d.charge * sp;
            if (e.stT <= 0) { e.state = "rest"; e.stT = 0.9; }
          } else if (e.state === "rest") {
            e.vx *= 0.9;
            if (e.stT <= 0) e.state = "patrol";
          }
          moveEntity(e, dt);
          break;
        }
        case "pest": {
          if (e.onG) {
            e.vx *= 0.8;
            if (e.stT <= 0 && adx < 380) { e.dir = dx > 0 ? 1 : -1; e.vy = -370; e.vx = e.dir * 120 * sp; e.stT = 0.9 + Math.random() * 0.6; if (Math.random() < 0.15) enemySay(e); }
            else if (e.stT <= 0) { e.vy = -200; e.vx = (Math.random() - 0.5) * 80; e.stT = 1.2; }
          }
          e.air = !e.onG;
          moveEntity(e, dt);
          break;
        }
        case "meeuw": {
          const near = adx < 380 && !P.dead;
          if (e.state === "idle" || e.state === "patrol") {
            e.state = "patrol";
            e.vx = Math.sin(G.t * 0.8 + e.seed) * 60 * sp; e.dir = e.vx >= 0 ? 1 : -1;
            e.vy = (e.y0 + Math.sin(G.t * 2 + e.seed) * 25 - e.y) * 2;
            if (near && e.stT <= 0) { e.state = "dive"; e.stT = 1.1; e.tx = px; e.ty = P.y + 10; enemySay(e); }
          } else if (e.state === "dive") {
            const vx = e.tx - ex, vy = e.ty - e.y, l = Math.hypot(vx, vy) || 1;
            e.vx = (vx / l) * 300 * sp; e.vy = (vy / l) * 300 * sp; e.dir = vx >= 0 ? 1 : -1;
            if (e.stT <= 0 || l < 14) { e.state = "retreat"; e.stT = 1.2; }
          } else if (e.state === "retreat") {
            e.vx *= 0.96; e.vy = (e.y0 - e.y) * 2.2 - 40;
            if (e.stT <= 0) { e.state = "patrol"; e.stT = 1.2 + Math.random() * 1.5; if (near && Math.random() < 0.5) fireAt(e, { k: "poop", x: ex - 5, y: e.y + 16, w: 10, h: 10, vy: 0, g: 700, life: 2, dmg: 5 }); }
          }
          moveEntity(e, dt, { fly: true });
          e.y = PG.clamp(e.y, 20, GY - 30);
          break;
        }
        case "toerist": {
          if (adx < 420 && !P.dead) {
            e.dir = dx > 0 ? 1 : -1;
            if (adx > 190) { e.vx = e.dir * d.speed * sp; e.moving = true; } else { e.vx = 0; e.moving = false; }
            if (e.stT <= 0 && adx < 360) { e.flash = 0.6; e.stT = 2.6; e.shot = true; if (Math.random() < 0.4) enemySay(e); }
          } else { e.vx = 0; e.moving = false; }
          if (e.shot && e.flash <= 0.02) { e.shot = false; fireAt(e, { k: "flash", x: ex + e.dir * 22, y: e.y + 14, w: 20, h: 20, vx: e.dir * 190, life: 2.4, dmg: 8, fx: { soot: 1.4 } }); PG.audio.sfx("cast", 0.4); }
          if (e.onG && !inGround(ex + e.dir * 30)) e.vx = 0;
          moveEntity(e, dt);
          break;
        }
        case "meeuwenkoning": bossGull(e, dt, dx, adx); break;
        case "frits": bossFrits(e, dt, dx, adx); break;
      }
    }
    // contact damage
    if (e.hitCd <= 0 && !P.dead && e.stun <= 0 && ov(e, P) && !(e.t === "kutfiets" && e.state === "rest")) {
      e.hitCd = 0.8;
      PG.hurtPlayer(d.dmg * diff().dmgMul, e.x + e.w / 2, { kb: d.boss ? 1.4 : 1 });
      if (e.t === "meeuw" && PG.save.gold > 0) { const st = Math.min(PG.save.gold, 3); PG.save.gold -= st; PG.floater(P.x, P.y - 30, "-" + st + " stuivers", "#ffd23f"); }
    }
    if (e.y > H + 60) { e.dead = true; PG.audio.sfx("splash", 0.5); PG.emit(ex, GY + 20, 12, "#9fd8ff", 160, 0.5); }
  }

  function bossGull(e, dt, dx, adx) {
    const P = G.P, ex = e.x + e.w / 2, rage = e.hp < e.maxhp * 0.5;
    const sp = (rage ? 1.35 : 1) * (e.slow > 0 ? 0.6 : 1);
    if (e.state === "idle") { e.state = "hover"; e.stT = 2; e.cycle = 0; }
    if (e.state === "hover") {
      e.vx = PG.clamp(dx * 1.6, -220, 220) * sp; e.vy = (150 - e.y) * 3; e.dir = dx >= 0 ? 1 : -1;
      if (e.stT <= 0) {
        e.cycle++;
        const pick = e.cycle % 4;
        if (pick === 1) { e.state = "windDive"; e.stT = 0.7; e.tx = P.x + P.w / 2; enemySay(e, true); }
        else if (pick === 2) { e.state = "rain"; e.stT = 2.2; e.rainT = 0; }
        else if (pick === 3) { e.state = "summon"; e.stT = 1.0; enemySay(e, true); }
        else { e.state = "windDive"; e.stT = 0.6; e.tx = P.x + P.w / 2; }
      }
    } else if (e.state === "windDive") {
      e.vx *= 0.9; e.vy = -60; if (e.stT <= 0) { e.state = "dive"; e.stT = 1.3; e.tx = P.x + P.w / 2; e.ty = GY - e.h; PG.audio.sfx("boss", 0.5); }
    } else if (e.state === "dive") {
      const vx = e.tx - ex, vy = e.ty - e.y;
      e.vx = PG.clamp(vx * 4, -420, 420) * sp; e.vy = e.y < e.ty - 4 ? 560 * sp : 0; e.dir = vx >= 0 ? 1 : -1;
      if (e.stT <= 0 || (e.y >= e.ty - 6 && e.stT < 0.8)) { e.state = "retreat"; e.stT = 1.2; }
    } else if (e.state === "retreat") {
      e.vx = PG.clamp(dx, -120, 120); e.vy = (150 - e.y) * 3.5;
      if (e.stT <= 0) { e.state = "hover"; e.stT = rage ? 1.2 : 2; }
    } else if (e.state === "rain") {
      e.vx = Math.sin(G.t * 2) * 260 * sp; e.vy = (110 - e.y) * 3;
      e.rainT -= dt;
      if (e.rainT <= 0) { e.rainT = rage ? 0.22 : 0.35; fireAt(e, { k: "poop", x: ex - 5, y: e.y + 50, w: 12, h: 12, vx: (Math.random() - 0.5) * 80, vy: 80, g: 600, life: 2.4, dmg: 9 }); }
      if (e.stT <= 0) { e.state = "hover"; e.stT = 1.5; }
    } else if (e.state === "summon") {
      e.vx *= 0.9;
      if (e.stT <= 0) {
        const n = G.enemies.filter((o) => !o.dead && o.minion).length;
        for (let i = 0; i < (rage ? 3 : 2) && n + i < 5; i++) { spawnEnemy("meeuw", ex + (i - 1) * 90, 100 + i * 20, { minion: true, state: "dive", stT: 1, tx: G.P.x, ty: G.P.y }); }
        PG.audio.sfx("cast"); e.state = "hover"; e.stT = 1.8;
      }
    }
    moveEntity(e, dt, { fly: true });
    e.y = PG.clamp(e.y, 10, GY - e.h);
    e.x = PG.clamp(e.x, (G.wallX || 0) + 10, G.map.w - e.w - 10);
  }

  function bossFrits(e, dt, dx, adx) {
    const P = G.P, ex = e.x + e.w / 2;
    const hpf = e.hp / e.maxhp, rage = hpf < 0.34, mid = hpf < 0.67;
    const sp = (rage ? 1.3 : 1) * (e.slow > 0 ? 0.6 : 1);
    const minX = (G.wallX || 0) + 40, maxX = G.map.w - 40;
    if (e.state === "idle") { e.state = "chase"; e.stT = 1.5; e.cycle = 0; }
    if (e.state === "chase") {
      e.dir = dx >= 0 ? 1 : -1;
      e.vx = e.dir * 110 * sp; e.moving = true;
      if (e.stT <= 0) {
        e.cycle++;
        const r = e.cycle % (mid ? 3 : 2);
        if (r === 1) { e.state = "windCharge"; e.stT = 0.75; e.dir = dx >= 0 ? 1 : -1; enemySay(e, true); }
        else if (r === 0) { e.state = "throw"; e.stT = 1.4; e.n = 0; }
        else { e.state = "call"; e.stT = 1.0; enemySay(e, true); }
      }
    } else if (e.state === "windCharge") {
      e.vx = 0; if (e.stT <= 0) { e.state = "charge"; e.stT = 1.6; PG.audio.sfx("bell"); }
    } else if (e.state === "charge") {
      e.vx = e.dir * 430 * sp;
      if (ex < minX + 20 && e.dir < 0) { e.dir = 1; }
      if (ex > maxX - 20 && e.dir > 0) { e.dir = -1; PG.shake(6); e.state = "rest"; e.stT = 1.0; }
      if (e.stT <= 0) { e.state = "rest"; e.stT = 0.9; }
    } else if (e.state === "throw") {
      e.vx = 0; e.dir = dx >= 0 ? 1 : -1;
      if (e.stT < 1.0 - e.n * 0.3 && e.n < (rage ? 4 : 3)) {
        e.n++;
        const tvx = PG.clamp((P.x - ex) * 0.9, -420, 420) + (Math.random() - 0.5) * 120;
        fireAt(e, { k: "stolenbike", x: ex - 20, y: e.y - 20, w: 44, h: 34, vx: tvx, vy: -560, g: 900, life: 3, dmg: 13 });
        PG.audio.sfx("cast", 0.5);
      }
      if (e.stT <= 0) { e.state = "chase"; e.stT = 1.2; }
    } else if (e.state === "call") {
      e.vx = 0;
      if (e.stT <= 0) {
        const n = G.enemies.filter((o) => !o.dead && o.minion).length;
        for (let i = 0; i < 2 && n + i < 4; i++) spawnEnemy("kutfiets", PG.clamp(ex + (i ? 260 : -260), minX, maxX), undefined, { minion: true, state: "wind", stT: 0.4 });
        PG.audio.sfx("boss", 0.5); e.state = "chase"; e.stT = 1.6;
      }
    } else if (e.state === "rest") {
      e.vx *= 0.9; e.moving = false;
      if (e.stT <= 0) { e.state = "chase"; e.stT = 1.2; }
    }
    moveEntity(e, dt);
    e.x = PG.clamp(e.x, minX - 30, maxX - e.w + 30);
  }

  // Race mode: advance enemies without the story boss trigger (used by PG.race).
  PG.updateEnemyList = function (dt) {
    for (const e of G.enemies) if (!e.dead) updateEnemy(e, dt);
    G.enemies = G.enemies.filter((e) => !e.dead);
  };

  function updateEnemies(dt) {
    for (const e of G.enemies) if (!e.dead) updateEnemy(e, dt);
    G.enemies = G.enemies.filter((e) => !e.dead);
    G.boss = G.enemies.find((e) => PG.ENEMIES[e.t].boss) || null;
    // boss trigger
    const b = G.map.boss, sv = PG.save;
    if (b && !sv.flags[b.id + "Dead"] && !G.boss && G.P.x > b.trigX && !G.P.dead) {
      const e = spawnEnemy(b.id, b.x, b.id === "meeuwenkoning" ? 100 : undefined);
      G.wallX = b.wallX;
      G.boss = e;
      PG.audio.playMusic("boss"); PG.audio.sfx("boss");
      G.banner = { text: PG.ENEMIES[b.id].name, t: 3 };
      enemySay(e, true);
      const q = PG.curQuest();
      if (b.id === "frits" && q && q.id === "q6" && sv.quest.st !== "active") { sv.quest.st = "active"; }
    }
  }

  // ---------- items ----------
  function updateItems(dt) {
    const P = G.P, pc = { x: P.x + P.w / 2, y: P.y + P.h / 2 };
    for (let i = G.items.length - 1; i >= 0; i--) {
      const it = G.items[i];
      if (it.t === "sack") continue;
      if (it.drop) {
        it.vy = (it.vy || -160) + 600 * dt; it.y += it.vy * dt; it.x += (it.vx || 0) * dt; it.vx *= 0.98;
        if (it.y > GY - 12 && inGround(it.x)) { it.y = GY - 12; it.vy = 0; }
        if (it.y > H + 30) { G.items.splice(i, 1); continue; }
        it.age = (it.age || 0) + dt;
        if (it.age > 0.4) { const dx = pc.x - it.x, dy = pc.y - it.y, d = Math.hypot(dx, dy); if (d < 110) { it.x += (dx / d) * 260 * dt; it.y += (dy / d) * 260 * dt; } }
      }
      if (Math.hypot(pc.x - it.x, pc.y - it.y) < 26 && !P.dead && (!it.drop || (it.age || 0) > 0.25)) {
        if (it.t === "coin") { PG.addGold(it.gold || 1); PG.audio.sfx("coin", 0.6); if (it.key) PG.save.got[it.key] = 1; PG.floater(it.x, it.y - 10, "+" + (it.gold || 1), "#ffd23f"); }
        else if (it.t === "stroopwafel") { const st = PG.stats(); P.hp = Math.min(st.maxhp, P.hp + 25); PG.floater(it.x, it.y - 10, "+25", "#6ee07a"); PG.audio.sfx("heal"); }
        else if (it.t === "wafelijzer") { PG.save.got[it.key] = 1; PG.questEvent("item", "wafelijzer"); PG.audio.sfx("gift"); }
        G.items.splice(i, 1);
      }
    }
  }

  function interact() {
    const P = G.P, cx = P.x + P.w / 2;
    for (const n of G.npcs) if (Math.abs(n.x - cx) < 70) { n.dir = cx < n.x ? -1 : 1; return PG.talk(n.id); }
    for (const p of G.map.portals || []) {
      if (Math.abs(p.x - cx) < 50) {
        if (p.req && !PG.save.flags[p.req]) { PG.ui.toast("De weg is nog geblokkeerd..."); return; }
        PG.audio.sfx("ui");
        PG.loadMap(p.to, p.tx);
        return;
      }
    }
    for (const it of G.items) if (it.t === "sack" && Math.abs(it.x - cx) < 80) return PG.ui.ending();
  }

  // ---------- main update ----------
  function updateP(dt) {
    const P = G.P, st = PG.stats(), k = PG.keys, pr = PG.pressed;
    for (const n in P.fx) if (P.fx[n] > 0) P.fx[n] -= dt;
    for (const n in P.cd) if (P.cd[n] > 0) P.cd[n] -= dt;
    P.atkCd -= dt; P.invuln -= dt; P.dropT -= dt; P.bombPass -= dt; P.hurtT -= dt; P.anim += dt;
    if (P.atkT > 0) { P.atkT += dt * 4.2; if (P.atkT >= 1) P.atkT = 0; }
    const regen = G.mode === "story" ? 2.2 : 5;
    P.mp = Math.min(st.maxmp, P.mp + regen * dt);
    if (P.dead) { P.deadT -= dt; if (G.mode === "story" && P.deadT <= 0) respawn(); return; }
    if (P.hp > st.maxhp) P.hp = st.maxhp;
    // poison
    if (P.fx.poison > 0) { P.pT = (P.pT || 0) + dt; if (P.pT > 0.6) { P.pT = 0; P.hp -= 2; if (P.hp <= 0) { P.hp = 1; } } }
    const stunned = P.fx.stun > 0;
    let dirIn = 0;
    if (!stunned) { if (k.left) dirIn--; if (k.right) dirIn++; if (P.fx.reverse > 0) dirIn = -dirIn; }
    const spd = st.spd * (P.fx.slow > 0 ? 0.5 : 1) * (P.fx.speed > 0 ? 1.3 : 1);
    if (P.dash) {
      P.dash.t -= dt; P.dash.tick -= dt;
      P.vx = P.dash.d * 720; P.vy = Math.min(P.vy, 0) * 0.2;
      if (P.dash.tick <= 0) {
        P.dash.tick = 0.07;
        PG.fire({ k: "melee", x: P.x - 14, y: P.y - 4, w: P.w + 28, h: P.h + 8, life: 0.09, dmg: st.atk * 0.8 * dmgMul(), pierce: true, dir: P.dash.d, col: "#ffe680", kb: 1.2 });
      }
      if (Math.random() < 0.6) PG.emit(P.x + 11, P.y + 40, 1, "#ffe680", 40, 0.3, 0);
      if (P.dash.t <= 0) P.dash = null;
    } else {
      const target = dirIn * spd;
      if (P.fx.slip > 0) P.vx += (target - P.vx) * Math.min(1, dt * 1.5);
      else P.vx += (target - P.vx) * Math.min(1, dt * (P.onG ? 22 : 12));
      if (dirIn !== 0) P.dir = dirIn;
    }
    if (P.onG) { P.coyote = 0.09; P.jumps = 0; } else P.coyote -= dt;
    if (!stunned && pr.jump) {
      if (k.down && P.onG && P.onPlat) { P.dropT = 0.28; P.y += 4; P.onG = false; }
      else if (P.coyote > 0) { P.vy = -JUMP; P.coyote = 0; P.jumps = 1; PG.audio.sfx("jump", 0.7); PG.emit(P.x + 11, P.y + P.h, 4, "#cfc6e8", 50, 0.3, 0); }
      else if (P.jumps < 2) { P.vy = -JUMP * 0.92; P.jumps = 2; PG.audio.sfx("djump", 0.7); PG.emit(P.x + 11, P.y + P.h, 8, "#fff", 80, 0.35, 0); }
    }
    if (pr.jumpUp && P.vy < -220) P.vy *= 0.55;
    if (!stunned && (k.attack || pr.attack)) basicAttack();
    if (!stunned) for (let i = 0; i < 6; i++) if (pr["p" + (i + 1)]) PG.castPower(i);
    if (P.dash) { const gv = P.vy; moveEntity(P, dt, { player: true }); P.vy = gv * 0.3; } else moveEntity(P, dt, { player: true });
    if (P.onG && inGround(P.x - 30) && inGround(P.x + P.w + 30) || P.onPlat) { if (P.onG) P.safe = { x: P.x, y: P.y }; }
    if (P.y > H + 30) fallInWater();
    // bomb countdown
    if (P.fx.bomb > 0 && G.mode === "arena") PG.arena.bombTick(dt);
  }

  PG.update = function (dt) {
    G.t += dt;
    if (G.state !== "play") return;
    if (G.mode === "race" && !(PG.race && PG.race.active)) return; // frozen: countdown / paused / over
    const P = G.P;
    updateP(dt);
    if (G.mode === "race") PG.race.update(dt);
    else if (G.mode === "story") {
      PG.save.playtime += dt;
      updateEnemies(dt); updateItems(dt);
      if (PG.pressed.interact) interact();
      if (PG.pressed.p7 || PG.pressed.p8 || PG.pressed.p9) {
        const idx = PG.pressed.p7 ? 0 : PG.pressed.p8 ? 1 : 2;
        const id = G.cards[idx];
        if (id) { G.cards.splice(idx, 1); soloCard(id); }
      }
      if (PG.pressed.potion1) PG.usePotion("stroopwafel");
      if (PG.pressed.potion2) PG.usePotion("chocomel");
      if (PG.pressed.potion3) PG.usePotion("pepernoten");
      // hint
      G.hint = null;
      const cx = P.x + P.w / 2;
      for (const n of G.npcs) if (Math.abs(n.x - cx) < 70) G.hint = n.id;
      for (const p of G.map.portals || []) if (Math.abs(p.x - cx) < 50) G.hint = "portal";
      for (const it of G.items) if (it.t === "sack" && Math.abs(it.x - cx) < 80) G.hint = "sack";
    } else if (PG.arena) PG.arena.update(dt);
    updateProjs(dt);
    for (let i = G.parts.length - 1; i >= 0; i--) { const p = G.parts[i]; p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.age >= p.life) G.parts.splice(i, 1); }
    for (let i = G.floaters.length - 1; i >= 0; i--) { const f = G.floaters[i]; f.age += dt; f.y -= 34 * dt; if (f.age >= f.life) G.floaters.splice(i, 1); }
    for (let i = G.bubbles.length - 1; i >= 0; i--) { const b = G.bubbles[i]; b.age += dt; if (b.age >= b.life) G.bubbles.splice(i, 1); }
    if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
    G.shake = Math.max(0, G.shake - dt * 30);
    // ambient shout of NPC-less idle: tiny chance of hero quip skipped
    const target = PG.clamp(P.x + P.w / 2 - W * 0.45 + P.vx * 0.15, 0, Math.max(0, G.map.w - W));
    G.cam += (target - G.cam) * Math.min(1, dt * 7);
  };

  // ---------- solo punishment cards on enemies ----------
  function soloCard(id) {
    const P = G.P, c = PG.CARDS[id];
    const near = G.enemies.filter((e) => Math.abs(e.x - P.x) < 520 && !e.dead).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x));
    PG.audio.sfx("punish", 0.7);
    PG.floater(P.x, P.y - 24, c.nl + " " + c.icon, c.color, true);
    if (!near.length) { PG.ui.toast("Geen doelwit in de buurt - kaart verspild!"); return; }
    const dmg = PG.stats().atk;
    if (id === "bomb") { const t = near[0]; PG.audio.sfx("boom"); PG.shake(10); PG.fire({ k: "shock", x: t.x + t.w / 2 - 160, y: t.y + t.h - 50, w: 320, h: 60, life: 0.3, dmg: dmg * 5, pierce: true, kb: 1.5 }, true); PG.emit(t.x + t.w / 2, t.y + t.h / 2, 30, "#ff8a3a", 300, 0.7); return; }
    if (id === "steal") { PG.addGold(25); PG.floater(P.x, P.y - 40, "+25 stuivers", "#ffd23f", true); return; }
    for (const e of near) {
      if (id === "slip") { e.slow = 6; }
      else if (id === "reverse") { if (!PG.ENEMIES[e.t].boss) e.stun = 2.5; else e.slow = 4; }
      else if (id === "soot") { if (!PG.ENEMIES[e.t].boss) e.stun = 3; else e.slow = 3; }
      else if (id === "roast") { damageEnemy(e, 18, { noKb: true }); if (!PG.ENEMIES[e.t].boss) e.stun = 1.5; }
      else if (id === "poop") { e.slow = 5; damageEnemy(e, 10, { noKb: true }); }
      else if (id === "rod") { damageEnemy(e, dmg * 3.5, { dir: P.dir, kb: 2 }); }
    }
    if (id === "roast") {
      const list = PG.PHRASES.roast.filter((p) => PG.settings.spicy || !p[2]);
      const p = PG.pick(list);
      PG.sayPhrase([p[0].replace("{name}", PG.ENEMIES[near[0].t].name), p[1].replace("{name}", PG.ENEMIES[near[0].t].name)], "roast", { pri: 2, noCodex: true, force: true });
    }
  }
})();
