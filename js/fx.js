// Effects: particles, floating words, screen shake, simple synth sounds.
(function () {
  const parts = [], floats = [];
  const MAX = 320;
  let shake = 0;
  function emit(kind, sx, sy, n) {
    if (SD.Gfx && SD.Gfx.lite && kind !== "confetti") n = Math.ceil(n / 2);
    for (let i = 0; i < n && parts.length < MAX; i++) {
      const p = { kind, x: sx, y: sy, vx: 0, vy: 0, life: 1, t: 0, r: 2 + Math.random() * 2, rot: Math.random() * 6 };
      if (kind === "shaving") { p.vx = (Math.random() - 0.5) * 90; p.vy = -60 - Math.random() * 60; p.col = Math.random() < 0.5 ? "#f2d199" : "#e3b877"; p.life = 0.9; }
      else if (kind === "dust") { p.vx = (Math.random() - 0.5) * 50; p.vy = -20 - Math.random() * 30; p.col = "rgba(230,220,200,.7)"; p.r = 4 + Math.random() * 5; p.life = 0.8; }
      else if (kind === "coin") { p.vx = (Math.random() - 0.5) * 140; p.vy = -140 - Math.random() * 80; p.col = "#f2b632"; p.r = 4; p.life = 0.9; }
      else if (kind === "chip") { p.vx = (Math.random() - 0.5) * 120; p.vy = -90 - Math.random() * 60; p.col = "#b98a55"; p.life = 0.7; }
      else if (kind === "spark") { p.vx = (Math.random() - 0.5) * 160; p.vy = (Math.random() - 0.5) * 160; p.col = "#fff3a6"; p.r = 2; p.life = 0.45; }
      else if (kind === "plank") { p.vx = (Math.random() - 0.5) * 120; p.vy = -120 - Math.random() * 60; p.col = "#d9b27a"; p.life = 1.1; p.w = 22; }
      else if (kind === "confetti") { p.vx = (Math.random() - 0.5) * 260; p.vy = -260 - Math.random() * 220; p.col = ["#ffd166", "#d9483b", "#3c8dd6", "#3aa55a", "#ffffff", "#8e44ad"][i % 6]; p.life = 2 + Math.random(); p.w = 6 + Math.random() * 5; }
      parts.push(p);
    }
  }
  // small hit words: one at a time in a spot (many towers make a lot of them); Lite skips the plainest ones
  const MINOR = new Set(["Hit!", "Miss", "Clank", "Barely hurt", "Bounced off", "Crunch!"]), LITE_SKIP = new Set(["Hit!", "Miss", "Clank"]);
  function float(text, sx, sy, col, size) {
    if (MINOR.has(text)) {
      if (SD.Gfx && SD.Gfx.lite && LITE_SKIP.has(text)) return;
      if (floats.some(f => f.t < 0.35 && MINOR.has(f.text) && Math.abs(f.x - sx) < 40 && Math.abs(f.y - sy) < 30)) return;
    }
    floats.push({ text, x: sx, y: sy, col: col || "#fff", size: size || 18, t: 0 });
  }
  function update(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt;
      if (p.t > p.life) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 8;
      if (p.kind === "confetti") { p.vy += 260 * dt; p.vx *= 1 - dt * 1.5; p.vy = Math.min(p.vy, 120); }
      else if (p.kind !== "dust" && p.kind !== "spark") p.vy += 380 * dt;
      if (p.kind === "dust") p.r += dt * 10;
    }
    for (let i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > 1.2) floats.splice(i, 1); }
    shake = Math.max(0, shake - dt * 30);
  }
  function draw(ctx) {
    for (const p of parts) {
      const a = p.kind === "confetti" ? Math.min(1, (p.life - p.t) * 2) : 1 - p.t / p.life; ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = p.col;
      if (p.kind === "shaving") { ctx.strokeStyle = p.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 1, p.rot, p.rot + 3.5); ctx.stroke(); }
      else if (p.kind === "confetti") { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.w / 2, -2, p.w, 4 * Math.abs(Math.cos(p.rot * 1.7)) + 1); ctx.restore(); }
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
  // A burst of confetti from several points along the top of the screen
  function confetti(n) { const c = SD.cam || { x: 0, y: 0 }; for (let i = 0; i < 5; i++) emit("confetti", c.x + 120 + i * 180, c.y + 120 + (i % 2) * 40, Math.round((n || 60) / 5)); }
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
    tick: () => tone(1000, 0.03, "square", 0.03),
    // machines, each with its own voice
    planer: () => { noise(0.3, 0.05, 1800); tone(180, 0.3, "sawtooth", 0.015, 200); },
    whine: () => { noise(0.25, 0.035, 2600); tone(880, 0.25, "sawtooth", 0.012, 760); },
    drill: () => { tone(140, 0.25, "square", 0.025, 170); },
    router: () => { tone(1200, 0.3, "sawtooth", 0.012, 1250); noise(0.3, 0.025, 3000); },
    hammer: () => { tone(900, 0.03, "square", 0.04); tone(120, 0.1, "triangle", 0.1, 70); },
    sweep: () => noise(0.18, 0.03, 4000),
    // rewards
    fanfare: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, i === 3 ? 0.35 : 0.12, "square", 0.045), i * 110)),
    badge: () => { [988, 1319, 1976].forEach((f, i) => setTimeout(() => tone(f, 0.18, "triangle", 0.06), i * 80)); },
    cheer: () => { noise(0.8, 0.05, 900); [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, 0.2, "triangle", 0.05), 150 + i * 90)); }
  };
  function toggleMute() { muted = !muted; return muted; }
  SD.FX = { emit, confetti, float, update, draw, addShake, offset, S, toggleMute, isMuted: () => muted, unlock: ensure };
})();
