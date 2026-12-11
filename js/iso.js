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
  function box(c, P, x, y, z, w, d, h, col, opt) {
    opt = opt || {};
    const t = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    const b = [P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)];
    poly(c, [t[3], t[2], b[1], b[2]], opt.left || shade(col, -0.18));   // front-left face (y+d)
    poly(c, [t[1], t[2], b[1], b[0]], opt.right || shade(col, -0.34));  // front-right face (x+w)
    poly(c, t, opt.top || col);
    if (opt.edge !== false) {
      c.strokeStyle = "rgba(255,255,255,.28)"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(t[3][0], t[3][1]); c.lineTo(t[2][0], t[2][1]); c.lineTo(t[1][0], t[1][1]); c.stroke();
    }
  }
  function poly(c, pts, fill) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  // Cached sprite: a canvas with the tile origin (0,0,0) at (ax, ay)
  const cache = {};
  function sprite(key, w, d, h, fn) {
    if (cache[key]) return cache[key];
    const pad = 16;
    const cw = Math.ceil((w + d) * TW + pad * 2), ch = Math.ceil((w + d) * TH + h + pad * 2);
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
    const c = cv.getContext("2d");
    const ax = d * TW + pad, ay = h + pad;
    const P = (x, y, z) => [ax + (x - y) * TW, ay + (x + y) * TH - (z || 0)];
    fn(c, P);
    return (cache[key] = { cv, ax, ay });
  }
  function drawSprite(ctx, s, x, y, z) {
    const [sx, sy] = toScreen(x, y, z);
    ctx.drawImage(s.cv, Math.round(sx - s.ax), Math.round(sy - s.ay));
  }
  SD.Iso = { TW, TH, OX, OY, toScreen, screenDirToTile, shade, mix, box, poly, sprite, drawSprite, cache };
})();
