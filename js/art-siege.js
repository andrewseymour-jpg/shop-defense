// More art: curve, drill and router stations; gate, decoy and ballista defenses; tower pads.
(function () {
  const I = SD.Iso, box = I.box, sh = I.shade, OL = I.OL, A = SD.Art;
  const WOOD = "#b98a55", DARK = "#6b4a2f", IRON = "#5d7b6f", STEEL = "#9aa7ad";
  function bench(c, P, w, d, h, col) {
    box(c, P, 0.1, 0.1, 0, w - 0.2, d - 0.2, h - 6, sh(col || DARK, -0.25));
    box(c, P, 0, 0, h - 6, w, d, 6, col || WOOD);
  }
  const { stroke, up, shape, smooth, ring, flat, cordless, handRouter } = A.kit;

  // Coping saw: a deep D-shaped steel frame, the thin blade across the open side, a wooden handle in line with the blade
  function copingSaw(c, Q) {
    const frame = smooth([[0, 2], [-2, 34], [6, 46], [56, 48], [66, 36], [64, 2]].map(p => Q(p[0], p[1])), 3);
    stroke(c, frame, "#8a9aa2", 4.5);
    stroke(c, frame, "#d6dee2", 1.5);
    stroke(c, [Q(0, 2), Q(64, 2)], "#e7e7e7", 1.4);                    // blade
    for (let u = 4; u < 62; u += 4) { const p = Q(u, 2); c.fillStyle = OL; c.fillRect(p[0], p[1], 1, 1.5); }
    stroke(c, [Q(-4, 2), Q(2, 2)], "#c9a227", 4);                     // front spigot
    stroke(c, [Q(62, 2), Q(70, 2)], "#c9a227", 5);                    // ferrule
    stroke(c, [Q(70, 2), Q(94, 2)], "#c07a3a", 8);                    // handle
    stroke(c, [Q(72, 4), Q(92, 4)], "#e0a060", 2);
  }
  // Jig saw: a body with a closed loop handle on top, a flat shoe, the blade sticking down at the front, a cord out the back
  function jigSaw(c, Q) {
    const BLUE = "#3c8dd6";
    stroke(c, [Q(46, 14), Q(58, 16), Q(66, 8), Q(76, 6)], "#333", 2.5);                 // cord
    stroke(c, [Q(5, 2), Q(5, -10)], "#e7e7e7", 2);                                       // blade
    shape(c, [Q(-2, 0), Q(46, 0), Q(46, 3), Q(-2, 3)].map(p => p), "#b9c3c8");            // shoe
    shape(c, smooth([Q(2, 3), Q(44, 3), Q(48, 12), Q(44, 20), Q(12, 22), Q(0, 16)], 2), BLUE);
    shape(c, [Q(4, 3), Q(10, 3), Q(10, 16), Q(2, 14)], "#333");                           // blade guard / nose
    const loop = smooth([Q(6, 19), Q(8, 29), Q(40, 29), Q(44, 17)], 2);
    stroke(c, loop, "#333", 6);                                                           // D handle (grip)
    stroke(c, [Q(30, 21), Q(32, 27)], "#f2b632", 3);                                      // trigger
    for (let u = 20; u <= 32; u += 4) stroke(c, [Q(u, 8), Q(u + 2, 16)], sh(BLUE, -0.35), 1.5);  // vents
  }

  Object.assign(A.STATIONS, {
    // Curves: coping saw, jig saw, scroll saw, band saw
    curve: (v) => I.sprite("curve" + v, 2, 1.2, 110, (c, P) => {
      if (v === "band") {
        bench(c, P, 2, 1.2, 26, "#7b5a3a");
        box(c, P, 0.6, 0.3, 26, 0.8, 0.6, 50, "#3aa55a");
        box(c, P, 0.6, 0.3, 76, 0.8, 0.6, 14, sh("#3aa55a", 0.1));
        box(c, P, 0.5, 0.2, 40, 1.0, 0.8, 4, STEEL);
        box(c, P, 0.95, 0.55, 44, 0.04, 0.04, 32, "#e7e7e7", { lw: 1 });
        return;
      }
      bench(c, P, 2, 1.2, 30, "#8a6440");
      box(c, P, 0.3, 0.35, 30, 1.2, 0.5, 4, "#c9a26a");
      if (v === "scroll") {
        box(c, P, 0.6, 0.3, 34, 0.9, 0.5, 8, "#d9483b");
        box(c, P, 1.35, 0.45, 42, 0.15, 0.2, 30, "#d9483b");
        box(c, P, 0.85, 0.45, 72, 0.65, 0.2, 6, "#d9483b");
        box(c, P, 0.88, 0.52, 42, 0.03, 0.03, 30, "#e7e7e7", { lw: 1 });
      } else if (v === "jig") jigSaw(c, up(P, 0.7, 0.6, 34));
      else copingSaw(c, up(P, 0.3, 0.62, 33, 50, 0.72));
    }),
    // Holes: brace and bit, cordless drill, drill press
    drill: (v) => I.sprite("drill" + v, 1, 1.2, 110, (c, P) => {
      if (v === "press") {
        box(c, P, 0.15, 0.2, 0, 0.7, 0.8, 6, "#555");
        box(c, P, 0.2, 0.45, 6, 0.18, 0.18, 80, STEEL);
        box(c, P, 0.3, 0.3, 36, 0.6, 0.6, 4, "#777");
        box(c, P, 0.15, 0.3, 80, 0.75, 0.5, 18, "#2f6fa8");
        box(c, P, 0.55, 0.5, 64, 0.08, 0.08, 16, "#ccc", { lw: 1.2 });
        return;
      }
      bench(c, P, 1, 1.2, 30, "#8a6440");
      box(c, P, 0.15, 0.3, 30, 0.7, 0.6, 4, "#c9a26a");
      if (v === "drill") cordless(c, up(P, 0.5, 0.75, 34, 36));
      else {
        const a = P(0.5, 0.6, 34), b = P(0.5, 0.6, 70);
        stroke(c, [a, b], "#8a9aa2", 2.5); stroke(c, [P(0.5, 0.6, 50), P(0.75, 0.6, 52), P(0.75, 0.6, 60), P(0.5, 0.6, 62)], "#8a9aa2", 2.5);
        c.fillStyle = "#c9862b"; const q = P(0.5, 0.6, 72); c.beginPath(); c.arc(q[0], q[1], 5, 0, 7); c.fill(); c.strokeStyle = OL; c.lineWidth = 2; c.stroke();
      }
    }),
    // Routing: chisel and mallet, handheld router, router table, CNC
    router: (v) => I.sprite("router" + v, 1.2, 1, 100, (c, P) => {
      if (v === "cnc") {
        box(c, P, 0, 0, 0, 1.2, 1, 28, "#55606a"); box(c, P, 0, 0, 28, 1.2, 1, 4, STEEL);
        box(c, P, 0.05, 0.05, 32, 0.1, 0.9, 40, "#e07b22"); box(c, P, 1.05, 0.05, 32, 0.1, 0.9, 40, "#e07b22");
        box(c, P, 0.05, 0.4, 72, 1.1, 0.2, 8, "#e07b22");
        box(c, P, 0.5, 0.42, 48, 0.2, 0.16, 24, "#333");
        return;
      }
      if (v === "table") {
        // router table: a cabinet with two doors, a laminate top, the split fence with its dust port, the bit in the plate
        const G = "#2b8a4a";
        box(c, P, 0.12, 0.12, 0, 0.96, 0.76, 26, G);
        for (const x of [0.2, 0.62]) { box(c, P, x, 0.88, 5, 0.38, 0.02, 17, sh(G, -0.15), { edge: false }); const k = P(x + (x < 0.5 ? 0.33 : 0.05), 0.9, 14); c.fillStyle = "#c9d1d5"; c.beginPath(); c.arc(k[0], k[1], 1.6, 0, 7); c.fill(); }
        box(c, P, 0, 0, 26, 1.2, 1, 5, "#e8e2d4", { top: "#efe9dc" });
        shape(c, flat(P, 0.6, 0.55, 31.2, 0.2), "#8a949a", 1.4);                       // insert plate
        shape(c, flat(P, 0.6, 0.55, 31.4, 0.05), "#e4e9ec", 1.2);                      // the bit
        box(c, P, 0.05, 0.18, 31, 0.5, 0.12, 10, "#c9862b"); box(c, P, 0.65, 0.18, 31, 0.5, 0.12, 10, "#c9862b"); // split fence
        box(c, P, 0.5, 0.06, 33, 0.2, 0.14, 8, "#555");                                // dust port behind the bit
        box(c, P, 0.8, 0.98, 20, 0.22, 0.06, 7, "#333"); { const r = P(0.88, 1.04, 25); c.fillStyle = "#d9483b"; c.beginPath(); c.arc(r[0], r[1], 2.4, 0, 7); c.fill(); } // switch
        box(c, P, 0.05, 0.62, 31, 0.3, 0.06, 8, "#f2c400");                            // featherboard
        return;
      }
      bench(c, P, 1.2, 1, 30, "#8a6440");
      box(c, P, 0.15, 0.3, 30, 0.9, 0.4, 4, "#c9a26a");
      if (v === "router") handRouter(c, up(P, 0.3, 0.6, 34, 36));
      else {
        // chisel lying on the bench, a wooden mallet standing on its head
        const Q = up(P, 0.15, 0.75, 34, 40);
        shape(c, [Q(0, 0), Q(16, 0), Q(16, 3), Q(0, 1.5)], "#d6dde0", 1.4); shape(c, [Q(16, 0), Q(20, 0), Q(20, 4), Q(16, 4)], "#c9a227", 1.4); shape(c, smooth([Q(20, 0), Q(36, 0), Q(38, 3), Q(36, 6), Q(20, 5)], 1), "#c07a3a", 1.6);
        const M = up(P, 0.55, 0.45, 34, 40);
        shape(c, [M(0, 0), M(18, 0), M(18, 12), M(0, 12)], "#b98a55"); shape(c, [M(0, 9), M(18, 9), M(18, 12), M(0, 12)], "#a5703f", 1.4);
        stroke(c, [M(9, 12), M(9, 34)], "#c07a3a", 4);
      }
    })
  });

  // Gate: a thick, tall layer with iron straps. Bucket g / o / p as for walls.
  function gate(species, bucket, layer) {
    return I.sprite("gate" + species + bucket + layer, 1, 2, 90, (c, P) => {
      const col = A.SPEC[species], x = 0.1 + layer * 0.32, gap = bucket === "g" ? 0 : bucket === "o" ? 0.04 : 0.09;
      for (let k = 0; k < 4; k++) box(c, P, x + 0.06, 0.02 + k * 0.49 + gap, 0, 0.16, 0.47 - gap, 68, k % 2 ? col : sh(col, -0.1));
      for (const z of [12, 50]) box(c, P, x + 0.2, 0.06, z, 0.04, 1.88, 6, "#4a4f52");
      for (const y of [0.3, 1.7]) { const q = P(x + 0.24, y, 15); c.fillStyle = "#222"; c.beginPath(); c.arc(q[0], q[1], 2.2, 0, 7); c.fill(); }
    });
  }
  // Decoy: a painted cut-out soldier on a stand
  function decoy(species, bucket) {
    return I.sprite("decoy" + species + bucket, 1, 1, 80, (c, P) => {
      const col = A.SPEC[species];
      box(c, P, 0.2, 0.3, 0, 0.6, 0.4, 4, sh(col, -0.2));
      box(c, P, 0.45, 0.1, 0, 0.1, 0.8, 4, sh(col, -0.3));
      const b = P(0.5, 0.5, 4), tilt = bucket === "p" ? 6 : 0;
      c.save(); c.translate(b[0], b[1]); c.rotate(tilt * 0.02);
      c.beginPath(); c.moveTo(-12, 0); c.lineTo(-14, -34); c.quadraticCurveTo(-16, -44, -8, -46); c.arc(0, -56, 10, Math.PI * 0.75, Math.PI * 0.25, false);
      c.lineTo(14, -44); c.quadraticCurveTo(16, -40, 14, -34); c.lineTo(12, 0); c.closePath();
      c.fillStyle = col; c.fill(); c.strokeStyle = OL; c.lineWidth = 2.4; c.stroke();
      c.fillStyle = "#3c8dd6"; c.fillRect(-12, -40, 24, 16); c.strokeRect(-12, -40, 24, 16);
      c.fillStyle = "#4a4f52"; c.beginPath(); c.arc(0, -60, 10, Math.PI, 0); c.fill(); c.stroke();
      c.fillStyle = OL; c.beginPath(); c.arc(-3, -55, 1.6, 0, 7); c.arc(4, -55, 1.6, 0, 7); c.fill();
      c.restore();
    });
  }
  function ballistaBase(species) {
    return I.sprite("bal" + species, 2, 2, 60, (c, P) => {
      const col = A.SPEC[species];
      box(c, P, 0.6, 0.6, 0, 0.8, 0.8, 8, sh(col, -0.25));
      box(c, P, 0.85, 0.85, 8, 0.3, 0.3, 26, sh(col, -0.1));
      [[0.5, 0.5], [1.5, 0.5], [0.5, 1.5], [1.5, 1.5]].forEach(([x, y]) => { const a = P(1, 1, 8), b = P(x, y, 0); c.lineCap = "round"; c.strokeStyle = OL; c.lineWidth = 7; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.strokeStyle = col; c.lineWidth = 4; c.stroke(); });
    });
  }
  // Ballista top, drawn each frame (it turns to aim)
  function ballistaTop(ctx, sx, sy, ang, pull, species) {
    const col = A.SPEC[species];
    ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.6); ctx.rotate(ang);
    ctx.lineCap = "round";
    ctx.strokeStyle = OL; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(26, 0); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = OL; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(14, -26); ctx.quadraticCurveTo(24, 0, 14, 26); ctx.stroke();
    ctx.strokeStyle = sh(col, -0.2); ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = "#eee"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(14, -26); ctx.lineTo(-6 - pull * 10, 0); ctx.lineTo(14, 26); ctx.stroke();
    if (pull > 0.2) { ctx.strokeStyle = "#555"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-6 - pull * 10, 0); ctx.lineTo(30, 0); ctx.stroke(); }
    ctx.restore();
  }
  // Spike barricade (cheval de frise): a log lying across the road with pairs of sharpened stakes through it in an X.
  // ax "x": the log runs along x (across a road that runs along y); "y": the other way. bucket p: a stake hangs loose.
  function spikes(species, bucket, ax) {
    return I.sprite("spk" + species + bucket + ax, 1.6, 1.6, 64, (c, P) => {
      const col = A.SPEC[species], m = 0.8;
      const Q = (u, v, z) => ax === "x" ? P(u, v, z) : P(v, u, z); // u along the log, v across it
      c.lineCap = "round";
      const rod = (a, b, w, fill) => { c.strokeStyle = OL; c.lineWidth = w + 3; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.strokeStyle = fill; c.lineWidth = w; c.stroke(); };
      const stake = (u, back) => {
        const lean = bucket === "p" && u > 1.1 ? 0.25 : 0;
        const a = Q(u, back ? m - 0.5 : m + 0.5, 0), b = Q(u + lean, back ? m + 0.42 : m - 0.42, 40);
        rod(a, b, 4.5, sh(col, back ? -0.3 : -0.05));
        // the sharpened tip: a pale point
        const t = Q(u + lean, back ? m + 0.52 : m - 0.52, 46); rod(b, t, 3, "#f3e2c0");
      };
      // the log, then the stakes leaning back, then the ones leaning forward (so each X shows)
      rod(Q(0.1, m, 20), Q(1.5, m, 20), 9, sh(col, -0.1));
      for (const u of [0.25, 0.75, 1.25]) stake(u, true);
      const e = Q(1.5, m, 20); c.fillStyle = sh(col, 0.15); c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.ellipse(e[0], e[1], 5, 4.5, 0, 0, 7); c.fill(); c.stroke();
      for (const u of [0.25, 0.75, 1.25]) stake(u, false);
    });
  }
  // A tower pad outside the wall (corners of the fort)
  const pad = () => I.sprite("pad", 2, 2, 30, (c, P) => {
    box(c, P, 0, 0, 0, 2, 2, 14, "#a39684");
    for (let i = 0; i < 4; i++) box(c, P, i * 0.5, 0, 14, 0.3, 0.3, 8, "#a39684");
    for (let i = 1; i < 4; i++) box(c, P, 0, i * 0.5, 14, 0.3, 0.3, 8, "#a39684");
  });

  Object.assign(A, { gate, decoy, ballistaBase, ballistaTop, pad, spikes });
})();
