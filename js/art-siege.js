// More art: curve, drill and router stations; gate, decoy and ballista defenses; tower pads.
(function () {
  const I = SD.Iso, box = I.box, sh = I.shade, OL = I.OL, A = SD.Art;
  const WOOD = "#b98a55", DARK = "#6b4a2f", IRON = "#5d7b6f", STEEL = "#9aa7ad";
  function bench(c, P, w, d, h, col) {
    box(c, P, 0.1, 0.1, 0, w - 0.2, d - 0.2, h - 6, sh(col || DARK, -0.25));
    box(c, P, 0, 0, h - 6, w, d, 6, col || WOOD);
  }
  function stroke(c, pts, col, w) {
    c.lineCap = "round"; c.lineJoin = "round";
    c.strokeStyle = OL; c.lineWidth = w + 3; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => c.lineTo(p[0], p[1])); c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.stroke();
  }

  // A side-view picture standing upright on the bench: u runs along the x axis (px), v up (px)
  const up = (P, x0, y0, z0, k, vk) => (u, v) => P(x0 + u / (k || 36), y0, z0 + v * (vk || 1));
  function shape(c, pts, fill, lw) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => c.lineTo(p[0], p[1])); c.closePath();
    c.fillStyle = fill; c.fill(); c.strokeStyle = OL; c.lineWidth = lw || 2; c.lineJoin = "round"; c.stroke();
  }
  // round off a list of points (a few chaikin passes) so a frame looks bent, not folded
  function smooth(pts, n) {
    for (let k = 0; k < (n || 3); k++) {
      const o = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
      o.push(pts[pts.length - 1]); pts = o;
    }
    return pts;
  }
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
      if (v === "drill") { box(c, P, 0.3, 0.4, 34, 0.45, 0.2, 12, "#f2b632"); box(c, P, 0.4, 0.45, 22, 0.15, 0.12, 12, "#333"); }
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
        box(c, P, 0.15, 0.15, 0, 0.9, 0.7, 28, "#2b8a4a"); box(c, P, 0, 0, 28, 1.2, 1, 6, "#d8d0c0");
        box(c, P, 0.1, 0.15, 34, 1.0, 0.12, 10, "#c9862b");
        box(c, P, 0.55, 0.45, 34, 0.1, 0.1, 4, "#e7e7e7");
        return;
      }
      bench(c, P, 1.2, 1, 30, "#8a6440");
      box(c, P, 0.15, 0.3, 30, 0.9, 0.4, 4, "#c9a26a");
      if (v === "router") { box(c, P, 0.4, 0.35, 34, 0.35, 0.3, 16, "#2b8a4a"); box(c, P, 0.3, 0.3, 34, 0.55, 0.4, 3, "#333"); }
      else { box(c, P, 0.3, 0.6, 34, 0.5, 0.06, 3, "#c0c0c0"); box(c, P, 0.75, 0.57, 34, 0.25, 0.12, 5, "#c9862b"); box(c, P, 0.6, 0.15, 34, 0.15, 0.15, 10, "#a5703f"); box(c, P, 0.5, 0.18, 44, 0.35, 0.1, 6, "#a5703f"); }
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
  // A tower pad outside the wall (corners of the fort)
  const pad = () => I.sprite("pad", 2, 2, 30, (c, P) => {
    box(c, P, 0, 0, 0, 2, 2, 14, "#a39684");
    for (let i = 0; i < 4; i++) box(c, P, i * 0.5, 0, 14, 0.3, 0.3, 8, "#a39684");
    for (let i = 1; i < 4; i++) box(c, P, 0, i * 0.5, 14, 0.3, 0.3, 8, "#a39684");
  });

  Object.assign(A, { gate, decoy, ballistaBase, ballistaTop, pad });
})();
