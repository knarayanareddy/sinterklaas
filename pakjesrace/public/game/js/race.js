/* Pakjesrace lane engine.
   One instance of the brawler engine (game.js) runs per player, each inside its own iframe on the TV.
   This file adds: the race level setup, remote (phone) input, items/objectives, checkpoints, finish,
   sabotage effects (gulls, puddle, parcel bomb, roast, shield, bell) and the lane renderer + HUD.
   The TV page owns audio, scoring display and the server link; this lane only reports FACTS
   (picked up coin #3, killed mob #9, reached the finish) through PG.race.onEvent. */
(function () {
  const PG = window.PG;
  const W = PG.VIEW_W, H = PG.VIEW_H, GY = PG.GROUND;
  const G = PG.G;
  const POWER_ICONS = ["🌰", "🔔", "🥞", "🪵", "🐟", "💥"];

  // ---- borrow the TV page's audio (one shared mixer for both lanes) when embedded ----
  try {
    if (window.parent && window.parent !== window && window.parent.PG && window.parent.PG.audio) {
      PG.audio = window.parent.PG.audio;
      PG.tts = window.parent.PG.tts;
    }
  } catch (e) { /* cross-origin: keep local audio */ }
  if (!PG.audio) PG.audio = { sfx() {}, playMusic() {}, init() {}, stopMusic() {} };

  // ---- lane-local replacements for UI/voice hooks used by game.js ----
  PG.say = function (cat, who, opts) {
    const list = PG.PHRASES[cat];
    if (!list) return null;
    const spicy = PG.settings && PG.settings.spicy;
    const pool = list.filter((p) => spicy || !p[2]);
    const p = PG.pick(pool.length ? pool : list);
    return { nl: p[0], en: p[1], spoken: false };
  };
  PG.ui = {
    toast(t) { R.toast = { text: t, t: 2.2 }; },
    caption() {}, dialog(l, cb) { if (cb) cb(); }, shop() {}, ending() {}, open() {}, close() {}, closeAll() {},
  };

  const R = (PG.race = {
    lane: 0, name: "Speler", cls: "fietsenmaker", phase: "idle", active: false, finished: false,
    in: emptyIn(), seen: null, lastIn: 0, jumpHeld: false,
    time: 0, counts: {}, got: new Set(), puddles: [], bombs: [], pending: [], warn: null, banner: null, toast: null,
    koSeq: 0, bombSeq: 0, repT: 0, cp: 0, lastProg: 0, level: "full", prank: "full",
    onEvent: null, countdownMs: null, pauseText: null, finishRank: null, shieldVisual: 0, bellT: 0, ready: false,
    objectives: {}, canvas: null, ctx: null,
  });
  function emptyIn() { return { l: false, r: false, jh: false, ah: false, jc: 0, ac: 0, pc: [0, 0, 0, 0, 0, 0] }; }
  const emit = (e) => { if (R.onEvent) R.onEvent(Object.assign({ slot: R.lane }, e)); };
  R.emit = emit;

  // ---------------- setup ----------------
  R.init = function (cfg) {
    cfg = cfg || {};
    R.lane = cfg.lane | 0; R.name = cfg.name || "Speler"; R.cls = PG.CLASSES[cfg.cls] ? cfg.cls : "fietsenmaker";
    R.prank = cfg.prank || "full";
    PG.settings = Object.assign({}, PG.settings, { spicy: cfg.language === "spicy", diff: "normaal", tts: false });
    PG.save = PG.defaultSave(R.cls, R.name);
    G.mode = "race"; G.cards = []; G.P = PG.makePlayer(R.cls);
    const st = PG.stats();
    G.P.hp = st.maxhp; G.P.mp = st.maxmp;
    PG.loadMap("race");
    G.state = "play"; G.banner = null; G.wallX = null;
    const map = G.map;
    map.enemies.forEach((e, i) => { const en = PG.spawnEnemy(e.t, e.x); en.rid = i; });
    map.coins.forEach((c, i) => G.items.push({ t: "coin", x: c[0], y: c[1], key: "coin:" + i, src: "coin", idx: i }));
    map.gifts.forEach((c, i) => G.items.push({ t: "gift", x: c[0], y: c[1], key: "gift:" + i, src: "gift", idx: i }));
    map.secrets.forEach((c, i) => G.items.push({ t: "secret", x: c[0], y: c[1], key: "secret:" + i, src: "secret", idx: i }));
    map.wafels.forEach((c, i) => G.items.push({ t: "wafelijzer", x: c[0], y: c[1], key: "wafel:" + i, src: "wafel", idx: i }));
    R.time = 0; R.counts = {}; R.got = new Set(); R.puddles = []; R.bombs = []; R.pending = []; R.warn = null; R.banner = null; R.toast = null;
    R.koSeq = 0; R.cp = 0; R.finished = false; R.finishRank = null; R.repT = 0; R.lastProg = 0; R.shieldVisual = 0; R.bellT = 0; R.pauseText = null;
    R.objectives = { kutfiets: { need: 5, n: 0, nl: "Kutfietsen" }, wafel: { need: 3, n: 0, nl: "Wafelijzers" }, toerist: { need: 3, n: 0, nl: "Toeristen" } };
    R.in = emptyIn(); R.seen = null; R.jumpHeld = false; R.active = false; R.phase = "countdown"; R.ready = true;
    PG.keys = {}; PG.pressed = {};
    G.cam = 0;
  };

  R.setPhase = function (phase, extra) {
    extra = extra || {};
    R.phase = phase;
    R.countdownMs = extra.countdownMs == null ? null : extra.countdownMs;
    R.pauseText = extra.pauseText || null;
    // a finished lane keeps simulating enemies/particles for atmosphere, but the hero is parked (see applyInput)
    R.active = (phase === "playing" || phase === "practice") && !extra.paused;
    if ((phase !== "playing" && phase !== "practice") || extra.paused) { PG.keys = {}; }
  };

  // ---------------- input from the phone (via TV page) ----------------
  R.rebase = function (s) {
    // Treat the phone's current tap counters as "already handled" so stale taps don't fire at GO.
    const n = sanitizeIn(s) || emptyIn();
    R.seen = { jc: n.jc, ac: n.ac, pc: n.pc.slice() };
    R.in = Object.assign(n, { l: false, r: false, jh: false, ah: false });
    R.jumpHeld = false;
  };
  function sanitizeIn(s) {
    if (!s || typeof s !== "object") return null;
    const pc = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 6; i++) pc[i] = Math.max(0, Math.floor(+(s.pc && s.pc[i]) || 0));
    let l = s.l === true, r = s.r === true;
    if (l && r) { l = false; r = false; }
    return { l, r, jh: s.jh === true, ah: s.ah === true, jc: Math.max(0, Math.floor(+s.jc || 0)), ac: Math.max(0, Math.floor(+s.ac || 0)), pc };
  }
  R.input = function (s) {
    const n = sanitizeIn(s);
    if (!n) return;
    if (!R.seen) R.seen = { jc: n.jc, ac: n.ac, pc: n.pc.slice() };
    R.in = n;
    R.lastIn = nowMs();
  };
  const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

  function applyInput() {
    const s = R.in, K = PG.keys = {}, pr = PG.pressed;
    const canAct = R.active && !R.finished && G.P && !G.P.dead;
    // watchdog: if the phone went silent while a button was "held", let go (phone locked / lost signal)
    if (nowMs() - R.lastIn > 900 && (s.l || s.r || s.jh || s.ah)) { s.l = s.r = s.jh = s.ah = false; }
    if (!R.seen) R.seen = { jc: s.jc, ac: s.ac, pc: s.pc.slice() };
    const seen = R.seen;
    let tapJ = s.jc > seen.jc, tapA = s.ac > seen.ac;
    seen.jc = s.jc; seen.ac = s.ac;
    const taps = [];
    for (let i = 0; i < 6; i++) { taps[i] = s.pc[i] > seen.pc[i]; seen.pc[i] = s.pc[i]; }
    if (!canAct) { R.jumpHeld = false; return; }
    K.left = s.l; K.right = s.r; K.attack = s.ah;
    if (tapJ) pr.jump = true;
    if (R.jumpHeld && !s.jh) pr.jumpUp = true;
    R.jumpHeld = s.jh;
    if (tapA) pr.attack = true;
    for (let i = 0; i < 6; i++) if (taps[i]) pr["p" + (i + 1)] = true;
  }

  // ---------------- engine callbacks ----------------
  R.onKill = function (e) {
    if (e.sab) { PG.floater(e.x + e.w / 2, e.y - 10, "Weg meeuw!", "#fff"); return; }
    emit({ t: "mob", mob: e.t, idx: e.rid });
    const amt = { pest: 2, kutfiets: 3, meeuw: 3, toerist: 4 }[e.t] || 2;
    PG.floater(e.x + e.w / 2, e.y - 14, "+" + amt + " 🌰", "#ffd23f", true);
    PG.audio.sfx("coin", 0.6);
    if (R.objectives[e.t]) R.objectives[e.t].n = Math.min(R.objectives[e.t].need, R.objectives[e.t].n + 1);
    if (Math.random() < 0.22) G.items.push({ t: "stroopwafel", x: e.x + e.w / 2, y: Math.min(e.y + e.h / 2, GY - 14), drop: true, vx: 0 });
    if (Math.random() < 0.35) { const r = PG.say("kill", "hero"); if (r) PG.bubble(G.P, r.nl, 1.8); }
  };
  R.onKO = function () {
    const P = G.P;
    P.dead = true; P.deadT = 2.5;
    PG.audio.sfx("lose");
    emit({ t: "ko", id: String(++R.koSeq) });
    const r = PG.say("ko", "hero"); if (r) PG.bubble(P, r.nl, 2);
    PG.emit(P.x + 11, P.y + 25, 24, "#ffd23f", 220, 0.9);
  };
  function respawn() {
    const P = G.P, st = PG.stats(), x = G.map.checkpoints[R.cp];
    P.dead = false; P.hp = st.maxhp; P.mp = Math.max(P.mp, st.maxmp * 0.6); P.fx = {}; P.invuln = 2.5; P.dash = null;
    P.x = x; P.y = GY - P.h - 4; P.vx = 0; P.vy = 0; P.safe = { x: P.x, y: P.y };
    G.cam = PG.clamp(P.x - W * 0.45, 0, Math.max(0, G.map.w - W));
    R.pending = []; R.warn = null;
    for (const e of G.enemies) if (e.sab) e.dead = true;
    R.puddles = []; R.bombs = [];
    PG.floater(P.x, P.y - 20, "Terug in het spel!", "#6ee07a", true);
  }

  // ---------------- effects from the server (sabotage / defence) ----------------
  R.effect = function (e) {
    const P = G.P;
    if (!P || !e) return;
    if (e.blocked) {
      PG.floater(P.x + 11, P.y - 30, "GEBLOKKEERD!", "#6ec6ff", true);
      PG.emit(P.x + 11, P.y + 20, 24, "#6ec6ff", 220, 0.6);
      PG.audio.sfx("bell", 0.7);
      P.fx.shield = 0; R.shieldVisual = 0;
      return;
    }
    if (e.kind === "shield") { P.fx.shield = (e.durationMs || 15000) / 1000; R.shieldVisual = P.fx.shield; PG.audio.sfx("heal", 0.7); PG.floater(P.x + 11, P.y - 30, "Klompschild!", "#6ec6ff", true); return; }
    if (e.kind === "bell") {
      R.puddles = []; R.bombs = []; R.pending = []; R.warn = null;
      for (const en of G.enemies) if (en.sab) { en.dead = true; PG.emit(en.x, en.y, 8, "#fff", 120, 0.4); }
      P.fx.slip = 0; P.fx.soot = 0; P.fx.slow = 0; P.fx.stun = 0; P.fx.reverse = 0; P.fx.bomb = 0;
      R.bellT = (e.durationMs || 5000) / 1000;
      PG.audio.sfx("bell"); PG.floater(P.x + 11, P.y - 30, "Fietsbel-alarm!", "#ffd23f", true);
      return;
    }
    const tele = (e.telegraphMs || 0) / 1000;
    const labels = { gull: "🐦 MEEUWEN KOMEN!", slip: "🧊 GLADDE PLAS VOORUIT!", bomb: "📦 PAKKETBOM ONDERWEG!", slow: "🐌 SLAKKENVLOEK!", roast: "🗣️ SINT HEEFT IETS TE ZEGGEN…" };
    R.warn = { text: labels[e.kind] || "PRANK!", t: tele + 0.8 };
    PG.audio.sfx(e.kind === "bomb" ? "tick" : "punish", 0.6);
    PG.shake(2);
    R.pending.push({ e, t: tele });
  };

  function groundSpan(x) { for (const s of G.map.ground) if (x >= s[0] && x <= s[1]) return s; return null; }
  function activate(e) {
    const P = G.P, mild = e.level === "mild", cx = P.x + P.w / 2;
    if (e.kind === "gull") {
      const n = mild ? 1 : 2;
      for (let i = 0; i < n; i++) {
        const x = PG.clamp(cx + 360 + i * 110, 100, G.map.w - 100);
        const g = PG.spawnEnemy("meeuw", x, 70 + i * 24, { minion: true, sab: true, state: "dive", stT: 1.1, tx: cx, ty: P.y + 10, life: (e.durationMs || 8000) / 1000 });
        g.hp = g.maxhp = Math.round(g.maxhp * (mild ? 0.6 : 0.8));
      }
      PG.audio.sfx("boss", 0.4);
    } else if (e.kind === "slip") {
      let x = cx + 330, span = groundSpan(x);
      if (!span) { x = cx + 150; span = groundSpan(x); }
      if (span) R.puddles.push({ x0: Math.max(span[0] + 4, x - 110), x1: Math.min(span[1] - 4, x + 150), t: (e.durationMs || 9000) / 1000, born: G.t });
      PG.audio.sfx("splash", 0.4);
    } else if (e.kind === "bomb") {
      let x = cx + 260;
      if (!groundSpan(x) || !groundSpan(x + 130) || !groundSpan(x - 130)) x = cx + 90;
      R.bombs.push({ x, y: GY - 16, fuse: 3.0, tickAt: 3, id: "b" + (++R.bombSeq), dmg: mild ? 11 : 18 });
      PG.audio.sfx("tick", 0.8);
    } else if (e.kind === "slow") {
      P.fx.slow = Math.max(P.fx.slow || 0, (e.durationMs || 5000) / 1000);
      PG.floater(P.x + 11, P.y - 20, "🐌 ½ speed", "#ffd23f", true);
    } else if (e.kind === "roast") {
      R.banner = { nl: e.lineNl || "", en: e.lineEn || "", t: 4.2 };
      P.mp = Math.max(0, P.mp - (e.manaDrain || 0));
      PG.floater(P.x + 11, P.y - 20, "-" + (e.manaDrain || 0) + " MP", "#8ab4ff", true);
      PG.audio.sfx("punish", 0.5);
    }
  }

  // ---------------- per-frame race logic ----------------
  R.update = function (dt) {
    const P = G.P, map = G.map;
    R.time += dt;
    if (R.finished) { P.invuln = Math.max(P.invuln, 1); P.vx *= 0.8; }
    PG.updateEnemyList(dt);
    for (const e of G.enemies) if (e.sab) { e.life -= dt; if (e.life <= 0) { e.dead = true; PG.emit(e.x, e.y, 8, "#fff", 100, 0.5); } }
    // enemy knock-off the map edge: respawn bookkeeping not needed (engine kills fallen enemies)
    if (P.dead && P.deadT <= 0) respawn();

    // items
    const pc = { x: P.x + P.w / 2, y: P.y + P.h / 2 };
    for (let i = G.items.length - 1; i >= 0; i--) {
      const it = G.items[i];
      if (it.drop) {
        it.vy = (it.vy || -160) + 600 * dt; it.y += it.vy * dt; it.x += (it.vx || 0) * dt;
        if (it.y > GY - 12 && PG.inGround(it.x)) { it.y = GY - 12; it.vy = 0; }
        if (it.y > H + 30) { G.items.splice(i, 1); continue; }
        it.age = (it.age || 0) + dt;
      }
      if (P.dead || R.finished) continue;
      if (Math.hypot(pc.x - it.x, pc.y - it.y) < 30 && (!it.drop || (it.age || 0) > 0.25)) {
        if (it.t === "stroopwafel") { const st = PG.stats(); P.hp = Math.min(st.maxhp, P.hp + 25); PG.floater(it.x, it.y - 10, "+25", "#6ee07a"); PG.audio.sfx("heal", 0.7); G.items.splice(i, 1); continue; }
        if (it.src && !R.got.has(it.key)) {
          R.got.add(it.key);
          emit({ t: "earn", src: it.src, idx: it.idx });
          const amt = { coin: 1, gift: 8, secret: 15, wafel: 12 }[it.src];
          if (it.src === "coin") PG.audio.sfx("coin", 0.6); else PG.audio.sfx(it.src === "wafel" ? "gold" : "gift", 0.8);
          PG.floater(it.x, it.y - 12, "+" + amt + (it.src === "coin" ? "" : " 🌰"), it.src === "secret" ? "#ff9ff3" : "#ffd23f", it.src !== "coin");
          PG.emit(it.x, it.y, it.src === "coin" ? 5 : 14, "#ffd23f", 140, 0.5);
          if (it.src === "wafel") R.objectives.wafel.n = Math.min(3, R.objectives.wafel.n + 1);
          if (it.src === "secret") { const r = PG.say("kill", "hero"); if (r) PG.bubble(P, r.nl, 1.6); }
        }
        G.items.splice(i, 1);
      }
    }

    // puddles
    for (let i = R.puddles.length - 1; i >= 0; i--) {
      const z = R.puddles[i];
      z.t -= dt;
      if (z.t <= 0) { R.puddles.splice(i, 1); continue; }
      if (G.t - z.born > 1.2 && P.onG && !P.dead && pc.x > z.x0 && pc.x < z.x1) P.fx.slip = Math.max(P.fx.slip || 0, 0.3);
    }
    // bombs: tick, defuse, explode
    for (let i = R.bombs.length - 1; i >= 0; i--) {
      const b = R.bombs[i];
      b.fuse -= dt;
      if (b.fuse < b.tickAt - 1 && b.fuse > 0) { b.tickAt -= 1; PG.audio.sfx("tick", 0.7); }
      let defused = false;
      for (const p of G.projs) if (p.owner === "me" && PG.overlap(p, { x: b.x - 20, y: b.y - 34, w: 40, h: 44 })) { defused = true; break; }
      if (defused) {
        R.bombs.splice(i, 1);
        PG.emit(b.x, b.y, 18, "#ffe18a", 160, 0.6);
        PG.floater(b.x, b.y - 30, "ONTMANTELD! +3 🌰", "#6ee07a", true);
        PG.audio.sfx("gold", 0.7);
        emit({ t: "defuse", id: b.id });
        continue;
      }
      if (b.fuse <= 0) {
        R.bombs.splice(i, 1);
        PG.audio.sfx("boom"); PG.shake(10);
        PG.emit(b.x, b.y, 36, "#ff8a3a", 320, 0.8);
        if (!P.dead && Math.abs(pc.x - b.x) < 120 && P.y + P.h > GY - 110) PG.hurtPlayer(b.dmg, b.x, { kb: 1.4 });
      }
    }
    // pending sabotage activations (after the telegraph)
    for (let i = R.pending.length - 1; i >= 0; i--) { R.pending[i].t -= dt; if (R.pending[i].t <= 0) { activate(R.pending[i].e); R.pending.splice(i, 1); } }
    if (R.warn) { R.warn.t -= dt; if (R.warn.t <= 0) R.warn = null; }
    if (R.banner) { R.banner.t -= dt; if (R.banner.t <= 0) R.banner = null; }
    if (R.toast) { R.toast.t -= dt; if (R.toast.t <= 0) R.toast = null; }
    if (R.bellT > 0) R.bellT -= dt;
    if (R.shieldVisual > 0) R.shieldVisual -= dt;

    // checkpoints + finish
    const cps = map.checkpoints;
    for (let i = R.cp + 1; i < cps.length; i++) if (pc.x > cps[i]) { R.cp = i; PG.floater(cps[i], GY - 90, "CHECKPOINT ✓", "#6ee07a", true); PG.audio.sfx("gold", 0.5); }
    const frac = PG.clamp((pc.x - map.start) / (map.finishX - map.start), 0, 1);
    if (!R.finished && !P.dead && pc.x >= map.finishX) {
      R.finished = true;
      emit({ t: "prog", frac: 1 });
      emit({ t: "finish" });
      PG.audio.sfx("fanfare"); PG.emit(P.x + 11, P.y, 60, "#ffd23f", 320, 1.2, 200);
      R.in = emptyIn(); PG.keys = {};
    }
    // reports to the TV page (4 Hz)
    R.repT -= dt;
    if (R.repT <= 0) {
      R.repT = 0.25;
      if (!R.finished) emit({ t: "prog", frac });
      const cds = PG.POWERS.map((p) => Math.max(0, +(P.cd[p.id] || 0).toFixed(2)));
      const st = PG.stats();
      emit({ t: "vit", hp: Math.round(P.hp), maxhp: st.maxhp, mp: Math.round(P.mp), maxmp: st.maxmp, cds, cdMax: PG.POWERS.map((p) => p.cd) });
    }
    R.frac = frac;
  };

  // one simulated frame (also used by the headless tests)
  R.step = function (dt) {
    applyInput();
    PG.update(dt);
    PG.pressed = {};
  };

  // ---------------- rendering ----------------
  function drawHero(c, P) {
    const cl = PG.CLASSES[P.cls];
    const wp = { fietsenmaker: "wrench", tovenaar: "staff", haring: "herring" }[P.cls];
    if (P.invuln > 0 && Math.floor(P.invuln * 14) % 2 === 0 && !P.dead) c.globalAlpha = 0.45;
    PG.art.person(c, P.x + P.w / 2, P.y + P.h, { dir: R.finished ? 1 : P.dir, col: cl.color, acc: cl.accent, hat: cl.hat, weapon: wp, cape: P.cls === "tovenaar" ? "#5b2fb0" : null, t: P.anim, moving: Math.abs(P.vx) > 25 && P.onG, air: !P.onG, atk: P.atkT, hurt: P.hurtT > 0 });
    c.globalAlpha = 1;
    const icons = [], fx = P.fx;
    if (fx.slip > 0) icons.push("🧊"); if (fx.slow > 0) icons.push("🐌"); if (fx.stun > 0) icons.push("💫"); if (fx.poison > 0) icons.push("☠️"); if (fx.shield > 0) icons.push("🛡️"); if (R.bellT > 0) icons.push("🔔");
    c.font = "14px serif"; c.textAlign = "center";
    icons.forEach((ic, i) => c.fillText(ic, P.x + P.w / 2 + (i - (icons.length - 1) / 2) * 16, P.y - 46));
    if (fx.shield > 0) { c.strokeStyle = "rgba(110,198,255," + (0.5 + 0.3 * Math.sin(G.t * 8)) + ")"; c.lineWidth = 3; c.beginPath(); c.arc(P.x + P.w / 2, P.y + P.h / 2, 38, 0, 7); c.stroke(); }
    c.font = "bold 13px system-ui"; c.lineWidth = 3; c.strokeStyle = "rgba(0,0,0,0.8)"; c.strokeText(R.name, P.x + P.w / 2, P.y - 58); c.fillStyle = "#fff"; c.fillText(R.name, P.x + P.w / 2, P.y - 58);
  }

  function wrap(c, text, maxW) {
    const words = String(text).split(" "), lines = []; let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawWorldExtras(c) {
    const map = G.map;
    // checkpoint flags
    map.checkpoints.forEach((x, i) => {
      if (i === 0) return;
      const on = R.cp >= i;
      c.fillStyle = "#3a2b20"; c.fillRect(x - 2, GY - 90, 4, 90);
      c.fillStyle = on ? "#3cc96b" : "#c9c0d4"; c.beginPath(); c.moveTo(x + 2, GY - 90); c.lineTo(x + 44, GY - 76); c.lineTo(x + 2, GY - 62); c.fill();
    });
    // finish: Sinterklaas' boat
    const fx = map.finishX;
    c.fillStyle = "#5a3a1e"; c.fillRect(fx - 20, GY - 60, 320, 60);
    c.fillStyle = "#e8453c"; c.fillRect(fx - 20, GY - 66, 320, 8);
    c.fillStyle = "#fff"; c.fillRect(fx + 120, GY - 150, 6, 90); c.fillStyle = "#ffd23f"; c.fillRect(fx + 126, GY - 150, 60, 36);
    c.font = "bold 22px system-ui"; c.textAlign = "center"; c.fillStyle = "#fff"; c.strokeStyle = "#000"; c.lineWidth = 4;
    c.strokeText("FINISH", fx + 20, GY - 100); c.fillText("FINISH", fx + 20, GY - 100);
    c.font = "40px serif"; c.fillText("🎅", fx + 160, GY - 70); c.fillText("🎁", fx + 230, GY - 70);
    // finish line
    c.fillStyle = "rgba(255,255,255,0.8)"; for (let y = 0; y < 8; y++) { c.fillStyle = y % 2 ? "#111" : "#fff"; c.fillRect(fx - 6, GY - 110 + y * 13, 12, 13); }
    // puddles
    for (const z of R.puddles) {
      const warm = G.t - z.born < 1.2;
      c.fillStyle = warm ? "rgba(150,210,255,0.25)" : "rgba(150,210,255,0.6)"; c.fillRect(z.x0, GY - 6, z.x1 - z.x0, 8);
      c.strokeStyle = warm ? "rgba(255,255,255," + (0.4 + 0.4 * Math.sin(G.t * 16)) + ")" : "rgba(255,255,255,0.7)"; c.lineWidth = 2; c.strokeRect(z.x0, GY - 6, z.x1 - z.x0, 8);
      c.font = "16px serif"; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText("🧊", (z.x0 + z.x1) / 2, GY - 12);
    }
    // bombs
    for (const b of R.bombs) {
      const k = Math.max(0, b.fuse), pulse = 0.5 + 0.5 * Math.sin(G.t * (6 + (3 - k) * 5));
      c.strokeStyle = "rgba(255,60,60," + (0.25 + 0.5 * pulse) + ")"; c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y + 8, 120 * (0.55 + 0.45 * pulse), 0, 7); c.stroke();
      c.fillStyle = "#c9752b"; c.fillRect(b.x - 14, b.y - 14, 28, 24); c.fillStyle = "#e8453c"; c.fillRect(b.x - 2, b.y - 14, 4, 24); c.fillRect(b.x - 14, b.y - 4, 28, 4);
      c.font = "bold 18px system-ui"; c.textAlign = "center"; c.fillStyle = "#ff3b3b"; c.strokeStyle = "#000"; c.lineWidth = 3; c.strokeText(Math.ceil(k), b.x, b.y - 24); c.fillText(Math.ceil(k), b.x, b.y - 24);
    }
    // gull shadows during telegraph
    for (const p of R.pending) if (p.e.kind === "gull") {
      const cx = G.P.x + G.P.w / 2;
      for (let i = 0; i < 2; i++) { const x = cx + 360 + i * 110; c.fillStyle = "rgba(0,0,0," + (0.15 + 0.15 * Math.sin(G.t * 12)) + ")"; c.beginPath(); c.ellipse(x, GY + 2, 34, 8, 0, 0, 7); c.fill(); c.font = "20px serif"; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText("🐦", x, GY - 8); }
    }
    for (const p of R.pending) if (p.e.kind === "bomb") { const x = G.P.x + 11 + 260; c.font = "22px serif"; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText("📦", x, 60 + Math.min(300, (1 - p.t / 0.8) * 300)); }
  }

  function bar(c, x, y, w, h, frac, c1, c2) {
    c.fillStyle = "rgba(0,0,0,0.6)"; PG.art.rr(c, x, y, w, h, h / 2); c.fill();
    if (frac > 0) { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2); c.fillStyle = g; PG.art.rr(c, x + 1, y + 1, Math.max(h - 2, (w - 2) * PG.clamp(frac, 0, 1)), h - 2, (h - 2) / 2); c.fill(); }
  }

  function drawHUD(c) {
    const P = G.P, st = PG.stats(), cl = PG.CLASSES[R.cls];
    c.textAlign = "left";
    c.fillStyle = "rgba(10,6,20,0.55)"; PG.art.rr(c, 8, 8, 250, 62, 10); c.fill();
    c.font = "bold 16px system-ui"; c.fillStyle = "#fff"; c.fillText(R.name + "  ·  " + cl.name, 18, 28);
    bar(c, 18, 36, 226, 12, P.hp / st.maxhp, "#ff6b6b", "#c92a2a");
    bar(c, 18, 52, 226, 9, P.mp / st.maxmp, "#74c0fc", "#1c7ed6");
    // objectives
    c.fillStyle = "rgba(10,6,20,0.55)"; PG.art.rr(c, W - 218, 8, 210, 74, 10); c.fill();
    c.font = "bold 12px system-ui"; c.fillStyle = "#ffd23f"; c.fillText("OPDRACHTEN", W - 208, 24);
    let y = 40; c.font = "13px system-ui";
    for (const k of ["kutfiets", "wafel", "toerist"]) { const o = R.objectives[k]; const done = o.n >= o.need; c.fillStyle = done ? "#6ee07a" : "#fff"; c.fillText((done ? "✓ " : "• ") + o.nl + " " + o.n + "/" + o.need, W - 208, y); y += 16; }
    // power bar
    const total = 6, sw = 46, gap = 8, x0 = (W - (total * sw + (total - 1) * gap)) / 2, y0 = H - 58;
    for (let i = 0; i < total; i++) {
      const p = PG.POWERS[i], cd = P.cd[p.id] || 0, x = x0 + i * (sw + gap);
      c.fillStyle = "rgba(10,6,20,0.65)"; PG.art.rr(c, x, y0, sw, sw, 9); c.fill();
      c.font = "22px serif"; c.textAlign = "center"; c.fillStyle = P.mp < p.mp ? "rgba(255,255,255,0.35)" : "#fff"; c.fillText(POWER_ICONS[i], x + sw / 2, y0 + 30);
      if (cd > 0) { c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(x, y0 + sw * (1 - cd / p.cd), sw, sw * (cd / p.cd)); }
    }
    // progress to finish
    const frac = R.frac || 0;
    c.fillStyle = "rgba(10,6,20,0.55)"; PG.art.rr(c, W / 2 - 150, 8, 300, 20, 10); c.fill();
    c.fillStyle = "#ffd23f"; c.fillRect(W / 2 - 140, 16, 280 * frac, 4); c.font = "13px serif"; c.textAlign = "center"; c.fillText("🚲", W / 2 - 140 + 280 * frac, 24); c.fillText("🏁", W / 2 + 144, 24);
  }

  function drawOverlays(c) {
    const P = G.P;
    c.textAlign = "center";
    if (P.hp < PG.stats().maxhp * 0.25 && !P.dead) { c.fillStyle = "rgba(255,0,0," + (0.08 + 0.06 * Math.sin(G.t * 6)) + ")"; c.fillRect(0, 0, W, H); }
    if (P.fx.slip > 0) { c.fillStyle = "rgba(150,210,255,0.1)"; c.fillRect(0, 0, W, H); }
    if (R.warn) {
      const a = Math.min(1, R.warn.t * 2), pulse = 0.75 + 0.25 * Math.sin(G.t * 14);
      c.fillStyle = "rgba(200,20,40," + (0.8 * a * pulse) + ")"; PG.art.rr(c, W / 2 - 230, 90, 460, 46, 12); c.fill();
      c.font = "bold 24px system-ui"; c.fillStyle = "#fff"; c.fillText(R.warn.text, W / 2, 122);
    }
    if (R.banner) {
      c.fillStyle = "rgba(20,10,40,0.85)"; PG.art.rr(c, 70, 150, W - 140, 110, 16); c.fill(); c.strokeStyle = "#ffd23f"; c.lineWidth = 3; c.stroke();
      c.font = "bold 24px system-ui"; c.fillStyle = "#ffd23f"; c.fillText("🎅 Sint zegt:", W / 2, 180);
      c.font = "bold 22px system-ui"; c.fillStyle = "#fff"; wrap(c, "“" + R.banner.nl + "”", W - 200).slice(0, 2).forEach((l, i) => c.fillText(l, W / 2, 210 + i * 26));
      c.font = "italic 15px system-ui"; c.fillStyle = "#cdb8ff"; c.fillText(R.banner.en, W / 2, 250);
    }
    if (R.toast) { c.font = "bold 16px system-ui"; c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(W / 2 - 180, H - 100, 360, 26); c.fillStyle = "#fff"; c.fillText(R.toast.text, W / 2, H - 82); }
    if (R.finished) {
      c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(0, H / 2 - 70, W, 140);
      c.font = "bold 54px system-ui"; c.fillStyle = "#ffd23f"; c.strokeStyle = "#000"; c.lineWidth = 6;
      const t = "🏁 BINNEN! " + (R.finishRank ? "#" + R.finishRank : ""); c.strokeText(t, W / 2, H / 2 + 10); c.fillText(t, W / 2, H / 2 + 10);
      c.font = "bold 20px system-ui"; c.fillStyle = "#fff"; c.fillText("Wachten op de rivaal…", W / 2, H / 2 + 46);
    }
    if (R.phase === "countdown" && R.countdownMs != null) {
      const n = Math.ceil(R.countdownMs / 1000);
      c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(0, 0, W, H);
      c.font = "bold 160px system-ui"; c.fillStyle = "#ffd23f"; c.strokeStyle = "#000"; c.lineWidth = 10;
      const label = n > 0 ? String(Math.min(3, n)) : "HUP!"; c.strokeText(label, W / 2, H / 2 + 50); c.fillText(label, W / 2, H / 2 + 50);
      c.font = "bold 26px system-ui"; c.fillStyle = "#fff"; c.fillText(R.name + " · " + PG.CLASSES[R.cls].name, W / 2, H / 2 + 100);
    }
    if (R.pauseText) {
      c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(0, 0, W, H);
      c.font = "bold 34px system-ui"; c.fillStyle = "#fff"; c.fillText("⏸ Gepauzeerd", W / 2, H / 2 - 10);
      c.font = "20px system-ui"; c.fillStyle = "#ffd23f"; c.fillText(R.pauseText, W / 2, H / 2 + 26);
    }
  }

  function drawBubbles(c) {
    c.font = "bold 13px system-ui"; c.textAlign = "center";
    for (const b of G.bubbles) {
      const r = b.ref; if (!r) continue;
      const x = r.x + (r.w || 0) / 2, y = r.y - 70 - Math.min(12, b.age * 6);
      const tw = Math.min(220, c.measureText(b.text).width + 16);
      c.globalAlpha = Math.min(1, (b.life - b.age) * 2);
      c.fillStyle = "#fff"; PG.art.rr(c, x - tw / 2, y - 18, tw, 24, 8); c.fill();
      c.fillStyle = "#222"; c.fillText(b.text.length > 30 ? b.text.slice(0, 29) + "…" : b.text, x, y - 2);
      c.globalAlpha = 1;
    }
  }

  R.render = function (dt) {
    const c = R.ctx;
    if (!c || !G.map) return;
    const P = G.P;
    c.save();
    if (G.shake > 0) c.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    PG.art.drawBg(c, G.bg, G.cam, G.t);
    PG.art.drawWeather(c, G.bg, dt);
    c.save();
    c.translate(-Math.round(G.cam), 0);
    PG.art.drawWorld(c, G.map, G.bg, G.cam, G.t);
    drawWorldExtras(c);
    for (const it of G.items) {
      if (it.t === "gift") PG.art.gift(c, it.x, it.y, false, G.t);
      else if (it.t === "secret") PG.art.gift(c, it.x, it.y, true, G.t);
      else PG.art.item(c, it, G.t);
    }
    for (const e of G.enemies) PG.art.enemy(c, e, G.t);
    for (const p of G.projs) PG.art.proj(c, p, G.t);
    if (P && !P.dead) drawHero(c, P);
    if (P && P.dead) { c.font = "40px serif"; c.textAlign = "center"; c.fillText("💀", P.x + 11, P.y); }
    for (const p of G.parts) { c.globalAlpha = Math.max(0, 1 - p.age / p.life); c.fillStyle = p.col; c.fillRect(p.x, p.y, p.size, p.size); }
    c.globalAlpha = 1;
    for (const f of G.floaters) {
      c.globalAlpha = Math.max(0, 1 - f.age / f.life);
      c.font = (f.big ? "bold 22px" : "bold 15px") + " system-ui"; c.textAlign = "center";
      c.strokeStyle = "rgba(0,0,0,0.8)"; c.lineWidth = 4; c.strokeText(f.txt, f.x, f.y); c.fillStyle = f.col; c.fillText(f.txt, f.x, f.y);
    }
    c.globalAlpha = 1;
    drawBubbles(c);
    c.restore();
    PG.art.vignette(c);
    drawOverlays(c);
    drawHUD(c);
    c.restore();
  };

  // ---------------- browser boot (standalone or inside the TV iframe) ----------------
  R.boot = function (canvas) {
    R.canvas = canvas; R.ctx = canvas.getContext("2d");
    let last = 0;
    window.addEventListener("blur", () => { R.in.l = R.in.r = R.in.jh = R.in.ah = false; });
    function loop(now) {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      if (R.ready) {
        R.step(dt);
        R.render(dt);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  };
})();
