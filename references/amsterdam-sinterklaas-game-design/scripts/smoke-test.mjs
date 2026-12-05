// Plays a full game with 3 bots against a running server.
// Usage: BASE=http://localhost:3000 node scripts/smoke-test.mjs
const BASE = process.env.BASE ?? "http://localhost:3000";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const post = async (url, body) => {
  const res = await fetch(BASE + url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, ...(await res.json()) };
};
const get = async (url) => (await fetch(BASE + url, { cache: "no-store" })).json();
const assert = (c, m) => {
  if (!c) {
    console.error("FAIL:", m);
    process.exit(1);
  }
};

const created = await post("/api/rooms", { name: "Host", avatar: "🎅" });
assert(created.code, "room created");
const code = created.code;
const pids = [created.pid];
for (const n of ["Bot1", "Bot2"]) {
  const j = await post(`/api/rooms/${code}`, { type: "join", name: n, avatar: "🚲" });
  assert(j.pid, "join " + n);
  pids.push(j.pid);
}
await post(`/api/rooms/${code}`, { type: "settings", pid: pids[0], rounds: 4, spice: 2 });
const s = await post(`/api/rooms/${code}`, { type: "start", pid: pids[0] });
assert(!s.error, "start: " + s.error);

const act = (i, body) => post(`/api/rooms/${code}`, { pid: pids[i], ...body });
const seen = new Set();
let guard = 0;
while (guard++ < 400) {
  const { state } = await get(`/api/rooms/${code}?pid=${pids[0]}`);
  if (state.phase === "final") break;
  seen.add(state.round?.kind);
  if (state.phase === "intro") await act(0, { type: "skip" });
  else if (state.phase === "reveal") await act(0, { type: "skip" });
  else if (state.phase === "powers") {
    for (let i = 0; i < 3; i++) {
      const me = state.players.find((p) => p.id === pids[i]);
      for (const pw of me.powers) {
        const other = state.players.find((p) => p.id !== pids[i]);
        await act(i, { type: "power", power: pw, target: other.id });
      }
      await act(i, { type: "ready" });
    }
  } else if (state.phase === "play") {
    const r = state.round;
    for (let i = 0; i < 3; i++) {
      const other = pids[(i + 1) % 3];
      if (r.kind === "poem" && r.stage === "write") await act(i, { type: "poem", text: "Je bent een eikel " + i });
      else if (r.kind === "poem") await act(i, { type: "vote", index: (r.entries ?? []).findIndex((e) => !e.mine) });
      else if (r.kind === "tap") {
        await sleep(r.startedAt - Date.now() > 0 ? 0 : 0);
        await act(i, { type: "tap", count: 10 + i * 5 });
      } else if (r.kind === "stop") await act(i, { type: "stop", ms: (r.targetMs ?? 8000) + i * 100 });
      else if (r.kind === "quiz") await act(i, { type: "answer", choice: i % 4 });
      else if (r.kind === "likely") await act(i, { type: "pick", target: other });
    }
  }
  await sleep(150);
}
const final = (await get(`/api/rooms/${code}?pid=${pids[0]}`)).state;
assert(final.phase === "final", "reached final, got " + final.phase);
console.log("Kinds played:", [...seen].join(", "));
console.log("Scores:", final.players.map((p) => `${p.name}=${p.score}`).join(" "));
const fame = await get("/api/fame");
assert(fame.fame.length > 0, "hall of fame recorded");
console.log("OK ✓ smoke test passed");
