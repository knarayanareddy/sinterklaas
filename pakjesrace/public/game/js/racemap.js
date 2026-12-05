/* Pakjesrace level: "De Grote Pakjesrace" (Centraal -> grachten -> Albert Cuyp -> Pakjesboot).
   Pure data so the server tests can verify item counts against src/lib/race/config.ts. */
(function () {
  const PG = (window.PG = window.PG || {});
  const GY = PG.GROUND || 440;
  const W = 7200;

  // five canal gaps (140px wide) bridged by one-way "bridge" platforms
  const ground = [[0, 1180], [1320, 2480], [2620, 3700], [3840, 5000], [5140, 6240], [6360, W]];
  const plats = [
    [300, 365, 130, "awning"], [560, 320, 140, "awning"], [850, 365, 150, "awning"], [1150, 345, 200, "bridge"],
    [1500, 360, 130, "awning"], [1700, 290, 120, "awning"], [1900, 350, 140, "awning"], [1950, 265, 100, "awning"],
    [2250, 365, 150, "awning"], [2450, 345, 200, "bridge"],
    [2800, 360, 140, "awning"], [3000, 290, 120, "awning"], [3250, 350, 140, "awning"], [3300, 265, 100, "awning"],
    [3680, 345, 200, "bridge"],
    [4000, 365, 140, "awning"], [4250, 300, 120, "awning"], [4550, 360, 150, "awning"], [4800, 285, 110, "awning"],
    [4980, 345, 200, "bridge"],
    [5300, 365, 130, "awning"], [5500, 350, 140, "awning"], [5550, 265, 100, "awning"], [5800, 300, 130, "awning"],
    [6100, 360, 140, "awning"], [6220, 345, 200, "bridge"],
    [6550, 350, 140, "awning"], [6800, 285, 110, "awning"],
  ];

  // pepernoten: two on top of 14 platforms + 12 on the street = 40
  const coinPlats = [[300, 365, 130], [560, 320, 140], [850, 365, 150], [1500, 360, 130], [1900, 350, 140], [2250, 365, 150], [2800, 360, 140], [3250, 350, 140], [4000, 365, 140], [4550, 360, 150], [5300, 365, 130], [5500, 350, 140], [6100, 360, 140], [6550, 350, 140]];
  const coins = [];
  for (const p of coinPlats) { coins.push([Math.round(p[0] + p[2] * 0.3), p[1] - 28]); coins.push([Math.round(p[0] + p[2] * 0.7), p[1] - 28]); }
  for (const x of [200, 700, 1020, 1420, 2150, 2700, 3150, 3600, 4450, 5250, 5950, 6650]) coins.push([x, GY - 22]);

  // cadeaus (gifts): on mid platforms. secrets: only reachable with a double jump
  const gifts = [[365, 337], [630, 292], [925, 337], [1565, 332], [2325, 337], [3060, 262], [4070, 337], [4310, 272], [5365, 337], [5865, 272]];
  const secrets = [[1760, 262], [4855, 257], [6855, 257]];
  const wafels = [[2000, 237], [3350, 237], [5600, 237]];

  const mobs = [];
  const add = (t, xs) => xs.forEach((x) => mobs.push({ t, x }));
  add("kutfiets", [800, 1450, 1900, 2250, 2900, 3300, 4100, 4500, 5300, 5700, 6600]);
  add("pest", [560, 1000, 1650, 2750, 3550, 4800, 6000]);
  add("meeuw", [1100, 1800, 2700, 3400, 4300, 5400, 6450]);
  add("toerist", [3920, 4600, 5200, 5800, 6150]);
  mobs.sort((a, b) => a.x - b.x);

  PG.MAPS = PG.MAPS || {};
  PG.MAPS.race = {
    id: "race", name: "De Grote Pakjesrace", w: W, theme: "canal", music: "battle",
    ground, plats, npcs: [], portals: [], enemies: mobs, coins,
    gifts, secrets, wafels,
    items: [],
    checkpoints: [160, 2000, 3900, 5400],
    finishX: 6950,
    start: 160,
  };
  PG.RACE_LEVEL = { coins: coins.length, gifts: gifts.length, secrets: secrets.length, wafels: wafels.length, mobs: mobs.length, finishX: 6950 };
})();
