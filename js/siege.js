// The siege: levels and their scenarios, waves, enemy types, scenery and enemy drawings.
(function () {
  const I = SD.Iso, OL = I.OL;

  // Five levels, three waves each. After level 5: endless, the scenario changes every 10 waves.
  const SCEN = [
    { id: "camp", name: "Raider camp", note: "Raiders charge the walls." },
    { id: "river", name: "River crossing", note: "The river slows them: more time to hit them. Rain wets the wood. Ladders: a braced post stops them.", rain: true, river: true },
    { id: "moat", name: "The moat", note: "The moat slows them right at the wall. They bring catapults.", moat: true },
    { id: "rams", name: "Battering rams", note: "Rams hit hard. Stop them early." },
    { id: "siege", name: "Full siege", note: "Everything at once. Siege towers!" }
  ];
  // g: gaps in the wall to fill, l: (not used now: the lumber rack never runs out), e: enemies
  const WAVES = {
    // Level 1 starts slow: one wall, a few raiders, then a little more each wave
    1: [{ g: 1, l: 4, e: { raider: 2 } }, { g: 1, l: 5, e: { raider: 3 } }, { g: 2, l: 8, e: { raider: 4 } }],
    2: [{ g: 2, l: 8, e: { raider: 4, ladder: 1 } }, { g: 3, l: 9, e: { raider: 5, ladder: 2 } }, { g: 3, l: 10, e: { raider: 6, ladder: 3, big: 1 } }],
    3: [{ g: 3, l: 10, e: { raider: 6, ladder: 2 } }, { g: 3, l: 11, e: { raider: 6, ladder: 2, ecat: 1 } }, { g: 4, l: 12, e: { raider: 7, ladder: 3, big: 2, ecat: 1 } }],
    4: [{ g: 4, l: 12, e: { raider: 6, big: 2, ram: 1 } }, { g: 4, l: 13, e: { raider: 7, big: 3, ram: 2 } }, { g: 5, l: 14, e: { raider: 8, big: 3, ram: 2, ladder: 2 } }],
    5: [{ g: 5, l: 14, e: { raider: 8, big: 3, ladder: 3, ram: 1, siege: 1 } }, { g: 5, l: 15, e: { raider: 9, big: 3, ladder: 3, ram: 2, ecat: 1, siege: 1 } }, { g: 5, l: 16, e: { raider: 10, big: 4, ladder: 3, ram: 2, ecat: 2, siege: 2 } }]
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
    // many weak enemies: a stray catapult splash (0.75) knocks out a raider. Raiders, big raiders and ladders (stopped by a gate
    // or a braced post) crash into the wall once and are gone; dmg * pat * 0.4 is the hit
    raider: { name: "Raiders", hp: 0.6, sp: 1.5, dmg: 3, pat: 4, coins: 1 },
    big: { name: "Big raiders", hp: 1.2, sp: 1.05, dmg: 5.5, pat: 6, coins: 2 },
    ladder: { name: "Ladders", hp: 0.6, sp: 1.3, dmg: 2, pat: 6, coins: 1, climb: 3.5 },
    ram: { name: "Rams", hp: 3, sp: 0.7, dmg: 11, pat: 14, coins: 4 },
    siege: { name: "Siege towers", hp: 4, sp: 0.5, dmg: 2.5, pat: 99, coins: 5 },
    ecat: { name: "Enemy catapults", hp: 2, sp: 0.9, dmg: 0, pat: 99, coins: 4, stopX: 16, shots: 4 }
  };

  // ---------- Scenery (drawn into the round background) ----------
  // Water bands (river, moat): muddy banks, deep water in the middle, reeds and lily pads. Baked into the background;
  // water() adds a few moving glints each frame so it reads as water, not a road.
  function rng(seed) { let v = seed >>> 0; return () => ((v = (v * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const BANDS = sc => [sc.river && [14.3, 15.5], sc.moat && [10.55, 11.45]].filter(Boolean);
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
    if (sc.river && x > 14.3 && x < 15.5) return 0.45;
    if (sc.moat && x > 10.55 && x < 11.45) return 0.35;
    return 1;
  }
  // Rain: streaks moving down, cheap to draw
  function rain(ctx, t) {
    ctx.strokeStyle = "rgba(200,225,255,.55)"; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5 + t * 60) % 980 - 10, y = (i * 61.3 + t * 520) % 560 - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 14);
    }
    ctx.stroke();
  }

  // ---------- Enemy drawings (per frame, few shapes) ----------
  function blob(c, fill, lw) { c.fillStyle = fill; c.fill(); c.strokeStyle = OL; c.lineWidth = lw || 2.4; c.stroke(); }
  function wheel(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 7); blob(c, "#6b4a2f"); c.beginPath(); c.arc(x, y, r * 0.35, 0, 7); blob(c, "#c9a26a", 1.5); }
  function drawEnemy(ctx, sx, sy, e, t) {
    const A = SD.Art;
    if (e.type === "raider" || e.type === "big") return A.raider(ctx, sx, sy, e, t);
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
    if (e.type === "ram") {
      ctx.save(); ctx.translate(sx, sy); ctx.scale(e.flee ? -1 : 1, 1);
      ctx.fillStyle = "rgba(60,30,10,.25)"; ctx.beginPath(); ctx.ellipse(0, 0, 40, 10, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-36, -30); ctx.lineTo(0, -52); ctx.lineTo(36, -30); ctx.closePath(); blob(ctx, "#9b4bd1");
      ctx.beginPath(); ctx.rect(-32, -30, 64, 18); blob(ctx, "#8a6440");
      const push = e.state === "attack" ? Math.sin(t * 9) * 6 : 0;
      ctx.beginPath(); ctx.roundRect(-52 + push, -26, 70, 12, 6); blob(ctx, "#a5703f");
      ctx.beginPath(); ctx.arc(-52 + push, -20, 8, 0, 7); blob(ctx, "#5d7b6f");
      wheel(ctx, -20, -6, 8); wheel(ctx, 20, -6, 8);
      ctx.restore();
      if (e.dizzy > 0) stars(ctx, sx, sy - 60, t);
      return;
    }
    if (e.type === "siege") {
      ctx.save(); ctx.translate(sx, sy);
      ctx.fillStyle = "rgba(60,30,10,.25)"; ctx.beginPath(); ctx.ellipse(0, 0, 36, 10, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.rect(-26, -110, 52, 104); blob(ctx, "#a5703f");
      ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); for (let y = -96; y < -8; y += 14) { ctx.moveTo(-26, y); ctx.lineTo(26, y); } ctx.stroke();
      ctx.beginPath(); ctx.rect(-30, -122, 60, 12); blob(ctx, "#8a6440");
      ctx.beginPath(); ctx.moveTo(-22, -122); ctx.lineTo(-22, -140); ctx.lineTo(-10, -134); ctx.closePath(); blob(ctx, "#ef5a4a", 2);
      ctx.beginPath(); ctx.rect(-14, -80, 18, 26); blob(ctx, "#3b2a1e");
      wheel(ctx, -18, -6, 9); wheel(ctx, 18, -6, 9);
      ctx.restore();
      return;
    }
    if (e.type === "ecat") {
      ctx.save(); ctx.translate(sx, sy); ctx.scale(-1, 1);
      ctx.fillStyle = "rgba(60,30,10,.25)"; ctx.beginPath(); ctx.ellipse(0, 0, 30, 9, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.rect(-26, -20, 52, 10); blob(ctx, "#7d522b");
      ctx.beginPath(); ctx.moveTo(-6, -20); ctx.lineTo(0, -40); ctx.lineTo(6, -20); ctx.closePath(); blob(ctx, "#7d522b");
      const ang = -0.5 - (e.arm || 0) * 1.4;
      ctx.lineCap = "round"; ctx.strokeStyle = OL; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(Math.cos(ang) * 32, -36 + Math.sin(ang) * 32); ctx.stroke();
      ctx.strokeStyle = "#b07a46"; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(18, -20); ctx.lineTo(18, -54); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(18, -54); ctx.lineTo(32, -48); ctx.lineTo(18, -42); ctx.closePath(); blob(ctx, "#ef5a4a", 2);
      wheel(ctx, -18, -8, 7); wheel(ctx, 18, -8, 7);
      ctx.restore();
    }
  }
  function stars(ctx, x, y, t) {
    ctx.fillStyle = "#f2b632"; ctx.strokeStyle = OL; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 4, 3.5, 0, 7); ctx.fill(); ctx.stroke(); }
  }

  SD.Siege = { SCEN, WAVES, GOAL, WAVES_PER_LEVEL, stageOf, ENEMY, scenOf, waveCfg, scenery, water, slowAt, rain, drawEnemy };
})();
