// Game: shop (build phase), fort (defend phase), HUD and the loop.
(function () {
  const I = SD.Iso, A = SD.Art, FX = SD.FX, S = FX.S;
  const cv = document.getElementById("cv"), ctx = cv.getContext("2d");
  const W = 960, H = 540;

  // ---------- Layout ----------
  const ST = {
    rack: { x: 0, y: 1, w: 1, d: 3, top: 0, label: "Lumber" },
    scrap: { x: 0, y: 5, w: 1, d: 1, top: 30, label: "Scrap" },
    safety: { x: 0, y: 6.6, w: 1, d: 1, top: 50, label: "Safety gear" },
    dry: { x: 0, y: 8.3, w: 1, d: 1.4, top: 56, label: "Drying rack", own: "dry" },
    jointer: { x: 2, y: 0, w: 2, d: 1, top: 40, code: "J" },
    planer: { x: 5, y: 0, w: 2, d: 1, top: 40, code: "P" },
    dust: { x: 8.3, y: 0, w: 1, d: 1, top: 40, label: "Dust" },
    rip: { x: 2.5, y: 4, w: 2, d: 2, top: 36, code: "R" },
    layout: { x: 6, y: 3.5, w: 2, d: 1, top: 36, code: "L", label: "Layout" },
    cross: { x: 6, y: 6, w: 2, d: 1, top: 36, code: "C" },
    assembly: { x: 5, y: 8, w: 2, d: 2, top: 32, label: "Assembly" }
  };
  const PROC = ["jointer", "planer", "rip", "layout", "cross"];
  const GAP_ORDER = [2, 0, 4, 1, 3];
  const TOWERS = [{ x: 7.3, y: 1.3 }, { x: 7.5, y: 7.3 }];
  const CODE_ST = { J: "jointer", P: "planer", R: "rip", L: "layout", C: "cross" };

  // ---------- State ----------
  const G = SD.G = {
    round: 1, coins: 0, upgrades: [], seen: {}, best: 0, guide: true, mastery: { J: 0, P: 0, R: 0, L: 0, A: 0 },
    has(id) { return this.upgrades.includes(id); }
  };
  function freshSlots() { return [0, 1, 2, 3, 4].map(i => ({ i, gap: false, layers: [], post: null })); }
  let slots = freshSlots(), cats = [], yard = [], lumber = [], pile = [], raiders = [], rocks = [], drying = [];
  let phase = "build", time = 0, clock = 0, hearts = 3, recipe = "wall", streak = 0, assembling = null, bin = 0;
  let player, stations, roundStats, snapshot, closeups = [], closeNow = null, banner = null, spawnQ = [], defendT = 0, warpDone = false;
  let layoutGame = null, keys = {}, bg = null, placeQ = [], placeT = 0, firstBoard = true, roundStartCoins = 0;

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem("sd_save_v1") || "null");
      if (s) Object.assign(G, { round: s.round, coins: s.coins, upgrades: s.upgrades || [], seen: s.seen || {}, best: s.best || 0, mastery: Object.assign({ J: 0, P: 0, R: 0, L: 0, A: 0 }, s.mastery) });
      return !!s;
    } catch (e) { return false; }
  }
  function save(done) {
    try { localStorage.setItem("sd_save_v1", JSON.stringify({ round: done, coins: G.coins, upgrades: G.upgrades, seen: G.seen, best: G.best, mastery: G.mastery })); } catch (e) { }
  }

  // ---------- Tools: what is at each station right now ----------
  // kind: hand = you work it; held = power tool you hold; fed = you feed it (table saw); machine = runs by itself
  function tool(k) {
    const h = id => G.has(id);
    if (k === "jointer") return h("j8") ? { v: "j8", name: "8 in. jointer", kind: "machine", t: 1.1, loud: true }
      : h("j6") ? { v: "j6", name: "6 in. jointer", kind: "machine", t: 1.8, loud: true } : { v: "hand", name: "Jack plane", kind: "hand", t: 2.6 };
    if (k === "planer") {
      if (!h("bplaner")) return { v: "hand", name: "Smoothing plane", kind: "hand", t: 3.2 };
      const fl = h("fplaner");
      return { v: (fl ? "floor" : "bench") + (h("helical") ? "H" : "") + (h("infeed") ? "Q" : ""), name: fl ? "Floor planer" : "Planer", kind: "machine", t: fl ? 1.1 : 2, loud: true, helical: h("helical"), infeed: h("infeed") };
    }
    if (k === "rip") return h("tablesaw") ? { v: "tablesaw" + (h("riving") ? "g" : "") + (h("feeder") ? "f" : ""), name: "Table saw", kind: h("feeder") ? "machine" : "fed", t: 1.2, loud: true, saw: true }
      : h("circ") ? { v: "circ", name: "Circular saw", kind: "held", t: 1.8, saw: true } : { v: "hand", name: "Rip saw", kind: "hand", t: 3, saw: true };
    if (k === "cross") return h("mitre") ? { v: "mitre" + (h("stop") ? "S" : ""), name: "Mitre saw", kind: "machine", t: 0.8, saw: true, stop: h("stop") }
      : h("circ") ? { v: "circ", name: "Circular saw", kind: "held", t: 1.2, saw: true } : { v: "hand", name: "Crosscut saw", kind: "hand", t: 2, saw: true };
    if (k === "assembly") return { v: (h("brad") ? "brad" : h("drill") ? "drill" : "hand") + (h("jig") ? "J" : ""), name: "Assembly", kind: h("jig") ? "machine" : "hand" };
    if (k === "dust") return { v: h("cyclone") ? "cyclone" : h("dc") ? "dc" : h("vac") ? "vac" : "broom", name: h("cyclone") ? "Cyclone" : h("dc") ? "Dust collector" : h("vac") ? "Shop vac" : "Broom" };
    return { v: "", kind: "", name: ST[k].label };
  }
  const present = k => ["hand", "held", "fed"].includes(tool(k).kind);
  function missingGear(k) {
    const t = tool(k), g = player.gear;
    if (k === "layout" || t.kind === "hand") return null;
    if (!g.glasses) return "glasses";
    if (t.loud && !g.muffs) return "muffs";
    if (t.kind === "fed" && !g.stick) return "stick";
    return null;
  }
  const GEAR_WORD = { glasses: "Glasses!", muffs: "Ear muffs!", stick: "Push stick!" };
  function owned(k) { return !ST[k].own || G.has(ST[k].own); }
  function handsFull() { return !!(player.carry || player.tool); }
  // Dust: where each machine's dust goes
  function collected(k) {
    const t = tool(k);
    if (t.kind === "held") return G.has("vac") ? "vac" : null;
    if ((k === "jointer" || k === "planer") && t.kind === "machine" && G.has("dc")) return "bin";
    if ((k === "rip" || k === "cross") && (t.kind === "machine" || t.kind === "fed") && G.has("cyclone")) return "bin";
    return null;
  }
  const binSize = () => G.has("cyclone") ? 24 : 10;

  function newGame() {
    stations = {}; for (const k in ST) stations[k] = { board: null, queue: [], out: [], work: 0, done: false, stall: 0, cd: 0, dust: 0 };
    player = { x: 1.8, y: 2.6, carry: null, tool: null, face: 1, walk: 0, gear: {}, moving: false };
    slots = freshSlots(); cats = []; yard = []; lumber = []; pile = []; drying = [];
  }

  function startBuild(retry) {
    const cfg = SD.roundCfg(G.round);
    phase = "build"; time = cfg.time; hearts = 3; raiders = []; rocks = []; closeups = []; closeNow = null; bin = 0;
    player.gear = {}; player.tool = null;
    for (const k in stations) stations[k].dust = 0;
    slots.forEach((s, i) => { s.gap = GAP_ORDER.indexOf(i) < cfg.gaps; });
    const n = cfg.lumber + (G.has("cart") ? 2 : 0);
    if (!retry) for (let i = 0; i < n; i++) lumber.push(SD.randomBoard(cfg));
    if (G.round === 1 && firstBoard && !retry) { player.carry = new SD.Board({}); firstBoard = false; }
    roundStats = { stopped: 0, broke: 0, clean: 0, close: 0, early: 0 };
    roundStartCoins = G.coins;
    snapshot = JSON.stringify({ slots, cats: cats.map(c => ({ ...c })), yard });
    if (!SD.RECIPES[recipe] || SD.RECIPES[recipe].round > G.round) recipe = "wall";
    bg = null;
    banner = { text: "Round " + G.round, sub: cfg.news, t: 0 };
  }

  // ---------- Background (drawn once per round) ----------
  function makeBg() {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#9fd8ff"); sky.addColorStop(1, "#dff3ff");
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = "#7fd060"; g.beginPath(); g.moveTo(0, 330); g.lineTo(560, 330); g.lineTo(960, 250); g.lineTo(960, 540); g.lineTo(0, 540); g.fill();
    g.fillStyle = "#79cc58"; g.beginPath(); g.moveTo(480, 230); g.quadraticCurveTo(700, 120, 960, 180); g.lineTo(960, 540); g.lineTo(480, 540); g.fill();
    g.fillStyle = "#6cc04d"; g.beginPath(); g.moveTo(600, 300); g.quadraticCurveTo(820, 200, 960, 260); g.lineTo(960, 540); g.fill();
    const P = (x, y) => I.toScreen(x, y, 0);
    const tile = (x, y, w, d, col) => I.poly(g, [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)], col);
    tile(10, -1, 9, 12, "#7fd060");
    g.fillStyle = "#6bbf4e"; for (let x = 10.4; x < 19; x += 1.1) for (let y = -0.6; y < 11; y += 1.3) { const p = P(x + (Math.round(y * 3) % 2) * 0.45, y); g.beginPath(); g.ellipse(p[0], p[1], 9, 4, 0, 0, 7); g.fill(); }
    for (const s of slots) if (s.gap) { tile(10.3, s.i * 2 + 0.4, 8.7, 1.2, "#e8b874"); const a = P(10.3, s.i * 2 + 0.4), b = P(19, s.i * 2 + 0.4), c2 = P(19, s.i * 2 + 1.6), d = P(10.3, s.i * 2 + 1.6); g.strokeStyle = "rgba(120,70,30,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.moveTo(...d); g.lineTo(...c2); g.stroke(); }
    tile(0, 0, 10, 10, "#f0c37e");
    g.strokeStyle = "rgba(120,70,30,.35)"; g.lineWidth = 2;
    for (let x = 1; x < 10; x++) { const a = P(x, 0), b = P(x, 10); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    g.lineWidth = 1.2; for (let x = 0; x < 10; x++) for (let y = 1 + (x % 2) * 1.5; y < 10; y += 3) { const a = P(x, y), b = P(x + 1, y); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    // back walls with a pegboard
    I.box(g, (x, y, z) => I.toScreen(x, y, z), 0, -0.25, 0, 10, 0.25, 74, "#9c7550");
    I.box(g, (x, y, z) => I.toScreen(x, y, z), -0.25, -0.25, 0, 0.25, 10.25, 74, "#8a6644");
    const pb = [I.toScreen(1.5, -0.25, 66), I.toScreen(8.5, -0.25, 66), I.toScreen(8.5, -0.25, 26), I.toScreen(1.5, -0.25, 26)];
    I.poly(g, pb, "#c8a77a");
    g.fillStyle = "rgba(60,40,20,.35)";
    for (let i = 0; i < 28; i++) for (let j = 0; j < 4; j++) { const p = I.toScreen(1.7 + i * 0.25, -0.25, 30 + j * 10); g.fillRect(p[0], p[1], 2, 2); }
    g.fillStyle = "#6b4a2f"; [[2.3, 54], [3.3, 48], [5.2, 56], [6.6, 46], [7.6, 52]].forEach(([x, z]) => { const p = I.toScreen(x, -0.25, z); g.fillRect(p[0] - 10, p[1] - 4, 20, 6); });
    // dust collector pipe along the back wall, with drops to the jointer and planer
    if (G.has("dc") || G.has("cyclone")) {
      const P3 = (x, y, z) => I.toScreen(x, y, z);
      I.box(g, P3, 2.7, -0.2, 58, 6.1, 0.24, 12, "#aab4ba", { lw: 1.8 });
      for (const x of [2.8, 5.8]) I.box(g, P3, x, -0.2, 40, 0.24, 0.24, 18, "#aab4ba", { lw: 1.8 });
    }
    return c;
  }

  // ---------- Input ----------
  addEventListener("keydown", e => {
    FX.unlock();
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
    if (SD.UI.onKey(e)) return;
    keys[e.key.toLowerCase()] = true;
    if (e.key === " " && layoutGame) markLayout();
    if (phase === "build" && !layoutGame) {
      const n = parseInt(e.key, 10);
      const ids = Object.keys(SD.RECIPES);
      if (n >= 1 && n <= ids.length && SD.RECIPES[ids[n - 1]].round <= G.round) { recipe = ids[n - 1]; S.tick(); }
      if (e.key === "Enter") endBuild(true);
    }
    if (e.key.toLowerCase() === "m") FX.toggleMute();
    if (e.key.toLowerCase() === "h") G.guide = !G.guide;
    if (e.key === "N" && e.shiftKey) { try { localStorage.removeItem("sd_save_v1"); } catch (x) { } location.reload(); }
  });
  addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
  addEventListener("blur", () => { keys = {}; });
  cv.addEventListener("pointerdown", e => {
    FX.unlock();
    const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) * W / r.width, my = (e.clientY - r.top) * H / r.height;
    if (layoutGame) { markLayout(); return; }
    if (phase === "build" && my < 48) {
      Object.keys(SD.RECIPES).forEach((id, i) => { const x = 610 + i * 112; if (mx > x && mx < x + 104 && SD.RECIPES[id].round <= G.round) { recipe = id; S.tick(); } });
    }
    if (phase === "build" && mx > 830 && my > 492) endBuild(true);
  });

  // ---------- Build phase ----------
  function rectDist(px, py, s) {
    const dx = Math.max(s.x - px, 0, px - (s.x + s.w)), dy = Math.max(s.y - py, 0, py - (s.y + s.d));
    return Math.hypot(dx, dy);
  }
  function obstacles() {
    const o = Object.entries(ST).filter(([k]) => owned(k)).map(([k, s]) => ({ k, ...s }));
    cats.forEach((c, i) => o.push({ k: "cat" + i, x: TOWERS[c.spot].x, y: TOWERS[c.spot].y, w: 1.8, d: 1.8 }));
    return o;
  }
  function movePlayer(dt) {
    let sx = 0, sy = 0;
    if (keys.arrowup || keys.w) sy -= 1; if (keys.arrowdown || keys.s) sy += 1;
    if (keys.arrowleft || keys.a) sx -= 1; if (keys.arrowright || keys.d) sx += 1;
    player.moving = (sx || sy) && !SD.UI.busy();
    if (!player.moving) return;
    const [dx, dy] = I.screenDirToTile(sx * 2, sy);
    // sawdust on the floor slows you down
    let slow = 1;
    for (const k in ST) if (stations[k].dust >= 0.6 && rectDist(player.x, player.y, ST[k]) < 0.9) slow = 0.65;
    const sp = 4.2 * slow * dt, r = 0.28, obs = obstacles();
    if (sx) player.face = sx > 0 ? 1 : -1;
    player.walk += dt * 14;
    const tryMove = (nx, ny) => {
      if (nx < 0.3 || ny < 0.3 || nx > 9.4 || ny > 9.7) return null;
      for (const s of obs) if (nx > s.x - r && nx < s.x + s.w + r && ny > s.y - r && ny < s.y + s.d + r) return s;
      return false;
    };
    const hx = tryMove(player.x + dx * sp, player.y);
    if (hx === false) player.x += dx * sp; else if (hx) bump(hx.k);
    const hy = tryMove(player.x, player.y + dy * sp);
    if (hy === false) player.y += dy * sp; else if (hy) bump(hy.k);
  }
  function stPos(k, z) { const s = ST[k]; return I.toScreen(s.x + s.w / 2, s.y + s.d / 2, z == null ? s.top : z); }
  function say(k, text, col) { const p = stPos(k, ST[k].top + 30); FX.float(text, p[0], p[1], col); }

  function describe(b) {
    const w = [SD.SPECIES[b.species].name];
    if (b.shape) w.push(SD.SHAPES[b.shape].name.toLowerCase());
    if (b.wet && G.has("meter")) w.push("wet");
    return w.join(", ");
  }

  function bump(k) {
    const st = stations[k]; if (!st || st.cd > 0) return; st.cd = 0.45;
    const c = player.carry;
    // the broom sweeps whatever you walk into
    if (player.tool === "broom" && k !== "dust") return sweep(k);
    if (k === "dust") return dustStation();
    if (k === "rack") {
      if (handsFull()) return say(k, "Hands full");
      if (!lumber.length) return say(k, "No lumber left");
      player.carry = lumber.shift(); S.pick(); say(k, describe(player.carry), player.carry.wet && G.has("meter") ? "#8fd3ff" : "#fff");
      return;
    }
    if (k === "scrap") { if (c) { player.carry = null; S.drop(); const p = stPos(k); FX.emit("chip", p[0], p[1] - 20, 8); say(k, "Scrapped"); } return; }
    if (k === "safety") {
      const g = player.gear;
      if (g.glasses && g.muffs && g.stick) return say(k, "All set");
      Object.assign(g, { glasses: true, muffs: true, stick: true }); S.clean(); say(k, "Gear on", "#ffd166"); return;
    }
    if (k === "dry") return dryRack();
    if (k === "assembly") {
      if (!c) return;
      if (c.ruined) return say(k, "Ruined. Scrap it", "#ff8a7a");
      pile.push(c); player.carry = null; S.drop();
      const ev = c.evaluate(), p = stPos(k, 60);
      if (ev.q >= 90) { streak++; roundStats.clean++; addCoins(2 + Math.min(streak, 5), p[0], p[1]); FX.float(streak > 1 ? "Clean! x" + streak : "Clean!", p[0], p[1] - 20, "#ffd166", 24); S.clean(); }
      else { streak = 0; FX.float("Quality " + ev.q, p[0], p[1] - 20, ev.q >= 70 ? "#fff" : "#ff8a7a"); }
      checkAssembly(); return;
    }
    if (PROC.includes(k)) {
      if (c) {
        if (!st.board) { loadOn(k, c); player.carry = null; S.drop(); return; }
        if (k === "planer" && tool(k).infeed && st.queue.length < 3) { st.queue.push(c); player.carry = null; S.drop(); say(k, "In line: " + st.queue.length, "#8fd3ff"); return; }
        return say(k, "Busy");
      }
      if (player.tool) return;
      if (st.out.length) { player.carry = st.out.shift(); S.pick(); return; }
      if (st.board && st.done) { player.carry = st.board; st.board = null; st.done = false; feedNext(k); S.pick(); return; }
    }
  }
  function loadOn(k, b) {
    const st = stations[k];
    st.board = b; st.work = 0; st.done = false;
    if (k === "layout") startLayout();
    if (k === "cross" && tool(k).stop && !b.has("L")) { b.steps.push("L"); b.markErr = 0; say(k, "Stop block", "#ffd166"); }
  }
  function feedNext(k) { const st = stations[k]; if (!st.board && st.queue.length) loadOn(k, st.queue.shift()); }

  function sweep(k) {
    const st = stations[k], p = stPos(k, 10);
    if (st.dust <= 0.05) return say(k, "Clean");
    const vac = G.has("vac");
    st.dust = Math.max(0, st.dust - (vac ? 1.5 : 0.5));
    FX.emit("dust", p[0], p[1] + 10, vac ? 4 : 8); vac ? S.plane() : S.drop();
    if (st.dust <= 0.05) { st.dust = 0; say(k, "Clean!", "#bff0c0"); }
  }
  function dustStation() {
    const k = "dust";
    if (player.tool === "broom") { player.tool = null; S.drop(); return say(k, G.has("vac") ? "Vac away" : "Broom away"); }
    if (player.carry) return say(k, "Hands full");
    if ((G.has("dc") || G.has("cyclone")) && bin >= 0.5) {
      bin = 0; const p = stPos(k, 40); FX.emit("dust", p[0], p[1], 12); S.thud(); return say(k, "Bin emptied", "#bff0c0");
    }
    player.tool = "broom"; S.pick(); say(k, G.has("vac") ? "Shop vac" : "Broom");
  }
  function dryRack() {
    const k = "dry", c = player.carry;
    if (c) {
      if (drying.length >= 3) return say(k, "Rack full");
      if (!c.wet) return say(k, G.has("meter") ? "Already dry" : "Check it first?");
      drying.push({ b: c, t: 0 }); player.carry = null; S.drop(); return say(k, "Drying...", "#8fd3ff");
    }
    if (player.tool) return;
    const i = drying.findIndex(d => !d.b.wet);
    if (i >= 0) { player.carry = drying.splice(i, 1)[0].b; S.pick(); return say(k, "Dry!", "#bff0c0"); }
    if (drying.length) return say(k, "Still wet");
  }

  function jobTime(k, b) {
    const sp = b ? SD.SPECIES[b.species].time : 1, t = tool(k);
    let m = 1;
    if (k === "jointer") m = b && b.shape ? SD.SHAPES[b.shape].t : 0.8;
    return t.t * sp * m;
  }

  function finishStep(k, st) {
    const b = st.board, code = ST[k].code, t = tool(k);
    b.steps.push(code); st.done = true;
    const p = stPos(k, ST[k].top + 10);
    // dust and chips
    const made = t.kind === "hand" ? 0.08 : (k === "jointer" || k === "planer") ? 0.34 : 0.2;
    const col = collected(k);
    if (col === "bin" && bin < 1) bin = Math.min(1, bin + 1 / binSize());
    else if (col !== "vac") st.dust = Math.min(1.2, st.dust + made);
    if (k === "rip" && !b.flat && t.kind !== "hand") {
      const risk = t.kind === "held" ? 0.2 : G.has("riving") ? 0.12 : 0.35;
      if (Math.random() < risk) {
        b.ruined = true; st.stall = 4; FX.addShake(8); S.crack(); FX.emit("chip", p[0], p[1], 14);
        FX.float("Kickback!", p[0], p[1] - 10, "#ff8a7a", 26); return;
      }
    }
    if (k === "planer") {
      if (b.hard && !t.helical) {
        const risk = (b.species === "maple" ? 0.5 : 0.35) * (t.kind === "hand" ? 0.45 : 1);
        if (Math.random() < risk) { b.tearout = true; FX.float("Tearout", p[0], p[1] - 10, "#ff8a7a"); }
      }
      if (t.kind === "machine" && st.dust >= 0.5) { b.chips = true; FX.float("Chips pressed in", p[0], p[1] - 26, "#ff8a7a", 16); }
    }
    if (k === "cross") {
      if (b.knot && b.knotEnd) { b.knot = false; FX.float("Knot cut off", p[0], p[1] - 10, "#ffd166"); }
      if (b.check) { b.check = false; FX.float("Split end cut off", p[0], p[1] - 26, "#ffd166"); }
    }
    // in the right place in the order?
    const need = b.needed(), done = b.steps.filter((s, i) => b.steps.indexOf(s) === i);
    const ok = done.every((s, i) => need.indexOf(s) >= 0 && (i === 0 || need.indexOf(s) > need.indexOf(done[i - 1])));
    FX.emit("dust", p[0], p[1], 5);
    if (ok) { S.pick(); FX.float("+", p[0] + 18, p[1] - 6, "#bff0c0", 22); if (code !== "L" && code !== "C") G.mastery[code]++; }
    else S.drop();
    // planer infeed: done boards go to the outfeed, the next one starts
    if (k === "planer" && t.infeed && st.out.length < 4) { st.out.push(b); st.board = null; st.done = false; feedNext(k); }
  }

  function updateStations(dt) {
    for (const k in stations) {
      const st = stations[k]; st.cd = Math.max(0, st.cd - dt);
      if (st.stall > 0) { st.stall -= dt; continue; }
      if (!PROC.includes(k) || !st.board || st.done || k === "layout") continue;
      st.blocked = missingGear(k);
      if (st.blocked) continue;
      const t = tool(k);
      st.clog = t.kind === "machine" && st.dust >= 1;
      if (st.clog) continue;
      const near = rectDist(player.x, player.y, ST[k]) < 0.6 && !handsFull();
      if (present(k) && !near) continue;
      st.work += dt / jobTime(k, st.board);
      if (Math.random() < dt * 12) { const p = stPos(k); FX.emit(t.saw ? "dust" : "shaving", p[0], p[1] - 4, 1); }
      if (Math.random() < dt * 3) (t.saw ? S.saw : S.plane)();
      if (st.work >= 1) finishStep(k, st);
    }
    for (const d of drying) if (d.b.wet) { d.t += dt / 20; if (d.t >= 1) { d.b.wet = false; const p = stPos("dry", 70); FX.float("Dry!", p[0], p[1], "#bff0c0"); S.clean(); } }
    // assembly job
    if (assembling) {
      const jig = tool("assembly").kind === "machine";
      const near = rectDist(player.x, player.y, ST.assembly) < 0.6 && !handsFull();
      assembling.blocked = assembling.fast.kind === "brad" && !player.gear.glasses ? "glasses" : null;
      if (!assembling.blocked && (near || jig)) { assembling.work += dt / assembling.dur; if (Math.random() < dt * 4) S.thud(); }
      if (assembling.work >= 1) finishAssembly();
    }
  }

  // Layout mini-game: stop the marker on the line
  function startLayout() {
    if (layoutGame) return;
    layoutGame = { t: 0, target: 0.25 + Math.random() * 0.5, len: 24 + Math.floor(Math.random() * 24) };
  }
  function markLayout() {
    const st = stations.layout; if (!layoutGame || !st.board) return;
    const pos = layoutPos(), d = Math.abs(pos - layoutGame.target);
    const err = d < 0.04 ? 0 : d < 0.1 ? 1 : 2;
    st.board.markErr = err; st.board.steps.push("L"); st.done = true; layoutGame = null;
    if (err === 0) G.mastery.L++;
    const p = stPos("layout", 70);
    FX.float(err === 0 ? "On the mark!" : err === 1 ? "Close" : "Off the mark", p[0], p[1], err === 0 ? "#ffd166" : err === 1 ? "#fff" : "#ff8a7a", 22);
    err === 0 ? S.clean() : err === 2 ? S.bad() : S.pick();
  }
  function layoutPos() { const t = layoutGame.t * 0.8; return 0.5 - 0.5 * Math.cos(t * Math.PI); }

  function checkAssembly() {
    const need = SD.RECIPES[recipe].boards;
    if (assembling || pile.length < need) return;
    SD.UI.fastener(f => {
      const d = SD.fastTime(f, id => G.has(id)) * need / 3;
      assembling = { recipe, fast: f, work: 0, dur: d, boards: pile.splice(0, need) };
    });
  }
  function finishAssembly() {
    const a = assembling; assembling = null;
    const evs = a.boards.map(b => b.evaluate()), qs = evs.map(e => e.q);
    const avg = qs.reduce((x, y) => x + y, 0) / qs.length, min = Math.min(...qs);
    const str = Math.round(Math.min(avg, min + 20));
    const count = {}; a.boards.forEach(b => { count[b.species] = (count[b.species] || 0) + 1; });
    const species = Object.keys(count).sort((x, y) => count[y] - count[x])[0];
    const hard = SD.SPECIES[species].hard, drill = G.has("drill");
    const faults = evs.flatMap(e => e.faults).sort((x, y) => y.p - x.p).map(f => f.k);
    const def = { type: a.recipe, species, str, mult: a.fast.mult(hard, drill), fastFault: a.fast.fault(hard, drill), faults, wet: a.boards.some(b => b.wet) };
    yard.push(def); G.mastery.A++;
    const p = stPos("assembly", 50);
    FX.emit("dust", p[0], p[1], 10); FX.addShake(3); S.thud();
    FX.float(SD.RECIPES[a.recipe].name + " built", p[0], p[1] - 30, "#fff", 22);
    checkAssembly();
  }

  function addCoins(n, sx, sy) { G.coins += n; FX.emit("coin", sx, sy, Math.min(8, n)); S.coin(); }

  function endBuild(early) {
    if (phase !== "build") return;
    if (early && time > 5) { const b = Math.floor(time / 5); roundStats.early = b; G.coins += b; }
    layoutGame = null;
    phase = "place"; placeT = 0; placeQ = yard.splice(0);
  }

  // ---------- Place + defend ----------
  function hpFor(def) { return (40 + 0.8 * def.str) * (SD.SPECIES[def.species] || SD.SPECIES.pine).hp * def.mult; }
  function placeOne(def) {
    const gaps = slots.filter(s => s.gap);
    if (def.type === "catapult") {
      const free = [0, 1].filter(i => !cats.some(c => c.spot === i));
      if (free.length) { cats.push({ spot: free[0], q: def.str, species: def.species, t: 0, arm: 0 }); return TOWERS[free[0]]; }
      def = { ...def, type: "wall" };
    }
    if (def.type === "post") {
      const s = gaps.find(s => s.layers.length && !s.post);
      if (s) { s.post = def; const L = s.layers[0]; L.max *= 1.5; L.hp *= 1.5; return { x: 9.8, y: s.i * 2 + 1 }; }
      def = { ...def, type: "wall", str: def.str * 0.6 };
    }
    const s = gaps.filter(s => s.layers.length < 3).sort((a, b) => a.layers.length - b.layers.length)[0];
    if (!s) return null;
    const hp = hpFor(def);
    s.layers.push({ ...def, hp, max: hp, bucket: def.str >= 80 ? "g" : def.str >= 55 ? "o" : "p", warped: false });
    return { x: 10, y: s.i * 2 + 1 };
  }
  function startDefend() {
    phase = "defend"; defendT = 0; warpDone = false;
    const cfg = SD.roundCfg(G.round), gaps = slots.filter(s => s.gap);
    spawnQ = [];
    const span = Math.max(10, cfg.raiders * 1.5);
    for (let i = 0; i < cfg.raiders; i++) {
      const s = gaps[i % gaps.length];
      spawnQ.push({ at: 1 + (i / cfg.raiders) * span + Math.random() * 0.8, slot: s.i, big: Math.random() < cfg.big });
    }
    spawnQ.sort((a, b) => a.at - b.at);
  }
  function frontX(s) { return 10.35 + s.layers.length * 0.32 + 0.3; }

  function updateDefend(dt) {
    defendT += dt;
    while (spawnQ.length && spawnQ[0].at <= defendT) {
      const q = spawnQ.shift();
      raiders.push({ x: 18.5, y: q.slot * 2 + 0.6 + Math.random() * 0.8, slot: q.slot, big: q.big, walk: Math.random() * 6, state: "walk", pat: q.big ? 6 : 4, hit: 0, dizzy: 0, flee: false });
    }
    // wet wood warps partway through
    if (!warpDone && defendT > 8) {
      warpDone = true;
      for (const s of slots) for (const L of s.layers) if (L.wet && !L.warped) {
        L.warped = true; L.hp *= 0.7; const p = I.toScreen(10.2, s.i * 2 + 1, 50);
        FX.float("Warped!", p[0], p[1], "#8fd3ff"); queueClose("wet", p);
      }
    }
    for (let i = raiders.length - 1; i >= 0; i--) {
      const r = raiders[i], s = slots[r.slot], sp = (r.big ? 0.8 : 1.15) * dt;
      r.dizzy = Math.max(0, r.dizzy - dt);
      if (r.state === "walk") {
        r.walk += dt * 9;
        const fx = s.layers.length ? frontX(s) : 9.0;
        r.x -= sp;
        if (r.x <= fx) {
          if (s.layers.length) { r.x = fx; r.state = "attack"; }
          else { // got in
            raiders.splice(i, 1); hearts--; const p = I.toScreen(9, r.y, 30);
            FX.float("They got in!", p[0], p[1], "#ff8a7a", 22); FX.addShake(6); S.bad();
            continue;
          }
        }
      } else if (r.state === "attack") {
        if (!s.layers.length) { r.state = "walk"; continue; }
        r.hit = (r.hit + dt * 2.2) % 1;
        r.pat -= dt;
        const L = s.layers[s.layers.length - 1];
        L.hp -= (r.big ? 11 : 6) * dt;
        if (Math.random() < dt * 3) { const p = I.toScreen(r.x - 0.3, r.y, 22); FX.emit("chip", p[0], p[1], 2); if (Math.random() < 0.4) S.bonk(); FX.addShake(0.6); }
        if (L.hp <= 0) breakLayer(s, L);
        if (r.pat <= 0) { r.state = "flee"; r.flee = true; r.dizzy = 1; stopRaider(r); }
      } else if (r.state === "flee") {
        r.walk += dt * 14; r.x += sp * 2.2;
        if (r.x > 19) raiders.splice(i, 1);
      }
    }
    // catapults
    for (const c of cats) {
      c.arm = Math.max(0, c.arm - dt * 3);
      c.t -= dt; if (c.t > 0) continue;
      const T = TOWERS[c.spot], range = 6 + c.q / 25;
      const tgt = raiders.filter(r => r.state !== "flee" && r.x > 10.6 && Math.hypot(r.x - T.x, r.y - T.y) < range + 4).sort((a, b) => a.x - b.x)[0];
      if (!tgt) continue;
      c.t = 2.6 * (2 - c.q / 100); c.arm = 1;
      const miss = Math.random() < (100 - c.q) / 150;
      rocks.push({ fx: T.x + 0.9, fy: T.y + 0.9, tx: tgt.x + (miss ? 1.2 : 0), ty: tgt.y + (miss ? 0.6 : 0), t: 0, target: miss ? null : tgt });
      S.thud();
    }
    for (let i = rocks.length - 1; i >= 0; i--) {
      const k = rocks[i]; k.t += dt / 0.8;
      if (k.t >= 1) {
        rocks.splice(i, 1); const p = I.toScreen(k.tx, k.ty, 0);
        FX.emit("dust", p[0], p[1], 6);
        if (k.target && raiders.includes(k.target) && k.target.state !== "flee") { k.target.state = "flee"; k.target.flee = true; k.target.dizzy = 1.5; stopRaider(k.target, true); }
        else FX.float("Miss", p[0], p[1] - 10, "#fff", 14);
      }
    }
    if (hearts <= 0) return endRound(true);
    if (!spawnQ.length && !raiders.some(r => r.state !== "flee") && !rocks.length) endRound(false);
  }
  function stopRaider(r, byRock) {
    roundStats.stopped++;
    const p = I.toScreen(r.x, r.y, 40);
    FX.float(byRock ? "Bonk!" : "Ran off", p[0], p[1], "#ffd166", byRock ? 22 : 16);
    addCoins(5, p[0], p[1]); S.bonk();
  }
  function breakLayer(s, L) {
    s.layers.splice(s.layers.indexOf(L), 1); roundStats.broke++;
    if (s.post && !s.layers.length) s.post = null;
    const p = I.toScreen(10.2, s.i * 2 + 1, 30);
    FX.emit("plank", p[0], p[1], 6); FX.emit("chip", p[0], p[1], 10); FX.addShake(9); S.crack();
    const kind = L.fastFault || (L.warped ? "wet" : L.faults[0]) || null;
    if (kind) queueClose(kind, p); else FX.float("Too many raiders", p[0], p[1] - 20, "#fff", 16);
  }
  function queueClose(kind, p) {
    G.seen[kind] = (G.seen[kind] || 0) + 1;
    if (G.seen[kind] <= 2) { if (!closeups.some(c => c.kind === kind)) closeups.push({ kind }); }
    else FX.float(SD.FAULTS[kind].say, p[0], p[1] - 34, "#ffd166", 16);
  }

  function endRound(lost) {
    if (phase !== "defend") return;
    phase = "summary";
    let standing = 0, close = 0;
    for (const s of slots) for (const L of s.layers) { standing++; if (L.hp < L.max * 0.15) close++; }
    const standCoins = lost ? 0 : standing * 10;
    G.coins += standCoins;
    const stars = lost ? 0 : hearts === 3 && roundStats.broke === 0 ? 3 : hearts === 3 ? 2 : 1;
    const lines = [["Raiders stopped", roundStats.stopped], ["Defenses standing", standing + (lost ? "" : "  (+" + standCoins + ")")], ["Clean boards", roundStats.clean]];
    if (roundStats.early) lines.push(["Early start bonus", "+" + roundStats.early]);
    lines.push(["Coins this round", "+" + (G.coins - roundStartCoins)]);
    let note = "";
    if (!lost && (close || hearts === 1)) note = "Close! One more hit and they were in.";
    if (lost) note = "You keep your coins. Build stronger and try again.";
    if (!lost && G.round === 5) note = "Level complete! The siege goes on: endless rounds next.";
    if (!lost) { G.best = Math.max(G.best, G.round); save(G.round); }
    setTimeout(() => SD.UI.summary({ round: G.round, lost, stars, lines, note }, () => {
      if (lost) { const sn = JSON.parse(snapshot); slots = sn.slots; cats = sn.cats; yard = sn.yard; startBuild(true); return; }
      phase = "shop";
      SD.UI.shop(G, () => { G.round++; startBuild(false); });
    }), 700);
  }

  // ---------- Guide arrow ----------
  function guideTarget() {
    if (!G.guide || phase !== "build") return null;
    const c = player.carry;
    if (assembling && assembling.blocked) return "safety";
    for (const k of PROC) if (stations[k].blocked && stations[k].board) return "safety";
    // clogged machine: get the broom, then sweep it
    const clog = PROC.find(k => stations[k].clog && stations[k].board);
    if (clog && !c) return player.tool === "broom" ? clog : "dust";
    if ((G.has("dc") || G.has("cyclone")) && bin >= 1 && !c && !player.tool) return "dust";
    if (player.tool === "broom") { const dirty = PROC.find(k => stations[k].dust >= 0.5); return dirty || "dust"; }
    if (c) {
      if (c.ruined) return "scrap";
      if (c.wet && G.has("meter") && owned("dry") && !c.steps.length && drying.length < 3) return "dry";
      let next = c.needed().find(s => !c.has(s));
      if (next === "L" && tool("cross").stop) next = "C";
      if (!next) return "assembly";
      const k = CODE_ST[next];
      if (missingGearFor(k)) return "safety";
      const st = stations[k];
      if (!st.board || (k === "planer" && tool(k).infeed && st.queue.length < 3)) return k;
      return null;
    }
    for (const k of PROC) if (stations[k].out.length || (stations[k].board && stations[k].done)) return k;
    for (const k of PROC) if (stations[k].board && present(k) && !stations[k].done) return k;
    if (drying.some(d => !d.b.wet)) return "dry";
    if (assembling && tool("assembly").kind !== "machine") return "assembly";
    return lumber.length ? "rack" : null;
  }
  // gear check before a board is on the machine
  function missingGearFor(k) { return missingGear(k); }

  // ---------- Drawing ----------
  function drawWorld() {
    const items = [];
    for (const k in ST) {
      const s = ST[k];
      items.push({ key: s.x + s.y + (s.w + s.d) / 2, draw: () => drawStation(k) });
    }
    for (const s of slots) {
      if (!s.gap) for (const y of [s.i * 2, s.i * 2 + 1]) items.push({ key: 10.15 + y + 0.5, draw: () => I.drawSprite(ctx, A.pal(), 10, y, 0) });
      else {
        for (const y of [s.i * 2, s.i * 2 + 2]) items.push({ key: 10.2 + y, draw: () => I.drawSprite(ctx, A.gatePost(), 9.9, y - 0.2, 0) });
        s.layers.forEach((L, li) => items.push({ key: 10.3 + li * 0.3 + s.i * 2 + 1, draw: () => drawLayer(s, L, li) }));
        if (s.post) items.push({ key: 9.6 + s.i * 2 + 1, draw: () => I.drawSprite(ctx, A.brace(s.post.species), 9.85, s.i * 2, 0) });
      }
    }
    cats.forEach(c => { const T = TOWERS[c.spot]; items.push({ key: T.x + T.y + 1.8, draw: () => drawCat(c) }); });
    items.push({ key: player.x + player.y, draw: drawPlayer });
    raiders.forEach(r => items.push({ key: r.x + r.y, draw: () => { const p = I.toScreen(r.x, r.y, 0); A.raider(ctx, p[0], p[1], r, clock); } }));
    items.sort((a, b) => a.key - b.key).forEach(it => it.draw());
    for (const k of rocks) {
      const x = k.fx + (k.tx - k.fx) * k.t, y = k.fy + (k.ty - k.fy) * k.t, z = 30 + Math.sin(k.t * Math.PI) * 110;
      const p = I.toScreen(x, y, z); ctx.fillStyle = "#9aa3a8"; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 7); ctx.fill(); ctx.strokeStyle = I.OL; ctx.lineWidth = 2.4; ctx.stroke();
      const q = I.toScreen(x, y, 0); ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(q[0], q[1], 6, 3, 0, 0, 7); ctx.fill();
    }
  }
  function drawStation(k) {
    if (!owned(k)) return;
    const s = ST[k], st = stations[k], t = tool(k);
    let spr;
    if (k === "rack") spr = A.STATIONS.rack("", Math.min(12, lumber.length));
    else spr = A.STATIONS[k](t.v);
    if (collected(k) === "bin" && (k === "rip" || k === "cross")) I.drawSprite(ctx, A.duct(), s.x + 0.15, s.y + 0.15, s.top + 6);
    let jig = 0;
    if (PROC.includes(k) && st.board && !st.done && !st.blocked && !st.clog && t.kind === "machine" && st.stall <= 0) jig = Math.sin(clock * 60) * 0.8;
    I.drawSprite(ctx, spr, s.x, s.y, jig);
    if (st.board) { const p = stPos(k, s.top + 4); A.boardItem(ctx, p[0], p[1], st.board); }
    st.queue.forEach((b, i) => { const p = I.toScreen(s.x - 0.25, s.y + 0.45, s.top - 6 + i * 6); A.boardItem(ctx, p[0], p[1], b); });
    st.out.forEach((b, i) => { const p = I.toScreen(s.x + s.w + 0.2, s.y + 0.5, 8 + i * 6); A.boardItem(ctx, p[0], p[1], b); });
    if (k === "dry") drying.forEach((d, i) => { const p = I.toScreen(s.x + 0.5, s.y + 0.7, 12 + i * 18); A.boardItem(ctx, p[0], p[1], d.b); });
    if (k === "assembly") {
      pile.forEach((b, i) => { const p = I.toScreen(s.x + 0.6, s.y + 0.5 + i * 0.25, s.top + 4); A.boardItem(ctx, p[0], p[1], b); });
      if (assembling) { const p = stPos(k, s.top + 8); ctx.globalAlpha = 0.9; A.boardItem(ctx, p[0], p[1], assembling.boards[0]); ctx.globalAlpha = 1; }
    }
    if (st.dust > 0.1) I.drawSprite(ctx, A.dustPile(Math.min(5, Math.ceil(st.dust * 4))), s.x + s.w * 0.5 - 0.3, s.y + s.d - 0.1, 0);
  }
  function drawLayer(s, L, li) {
    const shake = L.hp < L.max * 0.35 ? Math.sin(clock * 30) * 1.2 : 0;
    I.drawSprite(ctx, A.wall(L.species, L.bucket, li), 9.75 + shake * 0.02, s.i * 2, 0);
    if (phase === "defend" || phase === "place") {
      const p = I.toScreen(10.2 + li * 0.32, s.i * 2 + 1, 64 + li * 6);
      ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(p[0] - 16, p[1], 32, 5);
      ctx.fillStyle = L.hp / L.max > 0.5 ? "#5cd16a" : L.hp / L.max > 0.25 ? "#f2b632" : "#ff6b5b";
      ctx.fillRect(p[0] - 16, p[1], 32 * Math.max(0, L.hp / L.max), 5);
    }
  }
  function drawCat(c) {
    const T = TOWERS[c.spot];
    I.drawSprite(ctx, A.catapultBase(c.species), T.x, T.y, 0);
    const piv = I.toScreen(T.x + 1, T.y + 0.9, 38), ang = -0.4 - c.arm * 1.6;
    const tip = [piv[0] + Math.cos(ang) * 34, piv[1] + Math.sin(ang) * 34];
    ctx.lineCap = "round"; ctx.strokeStyle = I.OL; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(piv[0] - Math.cos(ang) * 12, piv[1] - Math.sin(ang) * 12); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
    ctx.strokeStyle = "#b07a46"; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = "#7a4a24"; ctx.beginPath(); ctx.arc(tip[0], tip[1], 8, 0, 7); ctx.fill(); ctx.strokeStyle = I.OL; ctx.lineWidth = 2.4; ctx.stroke();
  }
  function drawPlayer() {
    const p = I.toScreen(player.x, player.y, 0);
    A.person(ctx, p[0], p[1], { walk: player.moving ? player.walk : 0, face: player.face, glasses: player.gear.glasses, muffs: player.gear.muffs, shirt: "#2f8f6b", apron: "#c9862b" });
    if (player.tool === "broom") A.broom(ctx, p[0] + 4 * player.face, p[1], G.has("vac"));
    if (player.carry) {
      A.boardItem(ctx, p[0], p[1] - 34, player.carry);
      if (player.carry.ruined) { ctx.strokeStyle = "#ff6b5b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p[0] - 10, p[1] - 40); ctx.lineTo(p[0] + 10, p[1] - 24); ctx.stroke(); }
    }
  }

  function drawOverlays() {
    if (phase === "build") for (const k in ST) { if (!owned(k)) continue; const s = ST[k], p = I.toScreen(s.x + s.w, s.y + s.d, 0); nameTag(ST[k].label || tool(k).name, p[0] - 4, p[1] - 4); }
    for (const k of PROC) {
      const st = stations[k], s = ST[k];
      if (!st.board) continue;
      const p = stPos(k, s.top + 34);
      if (st.blocked) { gearIcon(p[0], p[1] - 6, st.blocked); continue; }
      if (st.stall > 0) { label("Stopped", p[0], p[1], "#ff6b5b", 16); continue; }
      if (st.done) { ring(p[0], p[1], 1, "#5cd16a"); tickMark(p[0], p[1]); continue; }
      if (st.clog) { label("Clogged!", p[0], p[1], "#ff8a7a", 16); continue; }
      if (k !== "layout") ring(p[0], p[1], st.work, present(k) ? "#ffd166" : "#8fd3ff");
      if (present(k) && k !== "layout" && rectDist(player.x, player.y, s) > 0.6) handIcon(p[0], p[1] - 22);
    }
    for (const d of drying) if (d.b.wet) { const p = stPos("dry", 84); ring(p[0], p[1], d.t, "#8fd3ff"); break; }
    if (assembling) {
      const p = stPos("assembly", 70);
      if (assembling.blocked) gearIcon(p[0], p[1] - 6, assembling.blocked);
      else { ring(p[0], p[1], assembling.work, "#ffd166"); if (tool("assembly").kind !== "machine" && rectDist(player.x, player.y, ST.assembly) > 0.6) handIcon(p[0], p[1] - 22); }
    }
    if (phase === "build") {
      const n = SD.RECIPES[recipe].boards, p = stPos("assembly", 64);
      label(pile.length + " / " + n, p[0] + 44, p[1] + 26, "#fff");
      if (yard.length) { const q = I.toScreen(8.9, 9.4, 0); yard.forEach((d, i) => { ctx.fillStyle = A.SPEC[d.species]; ctx.fillRect(q[0] - 30 + i * 9, q[1] - 26 - (i % 2) * 4, 7, 24); }); label("Ready: " + yard.length, q[0], q[1] + 14, "#fff"); }
      if (G.has("dc") || G.has("cyclone")) {
        const q = stPos("dust", 118); ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(q[0] - 18, q[1], 36, 6);
        ctx.fillStyle = bin >= 1 ? "#ff6b5b" : bin > 0.7 ? "#f2b632" : "#8fd3ff"; ctx.fillRect(q[0] - 18, q[1], 36 * bin, 6);
        if (bin >= 1) label("Bin full!", q[0], q[1] - 6, "#ff8a7a", 15);
      }
    }
    const g = guideTarget();
    if (g) { const p = stPos(g, ST[g].top + 70); const b = Math.sin(clock * 6) * 5; ctx.fillStyle = "#ffd166"; ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p[0] - 12, p[1] - 14 + b); ctx.lineTo(p[0] + 12, p[1] - 14 + b); ctx.lineTo(p[0], p[1] + 2 + b); ctx.closePath(); ctx.stroke(); ctx.fill(); }
    if (layoutGame) drawLayoutGame();
  }
  function ring(x, y, f, col) {
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.stroke();
    ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, f)); ctx.stroke();
  }
  function tickMark(x, y) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x - 1, y + 4); ctx.lineTo(x + 6, y - 4); ctx.stroke(); }
  function gearIcon(x, y, what) {
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill(); ctx.strokeStyle = "#d9483b"; ctx.lineWidth = 3; ctx.stroke();
    if (what === "glasses") { ctx.strokeStyle = "#222"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x - 6, y, 5, 4, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x + 6, y, 5, 4, 0, 0, 7); ctx.stroke(); }
    else if (what === "muffs") { ctx.strokeStyle = "#222"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y + 2, 9, Math.PI, 0); ctx.stroke(); ctx.fillStyle = "#d9483b"; ctx.fillRect(x - 12, y, 6, 9); ctx.fillRect(x + 6, y, 6, 9); }
    else { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.7); ctx.fillStyle = "#f2c400"; ctx.fillRect(-11, -3, 22, 6); ctx.fillRect(4, -3, 6, 9); ctx.restore(); }
    label(GEAR_WORD[what], x, y + 30, "#ff8a7a", 14);
  }
  function handIcon(x, y) {
    const b = Math.sin(clock * 8) * 2; ctx.fillStyle = "#fff"; ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y + b, 9, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#6b4a2f"; ctx.fillRect(x - 4, y - 3 + b, 8, 7);
  }
  function nameTag(t, x, y) {
    ctx.font = "800 11px Nunito, sans-serif"; const w = ctx.measureText(t).width + 10;
    ctx.fillStyle = "rgba(255,247,230,.85)"; A.rr(ctx, x - w / 2, y - 12, w, 16, 6);
    ctx.fillStyle = "#3b2a1e"; ctx.textAlign = "center"; ctx.fillText(t, x, y);
  }
  function label(t, x, y, col, size) {
    ctx.font = `${size || 15}px "Lilita One", sans-serif`; ctx.textAlign = "center";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(40,25,10,.8)"; ctx.strokeText(t, x, y); ctx.fillStyle = col || "#fff"; ctx.fillText(t, x, y);
  }
  function drawLayoutGame() {
    const x0 = 300, y0 = 440, w = 360;
    ctx.fillStyle = "rgba(30,20,10,.75)"; A.rr(ctx, x0 - 16, y0 - 44, w + 32, 84, 12);
    ctx.fillStyle = "#f2c400"; ctx.fillRect(x0, y0 - 10, w, 26);
    ctx.fillStyle = "#222"; ctx.font = "800 11px Nunito"; ctx.textAlign = "center";
    for (let i = 0; i <= 48; i++) { const x = x0 + (i / 48) * w; ctx.fillRect(x, y0 - 10, 1, i % 4 === 0 ? 12 : 6); if (i % 8 === 0) ctx.fillText(String(layoutGame.len - 4 + i / 8 * 2), x, y0 + 14); }
    const tx = x0 + layoutGame.target * w;
    ctx.fillStyle = "#d9483b"; ctx.fillRect(tx - 2, y0 - 16, 4, 38);
    const px = x0 + layoutPos() * w;
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(px - 9, y0 - 30); ctx.lineTo(px + 9, y0 - 30); ctx.lineTo(px, y0 - 14); ctx.fill();
    label("Mark it! Press Space", x0 + w / 2, y0 - 26, "#ffd166", 16);
  }

  function drawHud() {
    ctx.fillStyle = "rgba(40,26,14,.82)"; ctx.fillRect(0, 0, W, 46);
    label("Round " + G.round, 58, 30, "#ffd166", 22);
    // coins
    ctx.fillStyle = "#f2b632"; ctx.beginPath(); ctx.arc(140, 23, 10, 0, 7); ctx.fill(); ctx.fillStyle = "#c9862b"; ctx.fillRect(138, 17, 4, 12);
    ctx.textAlign = "left"; label(String(G.coins), 170, 30, "#fff", 20);
    if (phase === "build" || phase === "place") {
      const m = Math.max(0, Math.ceil(time)), s = Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
      const pulse = time < 20 ? 1 + Math.abs(Math.sin(clock * 6)) * 0.25 : 1;
      label(s, 300, 32, time < 20 ? "#ff8a7a" : "#fff", Math.round(26 * pulse));
      label("Boards " + lumber.length, 400, 30, "#e3c08a", 16);
      if (streak > 1) label("Streak x" + streak, 500, 30, "#ffd166", 16);
      Object.keys(SD.RECIPES).forEach((id, i) => {
        const R = SD.RECIPES[id], x = 610 + i * 112, on = recipe === id, lock = R.round > G.round;
        ctx.fillStyle = lock ? "rgba(255,255,255,.08)" : on ? "#ffd166" : "rgba(255,255,255,.18)"; A.rr(ctx, x, 6, 104, 34, 8);
        ctx.font = '15px "Lilita One"'; ctx.textAlign = "left"; ctx.fillStyle = lock ? "rgba(255,255,255,.35)" : on ? "#3b2a1e" : "#fff";
        ctx.fillText((i + 1) + "  " + (lock ? "Round " + R.round : R.name), x + 8, 22);
        ctx.font = "800 11px Nunito"; ctx.fillText(lock ? "" : R.boards + " boards", x + 24, 35);
      });
    } else {
      for (let i = 0; i < 3; i++) shield(300 + i * 34, 23, i < hearts);
      label(raiders.filter(r => r.state !== "flee").length + spawnQ.length + " raiders", 470, 30, "#fff", 18);
    }
    if (phase === "build") {
      ctx.fillStyle = "#d9483b"; A.rr(ctx, 836, 498, 114, 34, 9); label("Raid! (Enter)", 893, 521, "#fff", 16);
      ctx.font = "800 12px Nunito"; ctx.textAlign = "left"; ctx.fillStyle = "rgba(60,40,20,.9)";
      ctx.fillText("Arrows: move   Walk into things   1-3: what to build   H: arrow   M: sound", 12, 528);
      gearRow();
    }
  }
  function gearRow() {
    const g = player.gear, items = [["glasses", "Glasses"], ["muffs", "Muffs"], ["stick", "Push stick"]];
    ctx.font = "800 11px Nunito, sans-serif"; ctx.textAlign = "left";
    let x = 560;
    for (const [k, t] of items) { ctx.fillStyle = g[k] ? "#2b8a4a" : "rgba(60,40,20,.45)"; ctx.fillText((g[k] ? "\u2713 " : "\u2013 ") + t, x, 528); x += ctx.measureText(t).width + 26; }
  }
  function shield(x, y, on) {
    ctx.fillStyle = on ? "#d9483b" : "rgba(255,255,255,.2)"; ctx.beginPath();
    ctx.moveTo(x - 11, y - 11); ctx.lineTo(x + 11, y - 11); ctx.lineTo(x + 11, y + 1); ctx.quadraticCurveTo(x, y + 14, x, y + 14); ctx.quadraticCurveTo(x - 11, y + 8, x - 11, y + 1); ctx.closePath(); ctx.fill();
  }

  // Close-up card (top right), about 3 seconds each
  const closeCv = document.createElement("canvas"); closeCv.width = 300; closeCv.height = 146; const cc = closeCv.getContext("2d");
  function updateClose(dt) {
    if (!closeNow && closeups.length) { closeNow = { ...closeups.shift(), t: 0 }; SD.Closeup.card(cc, closeNow.kind, 300, 146); }
    if (closeNow) { closeNow.t += dt; if (closeNow.t > 3.2) closeNow = null; }
  }
  function drawClose() {
    if (!closeNow) return;
    const k = Math.min(1, closeNow.t * 5, (3.2 - closeNow.t) * 5);
    ctx.save(); ctx.globalAlpha = k; ctx.translate(648, 58 + (1 - k) * -20);
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(4, 6, 300, 146); ctx.drawImage(closeCv, 0, 0); ctx.restore();
  }
  function drawBanner(dt) {
    if (!banner) return; banner.t += dt; if (banner.t > 2.6) { banner = null; return; }
    const k = Math.min(1, banner.t * 4, (2.6 - banner.t) * 3);
    ctx.globalAlpha = k; ctx.fillStyle = "rgba(40,26,14,.8)"; ctx.fillRect(0, 210, W, 90);
    label(banner.text, W / 2, 256, "#ffd166", 44); label(banner.sub, W / 2, 286, "#fff", 18); ctx.globalAlpha = 1;
  }

  // ---------- Loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    if (phase === "build") {
      time -= dt; if (time <= 0) { time = 0; endBuild(false); }
      movePlayer(dt); updateStations(dt);
      if (layoutGame) { layoutGame.t += dt; if (rectDist(player.x, player.y, ST.layout) > 1.2) { /* keep waiting */ } }
      if (stations.layout.board && !stations.layout.done && !layoutGame) startLayout();
    } else if (phase === "place") {
      placeT += dt;
      if (placeT > 0.35) {
        placeT = 0;
        if (placeQ.length) { const d = placeQ.shift(); const at = placeOne(d); if (at) { const p = I.toScreen(at.x, at.y, 0); FX.emit("dust", p[0], p[1], 10); S.thud(); FX.addShake(3); } }
        else startDefend();
      }
    } else if (phase === "defend") updateDefend(dt);
    updateClose(dt); FX.update(dt);
    if (!bg) bg = makeBg();
    const [ox, oy] = FX.offset();
    ctx.save(); ctx.translate(ox, oy);
    ctx.drawImage(bg, 0, 0); drawWorld(); FX.draw(ctx); drawOverlays();
    ctx.restore();
    drawHud(); drawClose(); drawBanner(dt);
    requestAnimationFrame(frame);
  }

  function fit() {
    const k = Math.min(innerWidth / 990, innerHeight / 570, 2);
    document.getElementById("stage").style.transform = `scale(${k})`;
  }
  addEventListener("resize", fit); fit();

  // ---------- Start: no menu, straight into the shop ----------
  newGame();
  const had = load();
  if (had && G.round >= 1) { firstBoard = false; phase = "shop"; SD.UI.shop(G, () => { G.round++; startBuild(false); }); }
  else { G.round = 1; startBuild(false); }
  requestAnimationFrame(frame);

  // Test hooks
  SD.Game = {
    state: () => ({ phase, time, hearts, recipe, lumber: lumber.length, pile: pile.length, yard: yard.length, player, stations, slots, cats, raiders: raiders.length, coins: G.coins, layoutGame: !!layoutGame, assembling: !!assembling, bin, drying: drying.length, mastery: G.mastery }),
    endBuild: () => endBuild(true), setTime: t => { time = t; }, teleport: (x, y) => { player.x = x; player.y = y; },
    bump, markLayout, tool, guide: guideTarget,
    give: (type, str, species) => yard.push({ type, species: species || "pine", str, mult: 1, fastFault: null, faults: str < 70 ? ["cup"] : [], wet: false }),
    own: (...ids) => { ids.forEach(id => { if (!G.has(id)) G.upgrades.push(id); }); bg = null; },
    carry: o => { player.carry = new SD.Board(o); },
    setRound: r => { G.round = r; startBuild(false); }
  };
})();
