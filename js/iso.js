// Isometric helpers. Tiles: x runs down-right, y runs down-left on screen.
window.SD = window.SD || {};
(function () {
  const TW = 32, TH = 16;          // half tile width / height in px
  const OX = 352, OY = 96;         // screen position of tile (0,0)
  function toScreen(x, y, z) { return [OX + (x - y) * TW, OY + (x + y) * TH - (z || 0)]; }
  // screen direction -> tile direction (for screen-relative controls)
  function screenDirToTile(sx, sy) {
    const dx = (sx / TW + sy / TH) / 2, dy = (sy / TH - sx / TW) / 2;
    const l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l];
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    return "#" + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1);
  }
  function mix(a, b, t) {
    const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    const c = [16, 8, 0].map(s => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t));
    return "#" + ((1 << 24) + (c[0] << 16) + (c[1] << 8) + c[2]).toString(16).slice(1);
  }
  // Draw an iso box with a local projector P (x,y,z) -> [sx,sy]
  // Outlined cartoon box: two-tone faces, dark silhouette, thin inner edges
  const OL = "#2a1a10";
  function box(c, P, x, y, z, w, d, h, col, opt) {
    opt = opt || {};
    const t = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    const b = [P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)];
    const hex = col[0] === "#";
    // side faces: lit from the top left, a little darker toward the floor (drawn once into sprites, so free per frame)
    const face = (pts, base) => {
      if (!hex || h < 7 || base[0] !== "#") return base;
      const top = Math.min(pts[0][1], pts[1][1]), bot = Math.max(pts[2][1], pts[3][1]);
      const g = c.createLinearGradient(0, top, 0, bot); g.addColorStop(0, shade(base, 0.07)); g.addColorStop(1, shade(base, -0.12)); return g;
    };
    const L = opt.left || shade(col, -0.1), R = opt.right || shade(col, -0.3), T = opt.top || shade(col, 0.1);
    poly(c, [t[3], t[2], b[1], b[2]], face([t[3], t[2], b[1], b[2]], L));
    poly(c, [t[1], t[2], b[1], b[0]], face([t[1], t[2], b[1], b[0]], R));
    poly(c, t, T);
    if (opt.edge === false) return;
    const lw = opt.lw || 2.4;
    c.lineJoin = "round"; c.lineCap = "round";
    // a light rim along the front edges of the top, the cartoon "shine"
    if (hex && T[0] === "#" && w + d > 0.3) {
      c.strokeStyle = shade(T, 0.45); c.lineWidth = Math.max(1, lw * 0.55);
      c.beginPath(); c.moveTo(t[3][0] + 1.5, t[3][1] + 0.5); c.lineTo(t[2][0], t[2][1] - 1.5); c.lineTo(t[1][0] - 1.5, t[1][1] + 0.5); c.stroke();
    }
    c.strokeStyle = OL;
    if (h > 2) { c.lineWidth = lw * 0.5; c.beginPath(); c.moveTo(t[3][0], t[3][1]); c.lineTo(t[2][0], t[2][1]); c.lineTo(t[1][0], t[1][1]); c.moveTo(t[2][0], t[2][1]); c.lineTo(b[1][0], b[1][1]); c.stroke(); }
    c.lineWidth = lw; c.beginPath(); c.moveTo(t[0][0], t[0][1]);
    for (const q of [t[1], b[0], b[1], b[2], t[3]]) c.lineTo(q[0], q[1]);
    c.closePath(); c.stroke();
  }
  function poly(c, pts, fill) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  // Drawing resolution: the game is laid out at 960 x 540 but drawn RES times sharper, so it stays crisp when the
  // page is scaled up (full screen). Picked once from the screen size; at most 2 so Chromebooks aren't overworked.
  // Graphics: Full or Lite (SD.Gfx, kept per computer in localStorage sd_gfx). Lite draws at RES 1 (from the next load),
  // 30 frames a second and fewer particles, words and water glints. With no choice made, a slow computer switches to Lite.
  const Gfx = SD.Gfx = {
    pick: (() => { try { return localStorage.getItem("sd_gfx"); } catch (e) { return null; } })(),
    get lite() { return this.pick === "lite" || this.auto; }, auto: false,
    set(lite) { this.pick = lite ? "lite" : "full"; this.auto = false; try { localStorage.setItem("sd_gfx", this.pick); } catch (e) {} }
  };
  const RES = (() => {
    const q = parseFloat(new URLSearchParams(location.search).get("res"));   // ?res=1 for slow computers
    if (q >= 1 && q <= 2) return q;
    if (Gfx.pick === "lite") return 1;
    const k = Math.min(screen.width / 990, screen.height / 570) * (window.devicePixelRatio || 1);
    return k <= 1.1 ? 1 : k <= 1.6 ? 1.5 : 2;
  })();
  // a canvas w x h (layout pixels) drawn at RES; its context is scaled so you draw in layout pixels
  function canvas(w, h) {
    const cv = document.createElement("canvas"); cv.width = Math.ceil(w * RES); cv.height = Math.ceil(h * RES);
    const c = cv.getContext("2d"); c.scale(RES, RES); cv.w = w; cv.h = h; return [cv, c];
  }
  const snap = v => Math.round(v * RES) / RES;   // line up on a real pixel, so copies stay sharp
  // Cached sprite: a canvas with the tile origin (0,0,0) at (ax, ay)
  const cache = {};
  function sprite(key, w, d, h, fn) {
    if (cache[key]) return cache[key];
    const pad = 16;
    const cw = Math.ceil((w + d) * TW + pad * 2), ch = Math.ceil((w + d) * TH + h + pad * 2);
    const [cv, c] = canvas(cw, ch);
    const ax = d * TW + pad, ay = h + pad;
    const P = (x, y, z) => [ax + (x - y) * TW, ay + (x + y) * TH - (z || 0)];
    fn(c, P);
    return (cache[key] = { cv, ax, ay });
  }
  function drawSprite(ctx, s, x, y, z) {
    const [sx, sy] = toScreen(x, y, z);
    ctx.drawImage(s.cv, snap(sx - s.ax), snap(sy - s.ay), s.cv.w, s.cv.h);
  }
  SD.Iso = { RES, canvas, snap, OL, TW, TH, OX, OY, toScreen, screenDirToTile, shade, mix, box, poly, sprite, drawSprite, cache };
})();
