/* Pakjesavond Pandemonium - procedural art (no external assets) */
(function () {
  const PG = window.PG;
  const W = PG.VIEW_W, H = PG.VIEW_H, GY = PG.GROUND;
  const OUT = "#241628";
  const art = (PG.art = {});

  const THEMES = {
    station: { sky: ["#171347", "#4b2a72", "#ee7b4d"], water: "#17335c", quay: "#59565f", top: "#7b7885", far: "#1f1946", deck: false },
    canal: { sky: ["#0f1a47", "#3c3b7d", "#f2975b"], water: "#143a5c", quay: "#5a5560", top: "#7e7a86", far: "#1b2150", deck: false },
    market: { sky: ["#251541", "#6d3069", "#f7a85a"], water: "#173a5a", quay: "#5f5560", top: "#857a82", far: "#291a4c", deck: false },
    boat: { sky: ["#0a1030", "#233a7a", "#7ab0e8"], water: "#0e2a55", quay: "#6a4327", top: "#8a5c36", far: "#17204e", deck: true },
  };
  const BRICK = ["#9b4a38", "#b25b3e", "#6e4033", "#c79a4a", "#d8c7a2", "#4f6c88", "#607b69", "#8a3b3b", "#a8683f"];

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  art.rr = rr;
  function mk(w, h) { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

  // ---------- Amsterdam canal houses ----------
  function gable(c, type, x, top, w, gh, col) {
    c.fillStyle = col;
    c.beginPath();
    if (type === "step") {
      const n = 4, sw = w / 2 / (n + 1), sh = gh / n;
      c.moveTo(x, top);
      for (let i = 0; i < n; i++) { c.lineTo(x + i * sw, top - (i + 1) * sh); c.lineTo(x + (i + 1) * sw, top - (i + 1) * sh); }
      c.lineTo(x + w - n * sw, top - n * sh);
      for (let i = n - 1; i >= 0; i--) { c.lineTo(x + w - (i + 1) * sw, top - (i + 1) * sh); c.lineTo(x + w - i * sw, top - (i + 1) * sh); }
      c.lineTo(x + w, top);
    } else if (type === "bell") {
      c.moveTo(x, top);
      c.bezierCurveTo(x, top - gh * 0.5, x + w * 0.28, top - gh * 0.45, x + w * 0.34, top - gh * 0.75);
      c.bezierCurveTo(x + w * 0.4, top - gh, x + w * 0.6, top - gh, x + w * 0.66, top - gh * 0.75);
      c.bezierCurveTo(x + w * 0.72, top - gh * 0.45, x + w, top - gh * 0.5, x + w, top);
    } else if (type === "neck") {
      c.moveTo(x, top);
      c.lineTo(x + w * 0.1, top - gh * 0.3);
      c.lineTo(x + w * 0.2, top - gh * 0.3);
      c.lineTo(x + w * 0.2, top - gh * 0.9);
      c.quadraticCurveTo(x + w * 0.5, top - gh * 1.15, x + w * 0.8, top - gh * 0.9);
      c.lineTo(x + w * 0.8, top - gh * 0.3);
      c.lineTo(x + w * 0.9, top - gh * 0.3);
      c.lineTo(x + w, top);
    } else {
      c.moveTo(x, top); c.lineTo(x + w / 2, top - gh); c.lineTo(x + w, top);
    }
    c.closePath();
    c.fill();
  }
  function house(c, x, base, w, h, col, rnd, lit, dark) {
    const top = base - h;
    const types = ["step", "bell", "neck", "spout"];
    const type = types[Math.floor(rnd() * 4)];
    const gh = 34 + rnd() * 36;
    const body = dark ? col : col;
    c.fillStyle = body; c.fillRect(x, top, w, h);
    gable(c, type, x, top, w, gh, body);
    if (dark) {
      if (rnd() < 0.5) { c.fillStyle = "#f6c76a"; c.fillRect(x + w * (0.2 + rnd() * 0.5), top + 12 + rnd() * (h - 40), 4, 5); }
      return;
    }
    // cornice + shading
    c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(x, top, w, 4);
    c.fillStyle = "rgba(0,0,0,0.18)"; c.fillRect(x + w - 6, top, 6, h);
    c.fillStyle = "#e9dcc0"; c.fillRect(x - 2, top - 2, w + 4, 4);
    // brick lines
    c.strokeStyle = "rgba(0,0,0,0.07)"; c.lineWidth = 1;
    for (let yy = top + 8; yy < base; yy += 9) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); }
    // windows
    const cols = Math.max(2, Math.floor(w / 34)), rows = Math.max(2, Math.floor((h - 50) / 56));
    const ww = 16, wh = 28, gx = (w - cols * ww) / (cols + 1);
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const wx = x + gx + k * (ww + gx), wy = top + 14 + r * 56;
        if (wy + wh > base - 30) continue;
        const on = rnd() < lit;
        c.fillStyle = "#efe3c8"; rr(c, wx - 3, wy - 3, ww + 6, wh + 6, 7); c.fill();
        c.fillStyle = on ? "#ffd277" : "#2a3556"; rr(c, wx, wy, ww, wh, 5); c.fill();
        if (on) { c.fillStyle = "rgba(255,230,160,0.25)"; c.fillRect(wx, wy + wh * 0.5, ww, wh * 0.5); }
        c.fillStyle = "#efe3c8"; c.fillRect(wx + ww / 2 - 1, wy, 2, wh); c.fillRect(wx, wy + wh * 0.45, ww, 2);
      }
    }
    // door
    const dw = 22, dx = x + w / 2 - dw / 2;
    c.fillStyle = ["#3b2a2a", "#1f3c3a", "#5b2c2c"][Math.floor(rnd() * 3)];
    rr(c, dx, base - 46, dw, 46, 8); c.fill();
    c.fillStyle = "#ffd277"; c.fillRect(dx + 4, base - 38, 14, 8);
    // hoist beam
    c.fillStyle = "#3a2a22"; c.fillRect(x + w / 2 - 2, top - gh - 6, 4, 8);
    c.fillRect(x + w / 2 - 2, top - gh - 6, 14, 3);
    c.fillStyle = "#222"; c.fillRect(x + w / 2 + 11, top - gh - 3, 2, 10);
  }

  function westertoren(c, x, base, h) {
    c.fillStyle = "#2b2358"; c.fillRect(x - 22, base - h, 44, h);
    c.fillStyle = "#3b2f6c"; c.fillRect(x - 26, base - h * 0.55, 52, 8);
    c.fillStyle = "#2b2358"; c.fillRect(x - 18, base - h - 40, 36, 40);
    c.fillStyle = "#3b2f6c"; c.beginPath(); c.moveTo(x - 20, base - h - 40); c.lineTo(x, base - h - 90); c.lineTo(x + 20, base - h - 40); c.fill();
    c.fillStyle = "#ffd05a"; c.beginPath(); c.arc(x, base - h - 22, 8, 0, 7); c.fill();
    c.strokeStyle = "#2b2358"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, base - h - 22); c.lineTo(x, base - h - 28); c.moveTo(x, base - h - 22); c.lineTo(x + 4, base - h - 22); c.stroke();
    c.fillStyle = "#f6c76a"; c.fillRect(x - 3, base - h * 0.8, 6, 10); c.fillRect(x - 3, base - h * 0.3, 6, 10);
    c.fillStyle = "#c9a94a"; c.beginPath(); c.arc(x, base - h - 92, 5, 0, 7); c.fill();
  }
  function centraal(c, x, base) {
    c.fillStyle = "#6b3d33"; c.fillRect(x, base - 170, 480, 170);
    c.fillStyle = "#7d4a3c"; c.fillRect(x + 180, base - 230, 120, 230);
    [[x + 30], [x + 420]].forEach(([tx]) => {
      c.fillStyle = "#6b3d33"; c.fillRect(tx - 20, base - 280, 50, 280);
      c.fillStyle = "#3e5e5a"; c.beginPath(); c.moveTo(tx - 26, base - 280); c.lineTo(tx + 5, base - 340); c.lineTo(tx + 36, base - 280); c.fill();
    });
    c.fillStyle = "#3e5e5a"; c.beginPath(); c.moveTo(x + 170, base - 230); c.lineTo(x + 240, base - 290); c.lineTo(x + 310, base - 230); c.fill();
    c.fillStyle = "#f0e2b8"; c.beginPath(); c.arc(x + 240, base - 200, 22, 0, 7); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 240, base - 200); c.lineTo(x + 240, base - 216); c.moveTo(x + 240, base - 200); c.lineTo(x + 252, base - 196); c.stroke();
    c.fillStyle = "#3b2f6c"; c.fillRect(x + 190, base - 150, 100, 150);
    c.fillStyle = "#ffe9a8"; c.beginPath(); c.arc(x + 240, base - 110, 38, Math.PI, 0); c.fill(); c.fillRect(x + 202, base - 110, 76, 110);
    for (let i = 0; i < 8; i++) { if (i > 2 && i < 5) continue; c.fillStyle = "#ffd277"; rr(c, x + 20 + i * 58, base - 140, 22, 46, 8); c.fill(); }
    c.fillStyle = "#e9dcc0"; c.font = "bold 16px Georgia"; c.textAlign = "center"; c.fillText("AMSTERDAM CENTRAAL", x + 240, base - 160);
  }
  function funnelShip(c, x, base) {
    c.fillStyle = "#c93232"; rr(c, x, base - 190, 70, 190, 6); c.fill();
    c.fillStyle = "#1c1c1c"; c.fillRect(x - 4, base - 200, 78, 16);
    c.fillStyle = "#f2c230"; c.fillRect(x, base - 120, 70, 14);
    c.fillStyle = "#fff"; c.font = "bold 22px Georgia"; c.textAlign = "center"; c.fillText("SINT", x + 35, base - 148);
  }

  art.makeBg = function (map) {
    const th = THEMES[map.theme] || THEMES.canal;
    const rnd = PG.mulberry(PG.hash(map.w, map.id.length, 77));
    const sky = mk(W, H), c = sky.getContext("2d");
    const g = c.createLinearGradient(0, 0, 0, GY + 20);
    g.addColorStop(0, th.sky[0]); g.addColorStop(0.55, th.sky[1]); g.addColorStop(1, th.sky[2]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.6})`; c.fillRect(rnd() * W, rnd() * 260, 1.5, 1.5); }
    const mg = c.createRadialGradient(780, 90, 4, 780, 90, 80);
    mg.addColorStop(0, "rgba(255,248,210,1)"); mg.addColorStop(0.25, "rgba(255,248,210,0.9)"); mg.addColorStop(0.3, "rgba(255,240,180,0.25)"); mg.addColorStop(1, "rgba(255,240,180,0)");
    c.fillStyle = mg; c.fillRect(680, 0, 200, 190);

    // far skyline
    const fw = W + (map.w - W) * 0.25;
    const far = mk(fw, H), f = far.getContext("2d");
    let x = -10;
    while (x < fw) {
      const w = 54 + rnd() * 44, h = 150 + rnd() * 120;
      house(f, x, GY + 6, w, h, th.far, rnd, 0, true);
      x += w + 2;
    }
    if (map.theme === "canal" || map.theme === "station") { westertoren(f, fw * 0.62, GY + 6, 300); }
    if (map.theme === "boat") { funnelShip(f, 60, GY + 20); }

    // near layer
    const nw = W + (map.w - W) * 0.55;
    const near = mk(nw, H), n = near.getContext("2d");
    x = 0;
    if (map.theme === "station") { centraal(n, 20, GY + 4); x = 520; }
    if (map.theme === "market") {
      // market: lower tent-like facades, sparse
    }
    while (x < nw) {
      if (map.theme === "boat") {
        // crates and cranes on a distant quay
        const w = 70 + rnd() * 60;
        n.fillStyle = "#3a3358"; n.fillRect(x, GY - 60 - rnd() * 50, w, 100);
        x += w + 30;
        continue;
      }
      const w = 78 + rnd() * 60, h = 160 + rnd() * 110;
      const col = BRICK[Math.floor(rnd() * BRICK.length)];
      house(n, x, GY + 4, w, h, col, rnd, 0.55, false);
      x += w + (rnd() < 0.35 ? 6 : 0);
    }
    // soft dusk haze at the bottom of near houses
    const hz = n.createLinearGradient(0, GY - 120, 0, GY + 10);
    hz.addColorStop(0, "rgba(255,150,90,0)"); hz.addColorStop(1, "rgba(255,150,90,0.18)");
    n.fillStyle = hz; n.fillRect(0, GY - 120, nw, 140);

    // decorations in world space
    const decor = [];
    const dr = PG.mulberry(PG.hash(map.w, map.id.length, 5));
    for (let dx = 180; dx < map.w - 100; dx += 330 + dr() * 200) decor.push({ k: "lamp", x: Math.floor(dx) });
    for (let dx = 120; dx < map.w - 100; dx += 230 + dr() * 320) decor.push({ k: "bike", x: Math.floor(dx), c: BRICK[Math.floor(dr() * BRICK.length)] });
    if (map.theme === "market") for (let dx = 330; dx < map.w - 600; dx += 420 + dr() * 200) decor.push({ k: "stall", x: Math.floor(dx), c: ["#d33", "#2a8", "#e90", "#38c"][Math.floor(dr() * 4)] });
    const flakes = [];
    for (let i = 0; i < 50; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, s: 0.5 + Math.random() * 1.5, v: 15 + Math.random() * 25 });
    return { sky, far, near, decor, th, flakes, vignette: null };
  };

  function onGround(map, x) { for (const s of map.ground) if (x >= s[0] && x <= s[1]) return true; return false; }

  art.drawBg = function (c, bg, cam, t) {
    c.drawImage(bg.sky, 0, 0);
    c.drawImage(bg.far, cam * 0.25, 0, W, H, 0, 0, W, H);
    c.drawImage(bg.near, cam * 0.55, 0, W, H, 0, 0, W, H);
    // string lights
    c.save();
    c.lineWidth = 1.5;
    const off = -((cam * 0.8) % 240);
    for (let i = -1; i < 6; i++) {
      const x0 = off + i * 240, x1 = x0 + 240;
      c.strokeStyle = "rgba(30,20,40,0.8)";
      c.beginPath(); c.moveTo(x0, 70); c.quadraticCurveTo((x0 + x1) / 2, 118, x1, 70); c.stroke();
      for (let k = 1; k < 8; k++) {
        const u = k / 8, bx = x0 + (x1 - x0) * u, by = 70 + 2 * u * (1 - u) * 48;
        const col = ["#ff5a5a", "#ffd23f", "#6ee07a", "#6ec6ff"][(i + k + 40) % 4];
        c.fillStyle = col; c.globalAlpha = 0.65 + 0.35 * Math.sin(t * 3 + k + i);
        c.beginPath(); c.arc(bx, by + 4, 3.2, 0, 7); c.fill();
      }
    }
    c.restore();
  };

  art.drawWeather = function (c, bg, dt) {
    c.fillStyle = "rgba(255,255,255,0.75)";
    for (const f of bg.flakes) {
      f.y += f.v * dt; f.x += Math.sin(f.y * 0.02) * 10 * dt;
      if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
      c.fillRect(f.x, f.y, f.s + 0.5, f.s + 0.5);
    }
  };

  // ---------- world (water, quay, decor, platforms) ----------
  art.drawWorld = function (c, map, bg, cam, t) {
    const th = bg.th;
    // water
    const wg = c.createLinearGradient(0, GY + 4, 0, H);
    wg.addColorStop(0, th.water); wg.addColorStop(1, "#071a33");
    c.fillStyle = wg; c.fillRect(cam, GY + 4, W, H - GY);
    c.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const wx = cam + ((i * 137 + t * 20) % (W + 60)) - 30, wy = GY + 28 + (i % 4) * 18;
      c.strokeStyle = "rgba(160,210,255,0.22)";
      c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 12, wy - 3 + Math.sin(t * 2 + i) * 2, wx + 28, wy); c.stroke();
      c.fillStyle = "rgba(255,200,120,0.18)"; c.fillRect(wx + 8, wy + 4, 2, 8 + (i % 3) * 4);
    }
    // ground segments
    for (const s of map.ground) {
      if (s[1] < cam - 20 || s[0] > cam + W + 20) continue;
      const x0 = Math.max(s[0], cam - 20), x1 = Math.min(s[1], cam + W + 20);
      c.fillStyle = th.quay; c.fillRect(x0, GY, x1 - x0, H - GY);
      if (th.deck) {
        c.fillStyle = th.top; c.fillRect(x0, GY, x1 - x0, 14);
        c.strokeStyle = "rgba(0,0,0,0.3)"; c.lineWidth = 2;
        for (let x = Math.floor(x0 / 40) * 40; x < x1; x += 40) { c.beginPath(); c.moveTo(x, GY); c.lineTo(x, H); c.stroke(); }
        c.fillStyle = "#ffd05a"; for (let x = Math.floor(x0 / 80) * 80 + 20; x < x1; x += 80) c.fillRect(x, GY + 28, 4, 4);
      } else {
        c.fillStyle = th.top; c.fillRect(x0, GY, x1 - x0, 14);
        c.fillStyle = "rgba(0,0,0,0.22)";
        for (let x = Math.floor(x0 / 30) * 30; x < x1; x += 30) { c.fillRect(x, GY, 2, 14); }
        c.fillStyle = "rgba(0,0,0,0.12)";
        for (let row = 0; row < 3; row++) for (let x = Math.floor(x0 / 44) * 44 + (row % 2) * 22; x < x1; x += 44) c.fillRect(x, GY + 20 + row * 24, 40, 2);
        c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(x0, GY, x1 - x0, 3);
      }
      c.fillStyle = "rgba(0,0,0,0.25)";
      if (s[0] >= cam - 20) c.fillRect(s[0], GY, 5, H - GY);
      if (s[1] <= cam + W + 20) c.fillRect(s[1] - 5, GY, 5, H - GY);
    }
    // decor
    for (const d of bg.decor) {
      if (d.x < cam - 100 || d.x > cam + W + 100) continue;
      if (!onGround(map, d.x) || !onGround(map, d.x + 50)) continue;
      if (d.k === "lamp") {
        c.fillStyle = "#1c1620"; c.fillRect(d.x - 2, GY - 120, 4, 120); c.fillRect(d.x - 6, GY - 8, 12, 8);
        c.beginPath(); c.arc(d.x, GY - 124, 8, 0, 7); c.fill();
        const lg = c.createRadialGradient(d.x, GY - 124, 2, d.x, GY - 124, 90);
        lg.addColorStop(0, "rgba(255,220,140,0.55)"); lg.addColorStop(1, "rgba(255,220,140,0)");
        c.fillStyle = lg; c.fillRect(d.x - 90, GY - 214, 180, 180);
        c.fillStyle = "#ffe7a3"; c.beginPath(); c.arc(d.x, GY - 124, 5, 0, 7); c.fill();
      } else if (d.k === "bike") {
        art.bike(c, d.x, GY, 0.6, 1, 0, { still: true, col: d.c, alpha: 0.9 });
        c.fillStyle = "#1c1620"; c.fillRect(d.x + 30, GY - 24, 3, 24);
      } else if (d.k === "stall") {
        c.fillStyle = "#6b4527"; c.fillRect(d.x, GY - 36, 90, 36);
        c.fillStyle = "#4a2f1a"; c.fillRect(d.x, GY - 38, 90, 5);
        for (let i = 0; i < 5; i++) { c.fillStyle = ["#d33", "#fa0", "#4b4", "#e53", "#fc3"][i]; c.beginPath(); c.arc(d.x + 12 + i * 17, GY - 44, 7, 0, 7); c.fill(); }
        c.fillStyle = "#3a2a22"; c.fillRect(d.x + 2, GY - 100, 3, 64); c.fillRect(d.x + 85, GY - 100, 3, 64);
        for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? "#f4ecd8" : d.c; c.beginPath(); c.moveTo(d.x - 6 + i * 17, GY - 100); c.lineTo(d.x - 6 + (i + 1) * 17, GY - 100); c.lineTo(d.x - 6 + (i + 1) * 17, GY - 86); c.arc(d.x - 6 + i * 17 + 8.5, GY - 86, 8.5, 0, Math.PI); c.lineTo(d.x - 6 + i * 17, GY - 100); c.fill(); }
      }
    }
    // platforms
    for (const p of map.plats) {
      if (p[0] + p[2] < cam - 10 || p[0] > cam + W + 10) continue;
      drawPlat(c, p, t);
    }
  };

  function drawPlat(c, p, t) {
    const [x, y, w, kind] = p;
    if (kind === "awning") {
      const n = Math.max(2, Math.round(w / 18)), sw = w / n;
      c.fillStyle = "#3a2a22"; c.fillRect(x + 3, y, 3, 14); c.fillRect(x + w - 6, y, 3, 14);
      for (let i = 0; i < n; i++) {
        c.fillStyle = i % 2 ? "#f6eedb" : "#d83a3a";
        c.fillRect(x + i * sw, y, sw + 0.5, 9);
        c.beginPath(); c.arc(x + i * sw + sw / 2, y + 9, sw / 2, 0, Math.PI); c.fill();
      }
      c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(x, y, w, 2);
      c.strokeStyle = OUT; c.lineWidth = 1.5; c.strokeRect(x, y, w, 9);
    } else if (kind === "cart") {
      c.fillStyle = "#8a5a2b"; c.fillRect(x, y, w, 12); c.fillStyle = "#a8743a"; c.fillRect(x, y, w, 4);
      c.fillStyle = "#3a2a22"; for (const wx of [x + 20, x + w - 20]) { c.beginPath(); c.arc(wx, y + 18, 12, 0, 7); c.fill(); c.fillStyle = "#9a6a33"; c.beginPath(); c.arc(wx, y + 18, 5, 0, 7); c.fill(); c.fillStyle = "#3a2a22"; }
    } else if (kind === "bridge") {
      c.fillStyle = "#7b5a4b"; c.fillRect(x, y, w, 14);
      c.fillStyle = "#a08371"; c.fillRect(x, y, w, 4);
      c.fillStyle = "#4b3a36";
      for (let i = x + 8; i < x + w - 8; i += 24) c.fillRect(i, y + 4, 2, 10);
      c.beginPath(); c.arc(x + w / 2, y + 14, Math.min(w / 2 - 6, 40), 0, Math.PI); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.5; c.strokeRect(x, y, w, 14);
      c.fillStyle = "#ffe7a3"; c.beginPath(); c.arc(x + 4, y - 6, 3, 0, 7); c.arc(x + w - 4, y - 6, 3, 0, 7); c.fill();
    } else if (kind === "boat") {
      const bob = Math.sin(t * 2 + x) * 2;
      c.save(); c.translate(0, bob);
      c.fillStyle = "#2f5d7a"; c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x + w + 10, y); c.lineTo(x + w - 6, y + 22); c.lineTo(x + 6, y + 22); c.closePath(); c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = "#e9dcc0"; c.fillRect(x - 10, y, w + 20, 4);
      c.restore();
    } else {
      c.fillStyle = "#8a5c36"; c.fillRect(x, y, w, 12); c.fillStyle = "#a8743a"; c.fillRect(x, y, w, 4);
      c.fillStyle = "#ffd05a"; for (let i = x + 8; i < x + w; i += 24) c.fillRect(i, y + 6, 3, 3);
      c.strokeStyle = OUT; c.lineWidth = 1.5; c.strokeRect(x, y, w, 12);
    }
  }

  // ---------- characters ----------
  function hatFor(c, hat, o, t) {
    if (hat === "helm") {
      c.fillStyle = o.acc || "#ffd23f"; c.beginPath(); c.arc(0, -52, 12, Math.PI, 0); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#fff"; c.fillRect(-2, -64, 4, 12);
      c.fillStyle = "#ff4545"; c.fillRect(6, -56, 5, 3);
    } else if (hat === "wizard") {
      c.fillStyle = "#d99a3a"; c.beginPath(); c.moveTo(-13, -55); c.lineTo(2, -86); c.lineTo(13, -55); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
      c.strokeStyle = "rgba(120,60,10,0.6)"; c.lineWidth = 1;
      for (let i = -8; i <= 8; i += 5) { c.beginPath(); c.moveTo(i, -57); c.lineTo(i * 0.2 + 2, -80); c.stroke(); }
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-12 + i * 3, -60 - i * 9); c.lineTo(12 - i * 3, -60 - i * 9); c.stroke(); }
      c.fillStyle = "#b9791f"; c.beginPath(); c.ellipse(0, -55, 18, 5, 0, 0, 7); c.fill(); c.stroke();
    } else if (hat === "cap") {
      c.fillStyle = o.col || "#2fa4c9"; c.beginPath(); c.arc(0, -52, 12, Math.PI, 0); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#1f7f9e"; c.beginPath(); c.ellipse(11, -52, 9, 3.5, 0, 0, 7); c.fill(); c.stroke();
    } else if (hat === "mijter") {
      c.fillStyle = "#d62828"; c.beginPath(); c.moveTo(-12, -55); c.quadraticCurveTo(-14, -78, 0, -90); c.quadraticCurveTo(14, -78, 12, -55); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#ffd23f"; c.fillRect(-2, -84, 4, 22); c.fillRect(-7, -76, 14, 4); c.fillRect(-12, -58, 24, 4);
    } else if (hat === "piet") {
      c.fillStyle = "#6b2fa0"; c.beginPath(); c.ellipse(0, -57, 14, 6, 0, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#ff4d6d"; c.beginPath(); c.moveTo(4, -60); c.quadraticCurveTo(22, -78, 24, -56); c.quadraticCurveTo(14, -66, 4, -58); c.fill();
    } else if (hat === "oma") {
      c.fillStyle = "#cfcfd6"; c.beginPath(); c.arc(0, -56, 12, Math.PI, 0); c.fill(); c.beginPath(); c.arc(-1, -67, 6, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
      c.strokeStyle = "#333"; c.lineWidth = 1.5; c.beginPath(); c.arc(4, -49, 4, 0, 7); c.stroke();
    } else if (hat === "henk") {
      c.fillStyle = "#fff"; rr(c, -11, -72, 22, 18, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    } else if (hat === "sun") {
      c.fillStyle = "#f2e0a0"; c.beginPath(); c.ellipse(0, -57, 20, 5, 0, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.arc(0, -57, 10, Math.PI, 0); c.fill(); c.stroke();
    } else if (hat === "beanie") {
      c.fillStyle = "#3a3a3a"; c.beginPath(); c.arc(0, -52, 12, Math.PI, 0); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#c93232"; c.fillRect(-12, -55, 24, 4);
    }
  }

  // person: feet at (x,y). o: {dir,col,pants,acc,hat,skin,t,moving,air,atk(0..1),s,weapon,beard,cape,hurt,sack}
  art.person = function (c, x, y, o) {
    const s = o.s || 1, d = o.dir || 1, t = o.t || 0;
    c.save();
    c.translate(x, y);
    if (!o.air && !o.noShadow) { c.fillStyle = "rgba(0,0,0,0.25)"; c.beginPath(); c.ellipse(0, 1, 14 * s, 4 * s, 0, 0, 7); c.fill(); }
    c.scale(s * d, s);
    const sw = o.moving && !o.air ? Math.sin(t * 14) * 6 : 0;
    const bob = o.moving && !o.air ? -Math.abs(Math.sin(t * 14)) * 1.8 : Math.sin(t * 2.5) * 0.6;
    c.translate(0, bob);
    c.lineJoin = "round";
    // cape
    if (o.cape) {
      c.fillStyle = o.cape; c.beginPath(); c.moveTo(-8, -38); c.lineTo(8, -38);
      const fl = (o.moving ? 8 : 3) + Math.sin(t * 6) * 2;
      c.lineTo(-fl - 6, -8); c.lineTo(-fl - 14, -14); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    }
    // legs
    c.fillStyle = o.pants || "#33384d"; c.strokeStyle = OUT; c.lineWidth = 2;
    if (o.air) { rr(c, -8, -17, 7, 12, 3); c.fill(); c.stroke(); rr(c, 3, -15, 7, 11, 3); c.fill(); c.stroke(); }
    else { rr(c, -8 + sw * 0.5, -17, 7, 17, 3); c.fill(); c.stroke(); rr(c, 2 - sw * 0.5, -17, 7, 17, 3); c.fill(); c.stroke(); }
    c.fillStyle = "#2a1c1c"; c.beginPath(); c.ellipse(-4 + sw * 0.5, -1, 6, 3, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(6 - sw * 0.5, -1, 6, 3, 0, 0, 7); c.fill();
    // torso
    c.fillStyle = o.col || "#e55"; rr(c, -12, -39, 24, 25, 7); c.fill(); c.stroke();
    c.fillStyle = "rgba(255,255,255,0.18)"; rr(c, -9, -37, 6, 20, 3); c.fill();
    c.fillStyle = o.acc || "#ffd23f"; c.fillRect(-12, -23, 24, 4);
    if (o.apron) { c.fillStyle = o.apron; c.fillRect(-9, -36, 18, 24); c.strokeStyle = OUT; c.lineWidth = 1.5; c.strokeRect(-9, -36, 18, 24); }
    if (o.sack) { c.fillStyle = "#8a6a3c"; c.beginPath(); c.arc(-14, -34, 12, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke(); }
    // head
    c.fillStyle = o.skin || "#f3c9a1"; c.beginPath(); c.arc(0, -50, 11, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    if (o.hat === "piet") { c.fillStyle = "rgba(60,40,40,0.35)"; c.beginPath(); c.arc(-4, -46, 2.2, 0, 7); c.arc(7, -46, 2.2, 0, 7); c.fill(); }
    if (o.beard) {
      c.fillStyle = "#f5f2ec"; c.beginPath(); c.moveTo(-11, -48); c.quadraticCurveTo(-14, -26, 0, -22); c.quadraticCurveTo(14, -26, 11, -48); c.quadraticCurveTo(0, -38, -11, -48); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    }
    // face
    if (o.hurt) { c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(2, -53); c.lineTo(8, -47); c.moveTo(8, -53); c.lineTo(2, -47); c.stroke(); }
    else { c.fillStyle = "#fff"; c.beginPath(); c.arc(5, -51, 3.6, 0, 7); c.fill(); c.fillStyle = "#1a1020"; c.beginPath(); c.arc(6.2, -51, 1.9, 0, 7); c.fill(); }
    c.fillStyle = "rgba(255,110,110,0.35)"; c.beginPath(); c.arc(7, -45, 2.6, 0, 7); c.fill();
    if (!o.beard) { c.strokeStyle = OUT; c.lineWidth = 1.6; c.beginPath(); c.arc(5, -45, 2.5, 0.1, Math.PI - 0.1); c.stroke(); }
    hatFor(c, o.hat, o, t);
    // arm + weapon
    const p = o.atk || 0;
    const a = p > 0 ? -2.2 + 3.6 * Math.min(1, p) : 1.1 + Math.sin(t * 14) * (o.moving ? 0.5 : 0) + Math.sin(t * 2.5) * 0.05;
    const hx = 6 + Math.cos(a) * 15, hy = -33 + Math.sin(a) * 15;
    c.strokeStyle = o.col || "#e55"; c.lineWidth = 6; c.lineCap = "round";
    c.beginPath(); c.moveTo(6, -33); c.lineTo(hx, hy); c.stroke();
    c.strokeStyle = OUT; c.lineWidth = 1.5; c.beginPath(); c.arc(hx, hy, 4, 0, 7); c.fillStyle = o.skin || "#f3c9a1"; c.fill(); c.stroke();
    c.save(); c.translate(hx, hy); c.rotate(a - 0.25);
    if (o.weapon === "wrench") {
      c.fillStyle = "#b8bec7"; c.fillRect(0, -2.5, 28, 5); c.strokeStyle = OUT; c.lineWidth = 1.5; c.strokeRect(0, -2.5, 28, 5);
      c.beginPath(); c.arc(32, 0, 7, 0.5, Math.PI * 2 - 0.5); c.strokeStyle = "#b8bec7"; c.lineWidth = 5; c.stroke();
    } else if (o.weapon === "staff") {
      c.fillStyle = "#6b4527"; c.fillRect(-4, -2, 40, 4);
      c.fillStyle = "#e9a23b"; c.beginPath(); c.arc(38, 0, 7, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
      c.strokeStyle = "rgba(120,60,10,0.7)"; c.beginPath(); c.moveTo(31, 0); c.lineTo(45, 0); c.moveTo(38, -7); c.lineTo(38, 7); c.stroke();
    } else if (o.weapon === "herring") {
      c.fillStyle = "#b8d4e0"; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(14, -8, 30, 0); c.lineTo(38, -6); c.lineTo(38, 6); c.lineTo(30, 0); c.quadraticCurveTo(14, 8, 0, 0); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = "#222"; c.beginPath(); c.arc(5, -1, 1.4, 0, 7); c.fill();
    } else if (o.weapon === "crook") {
      c.strokeStyle = "#e0b43a"; c.lineWidth = 4; c.beginPath(); c.moveTo(-6, 0); c.lineTo(36, 0); c.arc(36, -9, 9, Math.PI / 2, Math.PI * 2.1); c.stroke();
    } else if (o.weapon === "camera") {
      c.fillStyle = "#222"; rr(c, 0, -7, 18, 14, 3); c.fill(); c.fillStyle = "#88c"; c.beginPath(); c.arc(14, 0, 4, 0, 7); c.fill();
    }
    c.restore();
    c.restore();
  };

  // bike: feet at (x,y) front faces dir
  art.bike = function (c, x, y, s, dir, t, o) {
    o = o || {};
    c.save(); c.translate(x, y); c.scale(s * dir, s);
    if (o.alpha) c.globalAlpha = o.alpha;
    const spin = o.still ? 0 : t * 12;
    const col = o.col || "#8a6a4a";
    c.lineCap = "round";
    for (const wx of [-22, 22]) {
      c.strokeStyle = "#1c1c22"; c.lineWidth = 4; c.beginPath(); c.arc(wx, -13, 12, 0, 7); c.stroke();
      c.strokeStyle = "rgba(200,200,210,0.8)"; c.lineWidth = 1;
      for (let i = 0; i < 6; i++) { const an = spin + (i * Math.PI) / 3; c.beginPath(); c.moveTo(wx, -13); c.lineTo(wx + Math.cos(an) * 11, -13 + Math.sin(an) * 11); c.stroke(); }
    }
    c.strokeStyle = col; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-22, -13); c.lineTo(-8, -32); c.lineTo(16, -32); c.lineTo(22, -13); c.moveTo(-8, -32); c.lineTo(0, -13); c.lineTo(16, -32); c.moveTo(0, -13); c.lineTo(-22, -13); c.stroke();
    c.strokeStyle = "#2a2a2a"; c.lineWidth = 3; c.beginPath(); c.moveTo(16, -32); c.lineTo(18, -40); c.lineTo(26, -42); c.stroke();
    c.fillStyle = "#2a2a2a"; c.fillRect(-14, -37, 14, 5);
    if (!o.still) {
      const hl = c.createRadialGradient(28, -36, 1, 28, -36, 16);
      hl.addColorStop(0, "rgba(255,240,170,0.7)"); hl.addColorStop(1, "rgba(255,240,170,0)");
      c.fillStyle = hl; c.fillRect(12, -52, 36, 36);
      c.fillStyle = "#fff2a8"; c.beginPath(); c.arc(28, -36, 5, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
      // angry brows
      c.strokeStyle = o.rage ? "#ff2a2a" : "#c33"; c.lineWidth = 3; c.beginPath(); c.moveTo(22, -46); c.lineTo(33, -41); c.stroke();
    }
    c.restore();
  };

  art.enemy = function (c, e, t) {
    const d = PG.ENEMIES[e.t];
    c.save();
    const flash = e.hitT > 0 && Math.floor(e.hitT * 30) % 2 === 0;
    if (flash) c.globalAlpha = 0.55;
    const x = e.x + e.w / 2, y = e.y + e.h;
    if (e.t === "kutfiets") {
      art.bike(c, x, y, 1.0, e.dir, t + e.seed, { rage: e.state === "charge", col: e.state === "charge" ? "#a0402a" : "#8a6a4a" });
      if (e.state === "charge") { c.fillStyle = "rgba(255,255,255,0.4)"; for (let i = 0; i < 3; i++) c.fillRect(x - e.dir * (40 + i * 12), y - 10 - i * 6, 14, 3); }
    } else if (e.t === "pest") {
      const sq = e.air ? 1.15 : 0.9 + Math.sin(t * 8 + e.seed) * 0.05;
      c.translate(x, y - 15); c.scale(1 / sq, sq);
      c.fillStyle = "#8a4b1c"; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#c98a4a"; for (const [px, py] of [[-6, -6], [5, -8], [-3, 6], [8, 3], [-9, 2]]) { c.beginPath(); c.arc(px, py, 2, 0, 7); c.fill(); }
      c.fillStyle = "#fff"; c.beginPath(); c.arc(-4, -2, 3.2, 0, 7); c.arc(5, -2, 3.2, 0, 7); c.fill();
      c.fillStyle = "#111"; c.beginPath(); c.arc(-3 + e.dir * 1.5, -2, 1.5, 0, 7); c.arc(6 + e.dir * 1.5, -2, 1.5, 0, 7); c.fill();
      c.strokeStyle = "#400"; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, -7); c.lineTo(-1, -4); c.moveTo(9, -7); c.lineTo(2, -4); c.stroke();
      c.beginPath(); c.arc(0, 7, 4, Math.PI, 0); c.stroke();
    } else if (e.t === "meeuw" || e.t === "meeuwenkoning") {
      const big = e.t === "meeuwenkoning" ? 3 : 1;
      c.translate(e.x + e.w / 2, e.y + e.h / 2); c.scale(big * e.dir, big);
      const fl = Math.sin(t * (e.state === "dive" ? 6 : 12) + e.seed) * 0.9;
      c.fillStyle = "#cfd3da"; c.strokeStyle = OUT; c.lineWidth = 2 / big;
      c.beginPath(); c.moveTo(-4, -2); c.lineTo(-14, -16 - fl * 14); c.lineTo(6, -3); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = "#fff"; c.beginPath(); c.ellipse(0, 2, 17, 9, 0, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.arc(14, -4, 7, 0, 7); c.fill(); c.stroke();
      c.fillStyle = "#ffa21f"; c.beginPath(); c.moveTo(20, -5); c.lineTo(29, -2); c.lineTo(20, 0); c.fill(); c.stroke();
      c.fillStyle = "#111"; c.beginPath(); c.arc(16, -6, 1.5, 0, 7); c.fill();
      c.strokeStyle = "#a22"; c.lineWidth = 1.8 / big; c.beginPath(); c.moveTo(11, -10); c.lineTo(19, -8); c.stroke();
      c.fillStyle = "#cfd3da"; c.beginPath(); c.moveTo(-2, 4); c.lineTo(-12, 12 + fl * 10); c.lineTo(8, 5); c.closePath(); c.fill(); c.stroke();
      if (big > 1) {
        c.fillStyle = "#ffd23f"; c.beginPath(); c.moveTo(8, -10); c.lineTo(10, -17); c.lineTo(13, -12); c.lineTo(16, -17); c.lineTo(19, -10); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "#f2b13a"; c.fillRect(-18, 8, 10, 3); c.fillRect(-20, 11, 10, 3);
      }
    } else if (e.t === "toerist") {
      const fl = e.flash > 0;
      art.person(c, x, y, { dir: e.dir, col: "#ff7a9a", acc: "#fff", pants: "#d8c79a", hat: "sun", t: t + e.seed, moving: e.moving, weapon: "camera", atk: e.flash > 0 ? 0.9 : 0, s: 1 });
      c.fillStyle = "#222"; c.fillRect(x - e.dir * 14 - 5, y - 28, 10, 8);
      if (fl) { c.fillStyle = "rgba(255,255,255,0.8)"; c.beginPath(); c.arc(x + e.dir * 28, y - 34, 14 * (e.flash * 3), 0, 7); c.fill(); }
    } else if (e.t === "frits") {
      art.bike(c, x, y, 2.2, e.dir, t, { rage: e.state === "charge", col: "#7a4a2f" });
      art.person(c, x - e.dir * 6, y - 66, { dir: e.dir, col: "#46505e", acc: "#c93232", pants: "#2a2a30", hat: "beanie", t, moving: false, air: true, s: 1.5, sack: true, noShadow: true });
    }
    c.restore();
    // hp bar for non-bosses when damaged
    if (!d.boss && e.hp < e.maxhp) {
      c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(e.x, e.y - 10, e.w, 5);
      c.fillStyle = "#6ee07a"; c.fillRect(e.x + 1, e.y - 9, (e.w - 2) * Math.max(0, e.hp / e.maxhp), 3);
    }
    if (e.stun > 0) { c.font = "16px serif"; c.textAlign = "center"; c.fillText("💫", e.x + e.w / 2, e.y - 14); }
    if (e.slow > 0) { c.font = "14px serif"; c.textAlign = "center"; c.fillText("🐟", e.x + e.w / 2, e.y - 14); }
  };

  art.npc = function (c, n, t, near) {
    const d = PG.NPCS[n.id];
    const looks = {
      sint: { col: "#d62828", acc: "#ffd23f", hat: "mijter", beard: true, cape: "#a81c1c", weapon: "crook", pants: "#f2f2f2", skin: "#f3c9a1" },
      piet: { col: "#6b2fa0", acc: "#ffd23f", hat: "piet", pants: "#f5d142", skin: "#f3c9a1" },
      oma: { col: "#e58fb0", acc: "#fff", hat: "oma", apron: "#f4ecd8", pants: "#7a6a8a", skin: "#f3c9a1" },
      henk: { col: "#3a7ac9", acc: "#fff", hat: "henk", apron: "#f4f4f4", pants: "#33384d", weapon: "herring", skin: "#e8b88a" },
    }[d.look];
    art.person(c, n.x, n.y, Object.assign({ dir: n.dir, t, s: n.id === "sint" ? 1.12 : 1 }, looks));
    if (near) {
      c.fillStyle = "rgba(20,10,40,0.85)"; rr(c, n.x - 46, n.y - 108, 92, 22, 8); c.fill();
      c.fillStyle = "#ffd23f"; c.font = "bold 12px system-ui"; c.textAlign = "center"; c.fillText("[E] praten", n.x, n.y - 93);
    }
    c.fillStyle = "#fff"; c.font = "bold 11px system-ui"; c.textAlign = "center"; c.strokeStyle = "rgba(0,0,0,0.7)"; c.lineWidth = 3;
    c.strokeText(d.name, n.x, n.y - (n.id === "sint" ? 100 : 82)); c.fillText(d.name, n.x, n.y - (n.id === "sint" ? 100 : 82));
  };

  art.gift = function (c, x, y, gold, t) {
    const b = Math.sin(t * 4 + x) * 2;
    c.save(); c.translate(x, y + b);
    if (gold) { const g = c.createRadialGradient(0, 0, 2, 0, 0, 26); g.addColorStop(0, "rgba(255,230,120,0.7)"); g.addColorStop(1, "rgba(255,230,120,0)"); c.fillStyle = g; c.fillRect(-26, -26, 52, 52); }
    const col = gold ? "#ffcf3a" : ["#e8453c", "#3c8de8", "#3cc96b"][Math.abs(Math.floor(x / 7)) % 3];
    c.fillStyle = col; rr(c, -10, -9, 20, 18, 3); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    c.fillStyle = gold ? "#fff4b0" : "#fff"; c.fillRect(-2, -9, 4, 18); c.fillRect(-10, -2, 20, 4);
    c.beginPath(); c.arc(-4, -12, 4, 0, 7); c.arc(4, -12, 4, 0, 7); c.strokeStyle = gold ? "#fff4b0" : "#fff"; c.lineWidth = 2; c.stroke();
    c.restore();
  };
  art.cardPickup = function (c, x, y, t) {
    const b = Math.sin(t * 3 + x) * 3;
    c.save(); c.translate(x, y + b); c.rotate(Math.sin(t * 2) * 0.15);
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 30); g.addColorStop(0, "rgba(255,120,200,0.6)"); g.addColorStop(1, "rgba(255,120,200,0)"); c.fillStyle = g; c.fillRect(-30, -30, 60, 60);
    c.fillStyle = "#2b1650"; rr(c, -11, -15, 22, 30, 4); c.fill(); c.strokeStyle = "#ffd23f"; c.lineWidth = 2; c.stroke();
    c.fillStyle = "#ffd23f"; c.font = "bold 16px serif"; c.textAlign = "center"; c.fillText("?", 0, 6);
    c.restore();
  };
  art.coin = function (c, x, y, t) {
    const w = Math.abs(Math.cos(t * 4 + x * 0.1)) * 7 + 1.5;
    c.fillStyle = "#ffd23f"; c.beginPath(); c.ellipse(x, y + Math.sin(t * 3 + x) * 2, w, 8, 0, 0, 7); c.fill(); c.strokeStyle = "#a8741a"; c.lineWidth = 1.5; c.stroke();
  };
  art.item = function (c, it, t) {
    if (it.t === "coin") return art.coin(c, it.x, it.y, t);
    if (it.t === "wafelijzer") {
      c.save(); c.translate(it.x, it.y + Math.sin(t * 3) * 3);
      const g = c.createRadialGradient(0, 0, 2, 0, 0, 28); g.addColorStop(0, "rgba(255,230,140,0.55)"); g.addColorStop(1, "rgba(255,230,140,0)"); c.fillStyle = g; c.fillRect(-28, -28, 56, 56);
      c.fillStyle = "#4a4a52"; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
      c.strokeStyle = "#8a8a94"; c.lineWidth = 1; for (let i = -6; i <= 6; i += 4) { c.beginPath(); c.moveTo(i, -9); c.lineTo(i, 9); c.moveTo(-9, i); c.lineTo(9, i); c.stroke(); }
      c.strokeStyle = "#2a2a30"; c.lineWidth = 4; c.beginPath(); c.moveTo(10, 4); c.lineTo(24, 10); c.stroke();
      c.restore();
    } else if (it.t === "stroopwafel") {
      c.save(); c.translate(it.x, it.y + Math.sin(t * 3) * 2);
      c.fillStyle = "#d9a441"; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.strokeStyle = "#7a4a12"; c.lineWidth = 1.5; c.stroke();
      c.beginPath(); for (let i = -5; i <= 5; i += 5) { c.moveTo(i, -7); c.lineTo(i, 7); c.moveTo(-7, i); c.lineTo(7, i); } c.stroke(); c.restore();
    }
  };

  art.proj = function (c, p, t) {
    c.save();
    const k = p.k;
    if (k === "melee") {
      const a = Math.min(1, p.age / p.life);
      c.globalAlpha = 0.55 * (1 - a * 0.6);
      c.fillStyle = p.col || "#fff";
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      c.beginPath(); c.ellipse(cx, cy, p.w / 2, p.h / 2, 0, p.dir > 0 ? -1.6 : Math.PI - 1.6 + 3.2 * 0, p.dir > 0 ? 1.6 : Math.PI + 1.6, false); c.lineTo(cx, cy); c.fill();
    } else if (k === "pepernoot") {
      c.translate(p.x + p.w / 2, p.y + p.h / 2); c.rotate(t * 12 + p.x);
      c.fillStyle = "#9a5522"; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = "#e0b070"; c.fillRect(-3, -2, 2, 2); c.fillRect(2, 2, 2, 2);
    } else if (k === "wafel") {
      c.translate(p.x + p.w / 2, p.y + p.h / 2); c.rotate(t * 14);
      c.fillStyle = "#e9a23b"; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill(); c.strokeStyle = "#7a4a12"; c.lineWidth = 1.5; c.stroke();
      c.beginPath(); for (let i = -5; i <= 5; i += 5) { c.moveTo(i, -8); c.lineTo(i, 8); c.moveTo(-8, i); c.lineTo(8, i); } c.stroke();
    } else if (k === "haring" || k === "rain") {
      c.translate(p.x + p.w / 2, p.y + p.h / 2); c.rotate(k === "rain" ? Math.PI / 2 : Math.atan2(p.vy, p.vx || 1) + (p.vx < 0 ? Math.PI : 0)); if (p.vx < 0 && k !== "rain") c.scale(-1, 1);
      c.fillStyle = "#b8d4e0"; c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(0, -7, 10, 0); c.lineTo(16, -6); c.lineTo(16, 6); c.lineTo(10, 0); c.quadraticCurveTo(0, 7, -12, 0); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = "#222"; c.beginPath(); c.arc(-7, -1, 1.4, 0, 7); c.fill();
      if (k === "haring") { c.fillStyle = "rgba(120,200,80,0.35)"; c.beginPath(); c.arc(-18, 0, 5, 0, 7); c.arc(-26, -3, 4, 0, 7); c.fill(); }
    } else if (k === "bike") {
      art.bike(c, p.x + p.w / 2, p.y + p.h, 1.6, p.vx >= 0 ? 1 : -1, t, { rage: true, col: "#e8742a" });
    } else if (k === "stolenbike") {
      c.translate(p.x + p.w / 2, p.y + p.h / 2); c.rotate(t * 8 * (p.vx > 0 ? 1 : -1)); art.bike(c, 0, 18, 1, 1, t, { still: true, col: "#7a4a2f" });
    } else if (k === "beam") {
      const g = c.createLinearGradient(p.x, 0, p.x + p.w, 0);
      g.addColorStop(0, "rgba(255,210,63,0)"); g.addColorStop(0.5, "rgba(255,240,170,0.95)"); g.addColorStop(1, "rgba(255,210,63,0.3)");
      c.fillStyle = g; c.fillRect(p.x, p.y, p.w, p.h);
      c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x, p.y + p.h / 2); c.lineTo(p.x + p.w, p.y + p.h / 2); c.stroke();
    } else if (k === "poop") {
      c.fillStyle = "#f2f2f2"; c.beginPath(); c.arc(p.x + 5, p.y + 5, 5, 0, 7); c.fill(); c.strokeStyle = "#999"; c.lineWidth = 1; c.stroke();
    } else if (k === "flash") {
      c.fillStyle = "rgba(255,255,255,0.85)"; c.beginPath(); c.arc(p.x + p.w / 2, p.y + p.h / 2, 9 + Math.sin(t * 30) * 2, 0, 7); c.fill();
    } else if (k === "shock") {
      const a = p.age / p.life;
      c.strokeStyle = `rgba(255,220,140,${1 - a})`; c.lineWidth = 6 * (1 - a) + 1;
      c.beginPath(); c.ellipse(p.x + p.w / 2, p.y + p.h, p.w / 2, 18 + 10 * a, 0, Math.PI, 0); c.stroke();
    } else {
      c.fillStyle = "#fff"; c.fillRect(p.x, p.y, p.w, p.h);
    }
    c.restore();
  };

  art.portal = function (c, p, t, label, locked) {
    const x = p.x, y = GY;
    c.save();
    const g = c.createRadialGradient(x, y - 50, 4, x, y - 50, 70);
    g.addColorStop(0, locked ? "rgba(255,90,90,0.5)" : "rgba(120,220,255,0.6)"); g.addColorStop(1, "rgba(120,220,255,0)");
    c.fillStyle = g; c.fillRect(x - 70, y - 120, 140, 130);
    c.fillStyle = "#2a1c3a"; rr(c, x - 22, y - 96, 44, 96, 20); c.fill(); c.strokeStyle = locked ? "#c55" : "#ffd23f"; c.lineWidth = 3; c.stroke();
    c.fillStyle = locked ? "#512" : `rgba(120,230,255,${0.5 + Math.sin(t * 3) * 0.2})`; rr(c, x - 16, y - 90, 32, 90, 15); c.fill();
    c.fillStyle = "#fff"; c.font = "bold 12px system-ui"; c.textAlign = "center"; c.strokeStyle = "rgba(0,0,0,0.7)"; c.lineWidth = 3;
    c.strokeText(locked ? "🔒 " + label : label, x, y - 104); c.fillText(locked ? "🔒 " + label : label, x, y - 104);
    c.restore();
  };

  art.vignette = function (c) {
    if (!art._vig) {
      const v = mk(W, H), g = v.getContext("2d");
      const r = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
      r.addColorStop(0, "rgba(10,5,30,0)"); r.addColorStop(1, "rgba(10,5,30,0.55)");
      g.fillStyle = r; g.fillRect(0, 0, W, H);
      art._vig = v;
    }
    c.drawImage(art._vig, 0, 0);
  };
})();
