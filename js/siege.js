// The siege: levels and their scenarios, waves, enemy types, scenery and enemy drawings.
(function () {
  const I = SD.Iso, OL = I.OL;

  // Five levels, three waves each. After level 5: endless, the scenario changes every 10 waves.
  const SCEN = [
    { id: "camp", name: "Raider camp", note: "Raiders charge the walls." },
    { id: "river", name: "River crossing", note: "The river slows them at the ford. Rain wets the wood. Runners are fast: rocks miss them. Ladders: a braced post stops them.", rain: true, river: true },
    { id: "moat", name: "The moat", note: "The moat slows them at the wall. Shield raiders: bolts bounce off, so use rocks. They bring catapults.", moat: true },
    { id: "rams", name: "Battering rams", note: "Rams hit hard. Stop them early." },
    { id: "siege", name: "Full siege", note: "Everything at once. Siege towers!" }
  ];
  // g: gaps in the wall to fill, l: (not used now: the lumber rack never runs out), e: enemies
  const WAVES = {
    // Level 1 starts slow: one wall, a few raiders, then a little more each wave
    1: [{ g: 1, l: 4, e: { raider: 2 } }, { g: 1, l: 5, e: { raider: 3 } }, { g: 2, l: 8, e: { raider: 4 } }],
    2: [{ g: 2, l: 8, e: { raider: 4, ladder: 1 } }, { g: 3, l: 9, e: { raider: 4, runner: 1, ladder: 2 } }, { g: 3, l: 10, e: { raider: 5, runner: 1, ladder: 3, big: 1 } }],
    3: [{ g: 3, l: 10, e: { raider: 5, shield: 1, ladder: 2 } }, { g: 3, l: 11, e: { raider: 5, shield: 1, runner: 1, ladder: 2, ecat: 1 } }, { g: 4, l: 12, e: { raider: 5, shield: 2, runner: 1, ladder: 3, big: 2, ecat: 1 } }],
    4: [{ g: 4, l: 12, e: { raider: 5, shield: 2, runner: 1, big: 2, ram: 1 } }, { g: 4, l: 13, e: { raider: 5, shield: 2, runner: 2, big: 3, ram: 2 } }, { g: 5, l: 14, e: { raider: 6, shield: 2, runner: 2, big: 3, ram: 2, ladder: 2 } }],
    5: [{ g: 5, l: 14, e: { raider: 6, shield: 2, runner: 2, big: 3, ladder: 3, ram: 1, siege: 1 } }, { g: 5, l: 15, e: { raider: 6, shield: 3, runner: 2, big: 3, ladder: 3, ram: 2, ecat: 1, siege: 1 } }, { g: 5, l: 16, e: { raider: 7, shield: 3, runner: 3, big: 4, ladder: 3, ram: 2, ecat: 2, siege: 2 } }]
  };
  // Level goal (placeholder numbers, to set after playtesting): average stars and average board quality over the level
  const GOAL = { stars: 2, quality: 60 };

  function scenOf(level, wave) {
    if (level <= 5) return SCEN[level - 1];
    return SCEN[Math.floor((wave - 1) / 10) % 5];
  }
  function waveCfg(level, wave) {
    const sc = scenOf(level, wave);
    const base = SD.roundCfg(Math.min(level, 5));
    let w;
    if (level <= 5) w = WAVES[level][wave - 1];
    else {
      const src = WAVES[SCEN.indexOf(sc) + 1][2], k = 1 + wave * 0.1, e = {};
      for (const t in src.e) e[t] = Math.round(src.e[t] * k);
      w = { g: 5, l: 16 + Math.floor(wave / 3), e };
    }
    // Level 1 brings in one new thing a wave: flat clean boards, then knots, then cupped boards
    if (level === 1) Object.assign(base, wave === 1 ? { shapes: {}, knot: 0 } : wave === 2 ? { shapes: {}, knot: 0.3, knotEnd: 1 } : {});
    return Object.assign(base, {
      scen: sc, lumber: w.l, gaps: w.g, enemies: w.e, time: 150,
      wet: sc.rain ? 0.45 : base.wet,
      pace: level === 1 ? 0.7 : level === 2 ? 0.85 : 1,
      news: level <= 5 ? sc.note : "Endless: " + sc.name
    });
  }
  const WAVES_PER_LEVEL = 3;
  // Stage: one number for level and wave (1 = level 1 wave 1). Stations and steps open by stage.
  const stageOf = (level, wave) => level <= 5 ? (level - 1) * WAVES_PER_LEVEL + wave : 99;

  const ENEMY = {
    // many weak enemies: a catapult rock (CAT_DMG in game.js) takes 2 or 3 hits to stop a raider, and its splash is small. Raiders, big raiders and ladders (stopped by a gate
    // or a braced post) crash into the wall once and are gone; dmg * pat * 0.4 is the hit.
    // res: what a rock or a bolt does to them (1 = normal). dodge: extra chance a rock misses (fast ones).
    raider: { name: "Raiders", hp: 0.6, sp: 1.5, dmg: 3, pat: 4, coins: 1, res: {} },
    runner: { name: "Runners", hp: 0.45, sp: 2.5, dmg: 2, pat: 4, coins: 1, res: {}, dodge: 0.4, tip: "Fast: rocks miss them" },
    shield: { name: "Shield raiders", hp: 0.8, sp: 1.2, dmg: 3, pat: 5, coins: 2, res: { bolt: 0.3 }, tip: "Bolts bounce off. Use rocks" },
    big: { name: "Big raiders", hp: 1.2, sp: 1.05, dmg: 5.5, pat: 6, coins: 2, res: { rock: 0.8 } },
    ladder: { name: "Ladders", hp: 0.6, sp: 1.3, dmg: 2, pat: 6, coins: 1, climb: 3.5, res: {} },
    ram: { name: "Rams", hp: 3, sp: 0.7, dmg: 11, pat: 14, coins: 4, res: { rock: 2, bolt: 0.4 }, tip: "Bolts stick in the roof. Use rocks" },
    siege: { name: "Siege towers", hp: 4, sp: 0.5, dmg: 2.5, pat: 99, coins: 5, res: { rock: 2, bolt: 0.3 } },
    ecat: { name: "Enemy catapults", hp: 2, sp: 0.9, dmg: 0, pat: 99, coins: 4, shots: 4, res: { rock: 2 } }
  };
  // Enemies get tougher as the levels go up, so the small ones still matter late on
  const hpScale = (level, wave) => level <= 5 ? (n => 1 + 0.06 * n + 0.0075 * n * n)(stageOf(level, wave) - 1) : 3 + 0.05 * wave;

  // ---------- The road ----------
  // A long winding road: in from the far right across the ford (the river at Level 2), down the far leg, back up,
  // down again, then up the near leg, where each raider turns into its gap. The tower spots between the legs see two at once.
  const ROAD = { half: 0.6, near: 13.2, legs: [24, 20.4, 16.8, 13.2], top: -3, bottom: 10, entry: 30.4,
    corners: [[30.4, -4], [24, -4], [24, 10], [20.4, 10], [20.4, -3], [16.8, -3], [16.8, 10], [13.2, 10]] };
  ROAD.ecatWp = ROAD.corners.length - 1; // enemy catapults stop on the last bend (heading for the near leg)
  // the corners a raider walks for its gap (j: a small offset so they don't all walk one line); then the lane straight to the wall
  function route(slot, j) {
    const y = slot * 2 + 1, a = j ? j[0] : 0, b = j ? j[1] : 0;
    return ROAD.corners.map(([x, yy]) => [x + a, yy + b]).concat([[ROAD.near + a, y + b]]);
  }
  // the road as strips (x0, y0, x1, y1) for drawing and for the mini map
  function roadStrips(gapSlots) {
    const h = ROAD.half, out = [], C = ROAD.corners, seg = (a, b) => out.push([Math.min(a[0], b[0]) - h, Math.min(a[1], b[1]) - h, Math.max(a[0], b[0]) + h, Math.max(a[1], b[1]) + h]);
    for (let k = 0; k < C.length - 1; k++) seg(C[k], C[k + 1]);
    const ys = gapSlots.map(i => i * 2 + 1);
    if (ys.length) seg(C[C.length - 1], [ROAD.near, Math.min(...ys)]);
    for (const y of ys) out.push([10.3, y - h, ROAD.near + h, y + h]);
    return out;
  }

  // ---------- Scenery (drawn into the round background) ----------
  // Water bands (river, moat): muddy banks, deep water in the middle, reeds and lily pads. Baked into the background;
  // water() adds a few moving glints each frame so it reads as water, not a road.
  function rng(seed) { let v = seed >>> 0; return () => ((v = (v * 1664525 + 1013904223) >>> 0) / 4294967296); }
  // water: the river crosses the road where it comes in (the ford); the moat is right in front of the wall
  const BANDS = sc => [sc.river && [26.2, 27.4], sc.moat && [10.55, 11.45]].filter(Boolean);
  function scenery(g, sc) {
    const P = (x, y) => I.toScreen(x, y, 0), Y0 = -9, Y1 = 19;
    for (const [x0, x1] of BANDS(sc)) {
      const q = (a, b) => [P(a, Y0), P(b, Y0), P(b, Y1), P(a, Y1)];
      // banks: wet mud and sand a little wider than the water
      I.poly(g, q(x0 - 0.22, x1 + 0.22), "#b88a52");
      I.poly(g, q(x0 - 0.12, x1 + 0.12), "#8a6a3e");
      // water, deep in the middle
      const a = P(x0, 4), b = P(x1, 4), gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
      gr.addColorStop(0, "#7fd0f0"); gr.addColorStop(0.18, "#3f9fd6"); gr.addColorStop(0.5, "#2a78b8"); gr.addColorStop(0.82, "#3f9fd6"); gr.addColorStop(1, "#7fd0f0");
      I.poly(g, q(x0, x1), gr);
      g.strokeStyle = OL; g.lineWidth = 2;
      for (const x of [x0, x1]) { g.beginPath(); g.moveTo(...P(x, Y0)); g.lineTo(...P(x, Y1)); g.stroke(); }
      // the near bank catches the light
      g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 2; g.beginPath(); g.moveTo(...P(x0 + 0.05, Y0)); g.lineTo(...P(x0 + 0.05, Y1)); g.stroke();
      const r = rng(Math.round(x0 * 100));
      // ripples: short curved strokes, light on the deep water
      g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 1.6; g.lineCap = "round";
      for (let i = 0; i < 130; i++) { const p = P(x0 + 0.15 + r() * (x1 - x0 - 0.3), Y0 + r() * (Y1 - Y0)); g.beginPath(); g.ellipse(p[0], p[1], 6 + r() * 6, 2, 0.46, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      // lily pads
      for (let i = 0; i < 14; i++) {
        const p = P(x0 + 0.2 + r() * (x1 - x0 - 0.4), Y0 + 1 + r() * (Y1 - Y0 - 2)), k = 0.8 + r() * 0.5;
        g.fillStyle = "#4fa04a"; g.strokeStyle = OL; g.lineWidth = 1.6; g.beginPath(); g.ellipse(p[0], p[1], 8 * k, 4 * k, 0, 0.5, Math.PI * 2 - 0.2); g.lineTo(p[0], p[1]); g.closePath(); g.fill(); g.stroke();
        if (r() < 0.4) { g.fillStyle = "#ff9fb2"; g.beginPath(); g.arc(p[0] + 2, p[1] - 2, 2.6, 0, 7); g.fill(); }
      }
      // reeds on the banks
      for (let i = 0; i < 50; i++) {
        const side = r() < 0.5, p = P(side ? x0 - 0.08 : x1 + 0.08, Y0 + 0.5 + r() * (Y1 - Y0 - 1));
        g.strokeStyle = "#3f7f2e"; g.lineWidth = 2;
        for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(p[0] + j * 3, p[1]); g.quadraticCurveTo(p[0] + j * 4, p[1] - 8, p[0] + j * 6, p[1] - 14 - r() * 4); g.stroke(); }
        if (r() < 0.4) { g.fillStyle = "#7a4a24"; g.beginPath(); g.ellipse(p[0] + 2, p[1] - 14, 2, 4, 0.3, 0, 7); g.fill(); }
      }
    }
  }
  // moving glints on the water (a handful of short strokes per frame)
  function water(ctx, sc, t) {
    if (SD.Gfx.lite) return;
    for (const [x0, x1] of BANDS(sc)) {
      const r = rng(Math.round(x1 * 100));
      ctx.lineCap = "round"; ctx.lineWidth = 2;
      for (let i = 0; i < 24; i++) {
        const sx = x0 + 0.15 + r() * (x1 - x0 - 0.3), sy = r() * 18, ph = r() * 6.3, sp = 0.3 + r() * 0.3;
        const y = -5 + ((sy + t * sp) % 18), a = Math.max(0, Math.sin(t * 2.2 + ph));
        if (a < 0.15) continue;
        const p = I.toScreen(sx, y, 0);
        ctx.strokeStyle = `rgba(255,255,255,${(a * 0.8).toFixed(2)})`; ctx.beginPath(); ctx.moveTo(p[0] - 5, p[1] - 2.5); ctx.lineTo(p[0] + 5, p[1] + 2.5); ctx.stroke();
      }
    }
  }
  function slowAt(sc, x) {
    if (sc.river && x > 26.2 && x < 27.4) return 0.45;
    if (sc.moat && x > 10.55 && x < 11.45) return 0.35;
    return 1;
  }
  // Rain: streaks moving down, cheap to draw
  function rain(ctx, t) {
    ctx.strokeStyle = "rgba(200,225,255,.55)"; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0, n = SD.Gfx.lite ? 30 : 70; i < n; i++) {
      const x = (i * 137.5 + t * 60) % 980 - 10, y = (i * 61.3 + t * 520) % 560 - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 14);
    }
    ctx.stroke();
  }

  // ---------- Enemy drawings (per frame, few shapes) ----------
  function blob(c, fill, lw) { c.fillStyle = fill; c.fill(); c.strokeStyle = OL; c.lineWidth = lw || 2.4; c.stroke(); }
  // A wooden wheel with an iron tyre, spokes that turn with the ground (rot) and a hub
  function wheel(c, x, y, r, rot) {
    c.beginPath(); c.arc(x, y, r, 0, 7); blob(c, "#6b4a2f");
    c.strokeStyle = "#9aa6ac"; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 1.6, 0, 7); c.stroke();
    c.strokeStyle = "#c9a26a"; c.lineWidth = 1.8; c.beginPath();
    for (let i = 0; i < 3; i++) { const a = (rot || 0) + i * Math.PI / 3; c.moveTo(x - Math.cos(a) * (r - 3), y - Math.sin(a) * (r - 3)); c.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3)); }
    c.stroke();
    c.beginPath(); c.arc(x, y, r * 0.32, 0, 7); blob(c, "#8a969c", 1.5);
  }
  const plankLines = (c, x0, x1, ys) => { c.strokeStyle = "rgba(60,30,10,.45)"; c.lineWidth = 1.2; c.beginPath(); ys.forEach(y => { c.moveTo(x0, y); c.lineTo(x1, y); }); c.stroke(); };
  const bolts = (c, pts) => { c.fillStyle = "#3b2a1e"; pts.forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fill(); }); };
  function drawEnemy(ctx, sx, sy, e, t) {
    const A = SD.Art;
    if (e.type === "raider" || e.type === "big" || e.type === "shield" || e.type === "runner") return A.raider(ctx, sx, sy, e, t);
    if (e.type === "ladder") {
      // The wall is up and to the left of a raider (they walk toward -x, which on screen is up-left).
      // Carried: the ladder rides on the shoulder, pointing the way they walk.
      // Climbing: the foot stands out from the wall and the top leans into it; the raider goes up the rungs.
      const ladder = (x, y, a, from, to) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.strokeStyle = OL; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-7, from); ctx.lineTo(-7, to); ctx.moveTo(7, from); ctx.lineTo(7, to); ctx.stroke();
        ctx.strokeStyle = "#c9a26a"; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); for (let y = from - 6; y > to; y -= 10) { ctx.moveTo(-7, y); ctx.lineTo(7, y); } ctx.stroke();
        ctx.restore();
      };
      if (e.state === "climb") {
        const a = -0.5, bx = sx + 12, by = sy + 2, f = Math.min(1, e.climbT / ENEMY.ladder.climb), d = f * 46;
        ladder(bx, by, a, 0, -72);
        A.raider(ctx, bx + Math.sin(a) * d, by - Math.cos(a) * d, e, t);
      } else {
        A.raider(ctx, sx, sy, e, t);
        const a = e.flee ? 2.034 : -1.107;
        ladder(sx, sy - 26, a, 26, -42);
      }
      return;
    }
    const rot = (e.x || 0) * -2.2; // wheels turn as it rolls
    if (e.type === "ram") {
      ctx.save(); ctx.translate(sx, sy); ctx.scale(e.flee ? -1 : 1, 1);
      ctx.fillStyle = "rgba(60,30,10,.25)"; ctx.beginPath(); ctx.ellipse(0, 0, 42, 10, 0, 0, 7); ctx.fill();
      // frame posts under the roof
      ctx.beginPath(); ctx.rect(-30, -34, 6, 24); blob(ctx, "#7a5434", 2); ctx.beginPath(); ctx.rect(24, -34, 6, 24); blob(ctx, "#7a5434", 2);
      // the log, slung on ropes: rings in the bark and an iron ram's head
      const push = e.state === "attack" ? Math.sin(t * 9) * 6 : 0;
      ctx.strokeStyle = "#d8c08a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -40); ctx.lineTo(-12 + push, -26); ctx.moveTo(14, -40); ctx.lineTo(12 + push, -26); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-50 + push, -27, 72, 13, 6); blob(ctx, "#a5703f");
      ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(-46 + push, -25, 64, 3);
      ctx.strokeStyle = "rgba(60,30,10,.5)"; ctx.lineWidth = 1.2; ctx.beginPath(); [-30, -10, 8].forEach(x => { ctx.moveTo(x + push, -27); ctx.quadraticCurveTo(x + 3 + push, -20, x + push, -14); }); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(20 + push, -20.5, 3, 6, 0, 0, 7); blob(ctx, "#d8b07a", 1.6);
      ctx.beginPath(); ctx.rect(-44 + push, -28, 4, 15); blob(ctx, "#8a969c", 1.4);
      ctx.beginPath(); ctx.moveTo(-50 + push, -29); ctx.lineTo(-60 + push, -24); ctx.lineTo(-62 + push, -17); ctx.lineTo(-50 + push, -12); ctx.closePath(); blob(ctx, "#5d7b6f");
      ctx.beginPath(); ctx.moveTo(-54 + push, -27); ctx.quadraticCurveTo(-48 + push, -36, -44 + push, -27); ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = "#8aa89c"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(-56 + push, -22, 1.6, 0, 7); ctx.fill();
      // roof of hides on the frame, with stitching
      ctx.beginPath(); ctx.moveTo(-38, -32); ctx.lineTo(0, -54); ctx.lineTo(38, -32); ctx.closePath(); blob(ctx, "#9b4bd1");
      ctx.save(); ctx.clip(); ctx.fillStyle = "#7d38ad"; ctx.beginPath(); ctx.moveTo(0, -54); ctx.lineTo(38, -32); ctx.lineTo(0, -32); ctx.fill();
      ctx.strokeStyle = "rgba(255,240,220,.5)"; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(-19, -43); ctx.lineTo(-14, -32); ctx.moveTo(19, -43); ctx.lineTo(14, -32); ctx.moveTo(-30, -36); ctx.lineTo(30, -36); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      ctx.beginPath(); ctx.rect(-36, -14, 72, 6); blob(ctx, "#8a6440", 2); bolts(ctx, [[-30, -11], [-10, -11], [10, -11], [30, -11]]);
      wheel(ctx, -22, -6, 9, rot); wheel(ctx, 22, -6, 9, rot);
      ctx.restore();
      if (e.dizzy > 0) stars(ctx, sx, sy - 60, t);
      return;
    }
    if (e.type === "siege") {
      ctx.save(); ctx.translate(sx, sy);
      ctx.fillStyle = "rgba(60,30,10,.25)"; ctx.beginPath(); ctx.ellipse(0, 0, 38, 10, 0, 0, 7); ctx.fill();
      // tower body: planks, a dark side, cross braces and iron corner straps
      ctx.beginPath(); ctx.rect(-26, -110, 52, 104); blob(ctx, "#a5703f");
      ctx.fillStyle = "#8a5c33"; ctx.fillRect(12, -108.8, 12.8, 101.6);
      plankLines(ctx, -26, 26, [-96, -82, -68, -54, -40, -26, -12]);
      ctx.strokeStyle = "rgba(60,30,10,.35)"; ctx.lineWidth = 1; ctx.beginPath(); [-14, 0, 12].forEach(x => { ctx.moveTo(x, -110); ctx.lineTo(x, -6); }); ctx.stroke();
      ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-24, -50); ctx.lineTo(24, -12); ctx.moveTo(24, -50); ctx.lineTo(-24, -12); ctx.stroke();
      ctx.strokeStyle = "#7a5434"; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = "#8a969c"; ctx.strokeStyle = OL; ctx.lineWidth = 1.4; [[-27, -110], [21, -110], [-27, -14], [21, -14]].forEach(([x, y]) => { ctx.fillRect(x, y, 6, 8); ctx.strokeRect(x, y, 6, 8); });
      // the drawbridge at the top, an arrow slit, a red banner
      ctx.beginPath(); ctx.rect(-14, -98, 22, 28); blob(ctx, "#7a5434", 2);
      plankLines(ctx, -14, 8, [-91, -84, -77]); bolts(ctx, [[-11, -95], [5, -95], [-11, -73], [5, -73]]);
      ctx.strokeStyle = "#5a4a3a"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-14, -98); ctx.lineTo(-24, -118); ctx.moveTo(8, -98); ctx.lineTo(18, -118); ctx.stroke();
      ctx.beginPath(); ctx.rect(-3, -60, 6, 14); blob(ctx, "#2a1c12", 1.6);
      // battlements
      ctx.beginPath(); ctx.rect(-30, -122, 60, 12); blob(ctx, "#8a6440");
      [-30, -12, 6, 22].forEach(x => { ctx.beginPath(); ctx.rect(x, -130, 8, 8); blob(ctx, "#8a6440", 2); });
      ctx.strokeStyle = OL; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-22, -130); ctx.lineTo(-22, -150); ctx.stroke();
      const fl = Math.sin(t * 5) * 2;
      ctx.beginPath(); ctx.moveTo(-22, -150); ctx.quadraticCurveTo(-14, -148 + fl, -6, -146); ctx.lineTo(-22, -138); ctx.closePath(); blob(ctx, "#ef5a4a", 2);
      wheel(ctx, -18, -6, 10, rot); wheel(ctx, 18, -6, 10, rot);
      ctx.restore();
      return;
    }
    if (e.type === "ecat") {
      ctx.save(); ctx.translate(sx, sy); ctx.scale(-1, 1);
      ctx.fillStyle = "rgba(60,30,10,.25)"; ctx.beginPath(); ctx.ellipse(0, 0, 32, 9, 0, 0, 7); ctx.fill();
      // base frame with bolts, an A-frame with a crossbar
      ctx.beginPath(); ctx.rect(-28, -20, 56, 10); blob(ctx, "#7d522b");
      plankLines(ctx, -28, 28, [-15]); bolts(ctx, [[-23, -17.5], [-8, -17.5], [8, -17.5], [23, -17.5]]);
      ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(-2, -44); ctx.lineTo(2, -44); ctx.lineTo(10, -20); ctx.lineTo(5, -20); ctx.lineTo(0, -36); ctx.lineTo(-5, -20); ctx.closePath(); blob(ctx, "#8a5c33");
      ctx.beginPath(); ctx.rect(-8, -30, 16, 3.5); blob(ctx, "#6b4a2f", 1.4);
      // twisted rope at the pivot
      ctx.beginPath(); ctx.arc(0, -38, 4.5, 0, 7); blob(ctx, "#d8c08a", 1.6);
      ctx.strokeStyle = "rgba(90,60,30,.6)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-3, -41); ctx.lineTo(2, -35); ctx.moveTo(-1, -42); ctx.lineTo(3.5, -37); ctx.stroke();
      // arm and a bucket with a rock
      const ang = -0.5 - (e.arm || 0) * 1.4, ax = Math.cos(ang) * 32, ay = -38 + Math.sin(ang) * 32;
      ctx.lineCap = "round"; ctx.strokeStyle = OL; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(ax, ay); ctx.stroke();
      ctx.strokeStyle = "#b07a46"; ctx.lineWidth = 4; ctx.stroke(); ctx.lineCap = "butt";
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(6, -5); ctx.lineTo(5, 3); ctx.lineTo(-3, 3); ctx.closePath(); blob(ctx, "#6b4a2f", 2);
      if ((e.arm || 0) < 0.5) { ctx.beginPath(); ctx.arc(1, -7, 4.5, 0, 7); blob(ctx, "#9aa0a0", 1.8); }
      ctx.restore();
      // banner pole
      ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(22, -20); ctx.lineTo(22, -56); ctx.stroke();
      const fl = Math.sin(t * 5) * 2;
      ctx.beginPath(); ctx.moveTo(22, -56); ctx.quadraticCurveTo(29, -54 + fl, 36, -51); ctx.lineTo(22, -44); ctx.closePath(); blob(ctx, "#ef5a4a", 2);
      wheel(ctx, -18, -8, 8, rot); wheel(ctx, 18, -8, 8, rot);
      ctx.restore();
    }
  }
  function stars(ctx, x, y, t) {
    ctx.fillStyle = "#f2b632"; ctx.strokeStyle = OL; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 4, 3.5, 0, 7); ctx.fill(); ctx.stroke(); }
  }

  SD.Siege = { SCEN, WAVES, GOAL, WAVES_PER_LEVEL, stageOf, ENEMY, hpScale, ROAD, route, roadStrips, BANDS, scenOf, waveCfg, scenery, water, slowAt, rain, drawEnemy };
})();
