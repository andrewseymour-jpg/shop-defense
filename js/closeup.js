// Blueprint close-ups shown when a defense fails: the problem, and the fix.
(function () {
  const BG = "#1f5c99", LN = "#e8f3ff", HI = "#ffd166", BAD = "#ff8a7a";
  function grid(c, w, h) {
    c.fillStyle = BG; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(255,255,255,.12)"; c.lineWidth = 1;
    for (let x = 0; x < w; x += 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y < h; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  }
  function L(c, pts, col, w) { c.strokeStyle = col || LN; c.lineWidth = w || 2; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }
  function R(c, x, y, w, h, col) { c.strokeStyle = col || LN; c.lineWidth = 2; c.strokeRect(x, y, w, h); }
  function arrow(c, x1, y1, x2, y2, col) {
    L(c, [x1, y1, x2, y2], col || HI, 2);
    const a = Math.atan2(y2 - y1, x2 - x1);
    L(c, [x2 - 7 * Math.cos(a - 0.5), y2 - 7 * Math.sin(a - 0.5), x2, y2, x2 - 7 * Math.cos(a + 0.5), y2 - 7 * Math.sin(a + 0.5)], col || HI, 2);
  }
  function cupped(c, x, y, w, depth) {
    c.strokeStyle = LN; c.lineWidth = 2; c.beginPath();
    c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y + depth, x + w, y);
    c.lineTo(x + w, y + 12); c.quadraticCurveTo(x + w / 2, y + 12 + depth, x, y + 12); c.closePath(); c.stroke();
  }
  function jointer(c, x, y) { R(c, x, y, 60, 14); L(c, [x + 28, y + 14, x + 32, y + 24, x + 36, y + 14]); }
  function nail(c, x, y, len, col) { L(c, [x - 6, y, x + 6, y], col || LN, 3); L(c, [x, y, x, y + len], col || LN, 2); }
  function screw(c, x, y, len, col) { L(c, [x - 6, y, x + 6, y], col || LN, 3); for (let i = 0; i < len; i += 5) L(c, [x - 3, y + i, x + 3, y + i + 3], col || LN, 1.5); }

  const PIC = {
    cup: [c => { cupped(c, 15, 40, 100, -14); L(c, [10, 66, 120, 66]); arrow(c, 65, 64, 65, 44, BAD); },
          c => { jointer(c, 35, 60); R(c, 30, 40, 70, 12); }],
    bow: [c => { c.strokeStyle = LN; c.lineWidth = 2; c.beginPath(); c.moveTo(10, 60); c.quadraticCurveTo(65, 30, 120, 60); c.lineTo(120, 70); c.quadraticCurveTo(65, 40, 10, 70); c.closePath(); c.stroke(); L(c, [5, 72, 125, 72]); arrow(c, 65, 70, 65, 52, BAD); },
          c => { jointer(c, 35, 62); R(c, 15, 42, 100, 10); }],
    twist: [c => { L(c, [15, 40, 115, 30, 115, 42, 15, 52, 15, 40]); L(c, [15, 52, 15, 62, 115, 58, 115, 42]); L(c, [10, 72, 120, 72]); arrow(c, 112, 66, 112, 60, BAD); },
            c => { jointer(c, 35, 62); R(c, 15, 42, 100, 10); }],
    check: [c => { R(c, 10, 42, 110, 18); L(c, [120, 51, 104, 48, 96, 53, 88, 50], BAD, 2); },
            c => { R(c, 10, 42, 90, 18); L(c, [100, 34, 100, 68], HI, 2); L(c, [104, 42, 120, 42, 120, 60, 104, 60], LN, 1); }],
    chips: [c => { R(c, 15, 46, 100, 14); c.fillStyle = BAD; [30, 48, 61, 80, 97].forEach(x => { c.beginPath(); c.ellipse(x, 46, 4, 2, 0, 0, 7); c.fill(); }); },
            c => { R(c, 15, 46, 100, 14); L(c, [65, 20, 65, 40], HI, 3); L(c, [55, 20, 75, 20], HI, 3); }],
    nopilot: [c => { R(c, 30, 30, 70, 40); screw(c, 40, 22, 30, BAD); L(c, [40, 52, 33, 60, 38, 70], BAD, 2); },
              c => { R(c, 30, 30, 70, 40); L(c, [40, 26, 40, 56], HI, 1); screw(c, 40, 22, 30); }],
    noCurve: [c => { R(c, 20, 30, 90, 14); L(c, [20, 70, 110, 70]); arrow(c, 100, 52, 100, 66, BAD); },
              c => { c.strokeStyle = HI; c.lineWidth = 2; c.beginPath(); c.moveTo(20, 44); c.quadraticCurveTo(65, 10, 110, 44); c.lineTo(110, 56); c.quadraticCurveTo(65, 22, 20, 56); c.closePath(); c.stroke(); }],
    noHoles: [c => { R(c, 15, 40, 100, 14); R(c, 50, 54, 30, 26); arrow(c, 30, 30, 22, 24, BAD); arrow(c, 100, 30, 108, 24, BAD); },
              c => { R(c, 15, 40, 100, 14); R(c, 50, 54, 30, 26); L(c, [65, 30, 65, 80], HI, 3); L(c, [59, 30, 71, 30], HI, 3); }],
    noRoute: [c => { R(c, 15, 40, 50, 14); R(c, 65, 40, 50, 14); L(c, [65, 36, 65, 58], BAD, 2); arrow(c, 65, 70, 65, 58, BAD); },
              c => { L(c, [15, 40, 70, 40, 70, 47, 60, 47, 60, 54, 15, 54, 15, 40]); L(c, [60, 47, 115, 47, 115, 61, 60, 61, 60, 54], HI, 2); }],
    planerCopy: [c => { cupped(c, 15, 30, 100, -14); cupped(c, 25, 58, 80, -12); arrow(c, 65, 46, 65, 56, BAD); },
                 c => { R(c, 25, 30, 80, 12); R(c, 25, 58, 80, 9); L(c, [15, 52, 115, 52], HI, 1); }],
    wavy: [c => { L(c, [15, 40, 35, 36, 55, 44, 75, 37, 95, 43, 115, 38]); L(c, [15, 52, 115, 52]); arrow(c, 55, 70, 55, 48, BAD); },
           c => { L(c, [15, 46, 115, 46]); L(c, [15, 48, 115, 48]); }],
    rough: [c => { R(c, 15, 40, 45, 18); R(c, 62, 46, 50, 12); arrow(c, 86, 30, 86, 44, BAD); },
            c => { R(c, 15, 42, 45, 14); R(c, 62, 42, 50, 14); }],
    wide: [c => { L(c, [15, 30, 15, 75]); L(c, [115, 30, 115, 75]); R(c, 5, 45, 120, 14, BAD); },
           c => { L(c, [15, 30, 15, 75]); L(c, [115, 30, 115, 75]); R(c, 17, 45, 96, 14); L(c, [12, 40, 118, 40], HI, 1); }],
    offlength: [c => { L(c, [15, 30, 15, 75]); L(c, [115, 30, 115, 75]); R(c, 17, 45, 80, 14); arrow(c, 99, 52, 113, 52, BAD); },
                c => { R(c, 17, 45, 96, 14); L(c, [17, 35, 113, 35], HI, 1); L(c, [17, 30, 17, 40], HI, 1); L(c, [113, 30, 113, 40], HI, 1); }],
    cutEarly: [c => { c.save(); c.translate(65, 52); c.rotate(-0.12); R(c, -50, -7, 100, 14); c.restore(); L(c, [15, 70, 115, 70]); arrow(c, 112, 62, 112, 70, BAD); },
               c => { R(c, 15, 45, 100, 14); L(c, [15, 30, 15, 75], HI, 1); L(c, [15, 75, 40, 75], HI, 1); }],
    knot: [c => { R(c, 10, 42, 110, 18); c.strokeStyle = LN; c.beginPath(); c.ellipse(65, 51, 8, 5, 0, 0, 7); c.stroke(); L(c, [65, 46, 60, 42, 66, 38], BAD, 2); L(c, [65, 56, 70, 60, 64, 64], BAD, 2); },
           c => { R(c, 10, 42, 110, 18); c.strokeStyle = LN; c.beginPath(); c.ellipse(105, 51, 8, 5, 0, 0, 7); c.stroke(); L(c, [92, 34, 92, 68], HI, 2); }],
    tearout: [c => { L(c, [15, 46, 30, 46, 34, 52, 40, 45, 48, 53, 54, 46, 115, 46]); R(c, 15, 46, 100, 14); },
              c => { R(c, 15, 46, 100, 14); c.strokeStyle = HI; c.beginPath(); c.arc(65, 30, 10, 0, 7); c.stroke(); }],
    wet: [c => { c.strokeStyle = LN; c.lineWidth = 2; c.beginPath(); c.moveTo(15, 50); c.quadraticCurveTo(65, 25, 115, 50); c.stroke(); c.beginPath(); c.moveTo(15, 62); c.quadraticCurveTo(65, 37, 115, 62); c.stroke(); c.fillStyle = HI; [40, 65, 90].forEach(x => { c.beginPath(); c.arc(x, 72, 3, 0, 7); c.fill(); }); },
          c => { R(c, 15, 45, 100, 14); R(c, 45, 20, 40, 18); L(c, [55, 29, 75, 29], HI, 2); }],
    split: [c => { R(c, 30, 30, 70, 40); nail(c, 40, 22, 30, BAD); L(c, [40, 52, 33, 60, 38, 70], BAD, 2); },
            c => { R(c, 30, 30, 70, 40); L(c, [40, 26, 40, 56], HI, 1); screw(c, 40, 22, 30); }],
    pullout: [c => { R(c, 15, 30, 100, 12); R(c, 15, 42, 100, 26); nail(c, 65, 18, 18, BAD); arrow(c, 80, 30, 80, 14, BAD); },
              c => { R(c, 15, 30, 100, 12); R(c, 15, 42, 100, 26); nail(c, 65, 24, 36); }],
    snapped: [c => { R(c, 15, 40, 100, 26); L(c, [59, 26, 71, 26], BAD, 3); L(c, [65, 26, 65, 34], BAD, 2); screw(c, 65, 44, 18); },
              c => { R(c, 15, 40, 100, 26); screw(c, 65, 32, 30, HI); }]
  };

  // Draw a close-up card into the given context
  function card(c, kind, w, h) {
    grid(c, w, h);
    const F = SD.FAULTS[kind] || { say: "", fix: "" }, pic = PIC[kind];
    c.fillStyle = "rgba(255,255,255,.08)"; c.fillRect(8, 30, 130, 92); c.fillRect(w - 138, 30, 130, 92);
    if (pic) {
      c.save(); c.translate(8, 32); pic[0](c); c.restore();
      c.save(); c.translate(w - 138, 32); pic[1](c); c.restore();
    }
    c.textAlign = "left"; c.font = '18px "Lilita One", sans-serif'; c.fillStyle = "#fff";
    c.fillText(F.say, 10, 22);
    c.font = "800 12px Nunito, sans-serif";
    c.fillStyle = BAD; c.fillText("What broke", 12, 136);
    c.fillStyle = HI; c.fillText("Fix: " + F.fix, w - 136, 136);
    c.strokeStyle = LN; c.lineWidth = 2; c.strokeRect(1, 1, w - 2, h - 2);
  }
  SD.Closeup = { card, kinds: Object.keys(PIC) };
})();
