// Effects: particles, floating words, screen shake, simple synth sounds.
(function () {
  const parts = [], floats = [];
  const MAX = 220;
  let shake = 0;
  function emit(kind, sx, sy, n) {
    for (let i = 0; i < n && parts.length < MAX; i++) {
      const p = { kind, x: sx, y: sy, vx: 0, vy: 0, life: 1, t: 0, r: 2 + Math.random() * 2, rot: Math.random() * 6 };
      if (kind === "shaving") { p.vx = (Math.random() - 0.5) * 90; p.vy = -60 - Math.random() * 60; p.col = Math.random() < 0.5 ? "#f2d199" : "#e3b877"; p.life = 0.9; }
      else if (kind === "dust") { p.vx = (Math.random() - 0.5) * 50; p.vy = -20 - Math.random() * 30; p.col = "rgba(230,220,200,.7)"; p.r = 4 + Math.random() * 5; p.life = 0.8; }
      else if (kind === "coin") { p.vx = (Math.random() - 0.5) * 140; p.vy = -140 - Math.random() * 80; p.col = "#f2b632"; p.r = 4; p.life = 0.9; }
      else if (kind === "chip") { p.vx = (Math.random() - 0.5) * 120; p.vy = -90 - Math.random() * 60; p.col = "#b98a55"; p.life = 0.7; }
      else if (kind === "spark") { p.vx = (Math.random() - 0.5) * 160; p.vy = (Math.random() - 0.5) * 160; p.col = "#fff3a6"; p.r = 2; p.life = 0.45; }
      else if (kind === "plank") { p.vx = (Math.random() - 0.5) * 120; p.vy = -120 - Math.random() * 60; p.col = "#d9b27a"; p.life = 1.1; p.w = 22; }
      parts.push(p);
    }
  }
  function float(text, sx, sy, col, size) { floats.push({ text, x: sx, y: sy, col: col || "#fff", size: size || 18, t: 0 }); }
  function update(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt;
      if (p.t > p.life) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 8;
      if (p.kind !== "dust" && p.kind !== "spark") p.vy += 380 * dt;
      if (p.kind === "dust") p.r += dt * 10;
    }
    for (let i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > 1.2) floats.splice(i, 1); }
    shake = Math.max(0, shake - dt * 30);
  }
  function draw(ctx) {
    for (const p of parts) {
      const a = 1 - p.t / p.life; ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = p.col;
      if (p.kind === "shaving") { ctx.strokeStyle = p.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 1, p.rot, p.rot + 3.5); ctx.stroke(); }
      else if (p.kind === "plank") { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * 0.4); ctx.fillRect(-p.w / 2, -3, p.w, 6); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    for (const f of floats) {
      const k = Math.min(1, f.t * 6), a = f.t > 0.8 ? 1 - (f.t - 0.8) / 0.4 : 1;
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = `${Math.round(f.size * (0.6 + 0.4 * k))}px "Lilita One", sans-serif`;
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(40,25,10,.85)"; ctx.strokeText(f.text, f.x, f.y - f.t * 30);
      ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, f.y - f.t * 30);
    }
    ctx.globalAlpha = 1;
  }
  function addShake(n) { shake = Math.min(12, shake + n); }
  function offset() { return shake ? [(Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake] : [0, 0]; }

  // Sound: tiny synth; every sound also has a visual cue in the game.
  let ac = null, muted = false;
  function ensure() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } return ac; }
  function tone(f, d, type, vol, slide) {
    if (muted || !ensure()) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type || "square"; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
  }
  function noise(d, vol, hp) {
    if (muted || !ensure()) return;
    const n = Math.floor(ac.sampleRate * d), buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    f.type = "highpass"; f.frequency.value = hp || 800; s.buffer = buf; g.gain.value = vol || 0.06;
    s.connect(f).connect(g).connect(ac.destination); s.start();
  }
  const S = {
    pick: () => tone(520, 0.08, "square", 0.04, 700),
    drop: () => tone(300, 0.08, "square", 0.04, 200),
    coin: () => { tone(880, 0.07, "square", 0.04); setTimeout(() => tone(1320, 0.1, "square", 0.04), 60); },
    saw: () => noise(0.35, 0.05, 1500),
    plane: () => noise(0.2, 0.04, 2500),
    thud: () => tone(110, 0.15, "triangle", 0.12, 60),
    crack: () => { noise(0.25, 0.12, 300); tone(90, 0.2, "sawtooth", 0.06, 40); },
    clean: () => { tone(660, 0.08, "triangle", 0.06); setTimeout(() => tone(990, 0.12, "triangle", 0.06), 70); },
    bonk: () => tone(240, 0.1, "triangle", 0.08, 480),
    bad: () => tone(160, 0.25, "sawtooth", 0.05, 90),
    tick: () => tone(1000, 0.03, "square", 0.03)
  };
  function toggleMute() { muted = !muted; return muted; }
  SD.FX = { emit, float, update, draw, addShake, offset, S, toggleMute, isMuted: () => muted, unlock: ensure };
})();
