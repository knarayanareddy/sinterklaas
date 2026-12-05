/* Pakjesavond Pandemonium - multiplayer: lobby, sync client and the "Pakjesjacht" arena mode */
(function () {
  const PG = window.PG;
  const W = PG.VIEW_W, H = PG.VIEW_H, GY = PG.GROUND;
  const G = PG.G;
  const $ = (id) => document.getElementById(id);
  const AR = PG.ARENA;
  const BIKE_COLS = ["#c0392b", "#2e86c1", "#27ae60", "#f39c12"];

  // ---------- network client ----------
  const net = (PG.net = {
    code: null, pid: null, since: 0, isHost: false, room: null, players: [], remote: {}, offset: 0, outbox: [], timer: 0, fail: 0, running: false,
  });
  try {
    let id = sessionStorage.getItem("pp_pid");
    if (!id) { id = (PG.playerKey + "_" + Math.random().toString(36).slice(2, 6)).slice(0, 60); sessionStorage.setItem("pp_pid", id); }
    net.pid = id;
  } catch (e) { net.pid = PG.playerKey + "_x"; }

  net.serverTime = () => Date.now() + net.offset;
  async function post(url, body) {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    let j = {};
    try { j = await r.json(); } catch (e) {}
    j._status = r.status;
    return j;
  }
  net.push = function (ev) {
    net.outbox.push(ev);
    if (net.outbox.length > 60) { const i = net.outbox.findIndex((e) => e.kind === "proj"); net.outbox.splice(i >= 0 ? i : 0, 1); }
  };
  const r1 = (n) => Math.round(n * 10) / 10;
  net.emitProj = function (s) {
    net.push({ kind: "proj", data: { k: s.k, x: r1(s.x), y: r1(s.y), w: s.w, h: s.h, vx: r1(s.vx || 0), vy: r1(s.vy || 0), g: s.g || 0, life: s.life, dmg: r1(s.dmg), pierce: s.pierce ? 1 : 0, dir: s.dir || 1, fx: s.fx || null, kb: s.kb || 1, col: s.col || null } });
  };
  net.emitFx = function (t, x, y) { net.push({ kind: "fxv", data: { t, x: Math.round(x), y: Math.round(y) } }); };
  net.onHit = function (from, dmg) {
    const A = PG.arena;
    if (!from || !A.active) return;
    let drop = 0;
    if (A.score > 0 && (dmg >= 14 || Math.random() < 0.35)) { A.score--; drop = 1; PG.floater(G.P.x, G.P.y - 30, "-1 🎁", "#ff9b9b", true); }
    net.push({ kind: "hit", to: from, data: { n: PG.mpName, drop } });
  };

  function myState() {
    const P = G.P;
    if (!P || !PG.arena.active) return {};
    const fx = [];
    for (const k in P.fx) if (P.fx[k] > 0 && k !== "buff") fx.push(k);
    return { x: Math.round(P.x), y: Math.round(P.y), d: P.dir, hp: Math.round(P.hp), dead: P.dead ? 1 : 0, mv: Math.abs(P.vx) > 25 && P.onG ? 1 : 0, air: P.onG ? 0 : 1, at: P.atkT > 0 ? Math.round(P.atkT * 100) / 100 : 0, fx, inv: P.invuln > 0 ? 1 : 0 };
  }

  async function tick() {
    if (!net.code || !net.running) return;
    const t0 = performance.now();
    const A = PG.arena;
    try {
      const res = await post("/api/rooms/sync", { code: net.code, pid: net.pid, since: net.since, state: myState(), score: A.active ? A.score : 0, events: net.outbox.splice(0, 15) });
      if (res.error) {
        if (res._status === 404 || res._status === 410) { PG.ui.toast("De kamer is gesloten."); A.leave(true); return; }
        net.fail++;
      } else {
        net.fail = 0;
        const rtt = performance.now() - t0;
        net.offset = res.now - (Date.now() - rtt / 2);
        onSync(res);
      }
    } catch (e) { net.fail++; if (net.fail === 6) PG.ui.toast("⚠ Verbinding kwijt, opnieuw proberen..."); }
    if (net.running) net.timer = setTimeout(tick, Math.max(30, (A.active ? 120 : 800) - (performance.now() - t0)));
  }
  net.start = function (code, since) {
    net.code = code; net.since = since || 0; net.outbox = []; net.remote = {}; net.players = []; net.running = true; net.fail = 0;
    clearTimeout(net.timer);
    tick();
  };
  net.stop = function () { net.running = false; clearTimeout(net.timer); net.code = null; net.remote = {}; net.players = []; };

  function onSync(res) {
    const A = PG.arena;
    net.room = res.room;
    net.isHost = res.room.hostId === net.pid;
    net.players = res.players;
    // remote players
    const seen = {};
    for (const p of res.players) {
      if (p.id === net.pid) continue;
      seen[p.id] = 1;
      let r = net.remote[p.id];
      const s = p.state || {};
      if (!r) r = net.remote[p.id] = { id: p.id, x: s.x || 0, y: s.y || 0, w: 22, h: 50, anim: 0, isRemote: true, vx: 0 };
      r.name = p.name; r.cls = p.cls; r.score = p.score;
      if (typeof s.x === "number") { r.tx = s.x; r.ty = s.y; r.dir = s.d || 1; r.hp = s.hp; r.dead = !!s.dead; r.mv = !!s.mv; r.air = !!s.air; r.at = s.at || 0; r.fxl = s.fx || []; r.inv = !!s.inv; }
    }
    for (const id in net.remote) if (!seen[id]) delete net.remote[id];
    // events
    for (const ev of res.events) {
      if (ev.id > net.since) net.since = ev.id;
      A.onEvent(ev);
    }
    if (res.accepted && res.accepted.length) A.onAccepted(res.accepted);
    // status transitions
    const rm = res.room;
    if (rm.status === "playing" && rm.startedAt && A.matchId !== rm.startedAt) A.startMatch(rm);
    else if (rm.status === "lobby" && A.active) A.exitToLobby();
    else if (rm.status === "done" && A.active && !A.finished) A.finish();
    if (!A.active) updateLobbyUI();
  }

  // ---------- lobby UI ----------
  function updateLobbyUI() {
    if ($("lob-room").style.display === "none") return;
    const el = $("room-players");
    el.innerHTML = "";
    net.players.forEach((p) => {
      const d = document.createElement("div");
      d.className = "pl";
      const cl = PG.CLASSES[p.cls] || PG.CLASSES.fietsenmaker;
      d.innerHTML = '<span class="dot"></span><b></b><span class="small"></span><span class="host"></span>';
      d.querySelector(".dot").style.background = cl.color;
      d.querySelector("b").textContent = p.name + (p.id === net.pid ? " (jij)" : "");
      d.querySelector(".small").textContent = cl.name;
      if (net.room && p.id === net.room.hostId) d.querySelector(".host").textContent = "👑 host";
      el.appendChild(d);
    });
    $("btn-start").style.display = net.isHost ? "" : "none";
    $("lob-wait").textContent = net.isHost ? (net.players.length < 2 ? "Tip: wacht op vrienden voor meer chaos (je kan ook alleen starten)." : "Iedereen klaar? Start de jacht!") : "Wachten tot de host start...";
  }

  // ---------- arena ----------
  const A = (PG.arena = { active: false, phase: "lobby", score: 0, kos: 0, claimed: new Set(), pending: new Set(), matchId: null, finished: false, tauntCd: 0, bombWas: false, lastCount: 99, bg: null });

  A.tMs = () => net.serverTime() - A.startedAt;

  A.openLobby = function () {
    PG.ui.open("s-lobby");
    $("lob-entry").style.display = ""; $("lob-room").style.display = "none"; $("lob-error").textContent = "";
  };
  function enterRoom(code, since) {
    $("lob-entry").style.display = "none"; $("lob-room").style.display = "";
    $("room-code").textContent = code;
    net.start(code, since);
  }

  A.leave = function (silent) {
    const code = net.code;
    if (code && !silent) post("/api/rooms", { action: "leave", code, pid: net.pid }).catch(() => {});
    net.stop();
    A.restore();
    PG.ui.title();
  };
  A.restore = function () {
    A.active = false; A.finished = false; A.matchId = null;
    if (A.prevSave !== undefined) { PG.save = A.prevSave; A.prevSave = undefined; }
    G.mode = "title"; G.projs = []; G.cards = [];
    PG.tts.stop();
  };

  A.exitToLobby = function () {
    A.active = false; A.finished = false; A.matchId = null;
    G.mode = "title"; G.projs = []; G.state = "title";
    G.map = PG.MAPS.station; G.bg = G.titleBg || G.bg;
    PG.ui.closeAll();
    PG.ui.open("s-lobby");
    $("lob-entry").style.display = "none"; $("lob-room").style.display = "";
    $("room-code").textContent = net.code;
    PG.audio.playMusic("hub");
  };

  A.startMatch = function (room) {
    if (A.prevSave === undefined) A.prevSave = PG.save;
    const prevCodex = (A.prevSave && A.prevSave.codex) || {};
    PG.save = Object.assign(PG.defaultSave(PG.mpCls, PG.mpName), { codex: prevCodex });
    A.active = true; A.finished = false; A.matchId = room.startedAt; A.startedAt = room.startedAt; A.duration = room.durationMs; A.seed = room.seed;
    A.claimed = new Set(); A.pending = new Set(); A.score = 0; A.kos = 0; A.lastCount = 99; A.tauntCd = 0; A.bombWas = false; A.endShown = false; A.stats = { claims: 0, cards: 0, kos: 0 };
    G.mode = "arena"; G.map = AR;
    if (!A.bg) A.bg = PG.art.makeBg(AR);
    G.bg = A.bg;
    G.enemies = []; G.projs = []; G.items = []; G.npcs = []; G.parts = []; G.floaters = []; G.bubbles = []; G.boss = null; G.wallX = null; G.cards = [];
    const P = (G.P = PG.makePlayer(PG.mpCls));
    const idx = Math.max(0, net.players.findIndex((p) => p.id === net.pid));
    const sp = AR.spawns[idx % AR.spawns.length];
    P.x = sp[0]; P.y = sp[1] - P.h; P.safe = { x: P.x, y: P.y };
    P.hp = 100; P.mp = 100; P.invuln = 1;
    G.cam = PG.clamp(P.x - W * 0.45, 0, AR.w - W);
    PG.ui.closeAll();
    G.state = "play";
    G.banner = { text: "De Pakjesjacht", t: 3 };
    PG.audio.playMusic("party");
    A.phase = "countdown";
    PG.giveCard();
    PG.ui.toast("Verzamel pakjes 🎁 · pak kaarten · [7 8 9] strafkaart · [T] pesten");
  };

  A.finish = function () {
    if (A.finished) return;
    A.finished = true; A.phase = "ending";
    PG.ui.bigMsg("TIJD!");
    PG.audio.sfx("fanfare");
    A.endAt = performance.now() + 1500;
  };
  function showResults() {
    A.endShown = true;
    G.state = "results";
    const list = net.players.map((p) => ({ id: p.id, name: p.name, cls: p.cls, score: p.id === net.pid ? A.score : p.score }));
    list.sort((a, b) => b.score - a.score);
    const win = list[0] && list[0].id === net.pid && list[0].score > 0;
    $("res-title").textContent = win ? "🏆 Jij wint!" : list[0] ? "🏆 " + list[0].name + " wint!" : "Einde!";
    const body = $("res-body");
    body.innerHTML = "";
    list.forEach((p) => {
      const d = document.createElement("div");
      d.className = "res-row";
      d.innerHTML = '<span class="dot"></span><b></b><span class="small"></span><span class="sc"></span>';
      d.querySelector(".dot").style.background = (PG.CLASSES[p.cls] || PG.CLASSES.fietsenmaker).color;
      d.querySelector("b").textContent = p.name + (p.id === net.pid ? " (jij)" : "");
      d.querySelector(".small").textContent = "";
      d.querySelector(".sc").textContent = p.score + " 🎁";
      body.appendChild(d);
    });
    const lb = document.createElement("div");
    lb.className = "lb"; lb.id = "res-lb"; lb.textContent = "Scoreboard laden...";
    body.appendChild(lb);
    $("btn-rematch").style.display = net.isHost ? "" : "none";
    PG.ui.open("s-results");
    PG.say(win ? "win" : "lose", "hero", { pri: 2, big: true, force: true });
    PG.audio.sfx(win ? "fanfare" : "lose");
    if (A.score > 0) PG.submitScore("arena", A.score, { cls: PG.mpCls, players: list.length }).then(() => PG.ui.loadBoard("arena", "res-lb"));
    else PG.ui.loadBoard("arena", "res-lb");
  }

  // ---------- slots ----------
  function giftAt(i, t) {
    const k = Math.floor((t + i * 733) / AR.giftCycle);
    const key = "g:" + i + ":" + k;
    return { key, gold: PG.hash(A.seed, i, k) % 7 === 0 };
  }
  function cardAt(i, t) {
    const k = Math.floor((t + i * 1900) / AR.cardCycle);
    const key = "c:" + i + ":" + k;
    return { key, id: PG.CARD_IDS[PG.hash(A.seed, 100 + i, k) % PG.CARD_IDS.length] };
  }

  A.onAccepted = function (keys) {
    for (const key of keys) {
      A.pending.delete(key); A.claimed.add(key);
      const P = G.P;
      if (key[0] === "g") {
        const slot = +key.split(":")[1], t = A.tMs();
        const gold = PG.hash(A.seed, slot, +key.split(":")[2]) % 7 === 0;
        const n = gold ? 3 : 1;
        A.score += n; A.stats.claims += n;
        PG.audio.sfx(gold ? "gold" : "gift");
        PG.floater(P.x + 11, P.y - 20, "+" + n + " 🎁", gold ? "#ffd23f" : "#fff", true);
        PG.emit(P.x + 11, P.y + 10, gold ? 24 : 10, gold ? "#ffd23f" : "#fff", 160, 0.6);
        if (Math.random() < (gold ? 0.9 : 0.15)) { const r = PG.say(gold ? "gold" : "gift", "hero", { pri: 0, silent: true }); if (r) PG.bubble(P, r.nl, 1.6); }
      } else if (key[0] === "c") {
        const parts = key.split(":");
        const id = PG.CARD_IDS[PG.hash(A.seed, 100 + +parts[1], +parts[2]) % PG.CARD_IDS.length];
        PG.giveCard(id); A.stats.cards++;
        const r = PG.say("card_got", "hero", { pri: 1, silent: true });
        if (r) PG.bubble(P, r.nl, 1.8);
      }
    }
  };

  // ---------- events from others ----------
  function nameOf(id) { const r = net.remote[id]; return r ? r.name : "Iemand"; }
  A.onEvent = function (ev) {
    const d = ev.data || {};
    if (!A.active) return;
    const P = G.P;
    if (ev.kind === "claim") { if (d.k) A.claimed.add(String(d.k)); }
    else if (ev.kind === "proj") {
      const num = (v, a, b, def) => (Number.isFinite(+v) ? PG.clamp(+v, a, b) : def);
      const kinds = ["melee", "pepernoot", "wafel", "haring", "rain", "bike", "beam", "shock"];
      if (!kinds.includes(d.k)) return;
      PG.fire({ k: d.k, x: num(d.x, -200, 3000, 0), y: num(d.y, -300, 700, 0), w: num(d.w, 4, 700, 14), h: num(d.h, 4, 120, 14), vx: num(d.vx, -900, 900, 0), vy: num(d.vy, -900, 900, 0), g: num(d.g, 0, 1500, 0), life: num(d.life, 0.05, 2, 0.5), dmg: num(d.dmg, 0, 45, 8), pierce: !!d.pierce, dir: d.dir < 0 ? -1 : 1, fx: sanitizeFx(d.fx), kb: num(d.kb, 0.5, 2, 1), col: typeof d.col === "string" ? d.col.slice(0, 9) : null, owner: ev.from }, true);
    } else if (ev.kind === "card") receiveCard(ev.from, d);
    else if (ev.kind === "hit") {
      if (d.drop) { A.score++; PG.floater(P.x + 11, P.y - 30, "+1 🎁 (geroofd!)", "#ffd23f", true); PG.audio.sfx("gift"); }
      if (Math.random() < 0.5) PG.say("tease", "hero", { pri: 0, silent: true, name: d.n });
      PG.audio.sfx("hit", 0.5);
    } else if (ev.kind === "taunt") {
      const list = PG.PHRASES.tease, p = list[+d.i % list.length];
      if (p && (PG.settings.spicy || !p[2])) {
        const r = net.remote[ev.from];
        if (r) PG.bubble(r, p[0], 2.5);
        PG.sayPhrase(p, "rival", { pri: 1, noCodex: true, silent: true });
        PG.ui.caption(p[0], p[1], nameOf(ev.from));
      }
    } else if (ev.kind === "give") {
      A.score += Math.min(2, +d.n || 0);
      PG.floater(P.x + 11, P.y - 30, "+" + (+d.n || 0) + " 🎁 (gestolen!)", "#c47bff", true);
      PG.audio.sfx("gift");
    } else if (ev.kind === "fxv") {
      if (d.t === "boom") { PG.emit(+d.x, +d.y, 36, "#ff8a3a", 320, 0.8); PG.audio.sfx("boom", 0.6); PG.shake(8); }
      else if (d.t === "heal") PG.emit(+d.x, +d.y + 20, 12, "#ffe18a", 100, 0.7, -60);
    } else if (ev.kind === "ko") {
      PG.ui.toast("💥 " + nameOf(ev.from) + " is KO" + (d.by ? " (door " + (d.by === net.pid ? "jou!" : nameOf(d.by)) + ")" : ""));
      if (d.by === net.pid) { A.score += 1; PG.floater(P.x + 11, P.y - 30, "KO! +1 🎁", "#ffd23f", true); PG.audio.sfx("gold"); A.stats.kos++; }
    }
  };
  function sanitizeFx(fx) {
    if (!fx || typeof fx !== "object") return null;
    const out = {};
    for (const k of ["stun", "slow", "poison", "soot", "slip", "reverse"]) if (fx[k]) out[k] = PG.clamp(+fx[k] || 0, 0, 6);
    return out;
  }

  function receiveCard(from, d) {
    const P = G.P, c = PG.CARDS[d.c];
    if (!c || P.dead) return;
    const who = nameOf(from);
    PG.ui.toast(c.icon + " " + who + " → " + c.nl);
    PG.audio.sfx("punish");
    const react = () => { const r = PG.say("card_" + c.id, "hero", { pri: 1, silent: true }); if (r) PG.bubble(P, r.nl, 2.2); };
    if (c.id === "slip") { PG.applyFx({ slip: 6 }); react(); }
    else if (c.id === "reverse") { PG.applyFx({ reverse: 5 }); react(); }
    else if (c.id === "soot") { PG.applyFx({ soot: 6 }); react(); }
    else if (c.id === "poop") { PG.applyFx({ slow: 5, poison: 2 }); react(); PG.emit(P.x + 11, P.y + 45, 14, "#8a5a2c", 120, 0.6); }
    else if (c.id === "roast") {
      PG.applyFx({ stun: 1.2 });
      const list = PG.PHRASES.roast.filter((p) => PG.settings.spicy || !p[2]);
      const p = list[Math.floor(+d.i || 0) % list.length];
      PG.sayPhrase([p[0].replace("{name}", PG.mpName), p[1].replace("{name}", PG.mpName)], "roast", { pri: 2, noCodex: true, force: true, big: true });
      PG.shake(5);
    } else if (c.id === "bomb") {
      PG.applyFx({ bomb: PG.clamp(+d.t || 5, 2, 5) }); P.bombPass = 1.5; A.bombWas = true; react();
    } else if (c.id === "steal") {
      const lose = Math.min(2, A.score);
      A.score -= lose;
      if (lose) net.push({ kind: "give", to: from, data: { n: lose } });
      PG.floater(P.x + 11, P.y - 30, "-" + lose + " 🎁", "#ff9b9b", true);
      react();
    } else if (c.id === "rod") {
      const r = net.remote[from];
      P.invuln = 0;
      PG.hurtPlayer(24, r ? r.x : P.x - 1, { kb: 1.7, from });
      react();
    }
  }

  A.onKO = function (by) {
    const P = G.P;
    P.dead = true; P.deadT = 2.2;
    const lose = Math.floor(A.score / 2);
    A.score -= lose;
    A.kos++;
    PG.audio.sfx("lose");
    PG.emit(P.x + 11, P.y + 25, 30, "#ffd23f", 260, 1);
    net.push({ kind: "ko", data: { by: by || null } });
    const r = PG.say("ko", "hero", { pri: 2 });
    if (r) PG.bubble(P, r.nl, 2.2);
    if (lose) PG.floater(P.x + 11, P.y - 30, "-" + lose + " 🎁", "#ff9b9b", true);
  };
  A.onWater = function () {
    if (A.score > 0) { A.score--; PG.floater(G.P.x + 11, GY - 70, "-1 🎁", "#ff9b9b", true); }
    G.P.hp = Math.max(10, G.P.hp - 8);
  };
  A.bombTick = function (dt) {
    const P = G.P;
    P.bt = (P.bt || 0) - dt;
    if (P.bt <= 0) { P.bt = P.fx.bomb < 2 ? 0.2 : 0.5; PG.audio.sfx("tick"); }
    if (P.bombPass > 0) return;
    for (const id in net.remote) {
      const r = net.remote[id];
      if (r.dead || r.tx === undefined) continue;
      if (Math.abs(r.x - P.x) < 34 && Math.abs(r.y - P.y) < 50) {
        net.push({ kind: "card", to: id, data: { c: "bomb", t: Math.max(2, P.fx.bomb) } });
        P.fx.bomb = 0; A.bombWas = false; P.bombPass = 1.5;
        PG.ui.toast("📦 Doorgegeven aan " + r.name + "!");
        PG.audio.sfx("punish");
        return;
      }
    }
  };

  function respawn() {
    const P = G.P, sp = PG.pick(AR.spawns);
    P.dead = false; P.hp = 100; P.mp = 100; P.fx = {}; P.invuln = 2.5; P.vx = 0; P.vy = 0;
    P.x = sp[0]; P.y = sp[1] - P.h; P.safe = { x: P.x, y: P.y };
  }

  function useCard(slot) {
    const id = G.cards[slot];
    if (!id) return;
    let target = null, best = 1e9;
    for (const rid in net.remote) {
      const r = net.remote[rid];
      if (r.dead || r.tx === undefined) continue;
      const dx = Math.abs(r.x - G.P.x);
      if (dx < best) { best = dx; target = r; }
    }
    if (!target) { PG.ui.toast("Geen rivalen om te straffen!"); return; }
    G.cards.splice(slot, 1);
    A.stats.cards++;
    const c = PG.CARDS[id];
    net.push({ kind: "card", to: target.id, data: { c: id, i: Math.floor(Math.random() * 1000), t: c.dur } });
    PG.audio.sfx("punish");
    PG.floater(G.P.x + 11, G.P.y - 30, c.icon + " → " + target.name, c.color, true);
    PG.ui.toast(c.icon + " " + c.nl + " → " + target.name);
    if (Math.random() < 0.6) { const r = PG.say("tease", "hero", { pri: 0, silent: true }); if (r) PG.bubble(G.P, r.nl, 1.8); }
  }

  A.update = function (dt) {
    const P = G.P, pr = PG.pressed;
    const t = A.tMs();
    A.t = t;
    interpolate(dt);
    if (A.finished) { if (!A.endShown && performance.now() > A.endAt) showResults(); return; }
    if (t < 0) {
      const c = Math.ceil(-t / 1000);
      if (c !== A.lastCount && c <= 3) { A.lastCount = c; PG.ui.bigMsg(String(c)); PG.audio.sfx("count"); }
      A.phase = "countdown";
      return;
    }
    if (A.phase === "countdown") { A.phase = "play"; PG.ui.bigMsg("GO!"); PG.audio.sfx("go"); PG.say("countdown", "narrator", { pri: 2, silent: true }); }
    if (t >= A.duration) { A.finish(); return; }
    if (P.dead && P.deadT <= 0) respawn();
    // bike hazards
    if (!P.dead) {
      AR.bikes.forEach((b, i) => {
        const bp = PG.bikePos(b, t);
        const box = { x: bp.x - 30, y: GY - 40, w: 60, h: 40 };
        if (P.invuln <= 0 && PG.overlap(box, P)) {
          PG.hurtPlayer(12, bp.x, { kb: 1.4 });
          if (Math.random() < 0.5) { const r = PG.say("hurt", "hero", { pri: 1, silent: true }); if (r) PG.bubble(P, r.nl, 1.5); }
        }
        if (Math.abs(bp.x - P.x) < 160 && Math.abs(P.y + P.h - GY) < 30 && (A.bellT || 0) < G.t) { A.bellT = G.t + 2.5; PG.audio.sfx("bell", 0.4); }
      });
      // pickups
      const pc = { x: P.x + P.w / 2, y: P.y + P.h / 2 };
      AR.giftSlots.forEach((s, i) => {
        const g = giftAt(i, t);
        if (A.claimed.has(g.key) || A.pending.has(g.key)) return;
        if (Math.hypot(pc.x - s[0], pc.y - s[1]) < 30) { A.pending.add(g.key); net.push({ kind: "claim", key: g.key, data: { k: g.key } }); }
      });
      AR.cardSlots.forEach((s, i) => {
        const c = cardAt(i, t);
        if (A.claimed.has(c.key) || A.pending.has(c.key)) return;
        if (Math.hypot(pc.x - s[0], pc.y - s[1]) < 32) {
          if (G.cards.length >= 3) return;
          A.pending.add(c.key); net.push({ kind: "claim", key: c.key, data: { k: c.key } });
        }
      });
    }
    // bomb explosion
    const hasBomb = P.fx.bomb > 0;
    if (A.bombWas && !hasBomb && !P.dead) explodeBomb();
    A.bombWas = hasBomb;
    // cards, taunt
    A.tauntCd -= dt;
    if (!P.dead) {
      if (pr.p7) useCard(0); if (pr.p8) useCard(1); if (pr.p9) useCard(2);
      if (pr.taunt && A.tauntCd <= 0) {
        A.tauntCd = 2.5;
        const list = PG.PHRASES.tease;
        const pool = list.map((p, i) => [p, i]).filter((x) => PG.settings.spicy || !x[0][2]);
        const [p, i] = PG.pick(pool);
        net.push({ kind: "taunt", data: { i } });
        PG.sayPhrase(p, "hero", { pri: 1, silent: true, noCodex: true });
        PG.bubble(P, p[0], 2.2);
        PG.ui.caption(p[0], p[1], PG.mpName);
      }
    }
  };

  function explodeBomb() {
    const P = G.P;
    PG.audio.sfx("boom"); PG.shake(14);
    PG.emit(P.x + 11, P.y + 25, 40, "#ff8a3a", 340, 0.9);
    net.emitFx("boom", P.x + 11, P.y + 25);
    const lose = Math.min(2, A.score);
    A.score -= lose;
    P.invuln = 0;
    PG.hurtPlayer(32, P.x + 11 + (Math.random() < 0.5 ? -20 : 20), { kb: 2 });
    PG.floater(P.x + 11, P.y - 40, "BOEM! -" + lose + " 🎁", "#ff6b3b", true);
  }

  function interpolate(dt) {
    for (const id in net.remote) {
      const r = net.remote[id];
      r.anim += dt;
      if (r.tx === undefined) continue;
      const k = Math.min(1, dt * 14);
      const ox = r.x;
      r.x += (r.tx - r.x) * k; r.y += (r.ty - r.y) * k;
      if (Math.abs(r.tx - r.x) > 300) { r.x = r.tx; r.y = r.ty; }
      r.vx = (r.x - ox) / Math.max(dt, 0.001);
    }
  }
  A.idle = function (dt) { interpolate(dt); if (A.active && A.finished && !A.endShown && performance.now() > (A.endAt || 0) && G.state !== "results") showResults(); };

  // ---------- drawing ----------
  A.drawWorld = function (c, tt) {
    const t = A.tMs();
    AR.bikes.forEach((b, i) => {
      const bp = PG.bikePos(b, Math.max(0, t));
      PG.art.bike(c, bp.x, GY, 1.1, bp.dir, tt + i, { rage: true, col: BIKE_COLS[i % 4] });
    });
    if (t >= 0) {
      AR.giftSlots.forEach((s, i) => {
        const g = giftAt(i, t);
        if (A.claimed.has(g.key) || A.pending.has(g.key)) return;
        PG.art.gift(c, s[0], s[1], g.gold, tt);
      });
      AR.cardSlots.forEach((s, i) => {
        const cd = cardAt(i, t);
        if (A.claimed.has(cd.key) || A.pending.has(cd.key)) return;
        PG.art.cardPickup(c, s[0], s[1], tt);
      });
    }
    // leader crown
    let leaderId = null, best = 0;
    for (const p of net.players) { const sc = p.id === net.pid ? A.score : p.score; if (sc > best) { best = sc; leaderId = p.id; } }
    for (const id in net.remote) {
      const r = net.remote[id];
      if (r.dead) { c.font = "30px serif"; c.textAlign = "center"; c.fillText("💀", r.x + 11, r.y + 30); continue; }
      const cl = PG.CLASSES[r.cls] || PG.CLASSES.fietsenmaker;
      const wp = { fietsenmaker: "wrench", tovenaar: "staff", haring: "herring" }[r.cls];
      if (r.inv) c.globalAlpha = 0.5;
      PG.art.person(c, r.x + 11, r.y + 50, { dir: r.dir || 1, col: cl.color, acc: cl.accent, hat: cl.hat, weapon: wp, cape: r.cls === "tovenaar" ? "#5b2fb0" : null, t: r.anim, moving: r.mv, air: r.air, atk: r.at });
      c.globalAlpha = 1;
      // nameplate
      c.font = "bold 12px system-ui"; c.textAlign = "center"; c.strokeStyle = "rgba(0,0,0,0.8)"; c.lineWidth = 3;
      c.strokeText(r.name || "?", r.x + 11, r.y - 56); c.fillStyle = "#fff"; c.fillText(r.name || "?", r.x + 11, r.y - 56);
      c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(r.x - 8, r.y - 52, 38, 5); c.fillStyle = "#6ee07a"; c.fillRect(r.x - 7, r.y - 51, 36 * PG.clamp((r.hp || 0) / 100, 0, 1), 3);
      const ic = [];
      for (const f of r.fxl || []) ic.push({ slip: "🧊", reverse: "🔄", soot: "🌫️", slow: "🐌", stun: "💫", bomb: "📦", poison: "☠️" }[f] || "");
      c.font = "13px serif"; ic.forEach((x, i) => c.fillText(x, r.x + 11 + (i - (ic.length - 1) / 2) * 15, r.y - 66));
      if (id === leaderId && best > 0) { c.font = "20px serif"; c.fillText("👑", r.x + 11, r.y - 80); }
    }
    if (leaderId === net.pid && best > 0 && !G.P.dead) { c.font = "20px serif"; c.textAlign = "center"; c.fillText("👑", G.P.x + 11, G.P.y - 62); }
  };

  A.drawHUD = function (c) {
    const t = A.tMs();
    const left = Math.max(0, A.duration - Math.max(0, t));
    const mm = Math.floor(left / 60000), ss = Math.floor((left % 60000) / 1000);
    c.fillStyle = "rgba(14,8,40,0.8)"; PG.art.rr(c, W / 2 - 74, 8, 148, 44, 12); c.fill();
    c.strokeStyle = left < 20000 && t > 0 ? "#ff5a5a" : "#ffd23f"; c.lineWidth = 2; c.stroke();
    c.textAlign = "center"; c.fillStyle = left < 20000 && t > 0 && Math.floor(G.t * 3) % 2 ? "#ff7a7a" : "#fff";
    c.font = "bold 22px system-ui"; c.fillText(mm + ":" + String(ss).padStart(2, "0"), W / 2, 33);
    c.fillStyle = "#ffd23f"; c.font = "bold 12px system-ui"; c.fillText("🎁 " + A.score + "  ·  KO " + A.kos, W / 2, 47);
    // scoreboard
    const rows = net.players.map((p) => ({ id: p.id, name: p.name, cls: p.cls, score: p.id === net.pid ? A.score : p.score })).sort((a, b) => b.score - a.score).slice(0, 6);
    c.fillStyle = "rgba(14,8,40,0.7)"; PG.art.rr(c, W - 190, 8, 180, 12 + rows.length * 19, 10); c.fill();
    c.font = "bold 12px system-ui";
    rows.forEach((r, i) => {
      const y = 28 + i * 19;
      c.fillStyle = (PG.CLASSES[r.cls] || PG.CLASSES.fietsenmaker).color; c.beginPath(); c.arc(W - 176, y - 4, 5, 0, 7); c.fill();
      c.fillStyle = r.id === net.pid ? "#ffd23f" : "#fff"; c.textAlign = "left"; c.fillText((i + 1) + ". " + (r.name || "?").slice(0, 11), W - 166, y);
      c.textAlign = "right"; c.fillText(r.score + "", W - 18, y);
    });
    if (net.fail >= 4) { c.fillStyle = "#ff7b7b"; c.font = "bold 14px system-ui"; c.textAlign = "center"; c.fillText("⚠ verbinding verbroken...", W / 2, 76); }
    c.fillStyle = "rgba(255,255,255,0.55)"; c.font = "11px system-ui"; c.textAlign = "left"; c.fillText("[T] pesten · [7 8 9] strafkaart · pak 🎁 en ❓", 14, H - 82);
  };

  // ---------- bindings ----------
  A.bind = function () {
    $("btn-create").onclick = async () => {
      $("lob-error").textContent = "";
      const r = await post("/api/rooms", { action: "create", pid: net.pid, name: PG.mpName, cls: PG.mpCls }).catch(() => ({ error: "net" }));
      if (r.ok) enterRoom(r.code, r.since); else $("lob-error").textContent = "Kon geen kamer maken. Probeer opnieuw.";
    };
    $("btn-join").onclick = async () => {
      const code = ($("in-code").value || "").trim().toUpperCase();
      if (code.length !== 4) { $("lob-error").textContent = "Voer een code van 4 letters in."; return; }
      const r = await post("/api/rooms", { action: "join", code, pid: net.pid, name: PG.mpName, cls: PG.mpCls }).catch(() => ({ error: "net" }));
      if (r.ok) enterRoom(r.code, r.since);
      else $("lob-error").textContent = r.error === "no_room" ? "Kamer niet gevonden." : r.error === "full" ? "Kamer is vol (max 6)." : "Joinen mislukt.";
    };
    $("btn-lob-back").onclick = () => PG.ui.close();
    $("btn-leave").onclick = () => A.leave();
    $("btn-start").onclick = async () => { const r = await post("/api/rooms", { action: "start", code: net.code, pid: net.pid }); if (r.error) PG.ui.toast("Starten mislukt"); };
    $("btn-rematch").onclick = async () => { await post("/api/rooms", { action: "rematch", code: net.code, pid: net.pid }); };
    $("btn-res-leave").onclick = () => A.leave();
    $("btn-leave-no").onclick = () => PG.ui.close();
    $("btn-leave-yes").onclick = () => A.leave();
    window.addEventListener("pagehide", () => {
      if (net.code) try { navigator.sendBeacon("/api/rooms", new Blob([JSON.stringify({ action: "leave", code: net.code, pid: net.pid })], { type: "application/json" })); } catch (e) {}
    });
  };
})();
