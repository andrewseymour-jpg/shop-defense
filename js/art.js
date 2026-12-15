// Art drawn in code: stations, fort, defenses (cached sprites) and characters.
(function () {
  const I = SD.Iso, box = I.box, sh = I.shade;
  const WOOD = "#b98a55", DARK = "#6b4a2f", IRON = "#5d7b6f", STEEL = "#9aa7ad";

  function bench(c, P, w, d, h, col) {
    box(c, P, 0.1, 0.1, 0, w - 0.2, d - 0.2, h - 6, sh(col || DARK, -0.25));
    box(c, P, 0, 0, h - 6, w, d, 6, col || WOOD);
  }
  function plank(c, P, x, y, z, w, d, col) { box(c, P, x, y, z, w, d, 4, col); }
  // ---- drawing kit (shared with art-siege.js through SD.Art.kit) ----
  const OL0 = I.OL;
  function stroke(c, pts, col, w) {
    c.lineCap = "round"; c.lineJoin = "round";
    c.strokeStyle = OL0; c.lineWidth = w + 3; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => c.lineTo(p[0], p[1])); c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.stroke();
  }
  // A side-view picture standing upright: u runs along the x axis (px), v up (px)
  const up = (P, x0, y0, z0, k, vk) => (u, v) => P(x0 + u / (k || 36), y0, z0 + v * (vk || 1));
  // The same, standing across the other way: u runs along the y axis
  const upY = (P, x0, y0, z0, k) => (u, v) => P(x0, y0 + u / (k || 36), z0 + v);
  function shape(c, pts, fill, lw) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => c.lineTo(p[0], p[1])); c.closePath();
    c.fillStyle = fill; c.fill(); c.strokeStyle = OL0; c.lineWidth = lw || 2; c.lineJoin = "round"; c.stroke();
  }
  function smooth(pts, n) {
    for (let k = 0; k < (n || 3); k++) {
      const o = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
      o.push(pts[pts.length - 1]); pts = o;
    }
    return pts;
  }
  // a circle drawn in a picture (Q from up / upY): centre u, v, radius r (px)
  const ring = (Q, u, v, r, n) => Array.from({ length: n || 28 }, (_, i) => { const a = i / (n || 28) * Math.PI * 2; return Q(u + Math.cos(a) * r, v + Math.sin(a) * r); });
  // a flat circle lying on a level surface (tiles)
  const flat = (P, x, y, z, r, n) => Array.from({ length: n || 28 }, (_, i) => { const a = i / (n || 28) * Math.PI * 2; return P(x + Math.cos(a) * r, y + Math.sin(a) * r, z); });
  // an upright cylinder: base point (tiles), radius and height (px)
  function cyl(c, P, x, y, z, r, h, col, top) {
    const b0 = P(x, y, z), t0 = P(x, y, z + h);
    c.strokeStyle = OL0; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(b0[0] - r, b0[1]); c.lineTo(t0[0] - r, t0[1]); c.ellipse(t0[0], t0[1], r, r / 2, 0, Math.PI, 0, false); c.lineTo(b0[0] + r, b0[1]); c.ellipse(b0[0], b0[1], r, r / 2, 0, 0, Math.PI, false); c.closePath();
    const gr = c.createLinearGradient(b0[0] - r, 0, b0[0] + r, 0); gr.addColorStop(0, I.shade(col, 0.15)); gr.addColorStop(0.45, col); gr.addColorStop(1, I.shade(col, -0.3));
    c.fillStyle = gr; c.fill(); c.stroke();
    c.fillStyle = top || I.shade(col, 0.12); c.beginPath(); c.ellipse(t0[0], t0[1], r, r / 2, 0, 0, 7); c.fill(); c.stroke();
    return t0;
  }
  // a saw blade with teeth in a picture: centre, radius, how much shows (from a0 to a1)
  function blade(c, Q, u, v, r, a0, a1) {
    const pts = [Q(u, v)], n = 30;
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, rr = i % 2 ? r : r - 2.5; pts.push(Q(u + Math.cos(a) * rr, v + Math.sin(a) * rr)); }
    shape(c, pts, "#e4e9ec", 1.4);
    const hub = ring(Q, u, v, r * 0.35, 16); c.strokeStyle = "#aeb8bd"; c.lineWidth = 1; c.beginPath(); hub.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke();
  }

  // Hand plane, side view: steel sole and body, wooden tote at the back, a round knob at the front, the iron and lever cap
  function handPlane(c, P, x, y, z) {
    const Q = up(P, x, y + 0.15, z, 40);
    shape(c, [Q(0, 0), Q(44, 0), Q(44, 3), Q(0, 3)], "#9aa7ad");                       // sole
    shape(c, [Q(2, 3), Q(42, 3), Q(40, 10), Q(4, 10)], "#2f3e4c");                       // body
    shape(c, [Q(16, 9), Q(26, 9), Q(20, 22), Q(14, 21)], "#c9d1d5");                     // iron and lever cap
    shape(c, smooth([Q(30, 9), Q(40, 9), Q(42, 22), Q(36, 26), Q(32, 22), Q(34, 14)], 2), "#c07a3a"); // tote
    shape(c, smooth([Q(5, 9), Q(11, 9), Q(12, 15), Q(8, 18), Q(4, 15)], 2), "#c07a3a");                // knob
    stroke(c, [Q(20, 13), Q(22, 13)], "#c9a227", 2);                                     // brass depth wheel
  }
  // Hand saw, side view: a tapered blade with teeth, a closed wooden handle at the heel
  // Hand saw, side view: a tapered blade with teeth, a closed wooden handle at the heel
  function saw(c, P, x, y, z, handle) {
    const Q = up(P, x - 0.6, y, z - 6, 40);
    shape(c, [Q(0, 0), Q(46, 0), Q(46, 15), Q(0, 6)], "#dfe5e8", 1.8);                  // blade
    c.fillStyle = OL0; for (let u = 1; u < 46; u += 3) { const a = Q(u, 0), b = Q(u + 1.5, -2); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(...Q(u + 3, 0)); c.fill(); }
    stroke(c, [Q(4, 7), Q(40, 12)], "#f4f7f8", 1);                                       // shine
    shape(c, smooth([Q(44, 2), Q(60, 2), Q(64, 10), Q(60, 22), Q(48, 20), Q(44, 15)], 2), handle || "#c07a3a");
    shape(c, smooth([Q(50, 8), Q(58, 8), Q(57, 16), Q(51, 15)], 1), "#6b4a2f", 1.4);     // hand hole
    for (const [u, v] of [[47, 6], [47, 13]]) { const p = Q(u, v); c.fillStyle = "#c9a227"; c.beginPath(); c.arc(p[0], p[1], 1.6, 0, 7); c.fill(); }
  }
  // Circular saw, side view: shoe, blade under a guard, motor, loop handle on top
  function circSaw(c, Q) {
    const Y = "#f2b632";
    shape(c, [Q(-2, 0), Q(50, 0), Q(50, 3), Q(-2, 3)], "#b9c3c8");                       // shoe
    blade(c, Q, 18, 8, 13, 0.1, Math.PI - 0.1);                                           // blade below
    shape(c, smooth([Q(2, 6), Q(4, 20), Q(18, 26), Q(32, 20), Q(34, 6)], 2), "#c9d1d5"); // upper guard
    shape(c, smooth([Q(30, 4), Q(48, 4), Q(52, 12), Q(48, 20), Q(32, 20)], 2), Y);      // motor
    for (let u = 36; u <= 46; u += 4) stroke(c, [Q(u, 8), Q(u, 16)], "#a8781e", 1.3);    // vents
    stroke(c, smooth([Q(14, 24), Q(16, 34), Q(36, 34), Q(40, 22)], 2), "#333", 5);       // handle
    stroke(c, [Q(28, 27), Q(30, 32)], "#d9483b", 2.5);                                    // trigger
    stroke(c, [Q(40, 30), Q(52, 32), Q(62, 26)], "#333", 2);                              // cord
  }
  // Cordless drill standing on its battery: handle up, the barrel across the top, chuck and bit at the front
  function cordless(c, Q) {
    const Y = "#f2b632";
    shape(c, [Q(-2, 0), Q(22, 0), Q(22, 8), Q(-2, 8)], "#333");                           // battery
    shape(c, [Q(4, 8), Q(16, 8), Q(18, 26), Q(8, 26)], Y);                                // handle
    stroke(c, [Q(4, 14), Q(5, 22)], "#333", 3);                                            // grip
    shape(c, smooth([Q(-4, 24), Q(26, 24), Q(30, 30), Q(26, 38), Q(-4, 38)], 1), Y);     // barrel
    for (let u = 16; u <= 24; u += 4) stroke(c, [Q(u, 28), Q(u, 34)], "#a8781e", 1.2);
    stroke(c, [Q(2, 22), Q(4, 26)], "#d9483b", 2.5);                                      // trigger
    shape(c, [Q(-14, 26), Q(-4, 26), Q(-4, 36), Q(-14, 36)], "#3b3b3b");                  // chuck
    stroke(c, [Q(-14, 31), Q(-30, 31)], "#c9d1d5", 2);                                    // bit
  }
  // Plunge router, side view: base plate, clear sub-base, motor, two knobs
  function handRouter(c, Q) {
    const G = "#2b8a4a";
    shape(c, [Q(-4, 0), Q(40, 0), Q(40, 4), Q(-4, 4)], "#333");
    shape(c, [Q(0, 4), Q(36, 4), Q(36, 8), Q(0, 8)], "rgba(200,230,245,.85)");
    stroke(c, [Q(6, 8), Q(6, 24)], "#c9d1d5", 2); stroke(c, [Q(30, 8), Q(30, 24)], "#c9d1d5", 2); // plunge posts
    shape(c, smooth([Q(9, 8), Q(27, 8), Q(28, 34), Q(24, 40), Q(12, 40), Q(8, 34)], 1), G);
    shape(c, [Q(11, 34), Q(25, 34), Q(23, 40), Q(13, 40)], "#1f6a38");
    for (const u of [-6, 42]) { const k = ring(Q, u, 20, 5, 14); shape(c, k, "#333"); }
    stroke(c, [Q(0, 20), Q(8, 20)], "#333", 3); stroke(c, [Q(28, 20), Q(36, 20)], "#333", 3);
  }

  function horse(c, P, x) {
    box(c, P, x, 0.4, 0, 0.12, 0.12, 26, DARK); box(c, P, x, 1.5, 0, 0.12, 0.12, 26, DARK);
    box(c, P, x - 0.05, 0.35, 26, 0.22, 1.3, 4, WOOD);
  }

  const STATIONS = {
    rack: (v, n) => I.sprite("rack" + n, 1, 3, 90, (c, P) => {
      box(c, P, 0, 0, 0, 1, 0.15, 86, DARK); box(c, P, 0, 2.85, 0, 1, 0.15, 86, DARK);
      for (let s = 0; s < 4; s++) box(c, P, 0, 0.15, 6 + s * 22, 1, 2.7, 3, "#8a6440");
      for (let i = 0; i < Math.min(n, 12); i++) {
        const s = i % 4, k = Math.floor(i / 4);
        box(c, P, 0.15 + k * 0.28, 0.2, 9 + s * 22, 0.24, 2.6, 6, "#8f7a5c");
      }
    }),
    scrap: () => I.sprite("scrap2", 1, 1, 56, (c, P) => {
      // a slatted wooden crate full of offcuts sticking up at angles
      box(c, P, 0.12, 0.12, 0, 0.76, 0.76, 4, "#4a3322");
      box(c, P, 0.12, 0.12, 4, 0.76, 0.76, 22, "#9a6a3a", { top: "#3a2818" });
      const pieces = [[0.3, 0.25, -6, "#c9a26a"], [0.55, 0.3, 8, "#b38f62"], [0.45, 0.5, 2, "#d8b27a"], [0.28, 0.55, -9, "#9a7b55"], [0.62, 0.55, 6, "#c08a50"]];
      for (const [x, y, dx, col] of pieces) { const a = P(x, y, 26), b = P(x, y, 48); stroke(c, [a, [b[0] + dx, b[1]]], col, 5); }
      for (const z of [8, 17]) { box(c, P, 0.1, 0.86, z, 0.8, 0.04, 4, "#b98a55", { edge: false }); box(c, P, 0.86, 0.1, z, 0.04, 0.8, 4, "#a07445", { edge: false }); }
      for (const [x, y] of [[0.1, 0.86], [0.86, 0.86], [0.86, 0.1]]) box(c, P, x, y, 0, 0.06, 0.06, 27, "#6b4a2f");
    }),
    glasses: () => I.sprite("glasses", 1, 1, 60, (c, P) => {
      box(c, P, 0.1, 0.1, 0, 0.8, 0.8, 46, "#e0b13a");
      const [x1, y1] = P(0.9, 0.5, 30);
      c.strokeStyle = "#222"; c.lineWidth = 2.5;
      c.beginPath(); c.ellipse(x1 - 9, y1, 6, 5, 0, 0, 7); c.stroke();
      c.beginPath(); c.ellipse(x1 + 5, y1 - 3, 6, 5, 0, 0, 7); c.stroke();
    }),
    jointer: (v) => I.sprite("jointer2" + v, 2, 1, 70, (c, P) => {
      if (v === "hand") { bench(c, P, 2, 1, 34); box(c, P, 0.2, 0.3, 34, 1.6, 0.35, 4, "#c9a26a"); handPlane(c, P, 0.55, 0.45, 38); return; }
      const L = v === "j8" ? 2 : 1.8, G = "#4f7a6c", GD = sh(G, -0.25), cut = L * 0.47;
      box(c, P, 0.35, 0.22, 0, L - 0.7, 0.56, 22, GD);                                    // base cabinet
      box(c, P, 0.5, 0.77, 6, 0.4, 0.02, 12, sh(GD, -0.2), { edge: false });             // chip door
      box(c, P, 0.35, 0.18, 22, L - 0.7, 0.64, 3, sh(G, -0.1));
      box(c, P, 0.0, 0.15, 23, cut, 0.7, 6, G, { top: "#c2ccd1" });                       // infeed table (a little lower)
      box(c, P, cut + L * 0.06, 0.15, 25, L - cut - L * 0.06, 0.7, 6, G, { top: "#cfd8dc" }); // outfeed table
      box(c, P, cut, 0.2, 24, L * 0.06, 0.6, 4, "#222");                                 // cutterhead gap
      // fence along the back, on a carriage, with a tilt knob
      box(c, P, L * 0.3, 0.02, 26, 0.5, 0.12, 6, GD);
      box(c, P, L * 0.12, 0.12, 31, L * 0.76, 0.06, 15, "#c9d1d5");
      { const k = P(L * 0.55, 0.02, 34); c.fillStyle = "#222"; c.beginPath(); c.arc(k[0], k[1], 3.5, 0, 7); c.fill(); }
      // pork chop guard over the cutter
      shape(c, smooth([P(cut + L * 0.03, 0.85, 31), P(cut - 0.25, 0.8, 31), P(cut - 0.35, 0.5, 31), P(cut - 0.2, 0.22, 31), P(cut + L * 0.03, 0.2, 31)], 2), "#f2b632");
      // hand wheel and switch on the front of the base
      const W = up(P, 0.55, 0.78, 12, 36);
      shape(c, ring(W, 0, 0, 5.5, 16), "#c9d1d5", 1.8); stroke(c, [W(0, 0), W(6, 5)], "#333", 1.5);
      box(c, P, L - 0.6, 0.78, 12, 0.22, 0.06, 9, "#333");
      { const g = P(L - 0.52, 0.84, 18), r = P(L - 0.44, 0.84, 15); c.fillStyle = "#3ab54a"; c.beginPath(); c.arc(g[0], g[1], 1.8, 0, 7); c.fill(); c.fillStyle = "#d9483b"; c.beginPath(); c.arc(r[0], r[1], 2.2, 0, 7); c.fill(); }
      if (v === "j8") box(c, P, 1.15, 0.78, 2, 0.35, 0.06, 4, "#d9483b");                // bigger machine: red base stripe
    }),
    planer: (v) => I.sprite("planer" + v, 2, 1, 80, (c, P) => {
      if (v === "hand") { bench(c, P, 2, 1, 34); box(c, P, 0.2, 0.3, 34, 1.6, 0.4, 4, "#c9a26a"); handPlane(c, P, 0.2, 0.5, 38); handPlane(c, P, 1.05, 0.45, 38); return; }
      const helical = v.includes("H"), q = v.includes("Q"), t = v.replace(/[HQ]/g, "");
      if (t === "bench") {
        // a benchtop ("lunchbox") planer: fold-out tables, four posts, the head with a crank on top and a dust port
        const BL = "#3c8dd6", DK = "#2f6fa8";
        bench(c, P, 2, 1, 26, "#7b5a3a");
        box(c, P, 0.08, 0.25, 26, 0.45, 0.5, 3, STEEL); box(c, P, 1.47, 0.25, 26, 0.45, 0.5, 3, STEEL);  // in and out tables
        box(c, P, 0.5, 0.15, 26, 1.0, 0.7, 9, "#55606a");                                // base
        box(c, P, 0.45, 0.2, 35, 1.1, 0.6, 3, "#c9d1d5");                                // bed
        for (const [x, y] of [[0.52, 0.17], [1.42, 0.17], [0.52, 0.77], [1.42, 0.77]]) box(c, P, x, y, 38, 0.07, 0.07, 9, "#c9d3d8");
        box(c, P, 0.45, 0.12, 47, 1.1, 0.76, 13, BL);                                    // head
        box(c, P, 0.5, 0.16, 60, 1.0, 0.68, 3, sh(BL, 0.12));
        box(c, P, 0.7, 0.86, 50, 0.6, 0.02, 4, "#f2b632", { edge: false });              // depth scale
        for (let i = 0; i <= 6; i++) box(c, P, 0.72 + i * 0.09, 0.88, 51, 0.01, 0.01, i % 2 ? 2 : 3, OL, { edge: false });
        for (const x of [0.38, 1.55]) box(c, P, x, 0.35, 50, 0.07, 0.3, 4, "#333");     // carry handles
        box(c, P, 1.2, 0.86, 48, 0.16, 0.04, 8, "#333"); { const r = P(1.27, 0.9, 54); c.fillStyle = "#d9483b"; c.beginPath(); c.arc(r[0], r[1], 2.3, 0, 7); c.fill(); }
        cyl(c, P, 1.15, 0.35, 63, 7, 6, "#8a949a", "#2a2f33");                           // dust port
        // crank handle on top
        const h0 = P(0.75, 0.5, 63), h1 = P(0.75, 0.5, 70), h2 = P(0.98, 0.5, 70), h3 = P(0.98, 0.5, 77);
        stroke(c, [h0, h1, h2], "#c9d1d5", 2.5); stroke(c, [h2, h3], "#d9483b", 4);
        if (helical) box(c, P, 1.55, 0.35, 49, 0.06, 0.3, 8, "#f2b632");
      } else {
        // floor planer: cast stand, bed with roller wings, open throat between posts, head with hand wheel, motor and dust hood
        const BL = "#3c8dd6", DK = "#2f6fa8";
        box(c, P, 0.15, 0.05, 0, 1.7, 0.9, 4, "#1f3f5c");                      // plinth
        box(c, P, 0.25, 0.15, 4, 1.5, 0.7, 26, DK);                            // stand
        box(c, P, 0.4, 0.84, 10, 0.5, 0.02, 12, sh(DK, -0.25), { edge: false }); // stand door
        box(c, P, -0.25, 0.2, 28, 0.4, 0.6, 3, STEEL);                          // infeed wing
        box(c, P, 1.85, 0.2, 28, 0.4, 0.6, 3, STEEL);                           // outfeed wing
        for (const x of [-0.15, 2.1]) box(c, P, x, 0.2, 31, 0.06, 0.6, 2, "#d0d8dd"); // rollers
        box(c, P, 0.1, 0.1, 30, 1.8, 0.8, 6, STEEL);                            // bed
        for (const [x, y] of [[0.15, 0.12], [1.75, 0.12], [0.15, 0.78], [1.75, 0.78]]) box(c, P, x, y, 36, 0.1, 0.1, 10, "#c9d3d8"); // posts
        box(c, P, 0.1, 0.1, 46, 1.8, 0.8, 14, BL);                              // head
        box(c, P, 0.15, 0.15, 60, 1.7, 0.7, 4, sh(BL, 0.12));                   // top cover
        box(c, P, 0.5, 0.88, 48, 0.8, 0.02, 4, "#f2b632", { edge: false });     // depth scale
        for (let i = 0; i <= 8; i++) box(c, P, 0.52 + i * 0.095, 0.9, 49, 0.01, 0.01, i % 2 ? 2 : 3, OL, { edge: false });
        box(c, P, 1.55, 0.88, 47, 0.25, 0.04, 10, "#333");                      // switch box
        const g = P(1.62, 0.93, 54), r = P(1.72, 0.93, 52);
        c.fillStyle = "#3ab54a"; c.beginPath(); c.arc(g[0], g[1], 2.2, 0, 7); c.fill();
        c.fillStyle = "#d9483b"; c.beginPath(); c.arc(r[0], r[1], 2.6, 0, 7); c.fill();
        box(c, P, 1.15, 0.15, 64, 0.6, 0.4, 13, DK);                            // motor
        for (let i = 0; i < 4; i++) box(c, P, 1.2 + i * 0.13, 0.55, 66, 0.04, 0.01, 9, sh(DK, -0.3), { edge: false });
        box(c, P, 0.55, 0.25, 64, 0.4, 0.4, 5, "#8a949a");                      // dust hood
        box(c, P, 0.62, 0.32, 69, 0.26, 0.26, 6, "#b4bec4");                    // dust port
        // hand wheel on the top, with a crank knob
        const w = P(0.35, 0.65, 66);
        c.strokeStyle = OL; c.lineWidth = 4; c.beginPath(); c.ellipse(w[0], w[1], 10, 5, 0, 0, 7); c.stroke();
        c.strokeStyle = "#c9d3d8"; c.lineWidth = 2; c.stroke();
        c.strokeStyle = "#c9d3d8"; c.beginPath(); c.moveTo(w[0] - 9, w[1]); c.lineTo(w[0] + 9, w[1]); c.moveTo(w[0], w[1] - 4.5); c.lineTo(w[0], w[1] + 4.5); c.stroke();
        c.fillStyle = "#d9483b"; c.beginPath(); c.arc(w[0] + 8, w[1] - 7, 2.6, 0, 7); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = "#555"; c.fillRect(w[0] + 7, w[1] - 6, 2, 5);
        if (helical) box(c, P, 1.95, 0.35, 48, 0.08, 0.3, 8, "#f2b632");
      }
      if (q) { box(c, P, -0.45, 0.2, 0, 0.1, 0.1, 30, DARK); box(c, P, -0.45, 0.7, 0, 0.1, 0.1, 30, DARK); box(c, P, -0.5, 0.15, 30, 0.55, 0.7, 4, STEEL); }
    }),
    tablesaw: (v) => I.sprite("tablesaw2" + v, 2, 2, 80, (c, P) => {
      // cabinet saw: base with a dust port, steel top with mitre slots, blade through a red insert, rip fence on its rail
      const B = "#55606a";
      box(c, P, 0.3, 0.3, 0, 1.4, 1.4, 26, B);
      box(c, P, 0.6, 1.7, 3, 0.5, 0.02, 8, "#2a2f33", { edge: false });                 // dust port
      box(c, P, 0.25, 0.25, 26, 1.5, 1.5, 2, sh(B, -0.2));
      box(c, P, 0, 0, 28, 2, 2, 5, STEEL, { top: "#c6ced2" });
      for (const x of [0.55, 1.45]) box(c, P, x, 0, 33, 0.06, 2, 0.5, "#6d777c", { edge: false });  // mitre slots
      shape(c, [P(0.9, 0.6, 33.2), P(1.1, 0.6, 33.2), P(1.1, 1.3, 33.2), P(0.9, 1.3, 33.2)], "#d9483b", 1.4); // throat insert
      box(c, P, 0.985, 0.66, 33, 0.03, 0.58, 1, "#222", { edge: false });                // slot
      // the blade drawn in the y-z plane shows its top above the table
      { const Q = (u, v) => P(1.0, 0.95 + u / 36, 33 + v); const pts = [Q(-17, 0)]; for (let i = 0; i <= 28; i++) { const a = Math.PI * i / 28, r = i % 2 ? 18 : 16; pts.push(Q(-Math.cos(a) * r, Math.sin(a) * r - 8)); } pts.push(Q(17, 0)); shape(c, pts, "#e4e9ec", 1.4); }
      box(c, P, 0, 1.95, 24, 2, 0.08, 6, "#c9d1d5");                                    // fence rail (front)
      box(c, P, 0.2, 0.02, 33, 0.12, 1.96, 9, "#e0b13a", { top: "#2a2a2a" });           // rip fence
      box(c, P, 0.15, 1.9, 27, 0.22, 0.14, 15, "#e0b13a");                              // fence head on the rail
      box(c, P, 1.4, 1.2, 33, 0.14, 0.5, 5, "#9aa7ad"); { const k = P(1.47, 1.6, 40); c.fillStyle = "#d9483b"; c.beginPath(); c.arc(k[0], k[1], 3, 0, 7); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.4; c.stroke(); } // mitre gauge
      // height crank on the front and the switch under the rail
      { const W = up(P, 0.95, 1.7, 14, 36); shape(c, ring(W, 0, 0, 5.5, 16), "#c9d1d5", 1.8); stroke(c, [W(0, 0), W(6, 6)], "#333", 1.5); }
      box(c, P, 1.45, 1.92, 16, 0.26, 0.1, 8, "#333"); { const g = P(1.53, 2.02, 21), r = P(1.63, 2.02, 19); c.fillStyle = "#3ab54a"; c.beginPath(); c.arc(g[0], g[1], 1.8, 0, 7); c.fill(); c.fillStyle = "#d9483b"; c.beginPath(); c.arc(r[0], r[1], 2.4, 0, 7); c.fill(); }
      if (v.includes("g")) { box(c, P, 0.97, 1.05, 33, 0.06, 0.35, 12, "#d9483b"); c.globalAlpha = 0.6; box(c, P, 0.9, 0.6, 45, 0.2, 0.7, 7, "#cfe6f5"); c.globalAlpha = 1; }
      if (v.includes("f")) { box(c, P, 0.45, 1.45, 33, 0.1, 0.1, 24, "#666"); box(c, P, 0.45, 0.95, 57, 0.1, 0.6, 4, "#666"); box(c, P, 0.35, 0.7, 41, 0.5, 0.6, 14, "#e07b22"); for (const y of [0.78, 1.0, 1.22]) { const w = P(0.6, y, 40); c.fillStyle = "#222"; c.beginPath(); c.ellipse(w[0], w[1], 4, 2.5, 0, 0, 7); c.fill(); } }
      box(c, P, 1.9, 1.6, 12, 0.08, 0.35, 12, "#f2c400");                               // push stick on its hook
    }),
    rip: (v) => {
      if (v.startsWith("tablesaw")) return STATIONS.tablesaw(v.slice(8));
      return I.sprite("rip2" + v, 2, 2, 70, (c, P) => {
        horse(c, P, 0.3); horse(c, P, 1.5);
        box(c, P, 0.15, 0.7, 30, 1.7, 0.6, 4, "#c9a26a");
        box(c, P, 0.6, 0.7, 34, 0.9, 0.02, 0.5, "#333", { edge: false });               // pencil line
        if (v === "circ") circSaw(c, up(P, 0.55, 1.1, 34, 36));
        else saw(c, P, 1.0, 1.05, 40, "#c07a3a");
      });
    },
    cross: (v) => {
      if (v.startsWith("mitre")) return STATIONS.mitre(v.slice(5));
      return I.sprite("cross2" + v, 2, 1, 70, (c, P) => {
        bench(c, P, 2, 1, 30, "#7b5a3a");
        box(c, P, 0.2, 0.3, 30, 1.6, 0.35, 4, "#c9a26a");
        box(c, P, 0.3, 0.12, 30, 0.35, 0.1, 6, "#c0c0c0");                              // bench stop
        if (v === "circ") circSaw(c, up(P, 0.75, 0.75, 34, 36));
        else if (v === "backsaw") { const Q = up(P, 0.55, 0.75, 34, 40); shape(c, [Q(0, 0), Q(42, 0), Q(42, 14), Q(0, 14)], "#dfe5e8", 1.6); shape(c, [Q(0, 11), Q(42, 11), Q(42, 15), Q(0, 15)], "#c9a227", 1.6); shape(c, smooth([Q(40, 4), Q(54, 4), Q(58, 12), Q(54, 22), Q(42, 18)], 2), "#c07a3a"); }
        else saw(c, P, 1.1, 0.75, 40, "#c07a3a");
      });
    },
    safety: () => I.sprite("safety3", 1, 1, 96, (c, P) => {
      // a corner safety station: two pegboard panels on posts, a green first-aid sign on top, a yellow and black floor mat
      box(c, P, 0.05, 0.05, 0, 0.9, 0.9, 1, "#f2c400", { edge: false });
      for (let i = 0; i < 6; i++) { const a = P(0.05 + i * 0.15, 0.95, 1), b = P(0.13 + i * 0.15, 0.95, 1), d = P(0.95, 0.05 + i * 0.15, 1), e = P(0.95, 0.13 + i * 0.15, 1); c.strokeStyle = "#222"; c.lineWidth = 3; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.moveTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.stroke(); }
      const PB = "#d9b98a";
      box(c, P, 0.05, 0.05, 2, 0.9, 0.1, 74, PB);                                       // back panel (along x)
      box(c, P, 0.05, 0.15, 2, 0.1, 0.8, 74, PB);                                       // side panel (along y)
      // pegboard holes on the two faces we see
      c.fillStyle = "rgba(90,60,30,.45)";
      for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) { const a = P(0.18 + i * 0.16, 0.15, 10 + j * 7.5), b = P(0.15, 0.24 + i * 0.15, 10 + j * 7.5); c.fillRect(a[0], a[1], 1.4, 1.4); c.fillRect(b[0], b[1], 1.4, 1.4); }
      // header sign: green with a white cross
      box(c, P, 0.03, 0.03, 76, 0.94, 0.14, 14, "#2b8a4a");
      box(c, P, 0.03, 0.17, 76, 0.14, 0.8, 14, "#2b8a4a");
      { const q = P(0.5, 0.17, 83); c.fillStyle = "#fff"; c.fillRect(q[0] - 2, q[1] - 6, 4, 12); c.fillRect(q[0] - 6, q[1] - 2, 12, 4); }
      { const q = P(0.17, 0.57, 83); c.fillStyle = "#fff"; c.fillRect(q[0] - 2, q[1] - 6, 4, 12); c.fillRect(q[0] - 6, q[1] - 2, 12, 4); }
      // safety glasses (two pairs) on hooks: clear wraparound lenses, dark frames
      const glasses = (x, z) => { const g = P(x, 0.16, z); c.fillStyle = "rgba(170,220,250,.85)"; c.strokeStyle = OL; c.lineWidth = 1.6;
        c.beginPath(); c.ellipse(g[0] - 4, g[1], 4.2, 3.2, 0.1, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.ellipse(g[0] + 4, g[1] + 2, 4.2, 3.2, 0.1, 0, 7); c.fill(); c.stroke();
        c.strokeStyle = "#222"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(g[0] - 8, g[1] - 1); c.lineTo(g[0] - 10, g[1] - 4); c.moveTo(g[0] + 8, g[1] + 1); c.lineTo(g[0] + 10, g[1] - 1); c.stroke();
        c.fillStyle = "rgba(255,255,255,.8)"; c.fillRect(g[0] - 5, g[1] - 2, 2, 1); };
      glasses(0.35, 62); glasses(0.72, 62);
      // ear muffs: red cups on a black band
      { const m = P(0.55, 0.16, 42); c.strokeStyle = OL; c.lineWidth = 4; c.beginPath(); c.arc(m[0], m[1] + 2, 7, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); c.strokeStyle = "#333"; c.lineWidth = 2; c.stroke();
        c.fillStyle = "#d9483b"; c.strokeStyle = OL; c.lineWidth = 1.6; for (const dx of [-7, 7]) { c.beginPath(); c.ellipse(m[0] + dx, m[1] + 5, 3.5, 5, 0, 0, 7); c.fill(); c.stroke(); } }
      // dust masks: white cups with a blue strap
      for (const z of [22]) for (const x of [0.32, 0.72]) { const d = P(x, 0.16, z); c.fillStyle = "#f6f3ea"; c.strokeStyle = OL; c.lineWidth = 1.5; c.beginPath(); c.ellipse(d[0], d[1], 4.5, 4, 0, 0, 7); c.fill(); c.stroke(); c.strokeStyle = "#3c8dd6"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(d[0] - 5, d[1] - 1); c.lineTo(d[0] - 7, d[1] - 5); c.stroke(); }
      // face shield hanging on the side panel
      { const f = P(0.16, 0.42, 58); c.fillStyle = "#333"; c.fillRect(f[0] - 6, f[1] - 2, 12, 3); c.fillStyle = "rgba(190,230,255,.7)"; c.strokeStyle = OL; c.lineWidth = 1.4; c.beginPath(); c.roundRect(f[0] - 6, f[1] + 1, 12, 13, 3); c.fill(); c.stroke(); }
      // push sticks (yellow, notched) on the side panel
      for (const [y, col] of [[0.66, "#f2c400"], [0.8, "#2fb37e"]]) { const a = P(0.16, y, 52), b = P(0.16, y, 26); stroke(c, [a, b], col, 3.5); const n = P(0.16, y + 0.04, 27); c.fillStyle = OL; c.fillRect(n[0], n[1] - 3, 3, 3); }
      // a box of foam ear plugs on a little shelf
      box(c, P, 0.16, 0.55, 20, 0.12, 0.38, 2, "#8a6440");
      box(c, P, 0.18, 0.6, 22, 0.1, 0.22, 7, "#e07b22");
      // gloves on the back panel
      { const g = P(0.85, 0.16, 32); c.fillStyle = "#c9a26a"; c.strokeStyle = OL; c.lineWidth = 1.4; c.beginPath(); c.roundRect(g[0] - 3, g[1] - 6, 7, 10, 2); c.fill(); c.stroke(); }
      for (const [x, y] of [[0.05, 0.92], [0.92, 0.05]]) box(c, P, x, y, 0, 0.06, 0.06, 90, "#6b4a2f");
    }),
    dust: (v) => I.sprite("dust3" + v, 1, 1, 130, (c, P) => {
      if (v === "broom") {
        // a hook board on the wall, a push broom standing on its head, and a dustpan
        box(c, P, 0.1, 0.02, 30, 0.8, 0.06, 26, "#c9a06a");
        const a = P(0.45, 0.3, 8), t = P(0.45, 0.12, 78);
        c.lineCap = "round"; c.strokeStyle = OL; c.lineWidth = 6; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(t[0], t[1]); c.stroke();
        c.strokeStyle = "#c9862b"; c.lineWidth = 3; c.stroke();
        box(c, P, 0.15, 0.22, 0, 0.6, 0.16, 4, "#3b2a1e");
        box(c, P, 0.15, 0.22, 4, 0.6, 0.16, 6, "#a8743f");
        box(c, P, 0.55, 0.55, 0, 0.35, 0.3, 3, "#5b636a");
        box(c, P, 0.55, 0.78, 0, 0.35, 0.07, 9, "#5b636a");
        return;
      }
      if (v === "vac") {
        // shop vac: a canister on casters, black lid and motor head, a handle, and the hose wound up with its wand
        for (const [x, y] of [[0.3, 0.35], [0.7, 0.35], [0.3, 0.7], [0.7, 0.7]]) { const w = P(x, y, 1); c.fillStyle = "#222"; c.beginPath(); c.arc(w[0], w[1], 2.5, 0, 7); c.fill(); }
        cyl(c, P, 0.5, 0.52, 3, 15, 30, "#d9483b");
        cyl(c, P, 0.5, 0.52, 33, 16, 5, "#333");
        cyl(c, P, 0.5, 0.52, 38, 11, 7, "#444");
        { const a = P(0.42, 0.52, 45), b = P(0.42, 0.52, 51), d = P(0.58, 0.52, 51), e = P(0.58, 0.52, 45); stroke(c, [a, b, d, e], "#333", 2.5); }
        { const l = P(0.5, 0.9, 14); c.fillStyle = "#fff7e6"; c.fillRect(l[0] - 6, l[1] - 4, 12, 7); c.strokeStyle = OL; c.lineWidth = 1; c.strokeRect(l[0] - 6, l[1] - 4, 12, 7); }
        const h0 = P(0.82, 0.5, 22); stroke(c, smooth([h0, P(1.0, 0.6, 20), P(1.0, 0.9, 6), P(0.7, 1.0, 2), P(0.4, 0.98, 2)], 3), "#555", 4);
        stroke(c, [P(0.15, 0.95, 2), P(0.08, 0.9, 52)], "#c9d1d5", 3); stroke(c, [P(0.15, 0.95, 2), P(0.25, 0.97, 0)], "#333", 4);
        return;
      }
      // an upright cylinder: base point, radius (px), height (px), colours
      const cylL = (x, y, z, r, h, col, top) => {
        const b0 = P(x, y, z), t0 = P(x, y, z + h);
        c.fillStyle = col; c.strokeStyle = OL; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(b0[0] - r, b0[1]); c.lineTo(t0[0] - r, t0[1]); c.ellipse(t0[0], t0[1], r, r / 2, 0, Math.PI, 0, false); c.lineTo(b0[0] + r, b0[1]); c.ellipse(b0[0], b0[1], r, r / 2, 0, 0, Math.PI, false); c.closePath();
        const gr = c.createLinearGradient(b0[0] - r, 0, b0[0] + r, 0); gr.addColorStop(0, I.shade(col, 0.15)); gr.addColorStop(0.45, col); gr.addColorStop(1, I.shade(col, -0.3));
        c.fillStyle = gr; c.fill(); c.stroke();
        c.fillStyle = top || I.shade(col, 0.12); c.beginPath(); c.ellipse(t0[0], t0[1], r, r / 2, 0, 0, 7); c.fill(); c.stroke();
        return t0;
      };
      if (v === "dc") {
        // single-stage collector: a blue blower on a stand, a felt filter bag on top, a clear chip bag below
        box(c, P, 0.1, 0.1, 0, 0.8, 0.8, 5, "#4a4f55");
        cylL(0.5, 0.5, 5, 12, 26, "#c9d6dc");                              // clear chip bag (bottom)
        c.fillStyle = "rgba(200,170,120,.8)"; const cb = P(0.5, 0.5, 8); c.beginPath(); c.ellipse(cb[0], cb[1] - 4, 10, 6, 0, 0, 7); c.fill(); // chips inside
        cylL(0.5, 0.5, 31, 15, 16, "#3c8dd6");                             // blower housing
        box(c, P, 0.72, 0.3, 36, 0.3, 0.3, 8, "#2f6fa8");                 // intake
        cylL(0.5, 0.5, 47, 4, 6, "#9aa7ad");                               // neck
        cylL(0.5, 0.5, 53, 13, 40, "#f2efe6", "#e4dfd0");                  // filter bag (top)
        const band = P(0.5, 0.5, 58); c.strokeStyle = "#555"; c.lineWidth = 2.5; c.beginPath(); c.ellipse(band[0], band[1], 13, 6.5, 0, 0, Math.PI); c.stroke();
        c.strokeStyle = "rgba(120,110,90,.35)"; c.lineWidth = 1.2; for (const dx of [-6, 0, 6]) { const a1 = P(0.5, 0.5, 62), a2 = P(0.5, 0.5, 90); c.beginPath(); c.moveTo(a1[0] + dx, a1[1] + 5); c.lineTo(a2[0] + dx, a2[1] + 5); c.stroke(); }
        return;
      }
      // cyclone: a steel cone over a drum, the orange motor on top
      cylL(0.5, 0.5, 0, 15, 34, "#6d7378");                                 // drum
      const b2 = P(0.5, 0.5, 40), t2 = P(0.5, 0.5, 88);
      const gr = c.createLinearGradient(t2[0] - 20, 0, t2[0] + 20, 0); gr.addColorStop(0, "#f2f5f7"); gr.addColorStop(0.5, "#d3dbe0"); gr.addColorStop(1, "#98a4ab");
      c.fillStyle = gr; c.strokeStyle = OL; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(b2[0] - 5, b2[1]); c.lineTo(t2[0] - 18, t2[1]); c.lineTo(t2[0] + 18, t2[1]); c.lineTo(b2[0] + 5, b2[1]); c.closePath(); c.fill(); c.stroke();
      cylL(0.5, 0.5, 34, 5, 6, "#9aa7ad");
      cylL(0.5, 0.5, 88, 18, 12, "#c9d2d8");
      cylL(0.5, 0.5, 100, 11, 16, "#e07b22");
    }),
    dry: () => I.sprite("dry", 1, 1.4, 70, (c, P) => {
      box(c, P, 0.05, 0.05, 0, 0.12, 0.12, 60, DARK); box(c, P, 0.05, 1.23, 0, 0.12, 0.12, 60, DARK);
      box(c, P, 0.8, 0.05, 0, 0.12, 0.12, 60, DARK); box(c, P, 0.8, 1.23, 0, 0.12, 0.12, 60, DARK);
      for (let s = 0; s < 3; s++) {
        box(c, P, 0.1, 0.1, 6 + s * 18, 0.8, 1.2, 3, "#8a6440");
        for (const y of [0.25, 0.65, 1.05]) box(c, P, 0.15, y, 9 + s * 18, 0.7, 0.08, 3, "#c9a26a");
      }
    }),
    layout: () => I.sprite("layout2", 2, 1, 56, (c, P) => {
      bench(c, P, 2, 1, 34, "#a8784a");
      box(c, P, 0.15, 0.3, 34, 1.7, 0.35, 3, "#d8b27a");                                // a board to mark
      // tape measure: yellow case, the blade pulled out along the board with tick marks
      box(c, P, 0.55, 0.36, 37, 1.1, 0.1, 0.6, "#f2d23a", { edge: false });
      for (let i = 0; i <= 11; i++) { const a = P(0.57 + i * 0.09, 0.36, 37.6), b = P(0.57 + i * 0.09, 0.36 + (i % 4 ? 0.04 : 0.07), 37.6); c.strokeStyle = "#222"; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      box(c, P, 1.65, 0.33, 37, 0.04, 0.14, 2, "#9aa7ad");                              // the hook on the end
      box(c, P, 0.25, 0.3, 37, 0.32, 0.3, 10, "#f2c400");
      { const k = P(0.41, 0.6, 42); c.fillStyle = "#333"; c.beginPath(); c.arc(k[0], k[1], 3, 0, 7); c.fill(); }
      // combination square: steel blade with a cast head
      box(c, P, 1.0, 0.75, 34, 0.75, 0.07, 1, "#d6dde0"); box(c, P, 1.0, 0.68, 34, 0.12, 0.22, 5, "#3c6e8f");
      // speed square: a red triangle lying flat
      shape(c, [P(0.2, 0.72, 34.5), P(0.6, 0.72, 34.5), P(0.2, 0.95, 34.5)], "#d9483b", 1.6);
      shape(c, [P(0.27, 0.77, 34.6), P(0.42, 0.77, 34.6), P(0.27, 0.86, 34.6)], "#a8784a", 1);
      // a pencil
      stroke(c, [P(0.75, 0.85, 35), P(0.95, 0.9, 35)], "#f2c400", 2.5);
      stroke(c, [P(0.95, 0.9, 35), P(1.0, 0.91, 35)], "#e8c9a0", 1.5);
    }),
    mitre: (v) => I.sprite("mitre2" + (v || ""), 2, 1, 86, (c, P) => {
      bench(c, P, 2, 1, 30, "#7b5a3a");
      // a flat face across the board (the y-z plane at a given x): blade, motor cap and handle are drawn in it
      const yz = (x, y, z, fn) => { const o = P(x, y, z), e = P(x, y + 1, z); const dx = e[0] - o[0], dy = e[1] - o[1], l = Math.hypot(dx, dy); c.save(); c.translate(o[0], o[1]); c.transform(dx / l, dy / l, 0, 1, 0, 0); fn(); c.restore(); };
      const disc = (cx, cy, z, r, col) => { c.beginPath(); for (let i = 0; i <= 32; i++) { const a = i / 32 * Math.PI * 2, q = P(cx + r * Math.cos(a), cy + r * Math.sin(a), z); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.fillStyle = col; c.fill(); c.strokeStyle = OL; c.lineWidth = 2; c.stroke(); };
      // side wings and the base
      box(c, P, 0.08, 0.2, 30, 0.42, 0.6, 3, "#7d878c"); box(c, P, 1.5, 0.2, 30, 0.42, 0.6, 3, "#7d878c");
      box(c, P, 0.45, 0.12, 30, 1.1, 0.78, 5, "#4a5257");
      // round turntable with the blade slot and an angle scale
      disc(1.0, 0.52, 35, 0.4, "#aeb8bd");
      { const a = P(1.0, 0.3, 35), b = P(1.0, 0.92, 35); c.strokeStyle = "#2a2f33"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      for (let i = -3; i <= 3; i++) { const t = i * 0.22, q = P(1.0 + 0.36 * Math.sin(t), 0.52 + 0.36 * Math.cos(t), 35), r = P(1.0 + 0.4 * Math.sin(t), 0.52 + 0.4 * Math.cos(t), 35); c.strokeStyle = "#2a2f33"; c.lineWidth = 1; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(r[0], r[1]); c.stroke(); }
      box(c, P, 0.93, 0.9, 30, 0.14, 0.14, 6, "#e0b13a"); // the angle lock knob in front
      // fence: two steel plates at the back, a gap for the blade
      box(c, P, 0.3, 0.16, 35, 0.6, 0.07, 9, "#c9d1d5"); box(c, P, 1.1, 0.16, 35, 0.6, 0.07, 9, "#c9d1d5");
      // pivot post at the back
      box(c, P, 0.92, 0.0, 35, 0.16, 0.14, 24, "#3b4247");
      // the arm reaches forward from the post
      box(c, P, 0.94, 0.04, 56, 0.12, 0.34, 7, "#3b4247");
      // blade: steel disc with teeth, the top half under a red guard
      yz(1.0, 0.5, 50, () => {
        c.fillStyle = "#e4e9ec"; c.beginPath();
        for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = i % 2 ? 15 : 17.5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        c.closePath(); c.fill(); c.strokeStyle = OL; c.lineWidth = 1.6; c.stroke();
        c.strokeStyle = "#b5bec3"; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.stroke();
        c.fillStyle = "#59636a"; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill();
        // clear lower guard
        c.fillStyle = "rgba(190,230,255,.35)"; c.beginPath(); c.arc(0, 0, 19, 0.15, Math.PI - 0.15); c.closePath(); c.fill();
        // red upper guard
        c.fillStyle = "#d9483b"; c.beginPath(); c.arc(0, 0, 20, Math.PI, Math.PI * 2); c.lineTo(20, 2); c.lineTo(-20, 2); c.closePath(); c.fill(); c.strokeStyle = OL; c.lineWidth = 2.2; c.stroke();
        c.fillStyle = "#b8362b"; c.beginPath(); c.arc(0, 0, 20, Math.PI * 1.55, Math.PI * 2); c.lineTo(20, 2); c.lineTo(5, 2); c.closePath(); c.fill();
      });
      // motor on the right side of the blade, with a round vented end cap
      box(c, P, 1.04, 0.36, 43, 0.3, 0.28, 15, "#d9483b");
      yz(1.34, 0.5, 50, () => {
        c.fillStyle = "#3b4247"; c.beginPath(); c.arc(0, 0, 8.5, 0, 7); c.fill(); c.strokeStyle = OL; c.lineWidth = 2; c.stroke();
        c.strokeStyle = "#8a959b"; c.lineWidth = 1.2; for (const k of [-4, 0, 4]) { c.beginPath(); c.moveTo(k - 2, -5); c.lineTo(k - 2, 5); c.stroke(); }
      });
      // D handle on top with a trigger
      yz(1.0, 0.5, 50, () => {
        c.lineCap = "round"; c.lineJoin = "round";
        const path = () => { c.beginPath(); c.moveTo(-2, -19); c.lineTo(4, -31); c.lineTo(20, -30); c.lineTo(22, -18); };
        path(); c.strokeStyle = OL; c.lineWidth = 8; c.stroke();
        path(); c.strokeStyle = "#2b2b2b"; c.lineWidth = 5; c.stroke();
        c.fillStyle = "#e0b13a"; c.fillRect(10, -29, 5, 4);
      });
      if (v === "S") { box(c, P, 0.14, 0.18, 33, 0.14, 0.24, 10, "#d9483b"); box(c, P, 0.14, 0.16, 43, 0.14, 0.04, 2, "#e0b13a"); }
    }),
    assembly: (v) => I.sprite("assembly" + v, 2, 2, 60, (c, P) => {
      bench(c, P, 2, 2, 30, "#8a6440");
      box(c, P, 0.1, 0.2, 30, 0.12, 1.6, 10, "#d9483b"); box(c, P, 1.75, 0.2, 30, 0.12, 1.6, 10, "#d9483b");
      if (v.includes("J")) { box(c, P, 0.3, 0.15, 30, 1.4, 0.1, 6, "#3aa55a"); box(c, P, 0.3, 1.75, 30, 1.4, 0.1, 6, "#3aa55a"); }
      const t = v.replace("J", "");
      if (t !== "hand") box(c, P, 1.5, 1.6, 30, 0.35, 0.25, 12, t === "brad" ? "#2b8a4a" : "#e0b13a");
      else { box(c, P, 1.5, 1.6, 30, 0.5, 0.1, 3, "#888"); box(c, P, 1.5, 1.55, 30, 0.1, 0.2, 7, "#555"); }
    })
  };

  // Fort palisade: one tile of logs along y at x = 10
  const OL = I.OL;
  function log(c, P, x, y, h, r) {
    const b = P(x, y, 0), t = P(x, y, h);
    c.fillStyle = "#a5703f"; c.fillRect(b[0] - r, t[1], r * 2, b[1] - t[1]);
    c.fillStyle = "#7d522b"; c.fillRect(b[0] + 2, t[1], r - 2, b[1] - t[1]);
    c.beginPath(); c.ellipse(b[0], b[1], r, r / 2, 0, 0, Math.PI); c.fillStyle = "#8a5d33"; c.fill();
    c.fillStyle = "#f2c88a"; c.beginPath(); c.moveTo(t[0] - r, t[1]); c.lineTo(t[0], t[1] - r * 1.5); c.lineTo(t[0] + r, t[1]); c.closePath(); c.fill();
    c.strokeStyle = OL; c.lineWidth = 2.4; c.lineJoin = "round"; c.beginPath();
    c.moveTo(b[0] - r, b[1]); c.lineTo(t[0] - r, t[1]); c.lineTo(t[0], t[1] - r * 1.5); c.lineTo(t[0] + r, t[1]); c.lineTo(b[0] + r, b[1]);
    c.ellipse(b[0], b[1], r, r / 2, 0, 0, Math.PI); c.stroke();
  }
  const pal = () => I.sprite("pal", 1, 1, 70, (c, P) => {
    for (let i = 0; i < 4; i++) log(c, P, 0.15, i * 0.25 + 0.12, 44 + (i % 2) * 6, 8);
  });
  const gatePost = () => I.sprite("gpost", 1, 1, 90, (c, P) => log(c, P, 0.2, 0.2, 60, 10));

  // Defenses. Quality bucket g / o / p changes gaps and tilt.
  const SPEC = { pine: "#e3c08a", cedar: "#cf8a62", oak: "#b98a52", maple: "#e8d2a0" };
  function wall(species, bucket, layer) {
    return I.sprite("wall" + species + bucket + layer, 1, 2, 70, (c, P) => {
      const col = SPEC[species], gap = bucket === "g" ? 0 : bucket === "o" ? 3 : 7;
      const x = 0.1 + layer * 0.32;
      box(c, P, x, 0.05, 0, 0.14, 0.14, 56, sh(col, -0.35)); box(c, P, x, 1.81, 0, 0.14, 0.14, 56, sh(col, -0.35));
      for (let k = 0; k < 5; k++) {
        const z = 3 + k * (11 + gap), tilt = bucket === "p" && k % 2 ? 0.09 : 0;
        if (z > 52) break;
        box(c, P, x + 0.14 + tilt, 0.02, z, 0.1, 1.96, 10, k % 2 ? col : sh(col, -0.1));
      }
    });
  }
  // Braced post: a thick upright post standing in front of the wall's middle, taller than the wall, with iron straps,
  // and two kickers down to the ground on each side, so it reads as a post, not another wall
  function brace(species) {
    return I.sprite("brace2" + species, 2, 2, 80, (c, P) => {
      const col = sh(SPEC[species], -0.1), dk = sh(SPEC[species], -0.35);
      const kick = (a, b) => {
        c.lineCap = "round"; c.strokeStyle = OL; c.lineWidth = 9; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        c.strokeStyle = col; c.lineWidth = 5; c.stroke();
      };
      kick(P(1.12, 0.92, 46), P(1.12, 0.12, 0));
      box(c, P, 0.98, 0.86, 0, 0.3, 0.3, 66, col);                 // post
      box(c, P, 0.95, 0.83, 66, 0.36, 0.36, 5, dk);                 // cap
      for (const z of [14, 50]) box(c, P, 0.975, 0.855, z, 0.31, 0.31, 4, "#5d6870", { edge: false });  // iron straps
      kick(P(1.14, 1.18, 46), P(1.14, 1.92, 0));
      const q = P(1.28, 1.0, 32); c.fillStyle = "#3b4146"; c.beginPath(); c.arc(q[0], q[1], 2, 0, 7); c.fill();  // bolt
    });
  }
  function catapultBase(species) {
    return I.sprite("cat" + species, 2, 2, 50, (c, P) => {
      const col = SPEC[species];
      box(c, P, 0.2, 0.3, 0, 1.6, 0.18, 10, sh(col, -0.2)); box(c, P, 0.2, 1.5, 0, 1.6, 0.18, 10, sh(col, -0.2));
      box(c, P, 0.2, 0.3, 10, 0.18, 1.38, 8, col); box(c, P, 1.62, 0.3, 10, 0.18, 1.38, 8, col);
      box(c, P, 0.9, 0.35, 10, 0.18, 0.18, 30, sh(col, -0.1)); box(c, P, 0.9, 1.45, 10, 0.18, 0.18, 30, sh(col, -0.1));
      [[0.2, 0.25], [1.7, 0.25], [0.2, 1.6], [1.7, 1.6]].forEach(([x, y]) => {
        const q = P(x, y, 6); c.fillStyle = "#4a3422"; c.beginPath(); c.ellipse(q[0], q[1], 7, 4, 0, 0, 7); c.fill();
      });
    });
  }

  // Characters drawn each frame: big-headed, outlined
  function blob(c, fill, lw) { c.fillStyle = fill; c.fill(); c.strokeStyle = OL; c.lineWidth = lw || 2.4; c.stroke(); }
  // The student: drawn each frame (a few simple shapes), arms swing as you walk and hold the board up when carrying
  function person(ctx, sx, sy, o) {
    const w = o.walk || 0, s = Math.sin(w) * 4, bob = o.walk ? Math.abs(Math.sin(w)) * 2 : 0, f = o.face || 1, SK = "#ffd1a8", SKD = "#f0b088";
    const sh = o.shirt || "#2fb37e", ap = o.apron || "#f29c38", carry = !!o.carry, HAIR = "#6b3a1e";
    ctx.save(); ctx.translate(sx, sy); ctx.scale(0.92 * f, 0.92);
    ctx.fillStyle = "rgba(60,30,10,.28)"; ctx.beginPath(); ctx.ellipse(0, 0, 16, 6, 0, 0, 7); ctx.fill();
    // legs (jeans with a seam and a cuff) and shoes (a pale sole and a toe cap)
    const leg = (x, col, shoe) => {
      ctx.beginPath(); ctx.roundRect(x, -18, 7, 16, 3); blob(ctx, col);
      ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 4.5, -16); ctx.lineTo(x + 4.5, -6); ctx.stroke();
      ctx.fillStyle = I.shade(col, -0.2); ctx.fillRect(x + 1, -7, 5.5, 2.5);
      ctx.beginPath(); ctx.roundRect(x - 2, -5, 11, 6, 3); blob(ctx, shoe, 2);
      ctx.fillStyle = "#e8dcc8"; ctx.fillRect(x - 1, -1.2, 9, 1.6);
      ctx.fillStyle = "rgba(255,255,255,.3)"; ctx.beginPath(); ctx.ellipse(x + 6, -3.5, 2, 1.2, 0, 0, 7); ctx.fill();
    };
    leg(-9 + s * .4, "#34508e", "#3b2a1e"); leg(2 - s * .4, "#3d5a9e", "#4a3526");
    // an arm: sleeve with a cuff, then a hand with a thumb
    const arm = (x, ang, col) => {
      ctx.save(); ctx.translate(x, -35 - bob); ctx.rotate(ang);
      ctx.beginPath(); ctx.roundRect(-3.5, -2, 7, 16, 3.5); blob(ctx, col, 2);
      ctx.fillStyle = I.shade(col, -0.18); ctx.fillRect(-3, 10, 6, 3);
      ctx.beginPath(); ctx.arc(0, 16, 4, 0, 7); blob(ctx, SK, 2);
      ctx.beginPath(); ctx.ellipse(3.2, 14.5, 1.8, 2.6, -0.4, 0, 7); blob(ctx, SK, 1.4);
      ctx.restore();
    };
    arm(-9, carry ? -1.2 : -s * 0.09, I.shade(sh, -0.25));
    // body: shirt with a dark side and a collar
    const by = -40 - bob;
    ctx.beginPath(); ctx.roundRect(-12, by, 24, 26, 9); blob(ctx, sh);
    ctx.save(); ctx.clip(); ctx.fillStyle = I.shade(sh, -0.18); ctx.fillRect(-12, by, 7, 26); ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.beginPath(); ctx.roundRect(5, by + 3, 4, 16, 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, by + 1); ctx.lineTo(0, by + 6); ctx.lineTo(6, by + 1); blob(ctx, I.shade(sh, 0.18), 1.6);
    // apron: straps over the shoulders, a bib, a waist tie, a pocket with a pencil and a tape
    ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-5, by + 6); ctx.lineTo(-8, by + 1); ctx.moveTo(6, by + 6); ctx.lineTo(8, by + 1); ctx.stroke();
    ctx.strokeStyle = ap; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-7, by + 6, 15, 20, 4); blob(ctx, ap);
    ctx.fillStyle = I.shade(ap, -0.2); ctx.fillRect(-11.5, by + 13, 23, 3); ctx.strokeStyle = OL; ctx.lineWidth = 1.2; ctx.strokeRect(-11.5, by + 13, 23, 3);
    ctx.beginPath(); ctx.moveTo(-11, by + 15); ctx.lineTo(-15, by + 21); ctx.moveTo(-11, by + 15); ctx.lineTo(-13, by + 22); ctx.strokeStyle = I.shade(ap, -0.2); ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#f2c400"; ctx.fillRect(1, by + 15, 2, 6); ctx.fillStyle = "#ffb3a8"; ctx.fillRect(1, by + 14, 2, 1.5);
    ctx.beginPath(); ctx.roundRect(-5, by + 18, 11, 7, 2); blob(ctx, I.shade(ap, -0.1), 1.4);
    ctx.beginPath(); ctx.roundRect(-4, by + 16, 5, 5, 1.5); blob(ctx, "#f2c400", 1.2); ctx.fillStyle = OL; ctx.fillRect(-2.5, by + 17.5, 2, 2);
    // front arm
    arm(9, carry ? -1.35 : s * 0.09, sh);
    // head: neck, ear, two-tone face, nose, cheek
    const hy = -57 - bob;
    ctx.fillStyle = SKD; ctx.fillRect(-4, hy + 12, 8, 6);
    ctx.beginPath(); ctx.arc(0, hy, 15, 0, 7); blob(ctx, SK);
    ctx.save(); ctx.beginPath(); ctx.arc(0, hy, 13.8, 0, 7); ctx.clip(); ctx.fillStyle = SKD; ctx.beginPath(); ctx.ellipse(-12, hy + 4, 9, 16, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(-9, hy + 3, 4.2, 0, 7); blob(ctx, SK, 2);
    ctx.strokeStyle = "rgba(160,80,50,.6)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(-9, hy + 3, 2, 0.8, 4.4); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(2, hy - 7, 4.5, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,120,110,.45)"; ctx.beginPath(); ctx.ellipse(8, hy + 6, 4, 2.6, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(13, hy + 1); ctx.quadraticCurveTo(17.5, hy + 4, 13.5, hy + 6); blob(ctx, SK, 1.6);
    // hair with a fringe and a few strands
    ctx.beginPath(); ctx.moveTo(-15, hy + 1); ctx.arc(0, hy - 2, 15, Math.PI * 1.02, Math.PI * 1.98); ctx.quadraticCurveTo(10, hy - 6, 4, hy - 4); ctx.quadraticCurveTo(-2, hy - 9, -8, hy - 3); ctx.quadraticCurveTo(-11, hy - 2, -12, hy + 4); ctx.quadraticCurveTo(-14, hy + 3, -15, hy + 1); ctx.closePath(); blob(ctx, HAIR);
    ctx.strokeStyle = "rgba(30,15,5,.45)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-9, hy - 12); ctx.quadraticCurveTo(-4, hy - 10, -2, hy - 6); ctx.moveTo(-2, hy - 15); ctx.quadraticCurveTo(4, hy - 12, 6, hy - 6); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.2)"; ctx.beginPath(); ctx.ellipse(-3, hy - 12, 6, 2.5, -0.2, 0, 7); ctx.fill();
    // eye with a shine, brow and smile
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(6, hy + 2, 4, 5, 0, 0, 7); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#4a2c18"; ctx.beginPath(); ctx.arc(7, hy + 3, 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(7.3, hy + 3.2, 1.4, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(7, hy + 1.3, 1.3, 1.3);
    ctx.strokeStyle = HAIR; ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(3, hy - 5); ctx.quadraticCurveTo(6, hy - 6.5, 9.5, hy - 4.5); ctx.stroke(); ctx.lineCap = "butt";
    if (o.glasses) { ctx.fillStyle = "rgba(143,211,255,.35)"; ctx.strokeStyle = "#0f8fd6"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(0, hy - 3, 12, 9, 3); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(-13, hy - 2); ctx.stroke(); ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(3, hy); ctx.lineTo(5, hy - 1.5); ctx.stroke(); }
    ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(5, hy + 9, 4, 0.2, 2.4); ctx.stroke();
    const bob2 = bob; { const bob = bob2 + 3; // hats sit on the bigger head
    if (o.hat === "hatHard") { ctx.beginPath(); ctx.ellipse(0, -62 - bob, 19, 5, 0, 0, 7); blob(ctx, o.hatCol); ctx.beginPath(); ctx.arc(0, -63 - bob, 14, Math.PI, 0); ctx.closePath(); blob(ctx, o.hatCol); ctx.beginPath(); ctx.roundRect(-2, -78 - bob, 4, 14, 2); blob(ctx, o.hatCol, 1.5); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.ellipse(6, -70 - bob, 4, 2, -0.5, 0, 7); ctx.fill(); }
    if (o.hat === "hatCap") { ctx.beginPath(); ctx.arc(0, -60 - bob, 14, Math.PI, 0); ctx.closePath(); blob(ctx, o.hatCol); ctx.beginPath(); ctx.ellipse(14, -61 - bob, 10, 3.5, 0, 0, 7); blob(ctx, o.hatCol); ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(0, -74 - bob, 2, 0, 7); ctx.fill(); }
    if (o.hat === "hatBand") { ctx.beginPath(); ctx.arc(0, -58 - bob, 15, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); blob(ctx, o.hatCol); ctx.beginPath(); ctx.moveTo(-13, -60 - bob); ctx.lineTo(-22, -54 - bob); ctx.lineTo(-17, -50 - bob); ctx.closePath(); blob(ctx, o.hatCol, 1.5); ctx.fillStyle = "#fff"; [-6, 2, 9].forEach(x => { ctx.beginPath(); ctx.arc(x, -66 - bob, 1.5, 0, 7); ctx.fill(); }); }
    if (o.muffs) { ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-5, -54 - bob, 16, Math.PI * 1.2, Math.PI * 1.9); ctx.stroke(); ctx.beginPath(); ctx.ellipse(-9, -52 - bob, 5, 7, 0, 0, 7); blob(ctx, "#d9483b", 2); ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.ellipse(-10, -55 - bob, 1.6, 3, 0, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  }
  // A waving fort flag on a pole top (t: time for the wave)
  function flag(ctx, sx, sy, col, t) {
    ctx.save(); ctx.translate(sx, sy); ctx.strokeStyle = OL; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    const w = k => Math.sin(t * 5 + k) * 3;
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.quadraticCurveTo(10, -38 + w(0), 22, -33 + w(1)); ctx.lineTo(22, -21 + w(1)); ctx.quadraticCurveTo(10, -26 + w(0), 0, -22); ctx.closePath(); blob(ctx, col, 2);
    ctx.restore();
  }
  function raider(ctx, sx, sy, r, t) {
    // shield raiders carry a big shield in front (bolts bounce off); runners are small and quick, in a leather cap
    const SH = r.type === "shield", RUN = r.type === "runner";
    const k = r.big ? 1.08 : RUN ? 0.7 : 0.8, sw = Math.sin(r.walk) * (RUN ? 6 : 4), bob = Math.abs(Math.sin(r.walk)) * 2;
    const TU = r.big ? "#9b4bd1" : SH ? "#3f7fd6" : RUN ? "#4fae4a" : "#ef5a4a", SK = "#ffd1a8", SKD = "#efb48c", BEARD = r.big ? "#5a3a20" : "#d9792e", FUR = "#c9a37a";
    ctx.save(); ctx.translate(sx, sy); ctx.scale(r.flee ? -k : k, k);
    ctx.fillStyle = "rgba(60,30,10,.25)"; ctx.beginPath(); ctx.ellipse(0, 0, 17, 6, 0, 0, 7); ctx.fill();
    // healers glow green on the ground
    if (r.trait === "heal") { const g = 0.6 + Math.sin(t * 4 + (r.id || 0)) * 0.25; ctx.fillStyle = `rgba(200,255,190,${(g * 0.45).toFixed(2)})`; ctx.strokeStyle = `rgba(230,255,220,${g.toFixed(2)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, -1, 22, 8, 0, 0, 7); ctx.fill(); ctx.stroke(); }
    // legs with wrapped shins and fur-topped boots
    const leg = (x, col) => {
      ctx.beginPath(); ctx.roundRect(x, -15, 8, 14, 3); blob(ctx, col);
      ctx.strokeStyle = "rgba(255,240,210,.45)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 1, -12); ctx.lineTo(x + 7, -10); ctx.moveTo(x + 1, -9); ctx.lineTo(x + 7, -7); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(x - 2, -6, 12, 7, 3); blob(ctx, "#3b2414", 2);
      ctx.beginPath(); ctx.roundRect(x - 1.5, -8, 11, 3.5, 1.5); blob(ctx, FUR, 1.4);
    };
    leg(-10 + sw * .4, "#5a3b22"); leg(2 - sw * .4, "#4a2f1a");
    // round shield on the back arm: planks, an iron rim and a boss
    if (!RUN && !SH) { ctx.save(); ctx.translate(11, -30 - bob);
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); blob(ctx, "#b07a46");
    ctx.save(); ctx.clip(); ctx.fillStyle = TU; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 12, -0.6, 0.9); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 12, 2.5, 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(60,30,10,.5)"; ctx.lineWidth = 1; ctx.beginPath(); [-6, 0, 6].forEach(x => { ctx.moveTo(x, -12); ctx.lineTo(x, 12); }); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = OL; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.stroke(); ctx.strokeStyle = "#9aa6ac"; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); blob(ctx, "#c9d4da", 1.6); ctx.fillStyle = "#fff"; ctx.fillRect(-1.5, -2, 1.5, 1.5);
    ctx.restore(); }
    // tunic: a dark side, a stripe at the hem, a belt with a buckle, a fur collar
    const ty = -27 - bob;
    ctx.beginPath(); ctx.ellipse(0, ty, 17, 15, 0, 0, 7); blob(ctx, TU);
    ctx.save(); ctx.clip();
    ctx.fillStyle = I.shade(TU, -0.2); ctx.fillRect(9, ty - 15, 8, 30);
    ctx.fillStyle = I.shade(TU, -0.35); ctx.beginPath(); for (let x = -17; x <= 17; x += 5) { ctx.lineTo(x, ty + 9); ctx.lineTo(x + 2.5, ty + 12); } ctx.lineTo(17, ty + 16); ctx.lineTo(-17, ty + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.ellipse(-6, ty - 6, 5, 7, -0.3, 0, 7); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.rect(-16, ty, 32, 5); blob(ctx, "#7a4a24", 2);
    ctx.beginPath(); ctx.roundRect(-8, ty - 1, 7, 7, 1.5); blob(ctx, "#f2c400", 1.6); ctx.fillStyle = "#7a4a24"; ctx.fillRect(-6, ty + 1, 3, 3);
    if (r.trait === "armour") {
      // an iron breastplate with a shine and rivets
      ctx.beginPath(); ctx.moveTo(-14, ty - 10); ctx.quadraticCurveTo(0, ty - 15, 14, ty - 10); ctx.lineTo(12, ty + 4); ctx.quadraticCurveTo(0, ty + 9, -12, ty + 4); ctx.closePath(); blob(ctx, "#a9b4ba", 2);
      ctx.fillStyle = "#7d8a91"; ctx.beginPath(); ctx.moveTo(5, ty - 12); ctx.lineTo(14, ty - 10); ctx.lineTo(12, ty + 4); ctx.lineTo(5, ty + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.ellipse(-6, ty - 5, 3, 6, -0.3, 0, 7); ctx.fill();
      ctx.fillStyle = OL; [[-10, ty - 8], [10, ty - 8], [-9, ty + 2], [9, ty + 2]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 1.1, 0, 7); ctx.fill(); });
    }
    ctx.beginPath(); ctx.ellipse(0, ty - 12, 13, 5, 0, 0, 7); blob(ctx, FUR, 2);
    ctx.strokeStyle = "rgba(90,60,30,.55)"; ctx.lineWidth = 1.2; ctx.beginPath(); [-8, -3, 2, 7].forEach(x => { ctx.moveTo(x, ty - 15); ctx.lineTo(x + 1.5, ty - 9); }); ctx.stroke();
    // head: two-tone face, nose, angry eyes, beard with a braid
    const hy = -50 - bob;
    ctx.beginPath(); ctx.arc(0, hy, 14, 0, 7); blob(ctx, SK);
    ctx.save(); ctx.beginPath(); ctx.arc(0, hy, 12.8, 0, 7); ctx.clip(); ctx.fillStyle = SKD; ctx.beginPath(); ctx.ellipse(12, hy, 8, 16, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(-12, hy + 2); ctx.quadraticCurveTo(-13, hy + 16, -2, hy + 18); ctx.quadraticCurveTo(10, hy + 18, 12, hy + 2); ctx.quadraticCurveTo(6, hy + 7, -1, hy + 6); ctx.quadraticCurveTo(-7, hy + 7, -12, hy + 2); ctx.closePath(); blob(ctx, BEARD, 2);
    ctx.beginPath(); ctx.roundRect(-3, hy + 15, 5, 9, 2.5); blob(ctx, BEARD, 1.6); ctx.beginPath(); ctx.arc(-0.5, hy + 25, 2, 0, 7); blob(ctx, "#c9d4da", 1.2);
    ctx.strokeStyle = "rgba(60,25,5,.4)"; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-7, hy + 9); ctx.lineTo(-6, hy + 14); ctx.moveTo(5, hy + 9); ctx.lineTo(4, hy + 14); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(-6, hy - 2, 3.4, 3, 0, 0, 7); ctx.ellipse(4, hy - 2, 3.4, 3, 0, 0, 7); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(-5.4, hy - 1.6, 1.8, 0, 7); ctx.arc(4.6, hy - 1.6, 1.8, 0, 7); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = OL; ctx.beginPath(); ctx.moveTo(-10, hy - 6); ctx.lineTo(-3, hy - 3.5); ctx.moveTo(8, hy - 6); ctx.lineTo(1, hy - 3.5); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-2, hy + 3, 3, 2.6, 0, 0, 7); blob(ctx, "#f5a98a", 1.6);
    ctx.beginPath(); ctx.strokeStyle = OL; ctx.lineWidth = 2.2; if (r.flee) ctx.arc(-1, hy + 10, 3.5, 0, Math.PI * 2); else ctx.arc(-1, hy + 12, 4, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    // helmet: dome with a dark side, a riveted band, a nose guard, horns with rings
    const horn = d => { ctx.beginPath(); ctx.moveTo(15 * d, hy - 6); ctx.quadraticCurveTo(25 * d, hy - 10, 22 * d, hy - 22); ctx.quadraticCurveTo(17 * d, hy - 14, 10 * d, hy - 13); ctx.closePath(); blob(ctx, "#fff3d6", 2);
      ctx.strokeStyle = "rgba(140,110,70,.6)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(18 * d, hy - 9); ctx.lineTo(20 * d, hy - 13); ctx.moveTo(20 * d, hy - 14); ctx.lineTo(21.5 * d, hy - 17); ctx.stroke(); };
    if (RUN) {
      // leather cap with a feather
      ctx.beginPath(); ctx.arc(0, hy - 3, 14.5, Math.PI, 0); ctx.closePath(); blob(ctx, "#8a5a30");
      ctx.beginPath(); ctx.rect(-15, hy - 5, 30, 4); blob(ctx, "#6b4422", 1.8);
      ctx.beginPath(); ctx.moveTo(8, hy - 12); ctx.quadraticCurveTo(22, hy - 26, 26, hy - 20); ctx.quadraticCurveTo(18, hy - 16, 8, hy - 10); ctx.closePath(); blob(ctx, "#ffd166", 1.6);
    } else {
    horn(-1); horn(1);
    ctx.beginPath(); ctx.arc(0, hy - 3, 15, Math.PI, 0); ctx.closePath(); blob(ctx, "#c9d4da");
    ctx.save(); ctx.clip(); ctx.fillStyle = "#9eabb2"; ctx.fillRect(8, hy - 18, 7, 16); ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.ellipse(-4, hy - 13, 4, 2, 0.4, 0, 7); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(0, hy - 18); ctx.lineTo(0, hy - 4); ctx.strokeStyle = "rgba(60,70,80,.5)"; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.rect(-15.5, hy - 6, 31, 5); blob(ctx, "#8a969c", 2);
    ctx.fillStyle = OL; [-11, -5, 6, 12].forEach(x => { ctx.beginPath(); ctx.arc(x, hy - 3.5, 1.1, 0, 7); ctx.fill(); });
    ctx.beginPath(); ctx.roundRect(-2.5, hy - 3, 5, 8, 2); blob(ctx, "#8a969c", 1.6);
    }
    // club with leather wraps and nails (big raiders swing an axe)
    const sw2 = r.hit > 0 ? -1.0 + r.hit * 1.9 : -0.55;
    ctx.save(); ctx.translate(-19, -30 - bob); ctx.rotate(sw2);
    if (r.big) {
      ctx.beginPath(); ctx.roundRect(-2.5, -30, 5, 34, 2); blob(ctx, "#8a5a30", 2);
      ctx.beginPath(); ctx.moveTo(-1, -30); ctx.lineTo(-13, -36); ctx.quadraticCurveTo(-17, -27, -13, -18); ctx.lineTo(-1, -22); ctx.closePath(); blob(ctx, "#c9d4da", 2);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-13.5, -33); ctx.quadraticCurveTo(-16, -27, -13.5, -21); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-3, 3); ctx.lineTo(-7, -26); ctx.quadraticCurveTo(0, -36, 7, -26); ctx.lineTo(3, 3); ctx.closePath(); blob(ctx, "#b07a46");
      ctx.strokeStyle = "rgba(90,50,20,.55)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-1, -28); ctx.lineTo(0, -12); ctx.stroke();
      ctx.fillStyle = "#c9d4da"; ctx.strokeStyle = OL; ctx.lineWidth = 1.2; [[-5, -24], [4, -27], [0, -32]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill(); ctx.stroke(); });
      ctx.fillStyle = "#5a3520"; ctx.fillRect(-3.5, -4, 7, 2.2); ctx.fillRect(-3.3, 0, 6.6, 2.2);
    }
    ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, 7); blob(ctx, SK, 2);
    ctx.restore();
    if (SH) {
      // a big kite shield held in front: planks, an iron rim and boss, blue and white quarters
      ctx.save(); ctx.translate(-15, -30 - bob);
      const kite = () => { ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(12, -21, 12, -8); ctx.quadraticCurveTo(11, 10, 0, 22); ctx.quadraticCurveTo(-11, 10, -12, -8); ctx.quadraticCurveTo(-12, -21, 0, -22); ctx.closePath(); };
      kite(); blob(ctx, "#f3ead8");
      ctx.save(); kite(); ctx.clip(); ctx.fillStyle = TU; ctx.fillRect(-14, -24, 14, 22); ctx.fillRect(0, -2, 14, 26);
      ctx.strokeStyle = "rgba(60,30,10,.35)"; ctx.lineWidth = 1; ctx.beginPath(); [-6, 0, 6].forEach(x => { ctx.moveTo(x, -22); ctx.lineTo(x, 22); }); ctx.stroke(); ctx.restore();
      kite(); ctx.strokeStyle = OL; ctx.lineWidth = 4.5; ctx.stroke(); ctx.strokeStyle = "#9aa6ac"; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -2, 4.5, 0, 7); blob(ctx, "#c9d4da", 1.6); ctx.fillStyle = "#fff"; ctx.fillRect(-2, -4.5, 1.6, 1.6);
      ctx.restore();
    }
    if (r.state === "attack" && r.hit > 0.85) { ctx.fillStyle = "#fff3a6"; ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const rr2 = i % 2 ? 6 : 13, an = i * Math.PI / 5; ctx.lineTo(-34 + Math.cos(an) * rr2, -40 + Math.sin(an) * rr2); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
    if (r.trait === "heal") {
      // a green plus over the head, bigger while mending
      const k2 = r.since > 1.5 ? 1 + Math.sin(t * 8) * 0.15 : 0.8;
      ctx.save(); ctx.translate(0, -84); ctx.scale(k2, k2); ctx.beginPath(); [[-2.5, -7], [2.5, -7], [2.5, -2.5], [7, -2.5], [7, 2.5], [2.5, 2.5], [2.5, 7], [-2.5, 7], [-2.5, 2.5], [-7, 2.5], [-7, -2.5], [-2.5, -2.5]].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); blob(ctx, "#5ad86f", 1.8); ctx.restore();
    }
    if (r.dizzy > 0) { ctx.fillStyle = "#f2b632"; for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * 14, -76 + Math.sin(a) * 4, 3.5, 0, 7); ctx.fill(); ctx.stroke(); } }
    ctx.restore();
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); }

  // A board in hand or on a station, drawn as a small iso plank
  function boardItem(ctx, sx, sy, b) {
    const P = (x, y, z) => [sx + (x - y) * 32, sy + (x + y) * 16 - (z || 0)];
    const col = b.color();
    const bent = b.shape && !b.flat;
    if (bent && b.shape === "bow") { box(ctx, P, -0.55, -0.12, 3, 0.4, 0.24, 5, col, { lw: 1.8 }); box(ctx, P, -0.15, -0.12, 0, 0.35, 0.24, 5, col, { lw: 1.8 }); box(ctx, P, 0.2, -0.12, 3, 0.35, 0.24, 5, col, { lw: 1.8 }); }
    else if (bent && b.shape === "twist") { box(ctx, P, -0.55, -0.16, 0, 0.55, 0.24, 5, col, { lw: 1.8 }); box(ctx, P, 0, -0.08, 2, 0.55, 0.24, 5, col, { lw: 1.8 }); }
    else box(ctx, P, -0.55, -0.12, 0, 1.1, 0.24, bent ? 7 : 5, col, { lw: 1.8 });
    if (b.check) { const q = P(0.5, 0, 5); ctx.strokeStyle = "#3b2414"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(q[0] + 2, q[1]); ctx.lineTo(q[0] - 6, q[1] - 2); ctx.lineTo(q[0] - 10, q[1] + 1); ctx.stroke(); }
    if (b.knot) { const q = P(-0.1, 0, 5); ctx.fillStyle = "#5a3a1e"; ctx.beginPath(); ctx.ellipse(q[0], q[1], 3, 1.6, 0, 0, 7); ctx.fill(); }
    if (b.wet && SD.G && SD.G.has("meter")) { const q = P(0.35, 0, 9); ctx.fillStyle = "#3c8dd6"; ctx.beginPath(); ctx.arc(q[0], q[1] - 4, 3, 0, 7); ctx.fill(); }
  }

  // Sawdust pile on the floor, cached by size (1..5)
  function dustPile(n) {
    return I.sprite("pile" + n, 1, 1, 20, (c, P) => {
      const pts = [[0.5, 0.5, 1], [0.25, 0.6, 0.7], [0.7, 0.3, 0.6], [0.35, 0.25, 0.5], [0.75, 0.7, 0.55]];
      for (let i = 0; i < n; i++) {
        const [x, y, k] = pts[i], q = P(x, y, 0);
        c.fillStyle = i % 2 ? "#f0dcae" : "#e6cc96"; c.strokeStyle = "rgba(90,60,30,.6)"; c.lineWidth = 1.5;
        c.beginPath(); c.ellipse(q[0], q[1] - 3 * k, 16 * k, 7 * k, 0, Math.PI, 0); c.lineTo(q[0] + 16 * k, q[1]); c.ellipse(q[0], q[1], 16 * k, 5 * k, 0, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
      }
    });
  }
  const duct = () => I.sprite("duct", 0.6, 0.3, 90, (c, P) => {
    box(c, P, 0, 0, 0, 0.24, 0.24, 66, "#aab4ba", { lw: 1.8 });
    box(c, P, 0, 0, 66, 0.24, 0.24, 8, "#8b969c", { lw: 1.8 });
    box(c, P, 0, -0.5, 62, 0.24, 0.74, 12, "#aab4ba", { lw: 1.8 });
  });
  // Push broom held in both hands (head on the floor in front, swings with sw -1..1), or a shop vac:
  // a red canister on wheels behind, the hose to a wand in the hands, a nozzle on the floor
  function broom(ctx, sx, sy, vac, face, sw) {
    const f = face || 1, s = sw || 0;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const hx = sx + 7 * f, hy = sy - 30, fx = sx + (22 + s * 6) * f, fy = sy - 1;
    if (vac) {
      const cx = sx - 15 * f, cy = sy - 2;
      // hose
      ctx.strokeStyle = OL; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx + 4 * f, cy - 14); ctx.bezierCurveTo(cx - 6 * f, cy - 40, hx - 10 * f, hy - 18, hx, hy); ctx.stroke();
      ctx.strokeStyle = "#5b636a"; ctx.lineWidth = 4; ctx.stroke();
      // canister on wheels
      ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath(); ctx.ellipse(cx, cy + 1, 12, 4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#d9483b"; ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(cx - 9, cy - 20, 18, 18, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#3b3f44"; ctx.beginPath(); ctx.roundRect(cx - 10, cy - 24, 20, 6, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(cx - 6, cy - 17, 3, 11);
      ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(cx - 6, cy, 2.5, 0, 7); ctx.arc(cx + 6, cy, 2.5, 0, 7); ctx.fill();
      // wand and nozzle
      ctx.strokeStyle = OL; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(fx, fy - 3); ctx.stroke();
      ctx.strokeStyle = "#aab4ba"; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = "#3b3f44"; ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(fx - 9, fy - 5, 18, 6, 2); ctx.fill(); ctx.stroke();
      return;
    }
    // handle
    ctx.strokeStyle = OL; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx - 4 * f, hy - 12); ctx.lineTo(fx, fy - 7); ctx.stroke();
    ctx.strokeStyle = "#c9862b"; ctx.lineWidth = 3; ctx.stroke();
    // hands on the handle
    ctx.fillStyle = "#f2c6a0"; ctx.strokeStyle = OL; ctx.lineWidth = 1.5;
    for (const t of [0.1, 0.38]) { const x = hx - 4 * f + (fx - hx + 4 * f) * t, y = hy - 12 + (fy - 7 - hy + 12) * t; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); ctx.stroke(); }
    // head: a wood block with bristles
    ctx.fillStyle = "#3b2a1e"; for (let i = -10; i <= 10; i += 2.5) ctx.fillRect(fx + i - 0.6, fy - 4, 1.3, 5);
    ctx.fillStyle = "#a8743f"; ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(fx - 13, fy - 10, 26, 6, 2); ctx.fill(); ctx.stroke();
  }

  SD.Art = { kit: { stroke, up, upY, shape, smooth, ring, flat, cyl, blade, handPlane, saw, circSaw, cordless, handRouter }, STATIONS, pal, gatePost, flag, wall, brace, catapultBase, person, raider, boardItem, dustPile, duct, broom, SPEC, rr };
})();
