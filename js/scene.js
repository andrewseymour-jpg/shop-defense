// Scenery drawn once per wave into the background canvas: sky, hills, grass, trees,
// the shop floor (planks, wear, light from the windows, soft shadows) and the shop walls
// (siding, windows, pegboard, posters). Seen from above, so no sky: ground and woods to the edges.
(function () {
  const I = SD.Iso, OL = I.OL, sh = I.shade;
  const T = (x, y, z) => I.toScreen(x, y, z || 0);
  // the same "random" every time, so the scenery doesn't change between waves
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function polyF(g, pts, fill) { I.poly(g, pts, fill); }
  function line(g, a, b) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }

  // ---------- Outdoors ----------
  function grass(g, pts, seed, n) {
    // tufts and darker patches inside a ground polygon
    g.save(); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.clip();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys), r = rng(seed);
    for (let i = 0; i < n / 6; i++) { const x = minX + r() * (maxX - minX), y = minY + r() * (maxY - minY); g.fillStyle = r() < 0.5 ? "rgba(70,140,50,.18)" : "rgba(200,240,140,.16)"; g.beginPath(); g.ellipse(x, y, 30 + r() * 50, 10 + r() * 16, 0, 0, 7); g.fill(); }
    g.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const x = minX + r() * (maxX - minX), y = minY + r() * (maxY - minY), k = 0.7 + r() * 0.6;
      g.strokeStyle = r() < 0.5 ? "#5fae45" : "#4f9c3a"; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(x - 3 * k, y); g.lineTo(x - 4 * k, y - 5 * k); g.moveTo(x, y); g.lineTo(x, y - 7 * k); g.moveTo(x + 3 * k, y); g.lineTo(x + 4.5 * k, y - 5 * k); g.stroke();
      if (r() < 0.06) { g.fillStyle = ["#fff", "#ffd166", "#ff9fb2", "#bfa8ff"][Math.floor(r() * 4)]; g.beginPath(); g.arc(x + 6, y - 3, 2.6, 0, 7); g.fill(); g.strokeStyle = "rgba(60,40,20,.5)"; g.lineWidth = 1; g.stroke(); }
    }
    g.restore();
  }
  // cartoon tree: outlined round canopy with a light side, cached
  const trees = {};
  function tree(k, seed) {
    const key = k + ":" + seed; if (trees[key]) return trees[key];
    const r = rng(seed), w = Math.round(90 * k), h = Math.round(130 * k), [c, g] = I.canvas(w + 8, h + 8);
    const cx = c.w / 2, base = h;
    g.fillStyle = "rgba(30,60,20,.25)"; g.beginPath(); g.ellipse(cx + 6 * k, base, 30 * k, 9 * k, 0, 0, 7); g.fill();
    g.fillStyle = "#8a5a33"; g.strokeStyle = OL; g.lineWidth = 2.4; g.beginPath(); g.roundRect(cx - 6 * k, base - 46 * k, 12 * k, 46 * k, 3); g.fill(); g.stroke();
    const blobs = [[0, -70, 30], [-20, -58, 22], [20, -60, 23], [-8, -88, 22], [12, -84, 20]].map(([x, y, rr]) => [cx + x * k + (r() - 0.5) * 4, base + y * k, rr * k]);
    g.lineWidth = 5; g.strokeStyle = OL; for (const [x, y, rr] of blobs) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.stroke(); }
    g.fillStyle = "#4fa04a"; for (const [x, y, rr] of blobs) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
    g.fillStyle = "#6cc35a"; for (const [x, y, rr] of blobs) { g.beginPath(); g.arc(x - rr * 0.25, y - rr * 0.25, rr * 0.7, 0, 7); g.fill(); }
    g.fillStyle = "rgba(255,255,255,.25)"; for (const [x, y, rr] of blobs.slice(3)) { g.beginPath(); g.arc(x - rr * 0.35, y - rr * 0.4, rr * 0.25, 0, 7); g.fill(); }
    return (trees[key] = { cv: c, ax: cx, ay: base });
  }
  function bush(g, x, y, k) {
    g.strokeStyle = OL; g.lineWidth = 2.4;
    const b = [[-12, 0, 12], [0, -6, 14], [12, 0, 11]];
    for (const [dx, dy, rr] of b) { g.fillStyle = "#4f9c3a"; g.beginPath(); g.arc(x + dx * k, y + dy * k, rr * k, 0, 7); g.fill(); g.stroke(); }
    for (const [dx, dy, rr] of b) { g.fillStyle = "#6cbf4f"; g.beginPath(); g.arc(x + dx * k - 3, y + dy * k - 3, rr * k * 0.6, 0, 7); g.fill(); }
  }
  // Seen from above: ground all the way to the edges, with woods behind the shop and the fort
  function rock(g, x, y, k) {
    g.fillStyle = "rgba(40,70,20,.25)"; g.beginPath(); g.ellipse(x + 3, y + 3, 12 * k, 5 * k, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x - 11 * k, y + 2); g.quadraticCurveTo(x - 9 * k, y - 9 * k, x, y - 10 * k); g.quadraticCurveTo(x + 10 * k, y - 8 * k, x + 11 * k, y + 2); g.closePath();
    g.fillStyle = "#a9b0b2"; g.fill(); g.strokeStyle = OL; g.lineWidth = 2; g.stroke();
    g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(x - 3 * k, y - 6 * k, 4 * k, 2 * k, -0.3, 0, 7); g.fill();
  }
  function outdoors(g, bx, by, W, H) {
    const ground = [[-bx, -by], [W, -by], [W, H], [-bx, H]];
    const gg = g.createLinearGradient(0, -by, 0, H); gg.addColorStop(0, "#74c254"); gg.addColorStop(1, "#6cbd4c");
    polyF(g, ground, gg);
    grass(g, ground, 3, 1500);
    // a dirt path from the shop out to the woods
    g.strokeStyle = "rgba(190,140,80,.55)"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.moveTo(-bx, 300); g.quadraticCurveTo(-140, 250, -90, 205); g.stroke();
    // trees: thick woods behind the back and side walls, a few out in the open; drawn back to front
    const r = rng(77), list = [];
    for (let t = 0; t <= 1.001; t += 0.07) { const x = 192 + 480 * t + (r() - 0.5) * 30, y = 16 + 240 * t - 70 - r() * 40; list.push([x, y, 0.8 + r() * 0.35]); if (r() < 0.7) list.push([x + 20 + r() * 30, y - 50 - r() * 30, 0.8 + r() * 0.3]); }
    for (let t = 0; t <= 1.001; t += 0.09) { const x = 192 - 320 * t - 40 - r() * 30, y = 16 + 160 * t - 64 - r() * 30; list.push([x, y, 0.8 + r() * 0.35]); if (r() < 0.7) list.push([x - 40 - r() * 40, y - 30 - r() * 30, 0.8 + r() * 0.3]); }
    for (let i = 0; i < 16; i++) list.push([700 + r() * 270, -60 + r() * 230 + (r() * 60), 0.75 + r() * 0.35]); // beyond the fort, top right
    for (let i = 0; i < 70; i++) list.push([980 + r() * 640, -120 + r() * 900, 0.75 + r() * 0.4]); // woods around the far end of the road
    for (const [x, y, k] of [[-250, 250, 1], [-170, 300, 0.8], [-262, 380, 1.1], [-120, 470, 0.9], [-230, 520, 0.85]]) list.push([x, y, k]);
    // keep the trees out of the fort's field
    const inField = (x, y) => { const tx = ((x - 352) / 32 + (y - 96) / 16) / 2, ty = ((y - 96) / 16 - (x - 352) / 32) / 2; return (tx > 9.5 && tx < 31 && ty > -7.5 && ty < 14) || (tx > 10 && tx < 11.9) || (tx > 25.8 && tx < 27.8); };
    list.filter(([x, y]) => !inField(x, y + 10)).sort((a, b) => a[1] - b[1]).forEach(([x, y, k], i) => { const t = tree(Math.round(k * 10) / 10, i % 7); g.drawImage(t.cv, Math.round(x - t.ax), Math.round(y - t.ay), t.cv.w, t.cv.h); });
    for (const [x, y, k] of [[-60, 420, 1], [-200, 560, 0.9], [-280, 330, 1], [760, 210, 0.8]]) bush(g, x, y, k);
    for (const [x, y, k] of [[-20, 470, 1], [-150, 400, 0.8], [-260, 470, 1.2], [830, 120, 1], [940, 60, 0.8]]) rock(g, x, y, k);
  }

  // ---------- The shop ----------
  // planks run along y; each strip is 0.5 tile wide, cut into boards of random length
  function floor(g, X0) {
    const r = rng(11), base = "#eec27f";
    for (let x = X0; x < 10; x += 0.5) {
      let y = -r() * 2;
      while (y < 10) {
        const len = 2 + r() * 2.5, y0 = Math.max(0, y), y1 = Math.min(10, y + len);
        const tint = I.mix(base, r() < 0.5 ? "#f6d39a" : "#dcaa66", r() * 0.6);
        polyF(g, [T(x, y0), T(x + 0.5, y0), T(x + 0.5, y1), T(x, y1)], tint);
        // grain: a couple of faint streaks along the board
        g.strokeStyle = "rgba(150,95,40,.16)"; g.lineWidth = 1;
        for (let i = 0; i < 2; i++) { const o = 0.12 + r() * 0.26, a = y0 + r() * 0.6, b = Math.min(y1, a + 0.6 + r() * 1.4); line(g, T(x + o, a), T(x + o + 0.03, b)); }
        if (r() < 0.12) { const p = T(x + 0.25, y0 + (y1 - y0) * r()); g.strokeStyle = "rgba(120,70,30,.3)"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(p[0], p[1], 4, 2, 0, 0, 7); g.stroke(); }
        // the board end and two nails
        g.strokeStyle = "rgba(110,62,25,.45)"; g.lineWidth = 1.4; if (y1 < 10) line(g, T(x, y1), T(x + 0.5, y1));
        g.fillStyle = "rgba(90,55,25,.5)"; for (const yy of [y0 + 0.15, y1 - 0.15]) if (yy > 0.1 && yy < 9.9) { const p = T(x + 0.25, yy); g.fillRect(p[0] - 1, p[1] - 1, 2, 2); }
        y += len;
      }
      g.strokeStyle = "rgba(110,62,25,.4)"; g.lineWidth = 1.4; line(g, T(x, 0), T(x, 10));
    }
    // worn paths where people walk, and a few stains
    const r2 = rng(5);
    for (let i = 0; i < 9; i++) { const p = T(X0 + 1 + r2() * (9 - X0), 1.5 + r2() * 8); g.fillStyle = r2() < 0.6 ? "rgba(255,240,210,.12)" : "rgba(120,70,30,.07)"; g.beginPath(); g.ellipse(p[0], p[1], 50 + r2() * 40, 18 + r2() * 12, 0, 0, 7); g.fill(); }
  }
  // dark band along the walls (ambient occlusion)
  function wallShade(g, X0) {
    let a = T(2, 0), b = T(2, 0.9), gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
    gr.addColorStop(0, "rgba(70,35,10,.32)"); gr.addColorStop(1, "rgba(70,35,10,0)");
    polyF(g, [T(X0, 0), T(10, 0), T(10, 0.9), T(X0 + 0.9, 0.9)], gr);
    a = T(X0, 4); b = T(X0 + 0.9, 4); gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
    gr.addColorStop(0, "rgba(70,35,10,.28)"); gr.addColorStop(1, "rgba(70,35,10,0)");
    polyF(g, [T(X0, 0), T(X0 + 0.9, 0.9), T(X0 + 0.9, 10), T(X0, 10)], gr);
  }
  // a slab edge on the open sides, so the floor sits on the ground
  function slab(g, X0) {
    const d = 9;
    const f1 = [T(X0, 10), T(10, 10), T(10, 10, -d), T(X0, 10, -d)], f2 = [T(10, 0), T(10, 10), T(10, 10, -d), T(10, 0, -d)];
    polyF(g, f1, "#b08050"); polyF(g, f2, "#94683e");
    g.strokeStyle = OL; g.lineWidth = 2; g.beginPath(); g.moveTo(...T(X0, 10)); g.lineTo(...T(X0, 10, -d)); g.lineTo(...T(10, 10, -d)); g.lineTo(...T(10, 0, -d)); g.stroke();
    g.strokeStyle = "rgba(255,230,180,.6)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...T(X0, 10)); g.lineTo(...T(10, 10)); g.lineTo(...T(10, 0)); g.stroke();
  }
  // soft shadow under a footprint (light from the windows, top left)
  function shadow(g, x, y, w, d, k) {
    k = k || 1;
    for (const [o, a] of [[0.28, 0.1], [0.14, 0.16]]) polyF(g, [T(x + o * 0.4, y + o), T(x + w + o, y + o * 0.4), T(x + w + o, y + d + o), T(x + o * 0.4, y + d + o)], `rgba(70,35,10,${a * k})`);
  }
  // sunlight from a window: a bright patch on the floor
  function lightPatch(g, pts) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const gr = g.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    gr.addColorStop(0, "rgba(255,248,215,.34)"); gr.addColorStop(1, "rgba(255,248,215,.04)");
    polyF(g, pts, gr);
  }

  // A window in a wall plane. plane(u, z) gives screen points along the wall.
  function windowIn(g, plane, u0, u1, z0, z1) {
    const q = [plane(u0, z1), plane(u1, z1), plane(u1, z0), plane(u0, z0)];
    polyF(g, q, "#5c4028");
    const m = 0.08, zm = 4, gl = [plane(u0 + m, z1 - zm), plane(u1 - m, z1 - zm), plane(u1 - m, z0 + zm), plane(u0 + m, z0 + zm)];
    const top = Math.min(gl[0][1], gl[1][1]), bot = Math.max(gl[2][1], gl[3][1]);
    const sk = g.createLinearGradient(0, top, 0, bot); sk.addColorStop(0, "#bfe6ff"); sk.addColorStop(1, "#e8f7ff");
    polyF(g, gl, sk);
    // a hill and a tree through the glass
    g.save(); g.beginPath(); g.moveTo(...gl[0]); for (const p of gl.slice(1)) g.lineTo(...p); g.closePath(); g.clip();
    const mid = plane((u0 + u1) / 2, z0 + 10);
    g.fillStyle = "#8fcf78"; g.beginPath(); g.ellipse(mid[0] - 6, mid[1] + 6, 40, 16, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,.45)"; g.beginPath(); g.moveTo(...plane(u0 + m + 0.1, z1 - zm)); g.lineTo(...plane(u0 + m + 0.35, z1 - zm)); g.lineTo(...plane(u0 + m + 0.05, z0 + zm)); g.lineTo(...plane(u0 + m - 0.2, z0 + zm)); g.fill();
    g.restore();
    g.strokeStyle = "#5c4028"; g.lineWidth = 3; const um = (u0 + u1) / 2, zz = (z0 + z1) / 2;
    line(g, plane(um, z1 - zm), plane(um, z0 + zm)); line(g, plane(u0 + m, zz), plane(u1 - m, zz));
    g.strokeStyle = OL; g.lineWidth = 2; g.beginPath(); g.moveTo(...q[0]); for (const p of q.slice(1)) g.lineTo(...p); g.closePath(); g.stroke();
    // sill
    g.strokeStyle = "#e0c08a"; g.lineWidth = 3; line(g, plane(u0 - 0.05, z0 - 1), plane(u1 + 0.05, z0 - 1));
  }
  // text painted flat on a wall: dir is the screen direction of the text
  function wallText(g, at, dir, text, size, col, bg) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    const m = g.__m; g.setTransform(m.a, m.b, m.c, m.d, m.e, m.f); g.transform(dir[0], dir[1], 0, 1, at[0], at[1]);
    g.font = `${size}px "Lilita One", sans-serif`; const w = g.measureText(text).width;
    if (bg) { g.fillStyle = bg; g.fillRect(-8, -size - 4, w + 16, size + 12); g.strokeStyle = OL; g.lineWidth = 2; g.strokeRect(-8, -size - 4, w + 16, size + 12); }
    g.fillStyle = col; g.textAlign = "left"; g.fillText(text, 0, 0);
    g.restore();
  }

  function walls(g, X0, has) {
    const H = 74, P3 = (x, y, z) => I.toScreen(x, y, z);
    // back wall (y = 0): siding boards, a dark top beam and a baseboard
    I.box(g, P3, X0, -0.25, 0, 10 - X0, 0.25, H, "#a87d55", { left: "#b88b5f" });
    I.box(g, P3, X0 - 0.25, -0.25, 0, 0.25, 10.25, H, "#94683f", { right: "#9a6d44" });
    g.lineWidth = 1.2;
    for (let x = X0 + 0.5; x < 10; x += 0.5) { g.strokeStyle = "rgba(70,40,15,.35)"; line(g, T(x, 0, 2), T(x, 0, H - 6)); g.strokeStyle = "rgba(255,230,190,.18)"; line(g, T(x + 0.03, 0, 2), T(x + 0.03, 0, H - 6)); }
    for (let y = 0.5; y < 10; y += 0.5) { g.strokeStyle = "rgba(60,32,12,.35)"; line(g, T(X0, y, 2), T(X0, y, H - 6)); }
    const beam = (a, b) => { polyF(g, [a(H), b(H), b(H - 7), a(H - 7)], "#6b4a2f"); polyF(g, [a(9), b(9), b(0), a(0)], "#7a5434"); };
    beam(z => T(X0, 0, z), z => T(10, 0, z)); beam(z => T(X0, 0, z), z => T(X0, 10, z));
    // windows: two on the back wall, one on the side wall above the scrap bin
    const back = (u, z) => T(u, 0, z), side = (u, z) => T(X0, u, z);
    windowIn(g, back, -4.5, -3.3, 30, 62); windowIn(g, back, 5.9, 7.3, 32, 64);
    windowIn(g, side, 4.6, 6.6, 36, 64);
    // pegboard with hanging tools behind the jointer and planer
    const pb = [T(-3, 0, 64), T(3.6, 0, 64), T(3.6, 0, 24), T(-3, 0, 24)];
    polyF(g, pb, "#d2b07e"); g.strokeStyle = "#6b4a2f"; g.lineWidth = 2; g.beginPath(); g.moveTo(...pb[0]); for (const p of pb.slice(1)) g.lineTo(...p); g.closePath(); g.stroke();
    g.fillStyle = "rgba(80,50,20,.35)";
    for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { const p = T(-2.8 + i * 0.25, 0, 28 + j * 10); g.fillRect(p[0] - 1, p[1] - 1, 2, 2); }
    toolShapes(g);
    // the wall clock (its hands are drawn each frame: clockHands) and a safety sign
    clockFace(g);
    g.__m = g.getTransform();
    wallText(g, T(3.85, 0, 50), [0.894, 0.447], "SAFETY FIRST", 11, "#fff", "#d9483b");
    wallText(g, T(X0, 9.3, 50), [0.894, -0.447], "GLASSES ON", 11, "#3b2a1e", "#ffd166");
    // light through the windows
    lightPatch(g, [T(-4.5, 0.2), T(-3.3, 0.2), T(-2.6, 2.6), T(-3.8, 2.6)]);
    lightPatch(g, [T(5.9, 0.2), T(7.3, 0.2), T(8.0, 2.4), T(6.6, 2.4)]);
    lightPatch(g, [T(X0 + 0.2, 4.6), T(X0 + 0.2, 6.6), T(X0 + 2.6, 7.3), T(X0 + 2.6, 5.3)]);
  }
  // ---------- Wall clock: a round school clock flat on the back wall ----------
  const CLOCK = { x: 7.62, z: 44, r: 15 };
  // draw in the wall's plane: local x runs along the wall, local y straight down
  function onWall(g, fn) {
    const o = T(CLOCK.x, 0, CLOCK.z); g.save(); g.transform(0.894, 0.447, 0, 1, o[0], o[1]); fn(g); g.restore();
  }
  function clockFace(g) {
    const R = CLOCK.r;
    onWall(g, c => {
      c.fillStyle = "rgba(60,30,10,.3)"; c.beginPath(); c.arc(2.5, 2.5, R + 4, 0, 7); c.fill();          // shadow on the wall
      c.fillStyle = "#3b2a1e"; c.beginPath(); c.arc(0, 0, R + 4, 0, 7); c.fill();                         // dark rim
      c.fillStyle = "#c9862b"; c.beginPath(); c.arc(0, 0, R + 2.6, 0, 7); c.fill();                       // brass ring
      c.strokeStyle = "rgba(255,230,160,.8)"; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, R + 1.8, Math.PI * 1.05, Math.PI * 1.6); c.stroke();
      const fg = c.createRadialGradient(-4, -5, 2, 0, 0, R); fg.addColorStop(0, "#ffffff"); fg.addColorStop(1, "#efe6d2");
      c.fillStyle = fg; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
      c.strokeStyle = OL; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R + 4, 0, 7); c.stroke();
      c.lineWidth = 1; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke();
      // hour marks, thicker at 12, 3, 6 and 9; little minute dots
      c.strokeStyle = "#3b2a1e"; c.lineCap = "round";
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, big = i % 3 === 0, r0 = R - (big ? 5 : 3.5); c.lineWidth = big ? 2 : 1.2; c.beginPath(); c.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0); c.lineTo(Math.sin(a) * (R - 1.5), -Math.cos(a) * (R - 1.5)); c.stroke(); }
      c.fillStyle = "#d9483b"; c.font = '5px "Lilita One", sans-serif'; c.textAlign = "center"; c.fillText("SHOP", 0, 7);
    });
  }
  // the hands show the real time of day (a few lines each frame)
  function clockHands(ctx) {
    const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
    onWall(ctx, c => {
      const hand = (a, len, w, col, back) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(-Math.sin(a) * back, Math.cos(a) * back); c.lineTo(Math.sin(a) * len, -Math.cos(a) * len); c.stroke(); };
      hand(h * Math.PI / 6, 7.5, 3, "#2a1a10", 1.5);
      hand(m * Math.PI / 30, 11.5, 2, "#2a1a10", 2);
      hand(Math.floor(s) * Math.PI / 30, 12.5, 1, "#d9483b", 3.5);   // the second hand ticks
      c.fillStyle = "#d9483b"; c.beginPath(); c.arc(0, 0, 1.8, 0, 7); c.fill();
      c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.ellipse(-5, -7, 6, 3, -0.5, 0, 7); c.fill();  // glass shine
    });
  }

  // simple tool outlines hung on the pegboard
  function toolShapes(g) {
    g.lineCap = "round";
    const at = (x, z) => T(x, 0, z);
    // hammer
    let p = at(-2.4, 54); g.strokeStyle = OL; g.lineWidth = 5; line(g, p, [p[0] + 4, p[1] + 20]); g.strokeStyle = "#c98a4b"; g.lineWidth = 3; line(g, p, [p[0] + 4, p[1] + 20]);
    g.fillStyle = "#7d8a90"; g.strokeStyle = OL; g.lineWidth = 2; g.beginPath(); g.roundRect(p[0] - 8, p[1] - 4, 16, 7, 2); g.fill(); g.stroke();
    // square
    p = at(-1.3, 58); g.strokeStyle = OL; g.lineWidth = 6; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] + 24); g.lineTo(p[0] + 18, p[1] + 33); g.stroke();
    g.strokeStyle = "#cfd6da"; g.lineWidth = 3.5; g.stroke();
    // saw
    p = at(0, 58); g.fillStyle = "#d8dde0"; g.strokeStyle = OL; g.lineWidth = 2; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + 30, p[1] + 15); g.lineTo(p[0] + 30, p[1] + 25); g.lineTo(p[0], p[1] + 10); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#c0392b"; g.beginPath(); g.roundRect(p[0] - 9, p[1] - 3, 12, 14, 4); g.fill(); g.stroke();
    // clamps
    for (const x of [1.5, 2.0, 2.5]) { p = at(x, 60); g.strokeStyle = OL; g.lineWidth = 5; line(g, p, [p[0], p[1] + 26]); g.strokeStyle = "#f2b632"; g.lineWidth = 3; line(g, p, [p[0], p[1] + 26]); g.fillStyle = "#d9483b"; g.lineWidth = 2; g.strokeStyle = OL; g.beginPath(); g.roundRect(p[0] - 5, p[1] + 2, 10, 6, 2); g.fill(); g.stroke(); }
    // tape measure
    p = at(3.1, 50); g.fillStyle = "#f2c400"; g.strokeStyle = OL; g.lineWidth = 2; g.beginPath(); g.roundRect(p[0] - 7, p[1] - 7, 14, 14, 4); g.fill(); g.stroke();
  }

  // under the background, in case the camera shows past its edge
  function drawSky(ctx) { ctx.fillStyle = "#6cbd4c"; ctx.fillRect(0, 0, 960, 540); }
  SD.Scene = { clockHands, drawSky, outdoors, grass, floor, wallShade, slab, shadow, walls, tree, rng };
})();
