// Art drawn in code: stations, fort, defenses (cached sprites) and characters.
(function () {
  const I = SD.Iso, box = I.box, sh = I.shade;
  const WOOD = "#b98a55", DARK = "#6b4a2f", IRON = "#5d7b6f", STEEL = "#9aa7ad";

  function bench(c, P, w, d, h, col) {
    box(c, P, 0.1, 0.1, 0, w - 0.2, d - 0.2, h - 6, sh(col || DARK, -0.25));
    box(c, P, 0, 0, h - 6, w, d, 6, col || WOOD);
  }
  function plank(c, P, x, y, z, w, d, col) { box(c, P, x, y, z, w, d, 4, col); }
  function handPlane(c, P, x, y, z) {
    box(c, P, x, y, z, 0.55, 0.22, 6, "#c0392b");
    box(c, P, x + 0.12, y + 0.04, z + 6, 0.25, 0.14, 6, "#8a5a2b");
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
    scrap: () => I.sprite("scrap", 1, 1, 40, (c, P) => {
      box(c, P, 0.1, 0.1, 0, 0.8, 0.8, 26, "#4f6d7a");
      box(c, P, 0.3, 0.25, 26, 0.12, 0.5, 12, "#9a7b55"); box(c, P, 0.55, 0.4, 26, 0.12, 0.35, 8, "#b38f62");
    }),
    glasses: () => I.sprite("glasses", 1, 1, 60, (c, P) => {
      box(c, P, 0.1, 0.1, 0, 0.8, 0.8, 46, "#e0b13a");
      const [x1, y1] = P(0.9, 0.5, 30);
      c.strokeStyle = "#222"; c.lineWidth = 2.5;
      c.beginPath(); c.ellipse(x1 - 9, y1, 6, 5, 0, 0, 7); c.stroke();
      c.beginPath(); c.ellipse(x1 + 5, y1 - 3, 6, 5, 0, 0, 7); c.stroke();
    }),
    jointer: (v) => I.sprite("jointer" + v, 2, 1, 70, (c, P) => {
      if (v === "hand") { bench(c, P, 2, 1, 34); handPlane(c, P, 0.7, 0.4, 34); return; }
      const L = v === "j8" ? 2 : 1.8;
      box(c, P, 0.3, 0.2, 0, 1.3, 0.6, 26, sh(IRON, -0.2));
      box(c, P, 0, 0.15, 26, L * 0.48, 0.7, 8, IRON); box(c, P, L * 0.52, 0.15, 26, L * 0.48, 0.7, 8, IRON);
      box(c, P, 0, 0.05, 34, L, 0.1, 14, STEEL);
      box(c, P, L * 0.47, 0.3, 30, 0.1, 0.4, 6, "#e7e7e7");
      if (v === "j8") box(c, P, 1.2, 0.85, 8, 0.4, 0.15, 12, "#d9483b");
    }),
    planer: (v) => I.sprite("planer" + v, 2, 1, 80, (c, P) => {
      if (v === "hand") { bench(c, P, 2, 1, 34); handPlane(c, P, 0.6, 0.4, 34); handPlane(c, P, 1.2, 0.35, 34); return; }
      if (v === "bench" || v === "helical") {
        bench(c, P, 2, 1, 28, "#7b5a3a");
        box(c, P, 0.5, 0.15, 28, 1.0, 0.7, 26, "#3c8dd6");
        box(c, P, 0.45, 0.1, 54, 1.1, 0.8, 6, sh("#3c8dd6", -0.2));
        if (v === "helical") box(c, P, 1.45, 0.35, 34, 0.1, 0.3, 10, "#f2b632");
        return;
      }
      box(c, P, 0.2, 0.1, 0, 1.6, 0.8, 40, "#2f6fa8");
      box(c, P, 0.1, 0.05, 40, 1.8, 0.9, 14, "#3c8dd6");
      box(c, P, 0.6, 0.85, 20, 0.6, 0.1, 10, "#f2b632");
    }),
    tablesaw: (v) => I.sprite("tablesaw", 2, 2, 60, (c, P) => {
      box(c, P, 0.3, 0.3, 0, 1.4, 1.4, 28, "#55606a");
      box(c, P, 0, 0, 28, 2, 2, 6, STEEL);
      box(c, P, 0.95, 0.4, 34, 0.08, 0.6, 9, "#d9d9d9");
      box(c, P, 0.2, 0, 34, 0.1, 2, 8, "#e0b13a");
      box(c, P, 0.85, 0.3, 43, 0.3, 0.8, 4, "rgba(220,240,255,.6)", { edge: false });
    }),
    layout: () => I.sprite("layout", 2, 1, 50, (c, P) => {
      bench(c, P, 2, 1, 34, "#a8784a");
      box(c, P, 0.2, 0.2, 34, 0.35, 0.35, 8, "#f2c400");
      box(c, P, 1.1, 0.3, 34, 0.6, 0.08, 3, "#c0c0c0"); box(c, P, 1.1, 0.3, 34, 0.08, 0.45, 3, "#c0c0c0");
    }),
    mitre: () => I.sprite("mitre", 2, 1, 70, (c, P) => {
      bench(c, P, 2, 1, 30, "#7b5a3a");
      box(c, P, 0.3, 0.2, 30, 1.4, 0.6, 5, "#9aa7ad");
      box(c, P, 0.3, 0.1, 35, 1.4, 0.1, 8, "#c0c0c0");
      const q = P(1.0, 0.5, 56); c.fillStyle = "#d8dde0"; c.beginPath(); c.arc(q[0], q[1], 15, 0, 7); c.fill();
      c.strokeStyle = "#7a8288"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#d9483b"; c.beginPath(); c.arc(q[0], q[1], 15, Math.PI * 1.05, Math.PI * 1.95); c.lineTo(q[0], q[1]); c.fill();
      box(c, P, 0.95, 0.45, 36, 0.12, 0.12, 14, "#555");
      box(c, P, 1.05, 0.4, 62, 0.5, 0.15, 5, "#222");
    }),
    assembly: (v) => I.sprite("assembly" + v, 2, 2, 60, (c, P) => {
      bench(c, P, 2, 2, 30, "#8a6440");
      box(c, P, 0.1, 0.2, 30, 0.12, 1.6, 10, "#d9483b"); box(c, P, 1.75, 0.2, 30, 0.12, 1.6, 10, "#d9483b");
      if (v !== "hand") box(c, P, 1.5, 1.6, 30, 0.35, 0.25, 12, v === "brad" ? "#2b8a4a" : "#e0b13a");
      else { box(c, P, 1.5, 1.6, 30, 0.5, 0.1, 3, "#888"); box(c, P, 1.5, 1.55, 30, 0.1, 0.2, 7, "#555"); }
    })
  };

  // Fort palisade: one tile of logs along y at x = 10
  const pal = () => I.sprite("pal", 1, 1, 64, (c, P) => {
    for (let i = 0; i < 4; i++) {
      const y = i * 0.25;
      box(c, P, 0, y, 0, 0.3, 0.24, 44 + (i % 2) * 6, i % 2 ? "#8a6440" : "#7a5634");
      const t = P(0.15, y + 0.12, 44 + (i % 2) * 6);
      c.fillStyle = "#c79a64"; c.beginPath(); c.moveTo(t[0] - 7, t[1] + 2); c.lineTo(t[0], t[1] - 9); c.lineTo(t[0] + 7, t[1] + 2); c.fill();
    }
  });
  const gatePost = () => I.sprite("gpost", 1, 1, 80, (c, P) => {
    box(c, P, 0, 0, 0, 0.4, 0.4, 60, "#6b4a2f");
    const t = P(0.2, 0.2, 60); c.fillStyle = "#c79a64";
    c.beginPath(); c.moveTo(t[0] - 9, t[1] + 3); c.lineTo(t[0], t[1] - 12); c.lineTo(t[0] + 9, t[1] + 3); c.fill();
  });

  // Defenses. Quality bucket g / o / p changes gaps and tilt.
  const SPEC = { pine: "#e3c08a", oak: "#b98a52" };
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
  function brace(species) {
    return I.sprite("brace" + species, 1, 2, 60, (c, P) => {
      const col = sh(SPEC[species], -0.15);
      for (const y of [0.4, 1.5]) {
        const a = P(-0.6, y, 0), b = P(0.1, y, 40);
        c.strokeStyle = sh(col, -0.3); c.lineWidth = 9; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.moveTo(a[0], a[1] - 1); c.lineTo(b[0], b[1] - 1); c.stroke();
      }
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

  // Characters drawn each frame (a few shapes)
  function person(ctx, sx, sy, o) {
    const sw = Math.sin(o.walk || 0) * 5, f = o.face || 1;
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(sx, sy, 11, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = o.pants || "#3b4a6b";
    ctx.fillRect(sx - 6 + sw * 0.3, sy - 16, 5, 16); ctx.fillRect(sx + 1 - sw * 0.3, sy - 16, 5, 16);
    ctx.fillStyle = o.shirt || "#2f8f6b"; rr(ctx, sx - 9, sy - 34, 18, 20, 5);
    if (o.apron) { ctx.fillStyle = o.apron; rr(ctx, sx - 7, sy - 30, 14, 16, 3); }
    ctx.fillStyle = o.skin || "#f1c7a0";
    ctx.beginPath(); ctx.arc(sx, sy - 41, 8, 0, 7); ctx.fill();
    ctx.fillStyle = o.hair || "#4a2f1e"; ctx.beginPath(); ctx.arc(sx - f, sy - 44, 8, Math.PI, 0); ctx.fill();
    if (o.glasses) { ctx.strokeStyle = "#111"; ctx.lineWidth = 2; ctx.strokeRect(sx + f * 1 - 6, sy - 43, 5, 4); ctx.strokeRect(sx + f * 1 + 1, sy - 43, 5, 4); }
    ctx.fillStyle = "#222"; ctx.fillRect(sx + f * 3 - 1, sy - 42, 2, 2);
  }
  function raider(ctx, sx, sy, r, t) {
    const big = r.big, k = big ? 1.35 : 1, sw = Math.sin(r.walk) * 4;
    ctx.save(); ctx.translate(sx, sy); ctx.scale(k, k);
    if (r.flee) ctx.scale(-1, 1);
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(0, 0, 11, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#4a3422"; ctx.fillRect(-6 + sw * 0.3, -12, 5, 12); ctx.fillRect(1 - sw * 0.3, -12, 5, 12);
    ctx.fillStyle = big ? "#7d2a8a" : "#d9483b"; ctx.beginPath(); ctx.ellipse(0, -20, 11, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#f1c7a0"; ctx.beginPath(); ctx.arc(0, -36, 7, 0, 7); ctx.fill();
    ctx.fillStyle = "#9aa7ad"; ctx.beginPath(); ctx.arc(0, -38, 8, Math.PI, 0); ctx.fill();
    ctx.fillRect(-1, -50, 2, 6);
    ctx.fillStyle = "#222"; ctx.fillRect(-4, -37, 2, 2);
    const sw2 = r.hit > 0 ? -0.9 + r.hit * 1.8 : 0.3;
    ctx.save(); ctx.translate(-9, -24); ctx.rotate(sw2);
    ctx.fillStyle = "#7a5634"; ctx.fillRect(-3, -18, 6, 20); ctx.beginPath(); ctx.arc(0, -19, 5, 0, 7); ctx.fill();
    ctx.restore();
    if (r.dizzy > 0) { ctx.fillStyle = "#f2b632"; for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * 10, -52 + Math.sin(a) * 3, 2.5, 0, 7); ctx.fill(); } }
    ctx.restore();
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); }

  // A board in hand or on a station, drawn as a small iso plank
  function boardItem(ctx, sx, sy, b) {
    const P = (x, y, z) => [sx + (x - y) * 32, sy + (x + y) * 16 - (z || 0)];
    const col = b.color();
    box(ctx, P, -0.55, -0.12, 0, 1.1, 0.24, b.cup && !b.flat ? 7 : 5, col);
    if (b.knot) { const q = P(-0.1, 0, 5); ctx.fillStyle = "#5a3a1e"; ctx.beginPath(); ctx.ellipse(q[0], q[1], 3, 1.6, 0, 0, 7); ctx.fill(); }
    if (b.wet && SD.G && SD.G.has("meter")) { const q = P(0.35, 0, 9); ctx.fillStyle = "#3c8dd6"; ctx.beginPath(); ctx.arc(q[0], q[1] - 4, 3, 0, 7); ctx.fill(); }
  }

  SD.Art = { STATIONS, pal, gatePost, wall, brace, catapultBase, person, raider, boardItem, SPEC, rr };
})();
