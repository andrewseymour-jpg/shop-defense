// The siege: levels and their scenarios, waves, enemy types, scenery and enemy drawings.
(function () {
  const I = SD.Iso, OL = I.OL;

  // Five levels, three waves each. After level 5: endless, the scenario changes every 10 waves.
  const SCEN = [
    { id: "camp", name: "Raider camp", note: "Raiders charge the walls." },
    { id: "river", name: "River crossing", note: "Rain: more wet wood. Ladders!", rain: true, river: true },
    { id: "moat", name: "The moat", note: "The moat slows them. They bring catapults.", moat: true },
    { id: "rams", name: "Battering rams", note: "Rams hit hard. Stop them early." },
    { id: "siege", name: "Full siege", note: "Everything at once. Siege towers!" }
  ];
  const WAVES = {
    1: [{ g: 1, l: 6, e: { raider: 3 } }, { g: 2, l: 7, e: { raider: 4 } }, { g: 2, l: 8, e: { raider: 6 } }],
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
    return Object.assign(base, {
      scen: sc, lumber: w.l, gaps: w.g, enemies: w.e, time: 150,
      wet: sc.rain ? 0.45 : base.wet,
      news: level <= 5 ? sc.note : "Endless: " + sc.name
    });
  }
  const WAVES_PER_LEVEL = 3;

  const ENEMY = {
    raider: { name: "Raiders", hp: 1, sp: 1.15, dmg: 6, pat: 4, coins: 5 },
    big: { name: "Big raiders", hp: 2, sp: 0.8, dmg: 11, pat: 6, coins: 8 },
    ladder: { name: "Ladders", hp: 1, sp: 1.0, dmg: 4, pat: 6, coins: 6, climb: 3.5 },
    ram: { name: "Rams", hp: 5, sp: 0.55, dmg: 22, pat: 14, coins: 15 },
    siege: { name: "Siege towers", hp: 7, sp: 0.4, dmg: 5, pat: 99, coins: 20 },
    ecat: { name: "Enemy catapults", hp: 3, sp: 0.7, dmg: 0, pat: 99, coins: 15, stopX: 16, shots: 6 }
  };

  // ---------- Scenery (drawn into the round background) ----------
  function scenery(g, sc) {
    const P = (x, y) => I.toScreen(x, y, 0);
    const band = (x0, x1, col, edge) => {
      I.poly(g, [P(x0, -1.5), P(x1, -1.5), P(x1, 11.5), P(x0, 11.5)], col);
      g.strokeStyle = edge; g.lineWidth = 3;
      for (const x of [x0, x1]) { const a = P(x, -1.5), b = P(x, 11.5); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 2;
      for (let y = -1; y < 11; y += 1.4) { const a = P(x0 + 0.25 + (y % 2 ? 0.2 : 0), y), b = P(x0 + 0.25 + (y % 2 ? 0.2 : 0), y + 0.5); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    };
    if (sc.river) band(14.3, 15.5, "#5fb4e8", "#3b8bc2");
    if (sc.moat) band(10.55, 11.45, "#4fa6dc", "#2f7fb5");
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
      // ladder carried, or leaning on the wall while climbing
      ctx.save(); ctx.translate(sx, sy);
      const lean = e.state === "climb";
      ctx.rotate(lean ? 0.35 : -1.2);
      const h = 70;
      ctx.strokeStyle = OL; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-8, -h); ctx.moveTo(8, 0); ctx.lineTo(8, -h); ctx.stroke();
      ctx.strokeStyle = "#c9a26a"; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); for (let y = -8; y > -h; y -= 11) { ctx.moveTo(-8, y); ctx.lineTo(8, y); } ctx.stroke();
      ctx.restore();
      const up = e.state === "climb" ? -Math.min(1, e.climbT / ENEMY.ladder.climb) * 40 : 0;
      A.raider(ctx, sx + 6 + up * -0.3, sy + up, e, t);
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

  SD.Siege = { SCEN, WAVES, GOAL, WAVES_PER_LEVEL, ENEMY, scenOf, waveCfg, scenery, slowAt, rain, drawEnemy };
})();
