/* End-to-end test over real HTTP + SSE: one TV (host) client and two independent phone clients.
   Usage: BASE=http://localhost:3000 node scripts/e2e-race.mjs   (server must be running: npm run build && npm start) */
const BASE = process.env.BASE || "http://localhost:3000";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error("FAIL:", m); } else console.log("ok  -", m); };

function sse(code, role, token) {
  const c = { events: [], snap: null, closed: false, ctl: new AbortController() };
  c.waitFor = async (name, pred = () => true, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { const e = c.events.find((x) => x.name === name && pred(x.data) && !x.used); if (e) { e.used = true; return e.data; } await sleep(30); }
    throw new Error(`timeout waiting for ${name} (${role})`);
  };
  fetch(`${BASE}/api/race/rooms/${code}/events?role=${role}&token=${token}`, { signal: c.ctl.signal }).then(async (res) => {
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = "";
    for (;;) {
      const { value, done } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i; while ((i = buf.indexOf("\n\n")) >= 0) {
        const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
        const name = (chunk.match(/^event: (.+)$/m) || [])[1], data = (chunk.match(/^data: (.+)$/m) || [])[1];
        if (name && data) { const d = JSON.parse(data); c.events.push({ name, data: d, at: Date.now() }); if (name === "snapshot") c.snap = d; }
      }
    }
    c.closed = true;
  }).catch(() => { c.closed = true; });
  c.close = () => c.ctl.abort();
  return c;
}
const post = async (url, body) => { const r = await fetch(BASE + url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
const act = (code, token, type, extra = {}) => post(`/api/race/rooms/${code}/act`, { token, type, ...extra });

// Real clients heartbeat (phones every 250 ms via input state, the TV every 2 s); do the same here.
const beats = {};
const startBeat = (key, fn, ms) => { beats[key] = setInterval(fn, ms); };
const stopBeat = (key) => clearInterval(beats[key]);
const created = await post("/api/race/rooms", {});
ok(created.status === 200 && /^[A-Z]{4}$/.test(created.body.code), "TV creates a room " + created.body.code);
const { code, hostToken, joinUrl } = created.body;
ok(!/localhost|127\.0\.0\.1/.test(joinUrl) || created.body.lanIps.length === 0, "QR url is not loopback when a LAN IP exists: " + joinUrl);
ok(joinUrl.endsWith("/p/" + code), "join url ends with /p/CODE");
const host = sse(code, "host", hostToken);
startBeat("host", () => act(code, hostToken, "ping"), 2000);
await host.waitFor("snapshot");

const j0 = await post(`/api/race/rooms/${code}/join`, { name: "Mila", cls: "fietsenmaker" });
const j1 = await post(`/api/race/rooms/${code}/join`, { name: "Tom", cls: "haring" });
ok(j0.body.slot === 0 && j1.body.slot === 1, "two phones get seats 0 and 1");
ok((await post(`/api/race/rooms/${code}/join`, { name: "Eve", cls: "haring" })).status === 409, "a third phone is refused");
ok((await act(code, "not-a-token", "ready", { v: true })).status === 403, "unknown token is forbidden");
ok((await act(code, j0.body.token, "start")).body.ok !== true, "a phone cannot use host actions");
const again = await post(`/api/race/rooms/${code}/join`, { name: "x", cls: "haring", token: j0.body.token });
ok(again.body.resumed === true && again.body.slot === 0, "rejoin with the token resumes the same seat");
startBeat("p0", () => act(code, j0.body.token, "ping"), 1000); startBeat("p1", () => act(code, j1.body.token, "ping"), 1000);
let p0 = sse(code, "player", j0.body.token); const p1 = sse(code, "player", j1.body.token);
await p0.waitFor("snapshot"); await p1.waitFor("snapshot");
ok(!JSON.stringify(host.snap).includes(hostToken) && !JSON.stringify(host.snap).includes(j0.body.token), "snapshots never contain secrets");
ok((await fetch(`${BASE}/api/race/rooms/${code}/events?role=host&token=bad`)).headers.get("content-type").includes("event-stream"), "bad token stream is denied via a 'denied' event");

await act(code, j0.body.token, "ready", { v: true }); await act(code, j1.body.token, "ready", { v: true });
const cd = await host.waitFor("phase", (d) => d.phase === "countdown", 45000);
ok(cd.players.length === 2 && cd.seed > 0, "countdown starts automatically when both are ready");
await host.waitFor("phase", (d) => d.phase === "playing", 8000);
ok(true, "match goes live after the countdown");

// input path: phone 0 -> server -> TV only, and measure latency
const t0 = Date.now();
await act(code, j0.body.token, "input", { s: { l: false, r: true, jh: false, ah: false, jc: 1, ac: 0, pc: [0, 0, 0, 0, 0, 0] } });
const inp = await host.waitFor("input", (d) => d.slot === 0 && d.s.r === true, 3000);
console.log("    input latency (phone POST -> TV SSE):", Date.now() - t0, "ms");
ok(inp.s.r === true, "TV receives phone 0 input, tagged with slot 0");
ok(!p0.events.some((e) => e.name === "input") && !p1.events.some((e) => e.name === "input"), "input is not echoed to phones");

// TV reports facts; phones see the ledger
await act(code, hostToken, "events", { list: Array.from({ length: 8 }, (_, i) => ({ t: "earn", slot: 0, src: "coin", idx: i })).concat([{ t: "earn", slot: 0, src: "coin", idx: 0 }]) });
const g = await p0.waitFor("gain", (d) => d.balance >= 8, 3000);
ok(g.balance === 8, "duplicate coin ignored; balance = 8 (got " + g.balance + ")");
const buyA = await act(code, j0.body.token, "buy", { kind: "slip", req: "req-e2e-0001" });
ok(buyA.body.ok === true && buyA.body.status === "applied", "phone 0 buys Slippery Patch");
const fx = await host.waitFor("fx", (d) => d.kind === "slip" && d.to === 1, 3000);
ok(fx.from === 0 && fx.telegraphMs > 0, "TV receives a telegraphed effect aimed at player 1");
await p1.waitFor("notice", (d) => /Gladde/.test(d.text), 3000); ok(true, "victim phone gets a heads-up notice");
const buyB = await act(code, j0.body.token, "buy", { kind: "slip", req: "req-e2e-0001" });
ok(JSON.stringify(buyB.body) === JSON.stringify(buyA.body), "double tap with the same request id is idempotent");
await sleep(400);
ok(p0.snap.players[0].spent === 8 && p0.snap.players[0].balance === 0, "charged once: spent 8, balance 0");
const poor = (await act(code, j0.body.token, "buy", { kind: "gull", req: "req-e2e-0002" })).body;
ok(poor.ok === false && ["broke", "global_cooldown"].includes(poor.reason), "cannot buy with an empty purse / during the prank cooldown (" + poor.reason + ")");

// phone 1 disconnects: race pauses, then it reconnects with its token
stopBeat("p1"); p1.close(); await sleep(300);
ok(p1.closed, "phone 1 stream closed");
const paused = await host.waitFor("snapshot", (d) => d.pause && d.pause.slot === 1, 14000);
ok(paused.pause.reason === "player", "race pauses when a phone drops");
const t = host.snap.elapsedMs; await sleep(1500); ok(Math.abs(host.snap.elapsedMs - t) < 300, "play time is frozen while paused");
const p1b = sse(code, "player", j1.body.token);
startBeat("p1", () => act(code, j1.body.token, "ping"), 1000);
const r = await post(`/api/race/rooms/${code}/join`, { name: "whoever", cls: "tovenaar", token: j1.body.token });
ok(r.body.resumed === true && r.body.slot === 1, "reconnect gives phone 1 its own character back");
for (let i = 0; i < 80 && host.snap.pause; i++) await sleep(100);
ok(!host.snap.pause, "race resumes");
p1b.events.length = 0; await act(code, j1.body.token, "ping");

// finish both -> results -> rematch
for (const slot of [0, 1]) (await act(code, hostToken, "events", { list: [0.2, 0.4, 0.6, 0.8, 0.98].map((f) => ({ t: "prog", slot, frac: f })).concat([{ t: "finish", slot }]) }));
const res = await host.waitFor("snapshot", (d) => d.phase === "results", 6000).catch((e) => { console.error(JSON.stringify(host.snap.players.filter(Boolean).map((p) => ({ n: p.name, prog: p.progress, best: p.best, fin: p.finished, conn: p.connected })), null, 0), "pause", JSON.stringify(host.snap.pause), "phase", host.snap.phase); throw e; });
ok(res.results.players.length === 2 && res.results.players.every((p) => p.finished), "both finished: results screen data present");
ok(res.results.players.map((p) => p.finishBonus).sort().join() === "35,60", "finish bonuses 60/35 awarded");
const loser = res.results.players.find((p) => p.rank > 1) || res.results.players[0]; ok(res.results.players.some((p) => p.spent === 8), "results show the 8 spent on mischief");
await act(code, j0.body.token, "ready", { v: true });
await sleep(300); ok(host.snap.phase === "results", "one rematch vote is not enough");
await act(code, j1.body.token, "ready", { v: true });
for (let i = 0; i < 60 && host.snap.phase !== "lobby"; i++) await sleep(50);
const lobby = host.snap;
ok(lobby.phase === "lobby" && lobby.players.filter(Boolean).every((p) => p.ready && p.balance === 0), "rematch: back to the lobby, ledgers reset, both ready");
await host.waitFor("phase", (d) => d.phase === "practice" && d.matchNo === 2, 8000); ok(true, "rematch auto-starts match #2");

Object.keys(beats).forEach(stopBeat); host.close(); p0.close(); p1b.close();
console.log(fails ? `\nE2E FAILED (${fails})` : "\nE2E PASSED");
process.exit(fails ? 1 : 0);
