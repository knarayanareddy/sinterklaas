/* Pakjesavond Pandemonium - UI, input, rendering, HUD, main loop */
(function () {
  const PG = window.PG;
  const W = PG.VIEW_W, H = PG.VIEW_H, GY = PG.GROUND;
  const G = PG.G;
  const $ = (id) => document.getElementById(id);
  const ui = (PG.ui = {});
  let canvas, ctx;
  let stack = [];
  let selCls = "fietsenmaker";
  let classMode = "story";

  const SKILL_ICONS = ["🍪", "🔔", "🧇", "👞", "🐟", "⭐"];
  const ULT_ICON = { fietsenmaker: "🚲", tovenaar: "✨", haring: "🌧️" };
  const WHO = { sint: "Sinterklaas", piet: "Pepijn de Piet", oma: "Oma Truus", henk: "Henk van de Haring", kutfiets: "Kutfiets", pest: "Pepernoot Pest", meeuw: "Meeuw", toerist: "Toerist", meeuwenkoning: "De Meeuwenkoning", frits: "Fietsendief Frits", roast: "De Grote Roast", hero: "Jij", rival: "Rivaal" };

  // ---------- screen stack ----------
  function hideAll() { document.querySelectorAll(".screen").forEach((s) => s.classList.remove("show")); }
  ui.open = function (id) {
    hideAll();
    if (stack[stack.length - 1] !== id) stack.push(id);
    $(id).classList.add("show");
    if (id === "s-quests") fillQuests();
    if (id === "s-codex") fillCodex();
    if (id === "s-shop") fillShop();
    if (id === "s-settings") syncSettings();
    if (id === "s-class") fillClassScreen();
  };
  ui.close = function () {
    stack.pop();
    hideAll();
    const top = stack[stack.length - 1];
    if (top) $(top).classList.add("show");
    else if (G.state === "menu") G.state = "play";
  };
  ui.closeAll = function () { stack = []; hideAll(); if (G.state === "menu") G.state = "play"; };
  ui.isOpen = () => stack.length > 0;

  ui.toast = function (txt) {
    const d = document.createElement("div");
    d.className = "toast"; d.textContent = txt;
    $("toasts").appendChild(d);
    while ($("toasts").children.length > 5) $("toasts").firstChild.remove();
    setTimeout(() => d.remove(), 3800);
  };
  let capTimer = 0;
  ui.caption = function (nl, en, who, big) {
    $("cap-who").textContent = WHO[who] || who || "";
    $("cap-nl").textContent = nl;
    $("cap-en").textContent = en;
    $("caption").className = "show" + (big ? " big" : "");
    clearTimeout(capTimer);
    capTimer = setTimeout(() => ($("caption").className = ""), Math.max(2600, nl.length * 90));
  };
  ui.bigMsg = function (txt) {
    const b = $("bigmsg");
    b.textContent = txt; b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
  };

  // ---------- dialog ----------
  let dlg = null, typeTimer = 0;
  ui.dialog = function (lines, cb) {
    dlg = { lines, i: 0, cb, typing: false, full: "" };
    G.state = "dialog";
    $("dialog").classList.add("show");
    showLine();
  };
  function showLine() {
    const [who, nl, en] = dlg.lines[dlg.i];
    $("dlg-name").textContent = who === "hero" ? PG.save.name : (PG.NPCS[who] && PG.NPCS[who].name) || WHO[who] || who;
    $("dlg-en").textContent = en;
    $("dlg-nl").textContent = "";
    dlg.full = nl; dlg.typing = true;
    PG.sayPhrase([nl, en], who === "hero" ? "hero" : who, { silent: true, pri: 2 });
    let k = 0;
    clearInterval(typeTimer);
    typeTimer = setInterval(() => {
      k += 2;
      $("dlg-nl").textContent = nl.slice(0, k);
      if (k >= nl.length) { clearInterval(typeTimer); dlg.typing = false; }
    }, 28);
  }
  function advanceDialog() {
    if (!dlg) return;
    if (dlg.typing) { clearInterval(typeTimer); $("dlg-nl").textContent = dlg.full; dlg.typing = false; return; }
    dlg.i++;
    if (dlg.i >= dlg.lines.length) {
      const cb = dlg.cb; dlg = null;
      $("dialog").classList.remove("show");
      G.state = "play";
      PG.tts.stop();
      if (cb) cb();
    } else showLine();
  }

  // ---------- quests / codex / shop ----------
  function fillQuests() {
    const sv = PG.save, el = $("quest-list");
    if (!sv) { el.textContent = ""; return; }
    el.innerHTML = "";
    PG.QUESTS.forEach((q, i) => {
      const r = document.createElement("div");
      const done = i < sv.quest.i, cur = i === sv.quest.i;
      r.className = "qrow" + (cur ? " active" : "");
      const ic = done ? "✅" : cur ? (sv.quest.st === "ready" ? "🎁" : "▶") : "🔒";
      const prog = cur && sv.quest.st !== "none" ? " (" + sv.quest.n + "/" + q.goal.n + ")" : "";
      r.innerHTML = '<div class="ic">' + ic + '</div><div><b></b><small></small></div>';
      r.querySelector("b").textContent = (done || cur ? q.name : "???") + prog;
      r.querySelector("small").textContent = done || cur ? q.desc : "Complete earlier quests";
      el.appendChild(r);
    });
  }
  function fillCodex() {
    const sv = PG.save, el = $("codex-list");
    el.innerHTML = "";
    const entries = sv ? Object.entries(sv.codex) : [];
    let total = 0;
    for (const k in PG.PHRASES) if (k !== "roast") total += PG.PHRASES[k].length;
    $("codex-count").textContent = "(" + entries.length + " / " + total + " woorden en zinnen)";
    if (!entries.length) el.textContent = "Nog niks geleerd. Vecht, praat en vloek je een weg door Amsterdam!";
    entries.forEach(([nl, v]) => {
      const r = document.createElement("div");
      r.className = "crow";
      r.innerHTML = "<b></b><span></span>" + (v.spicy ? '<em class="tag">spicy</em>' : "");
      r.querySelector("b").textContent = nl; r.querySelector("span").textContent = v.en;
      r.title = "Klik om te beluisteren";
      r.style.cursor = "pointer";
      r.onclick = () => PG.tts.speak(nl, "hero", 2);
      el.appendChild(r);
    });
  }
  ui.shop = function () { G.state = "menu"; ui.open("s-shop"); };
  function fillShop() {
    const sv = PG.save, el = $("shop-list");
    $("shop-gold").textContent = "💰 " + sv.gold;
    el.innerHTML = "";
    const row = (name, desc, price, owned, count, onBuy) => {
      const r = document.createElement("div");
      r.className = "shrow";
      r.innerHTML = '<div class="nm"><b></b><small></small></div><div></div><button class="btn"></button>';
      r.querySelector("b").textContent = name + (count !== null ? "  (x" + count + ")" : "");
      r.querySelector("small").textContent = desc;
      r.children[1].textContent = "💰 " + price;
      const b = r.querySelector("button");
      b.textContent = owned ? "Gekocht" : "Koop";
      b.disabled = owned || sv.gold < price;
      b.onclick = () => { if (sv.gold >= price && !owned) { sv.gold -= price; onBuy(); PG.audio.sfx("coin"); fillShop(); } };
      el.appendChild(r);
    };
    for (const id in PG.ITEMS) { const it = PG.ITEMS[id]; row(it.name, it.desc, it.price, false, sv.inv[id] || 0, () => { sv.inv[id] = (sv.inv[id] || 0) + 1; }); }
    for (const g of PG.GEAR) row(g.name, g.desc, g.price, !!sv.gear[g.id], null, () => { sv.gear[g.id] = 1; const st = PG.stats(); G.P.hp += (g.stat.hp || 0); G.P.hp = Math.min(G.P.hp, st.maxhp); });
    const p = document.createElement("div");
    p.className = "small"; p.style.padding = "8px 4px";
    p.textContent = '"Niet zeuren, gewoon kopen!" - Pepijn';
    el.appendChild(p);
  }

  ui.ending = function () {
    const sv = PG.save;
    G.state = "menu";
    PG.audio.sfx("fanfare"); PG.audio.playMusic("hub");
    PG.say("story_end", "sint", { pri: 2, big: true, force: true });
    const score = sv.lvl * 150 + sv.gold * 2 + sv.kills * 5;
    const mins = Math.round(sv.playtime / 60);
    $("ending-body").innerHTML = "<p>Je hebt Fietsendief Frits verslagen en Sint's zak teruggebracht. Amsterdam viert Pakjesavond - gezellig!</p><p>Level <b>" + sv.lvl + "</b> &middot; Gedode vijanden <b>" + sv.kills + "</b> &middot; Stuivers <b>" + sv.gold + "</b> &middot; Speeltijd <b>" + mins + " min</b></p><p>Score: <b style='color:#ffd23f;font-size:22px'>" + score + "</b></p><div class='lb' id='ending-lb'>Scoreboard laden...</div>";
    PG.submitScore("story", score, { lvl: sv.lvl, cls: sv.cls }).then(() => loadBoard("story", "ending-lb"));
    ui.open("s-ending");
  };
  async function loadBoard(mode, id) {
    try {
      const r = await fetch("/api/scores?mode=" + mode);
      const j = await r.json();
      const el = $(id);
      if (!el) return;
      el.innerHTML = "<b>🏆 Top 10</b><br>" + (j.rows || []).map((x, i) => (i + 1) + ". " + x.name.replace(/[<>&]/g, "") + " - " + x.score).join("<br>");
    } catch (e) {}
  }
  ui.loadBoard = loadBoard;

  // ---------- class select / settings ----------
  function fillClassScreen() {
    $("class-title").textContent = classMode === "mp" ? "Kies je Pakjesjager" : "Kies je held";
    $("diff-wrap").style.display = classMode === "mp" ? "none" : "";
    $("sel-diff").value = PG.settings.diff;
    if (!$("in-name").value) $("in-name").value = localStorage.getItem("pp_name") || "";
    document.querySelectorAll(".ccard").forEach((c) => c.classList.toggle("sel", c.dataset.cls === selCls));
  }
  function buildClassCards() {
    const wrap = $("class-cards");
    wrap.innerHTML = "";
    const wp = { fietsenmaker: "wrench", tovenaar: "staff", haring: "herring" };
    for (const id in PG.CLASSES) {
      const c = PG.CLASSES[id];
      const d = document.createElement("div");
      d.className = "ccard"; d.dataset.cls = id;
      d.innerHTML = '<canvas width="120" height="120"></canvas><b></b><i></i><p></p><div class="st"></div>';
      d.querySelector("b").textContent = c.name; d.querySelector("i").textContent = c.en; d.querySelector("p").textContent = c.blurb;
      d.querySelector(".st").textContent = "HP " + c.hp + " · MP " + c.mp + " · ATK " + c.atk + " · SPD " + c.spd;
      const cv = d.querySelector("canvas"), x = cv.getContext("2d");
      PG.art.person(x, 60, 108, { s: 1.7, dir: 1, col: c.color, acc: c.accent, hat: c.hat, weapon: wp[id], cape: id === "tovenaar" ? "#5b2fb0" : null, t: 0, noShadow: true });
      d.onclick = () => { selCls = id; PG.audio.sfx("ui"); document.querySelectorAll(".ccard").forEach((e) => e.classList.toggle("sel", e.dataset.cls === id)); };
      wrap.appendChild(d);
    }
  }
  function syncSettings() {
    const s = PG.settings;
    $("set-spicy").checked = s.spicy; $("set-tts").checked = s.tts;
    $("set-music").value = s.music; $("set-sfx").value = s.sfx; $("set-diff").value = s.diff;
    const T = PG.tts;
    $("voice-status").textContent = !window.speechSynthesis ? "⚠ Text-to-speech not supported in this browser." : T.hasDutch ? "✓ Dutch voice found: " + T.voice.name : "⚠ No Dutch voice installed - your default voice will read the Dutch (hilarious, but install nl-NL for the full effect).";
  }
  PG.WHO = WHO;

  ui.title = function () {
    stack = []; hideAll();
    G.state = "title"; G.mode = "title";
    G.map = PG.MAPS.station;
    if (!G.titleBg) G.titleBg = PG.art.makeBg(G.map);
    G.bg = G.titleBg;
    ui.open("s-title");
    const has = PG.loadLocal();
    $("btn-continue").style.display = has ? "" : "none";
    if (!has) PG.cloudLoad().then((d) => { if (d && d.cls && G.state === "title") { $("btn-continue").style.display = ""; $("btn-continue").dataset.cloud = JSON.stringify(d); } });
    if (PG.audio && PG.audio.track !== "hub") PG.audio.playMusic("hub");
  };

  function startStory(cls, name) {
    PG.settings.diff = $("sel-diff").value; PG.saveSettings();
    PG.newGame(cls, name);
    ui.closeAll();
    G.state = "play";
    ui.toast("Welkom in Amsterdam, " + name + "! Praat met Sinterklaas [E]");
  }

  // ---------- input ----------
  const KEYMAP = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowDown: "down", KeyS: "down", Space: "jump", ArrowUp: "jump", KeyW: "jump", KeyJ: "attack", KeyK: "attack", ControlLeft: "attack", ControlRight: "attack" };
  function onKeyDown(e) {
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "SELECT") { if (e.code === "Enter" && e.target.id === "in-code") $("btn-join").click(); return; }
    PG.audio.init();
    if (G.state === "dialog") {
      if (e.code === "KeyE" || e.code === "Space" || e.code === "Enter") { e.preventDefault(); if (!e.repeat) advanceDialog(); }
      return;
    }
    if (e.code === "Escape") {
      e.preventDefault();
      if (stack.length && G.state !== "title") { if (G.mode === "arena" && stack[stack.length - 1] === "s-leave") ui.close(); else if (G.state === "menu") ui.close(); return; }
      if (G.state === "play") {
        if (G.mode === "arena") ui.open("s-leave");
        else if (G.mode === "story") { G.state = "menu"; PG.persist(); ui.open("s-pause"); }
      }
      return;
    }
    if (e.code === "KeyM") { PG.audio.toggleMute(); ui.toast(PG.audio.muted ? "Gedempt 🔇" : "Geluid aan 🔊"); return; }
    if (G.state !== "play") return;
    const a = KEYMAP[e.code];
    if (a) {
      if (!PG.keys[a] && !e.repeat) PG.pressed[a] = true;
      PG.keys[a] = true;
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    const dm = /^Digit([1-9])$/.exec(e.code);
    if (dm) { PG.pressed["p" + dm[1]] = true; return; }
    if (e.code === "KeyE") PG.pressed.interact = true;
    else if (e.code === "KeyZ") PG.pressed.potion1 = true;
    else if (e.code === "KeyX") PG.pressed.potion2 = true;
    else if (e.code === "KeyV") PG.pressed.potion3 = true;
    else if (e.code === "KeyT") PG.pressed.taunt = true;
    else if (e.code === "Tab") { e.preventDefault(); PG.keys.tab = true; }
    else if (e.code === "KeyQ" && G.mode === "story") { G.state = "menu"; ui.open("s-quests"); }
    else if (e.code === "KeyC" && G.mode === "story") { G.state = "menu"; ui.open("s-codex"); }
  }
  function onKeyUp(e) {
    const a = KEYMAP[e.code];
    if (a) { PG.keys[a] = false; if (a === "jump") PG.pressed.jumpUp = true; }
    if (e.code === "Tab") PG.keys.tab = false;
  }

  // ---------- rendering ----------
  function drawPlayerChar(c, P, t) {
    const cl = PG.CLASSES[P.cls];
    const wp = { fietsenmaker: "wrench", tovenaar: "staff", haring: "herring" }[P.cls];
    if (P.invuln > 0 && Math.floor(P.invuln * 14) % 2 === 0 && !P.dead) c.globalAlpha = 0.45;
    PG.art.person(c, P.x + P.w / 2, P.y + P.h, { dir: P.dir, col: cl.color, acc: cl.accent, hat: cl.hat, weapon: wp, cape: P.cls === "tovenaar" ? "#5b2fb0" : null, t: P.anim, moving: Math.abs(P.vx) > 25 && P.onG, air: !P.onG, atk: P.atkT, hurt: P.hurtT > 0 });
    c.globalAlpha = 1;
    // status icons
    const icons = [];
    const fx = P.fx;
    if (fx.slip > 0) icons.push("🧊"); if (fx.reverse > 0) icons.push("🔄"); if (fx.slow > 0) icons.push("🐌"); if (fx.stun > 0) icons.push("💫");
    if (fx.bomb > 0) icons.push("📦"); if (fx.buff > 0) icons.push("🔥"); if (fx.poison > 0) icons.push("☠️"); if (fx.speed > 0) icons.push("⚡"); if (fx.shield > 0) icons.push("🛡️");
    c.font = "14px serif"; c.textAlign = "center";
    icons.forEach((ic, i) => c.fillText(ic, P.x + P.w / 2 + (i - (icons.length - 1) / 2) * 16, P.y - 54));
    if (fx.bomb > 0) { c.fillStyle = "#ff3b3b"; c.font = "bold 18px system-ui"; c.fillText(Math.ceil(fx.bomb), P.x + P.w / 2, P.y - 72); }
  }

  function wrapText(c, text, maxW) {
    const words = text.split(" "), lines = [];
    let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    lines.push(cur);
    return lines;
  }
  function drawBubbles(c) {
    c.font = "bold 13px system-ui"; c.textAlign = "center";
    for (const b of G.bubbles) {
      const r = b.ref;
      const cx = r.x + (r.w || 0) / 2;
      const isP = r === G.P || r.isRemote;
      const top = r.y - (isP ? 52 : 14);
      const lines = wrapText(c, b.text, 200);
      const w = Math.min(220, Math.max(...lines.map((l) => c.measureText(l).width)) + 16), h = lines.length * 16 + 10;
      const a = Math.min(1, (b.life - b.age) * 3, b.age * 6 + 0.2);
      c.globalAlpha = a;
      const bx = cx - w / 2, by = top - h - 6;
      c.fillStyle = "#fff"; PG.art.rr(c, bx, by, w, h, 9); c.fill();
      c.beginPath(); c.moveTo(cx - 5, by + h - 1); c.lineTo(cx, by + h + 7); c.lineTo(cx + 5, by + h - 1); c.fill();
      c.fillStyle = "#241628";
      lines.forEach((l, i) => c.fillText(l, cx, by + 16 + i * 16));
      c.globalAlpha = 1;
    }
  }

  function render(dt) {
    const c = ctx;
    c.save();
    if (G.state === "title") {
      G.cam = (G.t * 45) % Math.max(1, G.map.w - W);
    }
    if (G.shake > 0) c.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    PG.art.drawBg(c, G.bg, G.cam, G.t);
    PG.art.drawWeather(c, G.bg, dt);
    c.save();
    c.translate(-Math.round(G.cam), 0);
    PG.art.drawWorld(c, G.map, G.bg, G.cam, G.t);
    if (G.state === "title") {
      const cls = ["fietsenmaker", "tovenaar", "haring"];
      const wp = ["wrench", "staff", "herring"];
      cls.forEach((id, i) => { const cl = PG.CLASSES[id]; PG.art.person(c, G.cam + 150 + i * 90, GY, { dir: 1, col: cl.color, acc: cl.accent, hat: cl.hat, weapon: wp[i], cape: id === "tovenaar" ? "#5b2fb0" : null, t: G.t + i, moving: true, s: 1.3 }); });
      PG.art.npc(c, { id: "sint", x: G.cam + 800, y: GY, dir: -1 }, G.t, false);
    } else {
      for (const p of G.map.portals || []) PG.art.portal(c, p, G.t, p.label, p.req && G.mode === "story" && !PG.save.flags[p.req]);
      for (const it of G.items) {
        if (it.t === "sack") { c.fillStyle = "#8a6a3c"; c.beginPath(); c.arc(it.x, it.y, 26, 0, 7); c.fill(); c.strokeStyle = "#241628"; c.lineWidth = 3; c.stroke(); c.fillStyle = "#d62828"; c.fillRect(it.x - 12, it.y - 30, 24, 8); c.font = "22px serif"; c.textAlign = "center"; c.fillText("🎁", it.x, it.y + 8); }
        else PG.art.item(c, it, G.t);
      }
      for (const n of G.npcs) PG.art.npc(c, n, G.t, Math.abs(n.x - (G.P.x + 11)) < 70);
      for (const e of G.enemies) PG.art.enemy(c, e, G.t);
      if (G.mode === "arena" && PG.arena) PG.arena.drawWorld(c, G.t);
      for (const p of G.projs) PG.art.proj(c, p, G.t);
      if (G.P && !G.P.dead) drawPlayerChar(c, G.P, G.t);
      if (G.P && G.P.dead) { c.font = "40px serif"; c.textAlign = "center"; c.fillText("💀", G.P.x + 11, G.P.y); }
    }
    for (const p of G.parts) { c.globalAlpha = Math.max(0, 1 - p.age / p.life); c.fillStyle = p.col; c.fillRect(p.x, p.y, p.size, p.size); }
    c.globalAlpha = 1;
    for (const f of G.floaters) {
      c.globalAlpha = Math.max(0, 1 - f.age / f.life);
      c.font = (f.big ? "bold 22px" : "bold 15px") + " system-ui"; c.textAlign = "center";
      c.strokeStyle = "rgba(0,0,0,0.8)"; c.lineWidth = 4; c.strokeText(f.txt, f.x, f.y); c.fillStyle = f.col; c.fillText(f.txt, f.x, f.y);
    }
    c.globalAlpha = 1;
    if (G.state !== "title") drawBubbles(c);
    c.restore();
    PG.art.vignette(c);
    if (G.state !== "title" && G.P) drawFxOverlays(c);
    c.restore();
    if (G.state !== "title" && G.P) drawHUD(c);
  }

  function drawFxOverlays(c) {
    const P = G.P;
    if (P.fx.soot > 0) {
      const sx = P.x + P.w / 2 - G.cam, sy = P.y + 20;
      const a = Math.min(1, P.fx.soot * 1.5);
      const g = c.createRadialGradient(sx, sy, 50, sx, sy, 230);
      g.addColorStop(0, "rgba(12,10,14,0)"); g.addColorStop(0.45, `rgba(12,10,14,${0.78 * a})`); g.addColorStop(1, `rgba(12,10,14,${0.97 * a})`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    if (P.fx.bomb > 0) { c.fillStyle = `rgba(255,30,30,${0.1 + 0.12 * Math.abs(Math.sin(G.t * 8))})`; c.fillRect(0, 0, W, H); }
    if (P.fx.slip > 0) { c.fillStyle = "rgba(150,210,255,0.08)"; c.fillRect(0, 0, W, H); }
    if (P.hp < PG.stats().maxhp * 0.25 && !P.dead) { c.fillStyle = `rgba(255,0,0,${0.08 + 0.06 * Math.sin(G.t * 6)})`; c.fillRect(0, 0, W, H); }
  }

  function bar(c, x, y, w, h, frac, c1, c2, label) {
    c.fillStyle = "rgba(0,0,0,0.6)"; PG.art.rr(c, x, y, w, h, h / 2); c.fill();
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2);
    c.fillStyle = g; PG.art.rr(c, x + 1, y + 1, Math.max(h - 2, (w - 2) * PG.clamp(frac, 0, 1)), h - 2, (h - 2) / 2); if (frac > 0) c.fill();
    if (label) { c.font = "bold " + Math.max(9, h - 3) + "px system-ui"; c.fillStyle = "#fff"; c.textAlign = "left"; c.fillText(label, x + 8, y + h - 3); }
  }

  function drawHUD(c) {
    const P = G.P, st = PG.stats(), cl = PG.CLASSES[P.cls], sv = PG.save;
    // top-left panel
    c.fillStyle = "rgba(14,8,40,0.78)"; PG.art.rr(c, 10, 8, 270, 70, 14); c.fill(); c.strokeStyle = "#ffd23f"; c.lineWidth = 2; c.stroke();
    c.save(); c.beginPath(); c.arc(44, 43, 26, 0, 7); c.clip();
    c.fillStyle = "#3b2f6c"; c.fillRect(10, 10, 70, 70);
    PG.art.person(c, 44, 92, { s: 1.15, dir: 1, col: cl.color, acc: cl.accent, hat: cl.hat, t: 0, noShadow: true, skin: "#f3c9a1" });
    c.restore();
    c.strokeStyle = "#ffd23f"; c.lineWidth = 3; c.beginPath(); c.arc(44, 43, 26, 0, 7); c.stroke();
    c.fillStyle = "#d62828"; c.beginPath(); c.arc(66, 63, 11, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
    c.fillStyle = "#fff"; c.font = "bold 12px system-ui"; c.textAlign = "center"; c.fillText(G.mode === "arena" ? "🎁" : st.lvl, 66, 67);
    c.textAlign = "left"; c.font = "bold 13px system-ui"; c.fillStyle = "#ffd23f";
    c.fillText(G.mode === "arena" ? PG.mpName || "Speler" : sv.name + "  ·  " + cl.name, 80, 24);
    bar(c, 80, 30, 190, 16, P.hp / st.maxhp, "#ff6b6b", "#c4262e", Math.ceil(P.hp) + " / " + st.maxhp);
    bar(c, 80, 49, 160, 11, P.mp / st.maxmp, "#6ea8ff", "#2e55c9", Math.floor(P.mp) + " MP");
    if (G.mode === "story") bar(c, 80, 64, 160, 7, sv.lvl >= PG.MAX_LEVEL ? 1 : sv.xp / PG.xpNeed(sv.lvl), "#9be06a", "#4a9a2a", null);
    // right
    if (G.mode === "story") {
      c.fillStyle = "rgba(14,8,40,0.78)"; PG.art.rr(c, W - 250, 8, 240, 26, 10); c.fill();
      c.fillStyle = "#ffd23f"; c.font = "bold 14px system-ui"; c.textAlign = "right"; c.fillText("💰 " + sv.gold + "   ☠ " + sv.kills, W - 20, 27);
      drawTracker(c);
    }
    // boss bar
    if (G.boss && G.mode === "story") {
      const b = G.boss, d = PG.ENEMIES[b.t];
      bar(c, W / 2 - 220, 14, 440, 18, b.hp / b.maxhp, "#ff8a4a", "#c93232", null);
      c.fillStyle = "#fff"; c.font = "bold 13px system-ui"; c.textAlign = "center"; c.strokeStyle = "#000"; c.lineWidth = 3;
      c.strokeText(d.name, W / 2, 46); c.fillText(d.name, W / 2, 46);
    }
    // skill bar
    const sx = W / 2 - 160, sy = H - 62;
    PG.POWERS.forEach((p, i) => {
      const x = sx + i * 54, un = PG.powerUnlocked(p), cd = P.cd[p.id] || 0;
      c.fillStyle = un ? "rgba(14,8,40,0.85)" : "rgba(30,30,30,0.85)"; PG.art.rr(c, x, sy, 48, 48, 9); c.fill();
      c.strokeStyle = un ? (P.mp >= p.mp ? p.color : "#556") : "#444"; c.lineWidth = 2.5; c.stroke();
      c.font = "24px serif"; c.textAlign = "center"; c.globalAlpha = un ? 1 : 0.3;
      c.fillText(p.id === "ult" ? ULT_ICON[P.cls] : SKILL_ICONS[i], x + 24, sy + 31); c.globalAlpha = 1;
      if (cd > 0) { c.fillStyle = "rgba(0,0,0,0.65)"; c.fillRect(x + 2, sy + 2, 44, 44 * Math.min(1, cd / (p.cd * (G.mode === "arena" ? 1.2 : 1)))); c.fillStyle = "#fff"; c.font = "bold 13px system-ui"; c.fillText(cd.toFixed(1), x + 24, sy + 29); }
      c.fillStyle = "#ffd23f"; c.font = "bold 11px system-ui"; c.textAlign = "left"; c.fillText(p.key, x + 4, sy + 12);
      if (!un) { c.fillStyle = "#ff9b9b"; c.textAlign = "center"; c.fillText("Lv" + p.unlock, x + 24, sy + 44); }
      else { c.fillStyle = "#8ab4ff"; c.font = "10px system-ui"; c.textAlign = "right"; c.fillText(p.mp, x + 45, sy + 44); }
    });
    // potions (story)
    if (G.mode === "story") {
      [["stroopwafel", "Z", "🧇"], ["chocomel", "X", "🍫"], ["pepernoten", "V", "🍪"]].forEach(([id, k, ic], i) => {
        const x = sx + 6 * 54 + 14 + i * 44, y = sy + 6;
        c.fillStyle = "rgba(14,8,40,0.85)"; PG.art.rr(c, x, y, 40, 40, 8); c.fill(); c.strokeStyle = "#7a6ae0"; c.lineWidth = 2; c.stroke();
        c.font = "20px serif"; c.textAlign = "center"; c.fillText(ic, x + 20, y + 26);
        c.fillStyle = "#ffd23f"; c.font = "bold 10px system-ui"; c.textAlign = "left"; c.fillText(k, x + 3, y + 11);
        c.fillStyle = "#fff"; c.textAlign = "right"; c.fillText("x" + (sv.inv[id] || 0), x + 37, y + 37);
      });
    }
    // cards
    for (let i = 0; i < 3; i++) {
      const x = 14 + i * 52, y = H - 74, id = G.cards[i], card = id && PG.CARDS[id];
      c.fillStyle = card ? "rgba(60,20,90,0.92)" : "rgba(14,8,40,0.55)"; PG.art.rr(c, x, y, 46, 62, 8); c.fill();
      c.strokeStyle = card ? card.color : "#443a78"; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = "#ffd23f"; c.font = "bold 11px system-ui"; c.textAlign = "left"; c.fillText(7 + i, x + 4, y + 12);
      if (card) {
        c.font = "24px serif"; c.textAlign = "center"; c.fillText(card.icon, x + 23, y + 38);
        c.fillStyle = "#fff"; c.font = "bold 8px system-ui"; c.fillText(card.nl.length > 12 ? card.nl.slice(0, 11) + "." : card.nl, x + 23, y + 56);
      }
    }
    // hint
    if (G.hint && G.state === "play") {
      const txt = G.hint === "portal" ? "[E] Betreden" : G.hint === "sack" ? "[E] Pak Sint's zak!" : "[E] Praten";
      if (G.hint === "portal" || G.hint === "sack") {
        c.fillStyle = "rgba(20,10,40,0.85)"; PG.art.rr(c, W / 2 - 70, H - 118, 140, 26, 8); c.fill();
        c.fillStyle = "#ffd23f"; c.font = "bold 13px system-ui"; c.textAlign = "center"; c.fillText(txt, W / 2, H - 100);
      }
    }
    // banner
    if (G.banner) {
      const a = Math.min(1, G.banner.t, 3 - G.banner.t + 0.2);
      c.globalAlpha = Math.max(0, a); c.textAlign = "center";
      c.font = "italic bold 38px Georgia"; c.strokeStyle = "#4a0010"; c.lineWidth = 6; c.strokeText(G.banner.text, W / 2, 130); c.fillStyle = "#ffd23f"; c.fillText(G.banner.text, W / 2, 130);
      c.globalAlpha = 1;
    }
    if (G.mode === "arena" && PG.arena) PG.arena.drawHUD(c);
    if (PG.audio.muted) { c.font = "18px serif"; c.textAlign = "left"; c.fillText("🔇", W - 34, H - 12); }
  }

  function drawTracker(c) {
    const sv = PG.save, q = PG.QUESTS[sv.quest.i];
    let title, line;
    if (!q) { title = "Alle quests klaar!"; line = "Verken Amsterdam of ga voor een hoge score."; }
    else if (sv.quest.st === "none") { title = q.name; line = q.giver ? "→ Praat met " + PG.NPCS[q.giver].name : "→ Ga verder"; }
    else if (sv.quest.st === "ready") { title = q.name + " ✓"; line = "→ Terug naar " + PG.NPCS[q.giver].name; }
    else { title = q.name; line = q.desc + (q.goal.n > 1 ? "  (" + sv.quest.n + "/" + q.goal.n + ")" : ""); }
    c.font = "11px system-ui";
    const lines = wrapText(c, line, 222);
    const h = 28 + lines.length * 13;
    c.fillStyle = "rgba(14,8,40,0.7)"; PG.art.rr(c, W - 250, 40, 240, h, 10); c.fill();
    c.fillStyle = "#ffd23f"; c.font = "bold 12px system-ui"; c.textAlign = "left"; c.fillText("📜 " + title, W - 242, 56);
    c.fillStyle = "#e8e0ff"; c.font = "11px system-ui";
    lines.forEach((l, i) => c.fillText(l, W - 242, 71 + i * 13));
  }

  // ---------- boot ----------
  function resize() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    $("stage").style.transform = "translate(-50%, -50%) scale(" + s + ")";
  }

  PG.boot = function () {
    canvas = $("c"); ctx = canvas.getContext("2d");
    resize(); window.addEventListener("resize", resize);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", () => { PG.keys = {}; });
    window.addEventListener("pointerdown", () => { PG.audio.init(); if (G.state === "title" && !PG.audio.track) PG.audio.playMusic("hub"); }, { once: false });
    $("dialog").addEventListener("click", advanceDialog);
    document.querySelectorAll("[data-close]").forEach((b) => (b.onclick = () => { PG.audio.sfx("ui"); ui.close(); }));
    PG.audio.setMusicVol(PG.settings.music); PG.audio.setSfxVol(PG.settings.sfx); PG.tts.enabled = PG.settings.tts;
    buildClassCards();
    document.querySelectorAll(".btn").forEach((b) => b.addEventListener("click", () => PG.audio.sfx("ui", 0.6)));

    $("btn-new").onclick = () => { classMode = "story"; ui.open("s-class"); };
    $("btn-mp").onclick = () => { classMode = "mp"; ui.open("s-class"); };
    const raceBtn = $("btn-race");
    if (raceBtn) raceBtn.onclick = () => { if (window.location) window.location.href = "/race/tv"; };
    $("btn-continue").onclick = () => {
      const d = PG.loadLocal() || (() => { try { return JSON.parse($("btn-continue").dataset.cloud); } catch (e) { return null; } })();
      if (!d) return;
      PG.continueGame(d); ui.closeAll(); G.state = "play"; ui.toast("Welkom terug, " + d.name + "!");
    };
    $("btn-settings").onclick = () => ui.open("s-settings");
    $("btn-help").onclick = () => ui.open("s-help");
    $("btn-settings-back").onclick = () => { PG.saveSettings(); ui.close(); };
    $("btn-help-back").onclick = () => ui.close();
    $("btn-class-back").onclick = () => ui.close();
    $("btn-class-go").onclick = () => {
      const name = ($("in-name").value || "").trim() || "Held";
      localStorage.setItem("pp_name", name);
      if (classMode === "story") startStory(selCls, name);
      else { PG.mpName = name; PG.mpCls = selCls; PG.arena.openLobby(); }
    };
    $("set-spicy").onchange = (e) => { PG.settings.spicy = e.target.checked; PG.saveSettings(); };
    $("set-tts").onchange = (e) => { PG.settings.tts = e.target.checked; PG.tts.enabled = e.target.checked; if (!e.target.checked) PG.tts.stop(); PG.saveSettings(); };
    $("set-music").oninput = (e) => { PG.settings.music = +e.target.value; PG.audio.setMusicVol(+e.target.value); PG.saveSettings(); };
    $("set-sfx").oninput = (e) => { PG.settings.sfx = +e.target.value; PG.audio.setSfxVol(+e.target.value); PG.saveSettings(); };
    $("set-diff").onchange = (e) => { PG.settings.diff = e.target.value; PG.saveSettings(); };
    $("btn-tts-test").onclick = () => { PG.audio.init(); PG.sayPhrase(["Nou breekt mijn klomp!", "Well, break my clog!"], "hero", { pri: 2, noCodex: true, force: true }); };
    $("btn-resume").onclick = () => ui.close();
    $("btn-pq").onclick = () => ui.open("s-quests");
    $("btn-pc").onclick = () => ui.open("s-codex");
    $("btn-ps").onclick = () => ui.open("s-settings");
    $("btn-cloud").onclick = async () => { const ok = await PG.cloudSave(); ui.toast(ok ? "☁ Opgeslagen in de cloud!" : "Cloud niet bereikbaar (lokaal opgeslagen)"); };
    $("btn-quit").onclick = () => { PG.persist(); PG.cloudSave(); ui.title(); };
    $("btn-ending-cont").onclick = () => { ui.closeAll(); G.state = "play"; };
    $("btn-ending-quit").onclick = () => { PG.persist(); PG.cloudSave(); ui.title(); };
    PG.arena.bind();
    ui.title();
    // `window.location` may be missing in headless/embedded hosts (e.g. the smoke test sandbox): never assume it.
    const hash = (window.location && window.location.hash) || "";
    if (hash === "#mp") { classMode = "mp"; ui.open("s-class"); }
    let last = performance.now();
    function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      if (G.state === "play") PG.update(dt);
      else { G.t += dt; if (G.mode === "arena" && PG.arena) PG.arena.idle(dt); updateAmbient(dt); }
      render(dt);
      PG.pressed = {};
    }
    requestAnimationFrame(loop);
    window.__PG_READY = true;
  };
  function updateAmbient(dt) {
    for (let i = G.parts.length - 1; i >= 0; i--) { const p = G.parts[i]; p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.age >= p.life) G.parts.splice(i, 1); }
    for (let i = G.floaters.length - 1; i >= 0; i--) { const f = G.floaters[i]; f.age += dt; f.y -= 34 * dt; if (f.age >= f.life) G.floaters.splice(i, 1); }
    for (let i = G.bubbles.length - 1; i >= 0; i--) { const b = G.bubbles[i]; b.age += dt; if (b.age >= b.life) G.bubbles.splice(i, 1); }
    if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  }
})();
