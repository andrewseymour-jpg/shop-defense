// Game: shop (build phase), fort (defend phase), HUD and the loop.
(function () {
  const I = SD.Iso, A = SD.Art, FX = SD.FX, S = FX.S;
  const cv = document.getElementById("cv"), ctx = cv.getContext("2d");
  const W = 960, H = 540, RES = I.RES;
  cv.width = W * RES; cv.height = H * RES;   // drawn sharper than the layout size (see SD.Iso.RES)

  // ---------- Layout ----------
  // The shop floor runs from x = X0 to 10 and y = 0 to 10 (the fort wall is at x = 10).
  // Aisles about 2 tiles wide, so touching a station to use it never catches the wrong one.
  // stage: the stage (SD.Siege.stageOf) it opens at, so the first waves have only a few tools.
  const X0 = -5;
  const ST = {
    rack: { x: -5, y: 1, w: 1, d: 3, top: 0, label: "Lumber" },
    scrap: { x: -5, y: 5.2, w: 1, d: 1, top: 30, label: "Scrap" },
    safety: { x: -5, y: 7, w: 1, d: 1, top: 50, label: "Safety gear", gear: true },
    dry: { x: -5, y: 8.4, w: 1, d: 1.4, top: 56, label: "Drying rack", own: "dry" },
    jointer: { x: -2.5, y: 0, w: 2, d: 1, top: 40, code: "J", stage: 3 },
    planer: { x: 1, y: 0, w: 2, d: 1, top: 40, code: "P", stage: 3 },
    dust: { x: 3.4, y: 8.7, w: 1, d: 1, top: 40, label: "Dust", stage: 3 },
    router: { x: 5.8, y: 0, w: 1.2, d: 1, top: 34, code: "M", stage: 5 },
    rip: { x: -2, y: 3.5, w: 2, d: 2, top: 36, code: "R", stage: 4 },
    layout: { x: 1.5, y: 3.5, w: 2, d: 1, top: 36, code: "L", label: "Layout", stage: 2 },
    drill: { x: 5.5, y: 3.5, w: 1, d: 1.2, top: 34, code: "D", stage: 5 },
    cross: { x: 1.5, y: 6.2, w: 2, d: 1, top: 36, code: "C" },
    curve: { x: -2, y: 7.4, w: 2, d: 1.2, top: 34, code: "S", stage: 4 },
    assembly: { x: 5.5, y: 7, w: 2, d: 2, top: 32, label: "Assembly" }
  };
  const STEP_ST = { J: "jointer", P: "planer", R: "rip", L: "layout" };
  const PROC = ["jointer", "planer", "rip", "layout", "cross", "curve", "drill", "router"];
  const PARTS = ["S", "D", "M"];
  const GAP_ORDER = [2, 0, 4, 1, 3];
  // Tower pads beside the road (0 and 3 keep their old places, so saved forts still load). The road snakes back and forth
  // in four legs (x 24, 20.4, 16.8, 13.2): pads between two legs see raiders go by twice, the ones at the ends see the turns.
  const TOWERS = [{ x: 10.4, y: -2.4 }, { x: 14.1, y: -2.0 }, { x: 14.1, y: 2.4 }, { x: 10.4, y: 10.4 }, { x: 14.1, y: 6.8 },
    { x: 17.7, y: -2.0 }, { x: 17.7, y: 2.6 }, { x: 17.7, y: 7.2 }, { x: 21.3, y: -2.6 }, { x: 21.3, y: 2.0 }, { x: 21.3, y: 6.6 },
    { x: 14.1, y: 11.0 }, { x: 21.3, y: 11.0 }, { x: 18.6, y: -5.6 }].map(T => ({ ...T, out: true }));
  // Range (tiles from the middle of the pad): catapults reach far but load slowly; ballistas are short and quick
  const towerRange = c => (c.kind === "ballista" ? 3.2 : 4.6) + 0.4 * ((c.lv || 1) - 1) + (c.q || 0) / 200;
  // Level 4 and 5: a tower takes one of three paths (picked in a box when it reaches Level 4; Level 5 makes it stronger).
  const PATHS = {
    catapult: [{ id: "fast", name: "Quick loader", say: "Throws much faster", col: "#3c8dd6", more: "Level 4 throws about one and a half times as fast. Level 5 throws twice as fast. Good when lots of raiders come." }, { id: "power", name: "Big stone", say: "Hits much harder", col: "#d9483b", more: "Level 4 rocks hit 30% harder, Level 5 rocks 55% harder. Big hits get past armour. Good on armoured raiders and rams." }, { id: "splash", name: "Scatter shot", say: "Hits everyone near the rock", col: "#3aa55a", more: "The rock hurts everyone close by, almost as much as the one it lands on. Level 5 covers a bigger area. Good when raiders bunch up." }],
    ballista: [{ id: "fast", name: "Repeater", say: "Shoots much faster", col: "#3c8dd6", more: "Level 4 shoots about one and a half times as fast. Level 5 shoots twice as fast. Good on runners and lots of raiders." }, { id: "power", name: "Heavy bolt", say: "Hits harder. Goes through shields and armour", col: "#d9483b", more: "Bolts hit harder and get past shields, roofs and armour. Level 5 does both even more. Good on shield raiders, armour and rams." }, { id: "pierce", name: "Long bolt", say: "Goes through more raiders in a row", col: "#3aa55a", more: "Each bolt goes on through 3 raiders in a row. Level 5: 4 in a row. Good when raiders walk close together." }]
  };
  const pathOf = c => c.path && (PATHS[c.kind] || []).find(p => p.id === c.path);
  // a tower at Level 4 or 5 still waiting for its path (the pick box shows for it)
  const forkCat = () => ["build", "place", "defend"].includes(phase) ? cats.find(c => (c.lv || 1) >= 4 && !c.path) || null : null;
  const DECOY_X = 12.25;
  // Spike barricade spots on the road (ax: the way the log lies, across the road). The one on the last leg (5) only
  // when that leg reaches it (a gap at y 7 or lower).
  const ROAD_SPOTS = [{ x: 24, y: 2, ax: "x" }, { x: 24, y: 7, ax: "x" }, { x: 20.4, y: 4, ax: "x" }, { x: 16.8, y: 2, ax: "x" }, { x: 16.8, y: 7, ax: "x" },
    { x: 13.2, y: 7, ax: "x" }, { x: 18.6, y: -3, ax: "y" }, { x: 22.2, y: 10, ax: "y" }, { x: 15.0, y: 10, ax: "y" }];
  const roadSpotOpen = i => i !== 5 || laneSlots().some(s => s.i * 2 + 1 < 6.5);
  // enemies hit harder as the levels go up (less than their health grows)
  const dmgK = () => Math.sqrt(SG.hpScale(G.level, G.wave));
  const ROAD_SP = 1.6; // the road is long: everyone walks faster than their ENEMY speed
  const CODE_ST = { J: "jointer", P: "planer", R: "rip", L: "layout", C: "cross", S: "curve", D: "drill", M: "router" };
  const SG = SD.Siege;

  // ---------- State ----------
  const G = SD.G = {
    round: 1, level: 1, wave: 1, coins: 0, two: false, upgrades: [], seen: {}, best: 0, guide: true, lvl: { stars: [], q: [] },
    mastery: { J: 0, P: 0, R: 0, L: 0, A: 0, S: 0, D: 0, M: 0 },
    has(id) { return this.upgrades.includes(id); }
  };
  function freshSlots() { return [0, 1, 2, 3, 4].map(i => ({ i, gap: false, layers: [], post: null })); }
  let fortView = null, info = null, kept = [], sellAsk = null, craters = [], midPlace = false, wadeTip = false, made = [], slots = freshSlots(), cats = [], yard = [], lumber = [], pile = [], raiders = [], rocks = [], drying = [], decoys = [], spikes = [];
  let cfg = null, placeSel = 0, endNote = null;
  let phase = "build", time = 0, clock = 0, hearts = 3, recipe = "wall", streak = 0, assembling = null, bin = 0;
  let player, players = [], stations, coopStash = null, remote = null, guest = null, roundStats, snapshot, tryId = 0, closeups = [], closeNow = null, banner = null, spawnQ = [], defendT = 0, warpDone = false;
  let ladderTip = false, lastGroup = 0, raiderId = 0, layoutGame = null, keys = {}, bg = null, placeQ = [], firstBoard = true, roundStartCoins = 0;

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem("sd_save_v1") || "null");
      if (s) Object.assign(G, { round: s.round || 1, coins: s.coins, upgrades: s.upgrades || [], seen: s.seen || {}, best: s.best || 0, quickBest: s.quickBest || 0, two: false,
        level: s.level || Math.min(5, (s.round || 0) + 1), wave: s.wave || 1, lvl: s.lvl || { stars: [], q: [] },
        mastery: Object.assign({ J: 0, P: 0, R: 0, L: 0, A: 0, S: 0, D: 0, M: 0 }, s.mastery),
        stats: s.stats, badges: s.badges, looks: s.looks, days: s.days, daily: s.daily });
      if (s && s.fort) fortIn(s.fort);
      // saves from before basic hand tools were sold: give the ones whose station they already had
      if (s && !s.basics) { const stg = SG.stageOf(G.level, G.wave); for (const u of SD.UPGRADES) if (u.opens && ST[u.opens].stage <= stg && !G.has(u.id)) G.upgrades.push(u.id); }
      if (G.best > 0 && G.best < 1000) G.best = Math.floor(G.best / 10) * 1000 + G.best % 10; // old saves: level * 10 + wave
      return !!s;
    } catch (e) { return false; }
  }
  // The fort lasts: walls, posts, gates, decoys and towers stay up across waves and levels (and saves) until broken
  const fortData = () => ({ slots: slots.map(x => ({ i: x.i, layers: x.layers, post: x.post })), cats, decoys, spikes, kept });
  function fortIn(f) {
    if (!f || !f.slots) return;
    slots = freshSlots(); f.slots.forEach(x => { const t = slots[x.i]; if (t) { t.layers = x.layers || []; t.post = x.post || null; } });
    cats = (f.cats || []).map(c => Object.assign({ lv: 1 }, c)); decoys = f.decoys || []; spikes = f.spikes || []; kept = f.kept || [];
  }
  // Quick game: endless waves from a chosen level. The Career's own level and wave wait in careerStash
  // (and are what gets saved), so a quick game never moves the Career on. Playing with a friend is always a quick game.
  let careerStash = null;
  function enterQuick(l) {
    if (!careerStash) careerStash = { level: G.level, wave: G.wave, lvl: G.lvl, fort: JSON.parse(JSON.stringify(fortData())) };
    G.level = l || 1; G.wave = 1; G.lvl = { stars: [], q: [] };
    slots = freshSlots(); cats = []; decoys = []; spikes = []; yard = []; kept = [];
  }
  function saveData() {
    const d = { round: G.round, level: G.level, wave: G.wave, lvl: G.lvl, coins: G.coins, upgrades: G.upgrades, seen: G.seen, best: G.best, mastery: G.mastery, stats: G.stats, badges: G.badges, looks: G.looks, days: G.days, daily: G.daily };
    d.quickBest = G.quickBest || 0; d.fort = fortData(); d.basics = 1;
    if (careerStash) Object.assign(d, careerStash);
    return coopStash ? Object.assign(d, coopStash) : d; // a co-op guest keeps their own progress
  }
  function save() {
    const d = saveData();
    try { localStorage.setItem("sd_save_v1", JSON.stringify(d)); } catch (e) { }
    if (SD.Net) SD.Net.push(d);
  }
  // Class settings from the teacher (level goal)
  function applyClass() {
    const se = SD.Net && SD.Net.session() && SD.Net.session().settings;
    if (se && se.goalStars) SG.GOAL.stars = +se.goalStars;
    if (se && se.goalQuality != null && se.goalQuality !== "") SG.GOAL.quality = +se.goalQuality;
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
      : h("circ") ? { v: "circ", name: "Circular saw", kind: "held", t: 1.2, saw: true }
      : h("backsaw") ? { v: "hand", name: "Back saw", kind: "hand", t: 1.4, saw: true } : { v: "hand", name: "Crosscut saw", kind: "hand", t: 2, saw: true };
    if (k === "curve") return h("bandsaw") ? { v: "band", name: "Band saw", kind: "machine", t: 0.9, saw: true }
      : h("scroll") ? { v: "scroll", name: "Scroll saw", kind: "machine", t: 1.8, saw: true }
      : h("jigsaw") ? { v: "jig", name: "Jig saw", kind: "held", t: 1.4, saw: true } : { v: "coping", name: "Coping saw", kind: "hand", t: 3, saw: true };
    if (k === "drill") return h("press") ? { v: "press", name: "Drill press", kind: "machine", t: 0.8 }
      : h("drill") ? { v: "drill", name: "Cordless drill", kind: "held", t: 1.1 } : { v: "brace", name: "Brace and bit", kind: "hand", t: 3 };
    if (k === "router") return h("cnc") ? { v: "cnc", name: "CNC router", kind: "machine", t: 2.2, loud: true, cnc: true }
      : h("rtable") ? { v: "table", name: "Router table", kind: "machine", t: 1.1, loud: true }
      : h("router") ? { v: "router", name: "Router", kind: "held", t: 1.4, loud: true } : { v: "chisel", name: "Chisel and mallet", kind: "hand", t: 3.5 };
    if (k === "assembly") return { v: (h("brad") ? "brad" : h("drill") ? "drill" : "hand") + (h("jig") ? "J" : ""), name: "Assembly", kind: h("jig") ? "machine" : "hand" };
    if (k === "dust") return { v: h("cyclone") ? "cyclone" : h("dc") ? "dc" : h("vac") ? "vac" : "broom", name: h("cyclone") ? "Cyclone" : h("dc") ? "Dust collector" : h("vac") ? "Shop vac" : "Broom" };
    return { v: "", kind: "", name: ST[k].label };
  }
  // the sound a station makes while it works
  function sound(k, t) {
    if (k === "planer" || k === "jointer") return t.kind === "hand" ? S.plane : S.planer;
    if (k === "drill") return t.kind === "hand" ? S.plane : S.drill;
    if (k === "router") return t.kind === "hand" ? S.hammer : S.router;
    if (t.saw) return t.kind === "hand" ? S.saw : S.whine;
    return S.plane;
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
  // No gear at a power tool: you get hurt and sit out for first aid (the clock keeps going)
  const HURT_T = 6, HURT_WORD = { glasses: "Ouch! Chip in the eye", muffs: "Ouch! Ears ringing", stick: "Ouch! Hand near the blade" };
  function injure(pl, what) {
    if (pl.hurt > 0 || pl.hurtCd > 0) return;
    pl.hurt = HURT_T; pl.hurtCd = HURT_T + 8; roundStats.hurt = (roundStats.hurt || 0) + 1;
    const p = I.toScreen(pl.x, pl.y, 95); FX.float(HURT_WORD[what], p[0], p[1], "#ff6b5b", 18); S.thud();
  }
  const stage = () => SG.stageOf(G.level, G.wave);
  function owned(k) {
    const s = ST[k];
    if (s.own && !G.has(s.own)) return false;
    // safety gear shows up with the first power tool (or at level 2)
    if (s.gear) return stage() >= 4 || G.has("drill") || G.has("brad") || PROC.some(p => p !== "layout" && owned(p) && tool(p).kind !== "hand");
    return open(k) && bought(k);
  }
  const open = k => !ST[k].stage || stage() >= ST[k].stage;
  // A station joins the shop once its wave comes AND you bought a tool for it (a basic hand tool, or a power tool).
  // Lumber, scrap, crosscut saw and assembly (hammer) are there from the start; safety gear comes with the first power tool.
  const STATION_TOOLS = { jointer: ["jack", "j6", "j8"], planer: ["smooth", "bplaner", "fplaner"], rip: ["ripsaw", "tablesaw", "circ"], curve: ["coping", "jigsaw", "scroll", "bandsaw"],
    drill: ["brace", "drill", "press"], router: ["chisel", "router", "rtable", "cnc"], dust: ["broom", "vac", "dc", "cyclone"], layout: ["tape"] };
  const bought = k => !STATION_TOOLS[k] || STATION_TOOLS[k].some(id => G.has(id));
  // the basic tool that adds a station (for "Buy a ... first")
  const starterFor = k => SD.UPGRADES.find(u => u.opens === k);
  SD.hasStation = k => owned(k);
  // in the store: new this wave (its station's wave just came)
  SD.stockNew = u => !!(u.st && ST[u.st] && ST[u.st].stage === stage() && !G.has(u.id));
  // steps boards need right now (cut is always on)
  const openSteps = () => ["J", "P", "R", "L"].filter(c => owned(STEP_ST[c])).concat("C");
  function handsFull() { return !!(player.carry || player.tool); }
  // Dust: where each machine's dust goes
  function collected(k) {
    const t = tool(k);
    if (t.kind === "held") return G.has("vac") ? "vac" : null;
    if ((k === "jointer" || k === "planer") && t.kind === "machine" && G.has("dc")) return "bin";
    if (k !== "jointer" && k !== "planer" && k !== "layout" && (t.kind === "machine" || t.kind === "fed") && G.has("cyclone")) return "bin";
    return null;
  }
  const binSize = () => G.has("cyclone") ? 24 : 10;

  // Players: one, or two with an online friend. `player` points at the one acting right now.
  const START = [[-3, 2.5], [-3, 5.6]];
  function makePlayer(i) { return { i, x: START[i][0], y: START[i][1], carry: null, tool: null, face: 1, walk: 0, gear: {}, moving: false, push: { k: null, t: 0 } }; }
  const twoOn = () => !!remote || !!guest;
  // Boosts belong to the player who bought them. Online, the friend brings their own (sent with "hello");
  // on one keyboard both players share the save, so both have them.
  const BOOSTS = ["boots", "sneak", "stone", "tune", "belt"];
  function myBoosts() { return (coopStash ? coopStash.upgrades : G.upgrades).filter(id => BOOSTS.includes(id)); }
  function pHas(pl, id) {
    if (!pl) return false;
    if (guest) return pl === players[1] && coopStash.upgrades.includes(id);
    if (remote && pl === players[1]) return (remote.boosts || []).includes(id);
    return G.has(id);
  }
  function setPlayers() {
    if (twoOn() && players.length < 2) players.push(makePlayer(1));
    if (!twoOn() && players.length > 1) { const p2 = players.pop(); if (p2.carry && !p2.carry.ruined) lumber.unshift(p2.carry); }
    player = players[0];
  }
  // run fn as player pl
  function as(pl, fn) { const o = player; player = pl; try { return fn(); } finally { player = o; } }
  const nearP = (k, d) => players.filter(p => rectDist(p.x, p.y, ST[k]) < (d || 0.6));
  // Badge and daily events. With an online friend, their own actions count for them; stops, patches and waves count for both.
  const SHARED = ["stop", "patch", "wave"];
  function hev(name, data) {
    if (remote && player === players[1] && !SHARED.includes(name)) { SD.Coop.send("hook", [name, data]); return; }
    SD.Hook.ev(name, data);
    if (remote && SHARED.includes(name)) SD.Coop.send("hook", [name, data]);
  }
  function newGame() {
    stations = {}; for (const k in ST) stations[k] = { board: null, queue: [], out: [], work: 0, done: false, stall: 0, cd: 0, dust: 0 };
    players = [makePlayer(0)]; player = players[0];
    slots = freshSlots(); cats = []; yard = []; kept = []; lumber = []; pile = []; drying = []; decoys = []; spikes = [];
  }
  // the store stocks a tool once its station is in the shop (for the wave about to start)
  SD.stockOk = u => !u.st || !ST[u.st] || open(u.st);
  const levelName = () => G.level <= 5 ? "Level " + G.level : "Endless";
  const waveName = () => G.level <= 5 ? "Wave " + G.wave + " of " + SG.WAVES_PER_LEVEL : "Wave " + G.wave;
  // what a locked defense still needs: the basic tool for each missing part's station
  function needWords(R) {
    const miss = Object.keys(R.parts || {}).map(c => CODE_ST[c]).filter(k => !owned(k));
    const names = miss.map(k => { const u = starterFor(k); return u ? u.name : tool(k).name; });
    return names.length ? "Buy " + names.join(" and ") + " in the store" : "Needs a tool from the store";
  }
  const recipeOpen = id => SD.RECIPES[id].round <= G.level && Object.keys(SD.RECIPES[id].parts || {}).every(c => owned(CODE_ST[c]));

  // Two players: more raiders (the lumber rack never runs out)
  // two players build faster (two pairs of hands), so they get 50% more enemies
  function twoCfg(c) {
    const e = {}; for (const t in c.enemies) e[t] = Math.ceil(c.enemies[t] * 1.5);
    return Object.assign({}, c, { enemies: e });
  }
  function startBuild(retry) {
    cfg = SG.waveCfg(G.level, G.wave);
    if (twoOn()) cfg = twoCfg(cfg);
    pan.x = pan.y = 0;
    phase = "build"; time = cfg.time; hearts = 3; made = []; craters = []; raiders = []; rocks = []; closeups = []; closeNow = null; bin = 0;
    setPlayers(); players.forEach(p => { p.gear = {}; p.tool = null; p.gearDone = false; });
    for (const k in stations) stations[k].dust = 0;
    slots.forEach((s, i) => { s.gap = GAP_ORDER.indexOf(i) < cfg.gaps; });
    lumber = []; restock();
    if (G.level === 1 && G.wave === 1 && firstBoard && !retry) { player.carry = new SD.Board({}); firstBoard = false; }
    roundStats = { stopped: 0, broke: 0, clean: 0, close: 0, early: 0, patched: 0, power: false, t0: performance.now(), gear: false };
    roundStartCoins = G.coins;
    tryId = Math.random(); // marks what is placed this try (kept after a lost wave)
    snapshot = JSON.stringify({ slots, cats: cats.map(c => ({ ...c })), yard, decoys, spikes, kept });
    if (!SD.RECIPES[recipe] || !recipeOpen(recipe)) recipe = "wall";
    bg = null;
    SD.OPEN = openSteps();
    // stations that open this wave get named in the banner
    const fresh = Object.keys(ST).filter(k => ST[k].stage === stage() && owned(k)).map(k => ST[k].label || tool(k).name);
    // and new defenses to build (pick them with 1-7 or the buttons at the top)
    const ids = Object.keys(SD.RECIPES), newDef = G.wave === 1 && G.level <= 5 ? ids.filter(id => SD.RECIPES[id].round === G.level && recipeOpen(id)) : [];
    const parts = [];
    if (fresh.length) parts.push("New: " + fresh.join(", "));
    const inStore = Object.keys(STATION_TOOLS).filter(k => ST[k].stage === stage() && !owned(k)).map(k => starterFor(k).name);
    if (inStore.length && !careerStash) parts.push("New in the store: " + inStore.join(", "));
    if (newDef.length) parts.push("Build: " + newDef.map(id => SD.RECIPES[id].short + " (" + (ids.indexOf(id) + 1) + ")").join(", "));
    const sub = parts.length ? parts.join(". ") : waveName() + ". " + cfg.scen.note;
    banner = { text: G.level <= 5 ? levelName() + ": " + cfg.scen.name : "Endless: " + cfg.scen.name, sub, t: 0, long: parts.length > 0 };
  }

  // ---------- Background (drawn once per round) ----------
  // The world is bigger than the screen: the camera shows the whole shop while you build, the fort in a raid.
  const BGX = 280, BGY = 140, BGR = 620, BGB = 280;
  function makeBg() {
    const [c, g] = I.canvas(W + BGX + BGR, H + BGY + BGB);
    g.translate(BGX, BGY);
    const SC = SD.Scene;
    SC.outdoors(g, BGX, BGY, W + BGR, H + BGB);
    const P = (x, y) => I.toScreen(x, y, 0);
    const tile = (x, y, w, d, col) => I.poly(g, [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)], col);
    // the field outside the fort, and the dirt road the raiders walk: down the far side, across, up the near side, into the gaps
    tile(10, -6.5, 20.5, 20, "#80cf5e");
    SC.grass(g, [P(10, -6.5), P(30.5, -6.5), P(30.5, 13.5), P(10, 13.5)], 9, 1400);
    const strips = SG.roadStrips(laneSlots().map(s => s.i));
    for (const [x0, y0, x1, y1] of strips) tile(x0 - 0.06, y0 - 0.06, x1 - x0 + 0.12, y1 - y0 + 0.12, "#c99a5c");
    strips.forEach(([x0, y0, x1, y1], n) => {
      tile(x0, y0, x1 - x0, y1 - y0, "#e6b878");
      const r = SC.rng(40 + n), area = (x1 - x0) * (y1 - y0);
      for (let i = 0; i < area * 3; i++) { const p = P(x0 + 0.1 + r() * (x1 - x0 - 0.2), y0 + 0.1 + r() * (y1 - y0 - 0.2)); g.fillStyle = r() < 0.5 ? "rgba(140,90,40,.35)" : "rgba(255,240,200,.45)"; g.beginPath(); g.ellipse(p[0], p[1], 2 + r() * 3, 1 + r() * 1.5, 0, 0, 7); g.fill(); }
    });
    // wheel ruts down the middle of each strip
    g.strokeStyle = "rgba(150,100,50,.25)"; g.lineWidth = 2;
    for (const [x0, y0, x1, y1] of strips) for (const f of [0.33, 0.67]) {
      g.beginPath();
      if (x1 - x0 > y1 - y0) { g.moveTo(...P(x0 + 0.1, y0 + (y1 - y0) * f)); g.lineTo(...P(x1 - 0.1, y0 + (y1 - y0) * f)); }
      else { g.moveTo(...P(x0 + (x1 - x0) * f, y0 + 0.1)); g.lineTo(...P(x0 + (x1 - x0) * f, y1 - 0.1)); }
      g.stroke();
    }
    SG.scenery(g, cfg.scen);
    // the shop: floor on a slab, shade along the walls, soft shadows under the stations, walls with windows
    SC.slab(g, X0);
    SC.floor(g, X0);
    SC.wallShade(g, X0);
    for (const k in ST) if (owned(k)) { const s = ST[k]; SC.shadow(g, s.x, s.y, s.w, s.d, k === "rack" ? 1.3 : 1); }
    SC.walls(g, X0);
    // dust collector pipe along the back wall, with drops to the jointer and planer
    if (G.has("dc") || G.has("cyclone")) {
      const P3 = (x, y, z) => I.toScreen(x, y, z), j = ST.jointer.x + 0.3, d = ST.dust.x + 0.5;
      I.box(g, P3, j, -0.2, 64, d - j, 0.24, 9, "#aab4ba", { lw: 1.8 });
      for (const x of [j, ST.planer.x + 0.3]) I.box(g, P3, x, -0.2, 40, 0.24, 0.24, 24, "#aab4ba", { lw: 1.8 });
    }
    return c;
  }

  // ---------- Input ----------
  // The use key: Space or E
  function useKey(e) {
    const k = e.key.toLowerCase();
    if (k === " " || k === "e") return 0;
    return null;
  }
  function use(pl) {
    if (guest) { // online friend: tell the host what to use
      if (layoutGame) return;
      const k = as(pl, nearStation); if (k) SD.Coop.send("in", { bump: k }); return;
    }
    if (layoutGame || pl.hurt > 0) return;
    as(pl, () => { const k = nearStation(); if (k) { stations[k].cd = 0; bump(k); } });
  }
  // Menu: pauses the game (not online, where the other player keeps going)
  let paused = false;
  // Raid speed: 1x, 2x or 5x (the host decides online). Kept between waves.
  let speed = 1;
  const SPEEDS = [1, 2, 5], SPX = 772;
  function setSpeed(n) { if (!SPEEDS.includes(n)) return; if (guest) { SD.Coop.send("in", { speed: n }); return; } speed = n; S.tick(); }
  const nextSpeed = () => SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
  const KEYS_HELP = () => guest || remote ? "Arrows: move. Touch a station or press Space to use it. 1-7: what to build. Enter: raid."
    : "Arrows or WASD: move. Walk into a station (or press Space) to use it. 1-7: what to build. Enter: raid.";
  function openMenu() {
    if (SD.UI.busy()) return;
    const online = !!(guest || remote);
    paused = !online; keys = {}; S.tick();
    SD.UI.menu({ online, keys: KEYS_HELP(), guide: () => G.guide, toggleGuide: () => { G.guide = !G.guide; }, onClose: () => { paused = false; last = performance.now(); },
      inWave: phase !== "title" && phase !== "shop",
      home: goHome, G, tools: guest ? null : TOOLS, phase: () => phase, where: () => ({ level: G.level, wave: G.wave }) });
  }
  // Teacher tools (pause menu, unlocked with the class code and teacher password): for testing and demos
  function jumpTo(l, w) {
    if (l !== G.level) { slots = freshSlots(); cats = []; decoys = []; spikes = []; G.lvl = { stars: [], q: [] }; }
    G.level = Math.max(1, l); G.wave = Math.max(1, w);
    raiders = []; spawnQ = []; rocks = []; yard = []; placeQ = []; assembling = null; layoutGame = null;
    save(); startBuild(false);
  }
  const TOOLS = {
    coins: n => { G.coins += n; save(); S.coin(); },
    win: () => { if (phase === "defend") { spawnQ = []; raiders = []; rocks = []; } },
    nextWave: () => G.level <= 5 && G.wave >= SG.WAVES_PER_LEVEL ? jumpTo(G.level + 1, 1) : jumpTo(G.level, G.wave + 1),
    nextLevel: () => jumpTo(G.level + 1, 1),
    jump: jumpTo,
    unlock: () => { SD.UPGRADES.forEach(u => { if (!G.has(u.id)) G.upgrades.push(u.id); }); for (const k in G.mastery) G.mastery[k] = Math.max(G.mastery[k], 20); bg = null; save(); },
    walls: () => { for (let i = 0; i < 3; i++) yard.push({ type: "wall", species: "oak", str: 95, mult: 1.2, fastFault: null, faults: [], wet: false }); if (phase === "defend") offerPlace(); },
    time: s => { if (phase === "build") time += s; },
    hearts: () => { hearts = 3; },
    reset: () => { try { localStorage.removeItem("sd_save_v1"); } catch (x) { } location.reload(); }
  };
  // Class leaderboard (trophy at the top, or L): pauses like the menu
  function openBoard() {
    if (SD.UI.busy()) return;
    const online = !!(guest || remote);
    paused = !online; keys = {}; S.tick();
    SD.UI.board(G, () => { paused = false; last = performance.now(); });
  }
  // Home screen: save, then reload (the start screen shows every time the page loads; this wave starts again)
  function goHome() { save(); location.reload(); }
  SD.goHome = goHome;
  addEventListener("keydown", e => {
    FX.unlock();
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
    if (SD.UI.onKey(e)) return;
    if (forkCat() && !guest) { const n = parseInt(e.key, 10); if (n >= 1 && n <= 3) pickPath(forkCat(), n - 1); return; }
    if (sellAsk != null) { const k = e.key.toLowerCase(); if (k === "y" || e.key === "Enter") sellTower(); else if (k === "n" || e.key === "Escape") { sellAsk = null; S.tick(); } return; }
    if (fortView) { if (e.key === "Escape" || e.key === "Enter" || e.key.toLowerCase() === "v") leaveFort(); return; }
    if (e.key === "Escape" || e.key.toLowerCase() === "p") { openMenu(); return; }
    if (e.key.toLowerCase() === "f") { SD.UI.fullscreen(); return; }
    if (e.key.toLowerCase() === "l" && phase !== "title") { openBoard(); return; }
    keys[e.key.toLowerCase()] = true;
    const who = useKey(e);
    if (who != null && shopOn() && !e.repeat) use(players[guest ? 1 : who]);
    if (guest) { guestKey(e); return; }
    if (shopOn() && layoutGame) {
      const n = parseInt(e.key, 10); if (n >= 1 && n <= 4) pickLayout(n - 1);
    } else if (midPlace) {
      if (e.key === "Enter") midAuto();
      if (e.key.toLowerCase() === "k") midKeep();
      if (e.key === "Tab") { e.preventDefault(); if (placeQ.length) placeSel = (placeSel + 1) % placeQ.length; S.tick(); }
    } else if (shopOn()) {
      const n = parseInt(e.key, 10);
      const ids = Object.keys(SD.RECIPES);
      if (n >= 1 && n <= ids.length && recipeOpen(ids[n - 1])) setRecipe(ids[n - 1]);
      if (e.key === "Enter" && phase === "build") endBuild(true);
      if (phase === "defend" && e.key.toLowerCase() === "x") setSpeed(nextSpeed());
    } else if (phase === "place") {
      if (e.key === "Enter") raidNow();
      if (e.key.toLowerCase() === "a") autoPlaceAll();
      if (e.key === "Tab") { e.preventDefault(); if (placeQ.length) placeSel = (placeSel + 1) % placeQ.length; S.tick(); }
    }
    if (e.key.toLowerCase() === "m") FX.toggleMute();
    if (e.key.toLowerCase() === "h") G.guide = !G.guide;
    if (e.key === "N" && e.shiftKey) { try { localStorage.removeItem("sd_save_v1"); } catch (x) { } location.reload(); }
  });
  addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
  addEventListener("blur", () => { keys = {}; });
  // Touch (phones, tablets, touch Chromebooks): while the shop runs, a finger put down on the world becomes a joystick
  // under it (drag to walk); a quick tap with no drag is a click. The Use button does what Space does.
  // Other keys all have buttons or taps already (build tiles, Raid!, the place tray, speed, the menu).
  let touchSeen = false, stick = null;
  const USE_BTN = { x: 884, y: 412, r: 36 };
  const onUse = (mx, my) => Math.hypot(mx - USE_BTN.x, my - USE_BTN.y) < USE_BTN.r + 6;
  const touchWalk = () => shopOn() && !choosing() && !paused && !fortView;
  const evXY = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  cv.addEventListener("pointerdown", e => {
    FX.unlock();
    const [mx, my] = evXY(e);
    if (e.pointerType === "touch") {
      touchSeen = true;
      if (touchWalk() && onUse(mx, my)) { const who = guest ? 1 : 0; if (players[who]) use(players[who]); S.tick(); return; }
      if (touchWalk() && !stick && madeAt(mx, my) < 0 && !inMini(mx, my) && my > 46 && my < 456 && !recipeAt(mx, my)) { stick = { id: e.pointerId, ox: mx, oy: my, x: mx, y: my, t0: performance.now(), moved: false }; return; }
    }
    clickAt(mx, my, e);
  });
  // A defense picked up from the Made panel, following the pointer until it is let go
  let held = null;
  function heldTarget(h) {
    h = h || held; const def = placeQ[placeSel]; if (!h || !h.moved || !midPlace || !def) return null;
    let best = null, bd = 44;
    for (const t of targets(def)) { const d = Math.hypot(wx(h.x) - t.x, wy(h.y) - t.y); if (d < bd) { bd = d; best = t; } }
    return best;
  }
  function dropHeld(e) {
    if (!held || e.pointerId !== held.id) return;
    const h = held; held = null;
    if (!h.moved || h.y > 456) return; // a click, or let go over the tray: the tray stays open
    if (guest) { SD.Coop.send("in", { mid: [Math.round(h.x), Math.round(h.y), Math.round(wx(h.x)), Math.round(wy(h.y))] }); return; }
    const t = heldTarget(h); if (t) midPlaceOne(placeQ[placeSel], t);
  }
  function drawHeld() {
    if (!held || !held.moved) return;
    const spr = trayPic(held.pic), k = Math.min(64 / spr.cv.width, 64 / spr.cv.height) * 1.0;
    ctx.globalAlpha = 0.85; ctx.drawImage(spr.cv, held.x - spr.cv.width * k / 2, held.y - spr.cv.height * k + 10, spr.cv.width * k, spr.cv.height * k); ctx.globalAlpha = 1;
  }
  addEventListener("pointerup", e => dropHeld(e)); addEventListener("pointercancel", e => { if (held && e.pointerId === held.id) held = null; });
  function stickEnd(e) {
    if (!stick || e.pointerId !== stick.id) return;
    const st = stick; stick = null;
    if (!st.moved && performance.now() - st.t0 < 350) clickAt(st.ox, st.oy, e); // a tap
  }
  addEventListener("pointerup", stickEnd); addEventListener("pointercancel", stickEnd);
  // the joystick as a screen direction, or null
  function stickDir() {
    if (!stick || !stick.moved) return null;
    const vx = stick.x - stick.ox, vy = stick.y - stick.oy, l = Math.hypot(vx, vy);
    return l < 8 ? null : [vx / l, vy / l];
  }
  function drawTouch() {
    if (!touchSeen) return;
    if (touchWalk()) {
      ctx.globalAlpha = 0.85; ctx.fillStyle = "#3c8dd6"; ctx.beginPath(); ctx.arc(USE_BTN.x, USE_BTN.y, USE_BTN.r, 0, 7); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1; ctx.textAlign = "center"; label("Use", USE_BTN.x, USE_BTN.y + 7, "#fff", 20);
    }
    if (stick && stick.moved) {
      const vx = stick.x - stick.ox, vy = stick.y - stick.oy, l = Math.hypot(vx, vy), k = l > 44 ? 44 / l : 1;
      ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(stick.ox, stick.oy, 48, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.arc(stick.ox + vx * k, stick.oy + vy * k, 20, 0, 7); ctx.fill();
    }
  }
  function clickAt(mx, my, e) {
    drag = { x: e.clientX, y: e.clientY, on: false };
    if (mx > MENU_X && my < 46) { openMenu(); return; }
    if (mx > FULL_X && mx < FULL_X + 42 && my < 46) { SD.UI.fullscreen(); return; }
    if (phase !== "title" && mx > LB_X && mx < LB_X + LB_W && my < 46) { openBoard(); return; }
    if (inMini(mx, my) && !(sellAsk != null) && !(closeNow && mx > 648)) { miniGo(mx, my); drag = { mini: true }; S.tick(); return; }
    { const mi = madeAt(mx, my); if (mi >= 0) {
      const d = (guest ? guestMade : madeList())[mi];
      if (guest) SD.Coop.send("in", { placeMade: mi }); else placeFromMade(mi);
      // hold it: dragging it onto a yellow spot places it there (dropHeld)
      if (e && e.type === "pointerdown" && d) { drag = null; held = { id: e.pointerId, ox: mx, oy: my, x: mx, y: my, moved: false, pic: { type: d.t, species: d.s, str: d.q } }; }
      return; } }
    if (forkCat()) { const i = forkHit(mx, my); if (i >= 0) pickPath(forkCat(), i); return; }
    if (guest) { guestClick(mx, my); return; }
    if (layoutGame) { const i = layoutHit(mx, my); if (i >= 0) pickLayout(i); return; }
    if (midPlace) { midClick(mx, my); return; }
    if (sellAsk != null) { sellClick(mx, my); return; }
    if (sellBtnHit(mx, my)) return;
    info = null;
    if (fortView) { if (inBox(mx, my, FORT_BACK)) leaveFort(); else info = inspectAt(mx, my, true); return; }
    if (phase !== "title" && my > 46 && my < 456 && !(phase === "place" && placeHit(mx, my))) { const inf = inspectAt(mx, my); if (inf) { info = inf; S.tick(); return; } }
    if (shopOn() && recipeAt(mx, my)) { const id = recipeAt(mx, my); if (recipeOpen(id)) setRecipe(id); return; }
    if (phase === "build" && mx > 830 && my > 492) endBuild(true);
    if (phase === "place") placeClick(mx, my);
    if (phase === "defend" && my > 496 && mx > SPX) { SPEEDS.forEach((n, i) => { if (mx > SPX + i * 60 && mx < SPX + i * 60 + 54) setSpeed(n); }); return; }
  }

  // The shop keeps running during the raid: players walk, stations work, defenses get built
  const shopOn = () => phase === "build" || phase === "defend";
  // a choice on screen (layout quiz, fastener bin) stops the game until it is answered
  const choosing = () => !!layoutGame || midPlace || sellAsk != null || !!forkCat() || SD.UI.busy();
  // screen px to world px (the raid camera is zoomed out)
  const wx = mx => mx / cam.z + cam.x, wy = my => my / cam.z + cam.y;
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
  const ARROWS = ["arrowup", "arrowdown", "arrowleft", "arrowright"], WASD = ["w", "s", "a", "d"];
  function movePlayers(dt) {
    players.forEach((pl, i) => {
      if (i === 1 && remote) return; // moved by the online friend
      if (guest && i === 0) return;
      const sets = [ARROWS, WASD];
      let sx = 0, sy = 0;
      for (const [u, d, l, r] of sets) { if (keys[u]) sy = -1; if (keys[d]) sy = 1; if (keys[l]) sx = -1; if (keys[r]) sx = 1; }
      const sd = stickDir(); if (sd && i === (guest ? 1 : 0)) { sx = sd[0] / 2; sy = sd[1]; } // movePlayer doubles sx, so this walks the way the finger points
      as(pl, () => movePlayer(dt, sx, sy));
    });
  }
  function movePlayer(dt, sx, sy) {
    const push = player.push;
    player.moving = (sx || sy) && !SD.UI.busy() && !(player.hurt > 0);
    if (!player.moving) { player.push = { k: null, t: 0 }; return; }
    const [dx, dy] = I.screenDirToTile(sx * 2, sy);
    // sawdust on the floor slows you down
    let slow = 1;
    for (const k in ST) if (stations[k].dust >= 0.6 && rectDist(player.x, player.y, ST[k]) < 0.9) slow = 0.65;
    const sp = 4.2 * slow * dt * (pHas(player, "sneak") ? 1.3 : pHas(player, "boots") ? 1.15 : 1), r = 0.28, obs = obstacles();
    if (sx) player.face = sx > 0 ? 1 : -1;
    player.walk += dt * 14;
    const tryMove = (nx, ny) => {
      if (nx < X0 + 0.3 || ny < 0.3 || nx > 9.4 || ny > 9.7) return null;
      for (const s of obs) if (nx > s.x - r && nx < s.x + s.w + r && ny > s.y - r && ny < s.y + s.d + r) return s;
      return false;
    };
    const x0 = player.x, y0 = player.y;
    const hx = tryMove(player.x + dx * sp, player.y);
    if (hx === false) player.x += dx * sp;
    const hy = tryMove(player.x, player.y + dy * sp);
    if (hy === false) player.y += dy * sp;
    // Touching a station uses it straight away (or press Space). Keep pushing to use it again.
    const stuck = Math.hypot(player.x - x0, player.y - y0) < sp * 0.3;
    const into = hx || hy, k = into && stations[into.k] ? into.k : null;
    const fire = () => { if (guest) SD.Coop.send("in", { bump: k }); else { stations[k].cd = 0; bump(k); } };
    if (!k) player.push = { k: null, t: 0 };
    else if (k !== push.k) { const hold = !intended(k); player.push = { k, t: 0, hold }; if (!hold) fire(); }
    else {
      push.t += dt;
      if (push.hold) { if (push.t >= HOLD_T) { push.hold = false; push.t = 0; fire(); } }
      else if (stuck && push.t >= AGAIN_T) { push.t = 0; fire(); }
    }
  }
  // AGAIN_T: keep pushing to use it again. HOLD_T: a station that is not this board's next step
  // (or the scrap bin, or assembly with an unfinished board) needs a longer push, so a bump by accident does nothing.
  const AGAIN_T = 0.6, HOLD_T = 0.55;
  function intended(k) {
    const c = player.carry;
    if (!c || player.tool) return true;
    if (k === "scrap") return !!c.ruined;
    if (k === "assembly") return !c.ruined && !c.needed().some(s => !c.has(s));
    if (k === "dry") return !!c.wet;
    if (!PROC.includes(k) || !ST[k].code || c.has(ST[k].code)) return true;
    let next = c.needed().find(s => !c.has(s));
    if (next === "L" && tool("cross").stop) next = "C";
    if (!next) next = partNeeded(c);
    return !next || CODE_ST[next] === k;
  }
  // the station within reach that Space would use
  function nearStation() {
    let best = null, bd = 0.75;
    for (const k in ST) { if (!owned(k)) continue; const d = rectDist(player.x, player.y, ST[k]); if (d < bd) { bd = d; best = k; } }
    return best;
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
    if (player.hurt > 0) return;
    const st = stations[k]; if (!st || st.cd > 0) return; st.cd = 0.45;
    const c = player.carry;
    // the broom sweeps whatever you walk into
    if (player.tool === "broom" && k !== "dust") return sweep(k);
    if (k === "dust") return dustStation();
    if (k === "rack") {
      if (handsFull()) return say(k, "Hands full");
      player.carry = lumber.shift(); restock(); S.pick(); say(k, describe(player.carry), player.carry.wet && G.has("meter") ? "#8fd3ff" : "#fff");
      return;
    }
    if (k === "scrap") { if (c) { player.carry = null; S.drop(); const p = stPos(k); FX.emit("chip", p[0], p[1] - 20, 8); say(k, "Scrapped"); } return; }
    if (k === "safety") {
      const g = player.gear;
      if (g.glasses && g.muffs && g.stick) return say(k, "All set");
      Object.assign(g, { glasses: true, muffs: true, stick: true }); S.clean();
      if (!player.gearDone) { player.gearDone = true; hev("gear", { t: (performance.now() - roundStats.t0) / 1000 }); } say(k, "Gear on", "#ffd166"); return;
    }
    if (k === "dry") return dryRack();
    if (k === "assembly") {
      if (!c) { checkAssembly(); return; } // empty hands: build from the boards waiting there (after a switch)
      if (c.ruined) return say(k, "Ruined. Scrap it", "#ff8a7a");
      pile.push(c); player.carry = null; S.drop();
      const ev = c.evaluate(), p = stPos(k, 60);
      G.lvl.q.push(ev.q); hev("board", { q: ev.q });
      if (ev.q >= 90) { streak++; roundStats.clean++; if (streak % 3 === 0) addCoins(1, p[0], p[1]); /* a coin for every 3 clean boards in a row */ FX.float(streak > 1 ? "Clean! x" + streak : "Clean!", p[0], p[1] - 20, "#ffd166", 24); S.clean(); hev("clean", { streak }); if (streak >= 5) FX.confetti(14); }
      else { streak = 0; FX.float("Quality " + ev.q, p[0], p[1] - 20, ev.q >= 70 ? "#fff" : "#ff8a7a"); }
      checkAssembly(); return;
    }
    if (PROC.includes(k)) {
      if (c) {
        if (ST[k].code && c.has(ST[k].code)) return say(k, "Done here");
        if (!st.board) { loadOn(k, c); player.carry = null; S.drop(); return; }
        if (st.queue.length < qMax(k)) { st.queue.push(c); player.carry = null; S.drop(); say(k, "In line: " + st.queue.length, "#8fd3ff"); return; }
        return say(k, "Line full");
      }
      if (player.tool) return;
      if (st.out.length) { player.carry = st.out.shift(); S.pick(); return; }
      if (st.board && st.done) { player.carry = st.board; st.board = null; st.done = false; feedNext(k); S.pick(); return; }
    }
  }
  // The lumber rack never runs out: it always holds a few boards from this wave's mix
  function restock() { while (lumber.length < 12) lumber.push(SD.randomBoard(cfg)); }
  function loadOn(k, b) {
    const st = stations[k];
    st.board = b; st.work = 0; st.done = false; st.by = Math.max(0, players.indexOf(player));
    if (k === "layout") startLayout();
    if (k === "cross" && tool(k).stop && !b.has("L")) { b.steps.push("L"); b.markErr = 0; say(k, "Stop block", "#ffd166"); }
  }
  // boards can wait in line at any tool (more with the planer's infeed table)
  const qMax = k => k === "planer" && tool(k).infeed ? 3 : 2;
  function feedNext(k) { const st = stations[k]; if (!st.board && st.queue.length) loadOn(k, st.queue.shift()); }

  function sweep(k) {
    const st = stations[k], p = stPos(k, 10);
    if (st.dust <= 0.05) return say(k, "Already clean");
    const vac = G.has("vac");
    st.dust = Math.max(0, st.dust - (vac ? 1.5 : 0.5));
    FX.emit("dust", p[0], p[1] + 10, vac ? 4 : 8); vac ? S.plane() : S.sweep();
    if (st.dust <= 0.05) { st.dust = 0; say(k, "Clean!", "#bff0c0"); hev("sweep"); }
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
    // boosts: sharp hand tools (if someone working it has the stone), tuned-up power tools (if whoever loaded it has the kit)
    const st = stations[k], boost = t.kind === "hand" ? (nearP(k).some(p => !p.carry && !p.tool && pHas(p, "stone")) ? 1 / 1.2 : 1)
      : (pHas(players[st.by || 0], "tune") ? 1 / 1.15 : 1);
    return t.t * sp * m * boost;
  }

  function finishStep(k, st) {
    const b = st.board, code = ST[k].code, t = tool(k);
    const p = stPos(k, ST[k].top + 10);
    if (PARTS.includes(code)) {
      // a special part: curve, holes or routed joint. The CNC does all three in one pass.
      const add = t.cnc ? PARTS : [code];
      add.forEach(c => { if (!b.has(c)) b.steps.push(c); });
      st.done = true; G.mastery[code]++;
      if (t.kind === "hand") st.dust = Math.min(1.2, st.dust + 0.06);
      else if (collected(k) === "bin" && bin < 1) bin = Math.min(1, bin + 1 / binSize());
      else if (collected(k) !== "vac") st.dust = Math.min(1.2, st.dust + (code === "D" ? 0.08 : code === "S" ? 0.15 : 0.25));
      FX.emit(code === "D" ? "chip" : "dust", p[0], p[1], 5); S.pick();
      FX.float(t.cnc ? "Curve, holes, routed" : SD.PART_WORD[code] === "holes" ? "Holes drilled" : SD.PART_WORD[code] === "curve" ? "Curve cut" : "Routed", p[0], p[1] - 10, "#bff0c0", 18);
      return;
    }
    b.steps.push(code); st.done = true;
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
    const need = b.needed(), done = b.steps.filter((s, i) => b.steps.indexOf(s) === i && !PARTS.includes(s));
    const ok = done.every((s, i) => need.indexOf(s) >= 0 && (i === 0 || need.indexOf(s) > need.indexOf(done[i - 1])));
    FX.emit("dust", p[0], p[1], 5);
    if (ok) { S.pick(); FX.float("+", p[0] + 18, p[1] - 6, "#bff0c0", 22); if (code !== "L" && code !== "C") G.mastery[code]++; }
    else S.drop();
    // planer infeed: done boards go to the outfeed, the next one starts
    if (k === "planer" && t.infeed && st.out.length < 4) { st.out.push(b); st.board = null; st.done = false; feedNext(k); }
  }

  // The broom (or shop vac) sweeps by itself: stand next to a dusty station and its dust goes down
  const sweepNear = pl => PROC.filter(k => stations[k].dust > 0.02 && rectDist(pl.x, pl.y, ST[k]) < 0.95);
  function autoSweep(dt) {
    const vac = G.has("vac");
    for (const pl of players) {
      if (pl.tool !== "broom") continue;
      for (const k of sweepNear(pl)) {
        const st = stations[k];
        st.dust = Math.max(0, st.dust - (vac ? 1.6 : 0.7) * dt);
        if (Math.random() < dt * (vac ? 6 : 10)) { const p = I.toScreen(pl.x + 0.3 * pl.face, pl.y + 0.2, 4); FX.emit("dust", p[0], p[1], 1); }
        if (Math.random() < dt * 2.5) vac ? S.plane() : S.sweep();
        if (st.dust <= 0.02) { st.dust = 0; st.clog = false; say(k, "Clean!", "#bff0c0"); as(pl, () => hev("sweep")); }
      }
    }
  }
  function updateStations(dt) {
    for (const pl of players) { if (pl.hurt > 0) pl.hurt = Math.max(0, pl.hurt - dt); if (pl.hurtCd > 0) pl.hurtCd -= dt; }
    autoSweep(dt);
    for (const k in stations) {
      const st = stations[k]; st.cd = Math.max(0, st.cd - dt);
      if (st.stall > 0) { st.stall -= dt; continue; }
      if (!PROC.includes(k) || !st.board || st.done || k === "layout") continue;
      // gear: checked on the player nearest the station
      const np = players.reduce((a, b) => rectDist(b.x, b.y, ST[k]) < rectDist(a.x, a.y, ST[k]) ? b : a);
      st.blocked = as(np, () => missingGear(k));
      if (st.blocked) { if (nearP(k).includes(np)) injure(np, st.blocked); continue; }
      const t = tool(k);
      st.clog = t.kind === "machine" && st.dust >= 1;
      if (st.clog) continue;
      const near = nearP(k).some(p => !p.carry && !p.tool);
      if (present(k) && !near) continue;
      st.work += dt / jobTime(k, st.board);
      if (Math.random() < dt * 12) { const p = stPos(k); FX.emit(t.saw ? "dust" : "shaving", p[0], p[1] - 4, 1); }
      if (Math.random() < dt * 3) sound(k, t)();
      if (t.kind !== "hand") roundStats.power = true;
      if (st.work >= 1) finishStep(k, st);
    }
    for (const d of drying) if (d.b.wet) { d.t += dt / 20; if (d.t >= 1) { d.b.wet = false; const p = stPos("dry", 70); FX.float("Dry!", p[0], p[1], "#bff0c0"); S.clean(); } }
    // assembly job
    if (assembling) {
      const jig = tool("assembly").kind === "machine";
      const hands = nearP("assembly").filter(p => !p.carry && !p.tool), near = hands.length > 0;
      assembling.blocked = assembling.fast.kind === "brad" && !(jig ? players : hands.length ? hands : players).some(p => p.gear.glasses) ? "glasses" : null;
      if (assembling.blocked && near) injure(hands[0], "glasses");
      if (!assembling.blocked && (near || jig)) { assembling.work += dt / assembling.dur; if (Math.random() < dt * 4) S.thud(); }
      if (assembling.work >= 1) finishAssembly();
    }
  }

  // Layout quiz: the build clock stops and the player reads the tape (4 choices).
  // Level 1 reads to the 1/2 inch, level 2 to 1/4, level 3 to 1/8, then 1/16.
  function startLayout() {
    if (layoutGame) return;
    const den = [2, 4, 8, 16][Math.min(4, G.level) - 1], step = 16 / den;
    const start = 18 + Math.floor(Math.random() * 20);
    // target in sixteenths of an inch, on a tick, not on the first or last half inch
    const ticks = 6 * den, ti = Math.round(den / 2) + Math.floor(Math.random() * (ticks - den + 1));
    const target = start * 16 + ti * step;
    const pool = [-1, 1, -2, 2, -3, 3].map(n => target + n * step).concat([target - 16, target + 16]).filter(v => v > 0 && v !== target);
    const wrong = [];
    while (wrong.length < 3 && pool.length) { const v = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; if (!wrong.includes(v)) wrong.push(v); }
    const choices = [target].concat(wrong).sort(() => Math.random() - 0.5);
    layoutGame = { den, start, target, choices };
  }
  function inches(v) {
    const w = Math.floor(v / 16); let n = v % 16, d = 16;
    while (n && n % 2 === 0) { n /= 2; d /= 2; }
    return (n ? w + " " + n + "/" + d : String(w)) + " in.";
  }
  function pickLayout(i) {
    const st = stations.layout, q = layoutGame; if (!q || !st.board || q.choices[i] == null) return;
    const off = Math.abs(q.choices[i] - q.target) / (16 / q.den);
    const err = off === 0 ? 0 : off <= 1 ? 1 : 2;
    st.board.markErr = err; st.board.steps.push("L"); st.done = true; layoutGame = null;
    if (err === 0) G.mastery.L++;
    const p = stPos("layout", 70);
    FX.float(err === 0 ? "On the mark!" : "It was " + inches(q.target), p[0], p[1], err === 0 ? "#ffd166" : err === 1 ? "#fff" : "#ff8a7a", 22);
    err === 0 ? S.clean() : err === 2 ? S.bad() : S.pick();
  }
  // where the answer buttons are (screen px)
  const LQ = { x: 230, y: 282, w: 500, h: 220 };
  function layoutButton(i) { const bw = 112; return [LQ.x + 16 + i * (bw + 8), LQ.y + 160, bw, 44]; }
  function layoutHit(mx, my) {
    for (let i = 0; i < 4; i++) { const [x, y, w, h] = layoutButton(i); if (mx > x && mx < x + w && my > y && my < y + h) return i; }
    return -1;
  }

  // Switching what to build: boards already on the table stay there for the new choice.
  // A job already being put together finishes as what it was started as.
  function setRecipe(id) {
    if (guest) { SD.Coop.send("in", { recipe: id }); return; }
    if (id === recipe) return;
    recipe = id; S.tick();
    const need = SD.RECIPES[id].boards, p = stPos("assembly", 70);
    if (assembling) FX.float("Next: " + SD.RECIPES[id].short + " (this one finishes first)", p[0], p[1] - 10, "#fff", 14);
    else if (pile.length >= need) FX.float("Enough boards. Touch to build", p[0], p[1] - 10, "#ffd166", 15);
    else if (pile.length) FX.float("Boards stay. " + pile.length + " of " + need, p[0], p[1] - 10, "#fff", 14);
  }
  function checkAssembly() {
    const need = SD.RECIPES[recipe].boards;
    if (assembling || pile.length < need) return;
    const belt = pHas(player, "belt");
    SD.UI.fastener(f => {
      const d = SD.fastTime(f, id => G.has(id)) * need / 3 * (belt ? 0.8 : 1);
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
    // special parts: each one missing costs strength and becomes the first fault
    const R = SD.RECIPES[a.recipe], partFaults = [];
    let str2 = str;
    for (const c in R.parts || {}) {
      const miss = Math.max(0, R.parts[c] - a.boards.filter(b => b.has(c)).length);
      if (miss) { str2 -= 20 * miss; partFaults.push({ S: "noCurve", D: "noHoles", M: "noRoute" }[c]); }
    }
    faults.unshift(...partFaults);
    const def = { type: a.recipe, species, str: Math.max(5, str2), mult: a.fast.mult(hard, drill), fastFault: a.fast.fault(hard, drill), faults, wet: a.boards.some(b => b.wet) };
    yard.push(def); made.push(def);
    if (phase === "defend") offerPlace();
    if (phase === "defend" && yard.includes(def)) { const q = I.toScreen(ST.assembly.x + 3, ST.assembly.y + 2, 60); FX.float("Fort is full. It waits for a spot.", q[0], q[1], "#ffd166", 16); }
    G.mastery.A++;
    if (drill || G.has("brad") || G.has("jig")) roundStats.power = true;
    hev("built", { str: def.str, glue: !!a.fast.glue, screw: a.fast.kind === "screw" });
    const p = stPos("assembly", 50);
    FX.emit("dust", p[0], p[1], 10); FX.addShake(3); S.thud();
    FX.float(SD.RECIPES[a.recipe].name + " built", p[0], p[1] - 30, "#fff", 22);
    checkAssembly();
  }

  function addCoins(n, sx, sy) { G.coins += n; FX.emit("coin", sx, sy, Math.min(8, n)); S.coin(); }

  function endBuild(early) {
    if (phase !== "build") return;
    if (early && time > 5) { const b = Math.floor(time / 15); roundStats.early = b; G.coins += b; }
    layoutGame = null;
    // building goes on during the raid, so players keep what they hold
    phase = "place"; placeQ = kept.splice(0).concat(yard.splice(0)); placeSel = 0; // kept ones from earlier waves come first
    if (!placeQ.length) startDefend();
  }

  // ---------- Place ----------
  function hpFor(def) { return (40 + 0.8 * def.str) * (SD.SPECIES[def.species] || SD.SPECIES.pine).hp * def.mult; }
  const bucketOf = str => str >= 80 ? "g" : str >= 55 ? "o" : "p";
  function laneSlots() { return slots.filter(s => s.gap); }
  function hasGate(s) { return s.layers.some(L => L.type === "gate"); }
  // Where can this defense go? Each target: { kind, s | spot, x, y (screen) }
  function targets(def) {
    const w = SD.RECIPES[def.type].where, out = [];
    if (w === "gap") for (const s of laneSlots()) {
      if (def.type === "post" ? !s.post : s.layers.length < 3) { const p = I.toScreen(10.3, s.i * 2 + 1, 34); out.push({ kind: "gap", s, x: p[0], y: p[1] }); }
      // a worn post (under 60%) can be swapped for a new one
      else if (def.type === "post" && postLife(s.post) < 0.6) { const p = I.toScreen(10.3, s.i * 2 + 1, 34); out.push({ kind: "gap", s, swapPost: true, x: p[0], y: p[1] }); }
      // a full gap: the new one can take the place of its most damaged wall (if the new one is stronger than what is left of it)
      else if (def.type !== "post") { const old = worstLayer(s); if (old && hpFor(def) * (def.type === "gate" ? 1.6 : 1) > old.hp) { const p = I.toScreen(10.3, s.i * 2 + 1, 34); out.push({ kind: "gap", s, swap: old, x: p[0], y: p[1] }); } }
    }
    // a tower spot: empty, or the same kind below level 3 (placing it there levels it up)
    if (w === "tower") TOWERS.forEach((T, i) => {
      const c = cats.find(c => c.spot === i);
      if (c && (c.kind !== def.type || (c.lv || 1) >= 5 || ((c.lv || 1) >= 4 && !c.path))) return;
      const p = I.toScreen(T.x + 0.9, T.y + 0.9, 20); out.push({ kind: "tower", spot: i, x: p[0], y: p[1], up: c ? (c.lv || 1) + 1 : 0 });
    });
    if (w === "road") ROAD_SPOTS.forEach((R, i) => { if (roadSpotOpen(i) && !spikes.some(k => k.spot === i)) { const p = I.toScreen(R.x, R.y, 10); out.push({ kind: "road", spot: i, x: p[0], y: p[1] }); } });
    if (w === "field") for (const s of laneSlots()) if (!decoys.some(d => d.slot === s.i)) { const p = I.toScreen(DECOY_X, s.i * 2 + 1, 10); out.push({ kind: "field", s, x: p[0], y: p[1] }); }
    return out;
  }
  // how much of the road (every half tile, all open gaps) a tower spot can reach
  function cover(spot, R) {
    const T = TOWERS[spot], cx = T.x + 0.9, cy = T.y + 0.9, seen = new Set();
    for (const s of laneSlots()) {
      const rt = SG.route(s.i).concat([[10.8, s.i * 2 + 1]]);
      for (let k = 0; k < rt.length - 1; k++) {
        const [ax, ay] = rt[k], [bx, by] = rt[k + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
        for (let j = 0; j <= n; j++) { const x = ax + (bx - ax) * j / (n || 1), y = ay + (by - ay) * j / (n || 1); if (x < 28 && Math.hypot(x - cx, y - cy) < R) seen.add(Math.round(x * 2) + "," + Math.round(y * 2)); }
      }
    }
    return seen.size;
  }
  function brace(L) { if (L.braced) return; L.braced = true; L.max *= 1.5; L.hp *= 1.5; }
  // A post wears out: each ladder it stops (a weak post wears faster) and every ram blow. At 0 it snaps and the wall loses its brace.
  const postLife = p => p ? (p.life == null ? 1 : p.life) : 0;
  function wearPost(s, n) {
    const P = s.post; if (!P) return;
    P.life = postLife(P) - n * (1.3 - (P.str || 60) / 200);
    if (P.life > 0) return;
    s.post = null;
    const L = s.layers[0]; if (L && L.braced) { L.braced = false; L.max /= 1.5; L.hp = Math.min(L.hp, L.max); }
    const p = I.toScreen(9.8, s.i * 2 + 1, 50); FX.emit("plank", p[0], p[1], 3); S.crack(); FX.float("Post broke", p[0], p[1] - 20, "#ffd166", 18);
  }
  function placeAt(def, t) {
    if (t.kind === "tower") {
      const c = cats.find(c => c.spot === t.spot);
      if (c) { const lv = c.lv || 1; c.q = Math.round((c.q * lv + def.str) / (lv + 1)); c.lv = lv + 1; const q = I.toScreen(TOWERS[t.spot].x + 1, TOWERS[t.spot].y + 1, 80); FX.float(c.lv === 4 ? "Level 4: pick an upgrade" : "Level " + c.lv + "!", q[0], q[1], "#ffd166", 20); }
      else cats.push({ kind: def.type, spot: t.spot, q: def.str, lv: 1, species: def.species, t: 0, arm: 0, ang: Math.PI, pull: 0, faults: def.faults });
      return TOWERS[t.spot];
    }
    if (t.kind === "road") {
      const hp = hpFor(def) * 0.8;
      spikes.push({ at: tryId, spot: t.spot, hp, max: hp, str: def.str, species: def.species, bucket: bucketOf(def.str), faults: def.faults });
      return ROAD_SPOTS[t.spot];
    }
    if (t.kind === "field") {
      const hp = hpFor(def) * 0.7;
      decoys.push({ at: tryId, slot: t.s.i, hp, max: hp, species: def.species, bucket: bucketOf(def.str), faults: def.faults, fastFault: def.fastFault });
      return { x: DECOY_X, y: t.s.i * 2 + 1 };
    }
    const s = t.s;
    // a braced post can go up first: it braces the wall in that gap now, or the first one built there later
    if (def.type === "post") { s.post = Object.assign(def, { life: 1, at: tryId }); if (s.layers[0]) brace(s.layers[0]); return { x: 9.8, y: s.i * 2 + 1 }; }
    const hp = hpFor(def) * (def.type === "gate" ? 1.6 : 1), L = { ...def, hp, max: hp, bucket: bucketOf(def.str), warped: false, at: tryId };
    if (t.swap && s.layers.includes(t.swap)) { s.layers.splice(s.layers.indexOf(t.swap), 1); if (s.post && s.layers[0]) brace(s.layers[0]); }
    s.layers.push(L);
    if (s.post && s.layers[0] === L) brace(L);
    return { x: 10, y: s.i * 2 + 1 };
  }
  // Auto place: best spot by type (null if there is none)
  function autoPlace(def) {
    const ts = targets(def);
    if (!ts.length) return null;
    // spikes: where the most towers can reach (enemies slowed in range)
    if (ts[0].kind === "road") { const n = i => cats.filter(c => Math.hypot(ROAD_SPOTS[i].x - TOWERS[c.spot].x - 0.9, ROAD_SPOTS[i].y - TOWERS[c.spot].y - 0.9) < towerRange(c)).length; ts.sort((a, b) => n(b.spot) - n(a.spot)); }
    // towers: empty spots first, then the one that sees the most road
    if (ts[0].kind === "tower") { const R = towerRange({ kind: def.type, lv: 1, q: def.str }); ts.sort((a, b) => a.up - b.up || cover(b.spot, R) - cover(a.spot, R)); }
    if (ts[0].kind === "gap") ts.sort((a, b) => def.type === "post" ? b.s.layers.length - a.s.layers.length : a.s.layers.length - b.s.layers.length);
    return placeAt(def, ts[0]);
  }
  function thud(at) { if (!at) return; const p = I.toScreen(at.x, at.y, 0); FX.emit("dust", p[0], p[1], 10); S.thud(); FX.addShake(3); }
  // place the rest; a defense with no spot left waits in the yard for the raid (it goes up when a spot opens)
  // "Place for me": fill the spots; one with no spot left stays in the tray (and is kept if you start the raid)
  function autoPlaceAll() { const rest = []; while (placeQ.length) { const d = placeQ.shift(), at = autoPlace(d); if (at) thud(at); else rest.push(d); } placeQ = rest; placeSel = 0; S.tick(); }
  // Starting the raid never places anything: what is still in the tray is kept for a later wave (and saved with the fort)
  function keepRest() { for (const d of placeQ) { d.kept = true; kept.push(d); } placeQ = []; placeSel = 0; }
  function raidNow() { keepRest(); startDefend(); }
  // Selling a tower (between raids, or while placing): a few coins back and the spot is empty again.
  // Whatever goes there next starts at level 1.
  const sellPrice = c => 2 + 2 * (c.lv || 1);
  function towerAt(mx, my) {
    return cats.find(c => { const T = TOWERS[c.spot], p = I.toScreen(T.x + 1, T.y + 1, 30); return Math.hypot(wx(mx) - p[0], wy(my) - p[1]) < 42; }) || null;
  }
  function placeHit(mx, my) {
    const def = placeQ[placeSel]; if (mx > 830 && my > 492) return true;
    if (my > 456) return true;
    return !!(def && targets(def).some(t => Math.hypot(wx(mx) - t.x, wy(my) - t.y) < 34));
  }
  // View fort (from the store): the camera goes to the fort, click a defense to see it, Back (Esc) returns to the store
  const FORT_BACK = [380, 54, 200, 36];
  SD.viewFort = back => { cfg = SG.waveCfg(G.level, G.wave); slots.forEach((s, i) => { s.gap = GAP_ORDER.indexOf(i) < cfg.gaps; }); fortView = back; info = null; pan.x = 0; pan.y = 0; S.tick(); };
  function leaveFort() { const back = fortView; fortView = null; info = null; pan.x = 0; pan.y = 0; S.tick(); if (back) back(); }
  function drawFortView() {
    ctx.fillStyle = "#3c8dd6"; A.rr(ctx, ...FORT_BACK, 10); label("Back to store (Esc)", FORT_BACK[0] + 100, FORT_BACK[1] + 24, "#fff", 16);
    ctx.fillStyle = "rgba(40,26,14,.78)"; ctx.fillRect(0, 510, W, 30);
    ctx.textAlign = "center"; ctx.font = "800 13px Nunito"; ctx.fillStyle = "#fff7e6";
    ctx.fillText("Click a defense to see how strong it is. Drag to look around.", W / 2, 530);
  }
  // Click a defense to see its health or level (any time but the start screen; towers only in View fort, else they offer a sale)
  const pct = o => Math.max(0, Math.round(100 * o.hp / o.max));
  function inspectAt(mx, my, towersToo) {
    const X = wx(mx), Y = wy(my), near = (p, r) => Math.hypot(X - p[0], Y - p[1]) < r;
    { const c = towerAt(mx, my); if (c) {
      // a tower: its range shows on the ground while the card is up, and the card has a Sell button
      const lv = c.lv || 1, name = SD.RECIPES[c.kind] ? SD.RECIPES[c.kind].short : c.kind, cat = c.kind === "catapult";
      const pa = pathOf(c), add = "Add a " + name.toLowerCase() + " here: Level " + (lv + 1);
      return { mx, my, t: 0, tower: c.spot, title: name + ", Level " + lv + (pa ? ": " + pa.name : ""), lines: [
        { text: "Strength " + Math.round(c.q) + ", range " + towerRange(c).toFixed(1) },
        { text: pa ? pa.say : cat ? "Slow, far. Good on shields, rams" : "Quick, short. Good on big raiders" },
        { text: lv < 3 ? add : lv === 3 ? add + ", pick an upgrade" : lv === 4 ? add + ", even more" : "Top level" }] };
    } }
    for (const k of spikes) { const R = ROAD_SPOTS[k.spot]; if (near(I.toScreen(R.x, R.y, 14), 34)) return { mx, my, t: 0, title: "Spike barricade", lines: [{ text: "Health " + pct(k) + "%", bar: k.hp / k.max }, { text: "Slows raiders. Rams crush it" }] }; }
    for (const d of decoys) if (near(I.toScreen(DECOY_X, d.slot * 2 + 1, 20), 34)) return { mx, my, t: 0, title: "Decoy", lines: [{ text: "Health " + pct(d) + "%", bar: d.hp / d.max }] };
    for (const sl of slots) {
      if (!sl.gap || !near(I.toScreen(10.2, sl.i * 2 + 1, 24), 40)) continue;
      const lines = sl.layers.map((L, i) => ({ text: (SD.RECIPES[L.type] ? SD.RECIPES[L.type].short : "Wall") + " " + (i + 1) + ": " + pct(L) + "%", bar: L.hp / L.max }));
      if (sl.post) lines.push({ text: "Post " + Math.round(postLife(sl.post) * 100) + "%: stops ladders", bar: postLife(sl.post) });
      if (!sl.layers.length) lines.push({ text: "Empty. Build a wall for it." });
      else if (sl.layers.length < 3) lines.push({ text: "Room for " + (3 - sl.layers.length) + " more" });
      return { mx, my, t: 0, title: sl.layers.length ? "Wall (" + sl.layers.length + " of 3)" : "Gap", lines };
    }
    return stationInfo(mx, my);
  }
  // Tool ID: click a station for a close-up of its tool, the name and what it does in the shop
  const TOOL_WORDS = {
    "Jack plane": "Planes an edge straight and square, by hand.", "6 in. jointer": "Flattens one face and squares an edge of a board.", "8 in. jointer": "Flattens one face and squares an edge of a board. Wider boards fit.",
    "Smoothing plane": "Smooths the face of a board, by hand.", "Planer": "Makes a board flat and the same thickness all along.", "Floor planer": "Makes a board flat and the same thickness all along. Big and fast.",
    "Rip saw": "Cuts a board along the grain, to width.", "Circular saw": "A handheld power saw for long straight cuts.", "Table saw": "Rips boards to width along the fence. Always use a push stick.",
    "Crosscut saw": "Cuts across the grain, to length.", "Back saw": "A stiff saw for neat, square cuts to length.", "Mitre saw": "Chops boards to length, square or at an angle.",
    "Coping saw": "A thin blade in a D frame for cutting curves by hand.", "Jig saw": "A handheld power saw that cuts curves.", "Scroll saw": "Cuts tight curves with a fine blade that goes up and down.", "Band saw": "A loop of blade that cuts curves fast.",
    "Brace and bit": "Bores holes by hand: turn the handle.", "Cordless drill": "Drills holes and drives screws.", "Drill press": "Drills straight, square holes every time.",
    "Chisel and mallet": "Cuts joints by hand. Keep the bevel toward the waste.", "Router": "A fast spinning bit that cuts grooves and joints.", "Router table": "A router under a table: slide the board past the bit.", "CNC router": "A computer moves the router to cut the shape.",
    "Broom": "Sweeps up sawdust so machines don't clog.", "Shop vac": "Sucks up dust and unclogs machines.", "Dust collector": "Pulls dust out of the machines through pipes.", "Cyclone": "Spins the chips out first, so the filter keeps pulling strong.",
    Lumber: "Grab a rough board here to start.", Scrap: "Toss ruined boards here.", "Safety gear": "Glasses for power tools, ear muffs for loud ones.", "Drying rack": "Wet boards dry here before you use them.",
    Layout: "Measure and mark the board with a tape and square."
  };
  const FASTEN = { brad: ["Brad nailer", "Shoots small nails to join boards fast."], drill: ["Drill and screws", "Screws hold boards tight and can come apart."], hand: ["Hammer and nails", "Nails join the boards. Hit them square."] };
  function stationInfo(mx, my) {
    const X = wx(mx), Y = wy(my); let best = null, bd = 1e9;
    for (const k in ST) {
      if (!owned(k)) continue;
      const s = ST[k], c = I.toScreen(s.x + s.w / 2, s.y + s.d / 2, s.top * 0.5), d = Math.hypot(X - c[0], Y - c[1]);
      if (d < 26 + 18 * Math.max(s.w, s.d) && d < bd) { bd = d; best = k; }
    }
    if (!best) return null;
    const t = tool(best), pic = best === "rack" ? A.STATIONS.rack("", 6) : A.STATIONS[best](t.v);
    if (best === "assembly") { const f = FASTEN[t.v.replace("J", "")] || FASTEN.hand; return { mx, my, t: 0, pic, title: "Assembly: " + f[0], lines: [{ text: "Put the boards together here to build a defense. " + f[1] }] }; }
    const name = best === "dust" && t.v === "broom" ? "Broom" : t.name;
    return { mx, my, t: 0, pic, title: name, lines: [{ text: TOOL_WORDS[name] || TOOL_WORDS[ST[best].label] || "" }] };
  }
  // the drawn part of a sprite (in canvas pixels), found once and kept on the sprite
  function picBox(spr) {
    if (spr.bb) return spr.bb;
    const c = spr.cv, d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return (spr.bb = x1 > x0 ? [x0, y0, x1 - x0 + 2, y1 - y0 + 2] : [0, 0, c.width, c.height]);
  }
  function wrapText(text, maxW) {
    const out = []; let line = "";
    for (const w of text.split(" ")) { const tryL = line ? line + " " + w : w; if (ctx.measureText(tryL).width > maxW && line) { out.push(line); line = w; } else line = tryL; }
    if (line) out.push(line); return out;
  }
  function drawToolCard(dt) {
    info.t += dt; if (info.t > 7) { info = null; return; }
    ctx.font = "800 13px Nunito"; const lines = wrapText(info.lines[0].text, 180);
    const w = 340, h = Math.max(124, 44 + lines.length * 18), x = Math.max(8, Math.min(W - w - 8, info.mx + 16)), y = Math.max(52, Math.min(H - h - 8, info.my - h / 2));
    ctx.globalAlpha = Math.min(1, (7 - info.t) * 2);
    ctx.fillStyle = "rgba(255,247,230,.97)"; A.rr(ctx, x, y, w, h, 10); ctx.strokeStyle = "#c9a46a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
    // close-up: the station's sprite, scaled to fit a light box
    const bw = 128, bh = h - 16;
    ctx.fillStyle = "#e9f1f4"; A.rr(ctx, x + 8, y + 8, bw, bh, 8);
    const cv2 = info.pic.cv, bb = picBox(info.pic), k = Math.min((bw - 12) / bb[2], (bh - 12) / bb[3], 2.4 * cv2.w / cv2.width); // at most 2.4 times its normal size
    ctx.drawImage(cv2, bb[0], bb[1], bb[2], bb[3], x + 8 + bw / 2 - bb[2] * k / 2, y + 8 + bh / 2 - bb[3] * k / 2, bb[2] * k, bb[3] * k);
    ctx.textAlign = "left"; ctx.fillStyle = "#3b2a1e"; ctx.font = "18px 'Lilita One'";
    const tl = wrapText(info.title, 180); tl.slice(0, 2).forEach((t, i) => ctx.fillText(t, x + 146, y + 26 + i * 20));
    ctx.font = "800 13px Nunito"; lines.forEach((l, i) => ctx.fillText(l, x + 146, y + 30 + Math.min(2, tl.length) * 20 + i * 18));
    ctx.globalAlpha = 1;
  }
  function drawInfo(dt) {
    if (info && info.pic) return drawToolCard(dt);
    if (!info) return; info.t += dt; if (info.t > (info.tower != null ? 9 : 6)) { info = null; return; }
    const sell = info.tower != null && phase !== "summary" && cats.some(c => c.spot === info.tower);
    const w = 250, h = 34 + info.lines.length * 22 + (sell ? 40 : 0), x = Math.max(8, Math.min(W - w - 8, info.mx + 16)), y = Math.max(52, Math.min(H - h - 8, info.my - h / 2));
    ctx.globalAlpha = Math.min(1, ((info.tower != null ? 9 : 6) - info.t) * 2);
    ctx.fillStyle = "rgba(255,247,230,.97)"; A.rr(ctx, x, y, w, h, 10); ctx.strokeStyle = "#c9a46a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
    ctx.textAlign = "left"; ctx.fillStyle = "#3b2a1e"; ctx.font = "18px 'Lilita One'"; ctx.fillText(info.title, x + 12, y + 24);
    info.lines.forEach((l, i) => {
      const ly = y + 46 + i * 22; ctx.font = "800 13px Nunito"; ctx.fillStyle = "#3b2a1e"; ctx.fillText(l.text, x + 12, ly);
      if (l.bar != null) { const f = Math.max(0, Math.min(1, l.bar)); ctx.fillStyle = "rgba(60,40,20,.2)"; ctx.fillRect(x + 170, ly - 9, 68, 9); ctx.fillStyle = f > 0.6 ? "#3ab54a" : f > 0.3 ? "#f2b632" : "#d9483b"; ctx.fillRect(x + 170, ly - 9, 68 * f, 9); }
    });
    info.btn = null;
    if (sell) {
      const c = cats.find(c => c.spot === info.tower), b = info.btn = [x + 12, y + h - 40, w - 24, 30];
      ctx.fillStyle = "#d9483b"; A.rr(ctx, ...b, 8); ctx.textAlign = "center";
      label("Sell for " + sellPrice(c) + " coins", b[0] + b[2] / 2, b[1] + 21, "#fff", 15);
    }
    ctx.globalAlpha = 1;
  }
  // the Sell button on a tower's card opens the "Sell this?" box
  function sellBtnHit(mx, my) {
    if (!info || !info.btn || info.tower == null || !inBox(mx, my, info.btn)) return false;
    sellAsk = info.tower; info = null; S.tick(); return true;
  }
  // a tower's range, drawn on the ground (a circle in tiles looks like a flat ellipse)
  function rangeRing(cx, cy, R, a, col) {
    const p = I.toScreen(cx, cy, 0), rx = R * 32 * Math.SQRT2, ry = R * 16 * Math.SQRT2;
    if (SD.Gfx.lite) { ctx.strokeStyle = `rgba(${col},${a.toFixed(3)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p[0], p[1], rx, ry, 0, 0, 7); ctx.stroke(); return; }
    ctx.fillStyle = `rgba(${col},${(a * 0.3).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(p[0], p[1], rx, ry, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(40,26,14,${(a * 0.6).toFixed(3)})`; ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.stroke();
    ctx.strokeStyle = `rgba(${col},${a.toFixed(3)})`; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
  }
  const SELL_BOX = [330, 190, 300, 150], SELL_YES = [350, 286, 120, 38], SELL_NO = [490, 286, 120, 38];
  const inBox = (mx, my, b) => mx > b[0] && mx < b[0] + b[2] && my > b[1] && my < b[1] + b[3];
  function sellClick(mx, my) {
    if (inBox(mx, my, SELL_YES)) sellTower();
    else if (inBox(mx, my, SELL_NO) || !inBox(mx, my, SELL_BOX)) { sellAsk = null; S.tick(); }
  }
  function sellTower() {
    // an online friend asks the host, who sells it for both
    if (guest) { if (sellAsk != null) SD.Coop.send("in", { sell: sellAsk }); sellAsk = null; S.tick(); return; }
    const c = cats.find(c => c.spot === sellAsk); sellAsk = null;
    if (!c) return;
    const n = sellPrice(c), T = TOWERS[c.spot], p = I.toScreen(T.x + 1, T.y + 1, 60);
    cats.splice(cats.indexOf(c), 1); addCoins(n, p[0], p[1]);
    FX.float("Sold +" + n, p[0], p[1], "#ffd166", 20); FX.emit("plank", p[0], p[1] + 20, 6); S.thud(); save();
  }
  function drawSellBox() {
    const c = cats.find(c => c.spot === sellAsk); if (!c) { sellAsk = null; return; }
    const [x, y, w, h] = SELL_BOX, name = SD.RECIPES[c.kind].name;
    ctx.fillStyle = "rgba(20,12,6,.45)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff7e6"; A.rr(ctx, x, y, w, h, 14);
    ctx.textAlign = "center"; ctx.fillStyle = "#3b2a1e"; ctx.font = '22px "Lilita One"'; ctx.fillText("Sell this " + name.toLowerCase() + "?", x + w / 2, y + 36);
    ctx.font = "800 13px Nunito"; ctx.fillText("Level " + (c.lv || 1) + ", strength " + Math.round(c.q) + ". You get " + sellPrice(c) + " coins.", x + w / 2, y + 62);
    ctx.fillText("A new one here starts at Level 1.", x + w / 2, y + 80);
    ctx.fillStyle = "#d9483b"; A.rr(ctx, ...SELL_YES, 9); ctx.fillStyle = "#3c8dd6"; A.rr(ctx, ...SELL_NO, 9);
    label("Sell (Y)", SELL_YES[0] + 60, SELL_YES[1] + 25, "#fff", 16); label("Keep (N)", SELL_NO[0] + 60, SELL_NO[1] + 25, "#fff", 16);
  }
  // ---------- Level 4 pick: one of three paths ----------
  const FORK_BOX = [190, 150, 580, 230], forkBtn = i => [208 + i * 186, 232, 172, 126];
  function forkHit(mx, my) { for (let i = 0; i < 3; i++) if (inBox(mx, my, forkBtn(i))) return i; return -1; }
  function pickPath(c, i) {
    const pa = (PATHS[c.kind] || [])[i]; if (!pa) return;
    if (guest) { SD.Coop.send("in", { fork: [c.spot, i] }); S.tick(); return; }
    c.path = pa.id; last = performance.now();
    const T = TOWERS[c.spot], q = I.toScreen(T.x + 1, T.y + 1, 90);
    FX.float(pa.name + "!", q[0], q[1], "#ffd166", 22); FX.emit("spark", q[0], q[1] + 20, 12); S.cheer(); save();
  }
  function drawForkBox() {
    const c = forkCat(), [x, y, w, h] = FORK_BOX, name = SD.RECIPES[c.kind].name;
    ctx.fillStyle = "rgba(20,12,6,.45)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff7e6"; A.rr(ctx, x, y, w, h, 14);
    ctx.textAlign = "center"; ctx.fillStyle = "#3b2a1e"; ctx.font = '24px "Lilita One"'; ctx.fillText(name + ", Level 4: pick an upgrade", x + w / 2, y + 38);
    ctx.font = "800 13px Nunito"; ctx.fillText("Level 5 makes the one you pick even better. Keys 1 to 3.", x + w / 2, y + 62);
    PATHS[c.kind].forEach((pa, i) => {
      const b = forkBtn(i); ctx.fillStyle = pa.col; A.rr(ctx, ...b, 12);
      ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.arc(b[0] + 22, b[1] + 22, 13, 0, 7); ctx.fill();
      label(String(i + 1), b[0] + 22, b[1] + 29, "#fff", 18);
      label(pa.name, b[0] + b[2] / 2 + 8, b[1] + 30, "#fff", 19);
      ctx.fillStyle = "#fff"; ctx.font = "800 13px Nunito"; ctx.textAlign = "left";
      wrapText(pa.say, b[2] - 24).forEach((ln, j) => ctx.fillText(ln, b[0] + 12, b[1] + 62 + j * 17));
      ctx.textAlign = "center";
    });
  }
  function placeClick(mx, my) {
    if (mx > 836 && my > 492) { raidNow(); return; }
    if (mx > 690 && mx < 826 && my > 492) { autoPlaceAll(); return; }
    // tray cards
    for (let i = 0; i < placeQ.length; i++) { const x = 16 + i * 66; if (mx > x && mx < x + 62 && my > 462 && my < 530) { placeSel = i; S.tick(); return; } }
    const def = placeQ[placeSel]; if (!def) return;
    const t = targets(def).find(t => Math.hypot(wx(mx) - t.x, wy(my) - t.y) < 34);
    if (!t) return;
    thud(placeAt(def, t)); placeQ.splice(placeSel, 1); placeSel = Math.min(placeSel, Math.max(0, placeQ.length - 1));
    if (!placeQ.length) startDefend();
  }

  // ---------- Defend ----------
  function startDefend() {
    sellAsk = null;
    phase = "defend"; defendT = 0; warpDone = false; lastGroup = 0; wadeTip = false; tipSeen = {};
    const gaps = laneSlots(), list = [];
    for (const t in cfg.enemies) for (let i = 0; i < cfg.enemies[t]; i++) list.push(t);
    // light enemies first, heavy ones later
    const weight = { raider: 0, runner: 0.5, ladder: 1, shield: 1.5, big: 2, ecat: 2, ram: 3, siege: 4 };
    list.sort((a, b) => weight[a] - weight[b] + (Math.random() - 0.5) * 2.5);
    spawnQ = [];
    // a long raid of many weak enemies, one at a time: six times the wave's list in a steady stream,
    // so there is time to keep building (closer together as the levels go up)
    const many = t => t === "raider" || t === "big" ? 6 : t === "shield" || t === "runner" ? 4 : 2; // small raiders come in crowds; the special ones stay rarer
    const all = list.flatMap(t => Array(many(t)).fill(t)).sort((a, b) => weight[a] - weight[b] + (Math.random() - 0.5) * 2.5);
    const span = Math.min(160, 50 + all.length * 1.6) / (cfg.pace || 1), step = span / all.length;
    all.forEach((type, i) => spawnQ.push({ at: 3 + i * step + (Math.random() - 0.5) * step * 0.5, g: 0, slot: gaps[Math.floor(Math.random() * gaps.length)].i, type }));
    spawnQ.sort((a, b) => a.at - b.at);
  }
  // seconds until the next group of raiders (0 = none left to come); the guest gets it in the snapshot
  let guestNext = 0, tipSeen = {};
  function nextIn() {
    if (guest) return guestNext;
    const q = spawnQ.find(q => q.g > lastGroup);
    return q ? Math.max(1, Math.ceil(q.at - defendT)) : 0;
  }
  // Small raiders (and ladders stopped by a gate) crash into the wall once and are gone: fewer sprites on screen
  const CRASH = ["raider", "big", "ladder", "shield", "runner"];
  function crash(r, i, s) {
    const d = SG.ENEMY[r.type], L = s.layers[s.layers.length - 1];
    L.hp -= d.dmg * d.pat * 0.4 * dmgK();
    const p = I.toScreen(r.x - 0.3, r.y, 26);
    FX.emit("chip", p[0], p[1], 6); FX.emit("dust", p[0], p[1] + 10, 3); S.bonk(); FX.addShake(r.type === "big" ? 1.5 : 0.7);
    if (L.hp <= 0) breakLayer(s, L);
    roundStats.stopped++; addCoins(d.coins, p[0], p[1]); hev("stop", { type: r.type });
    raiders.splice(i, 1);
  }
  function frontX(s) { return 10.35 + s.layers.length * 0.32 + 0.3; }
  const active = r => r.state !== "flee";
  function gotIn(r, i, words) {
    if (i >= 0) raiders.splice(i, 1);
    hearts--; const p = I.toScreen(9, r.y, 30);
    FX.float(words || "They got in!", p[0], p[1], "#ff8a7a", 22); FX.addShake(6); S.bad();
  }
  // Repair (between raids only): carry a board from the lumber rack to a damaged wall and stand by it.
  // The better the board, the more it mends. Walls stay up across waves, so mending pays.
  const REPAIR_T = 1.2;
  const repairSpot = sl => [9.3, sl.i * 2 + 1];
  const worstLayer = sl => sl.layers.filter(L => L.hp < L.max * 0.95).sort((a, b) => a.hp / a.max - b.hp / b.max)[0] || null;
  function repairCheck(dt) {
    for (const pl of players) {
      const b = pl.carry && pl.carry.evaluate ? pl.carry : null;
      const sl = b && !b.ruined && laneSlots().find(x => worstLayer(x) && Math.hypot(pl.x - repairSpot(x)[0], pl.y - repairSpot(x)[1]) < 0.95);
      if (!sl) { pl.rep = 0; continue; }
      pl.rep = (pl.rep || 0) + dt; pl.repAt = sl.i;
      if (pl.rep < REPAIR_T) continue;
      const L = worstLayer(sl), q = b.evaluate().q;
      L.hp = Math.min(L.max, L.hp + L.max * (0.35 + q / 250)); pl.carry = null; pl.rep = 0;
      as(pl, () => hev("patch"));
      const p = I.toScreen(10.2, sl.i * 2 + 1, 50);
      FX.emit("plank", p[0], p[1], 3); FX.float(L.hp >= L.max ? "Good as new!" : "Repaired!", p[0], p[1] - 20, "#bff0c0", 18); S.thud();
    }
  }
  function drawRepairs() {
    const pulse = 1 + Math.sin(clock * 5) * 0.08;
    for (const sl of laneSlots()) {
      const L = worstLayer(sl); if (!L) continue;
      const p = I.toScreen(10.25, sl.i * 2 + 1, 84), f = L.hp / L.max;
      ctx.fillStyle = "rgba(40,26,14,.85)"; A.rr(ctx, p[0] - 46, p[1] - 14, 92, 34, 7);
      ctx.fillStyle = f < 0.4 ? "#ff8a7a" : "#ffd166"; ctx.font = `${Math.round(13 * pulse)}px "Lilita One"`; ctx.textAlign = "center"; ctx.fillText("Fix me " + Math.round(f * 100) + "%", p[0], p[1] + 1);
      ctx.font = "800 10px Nunito"; ctx.fillStyle = "#fff"; ctx.fillText("Bring a board", p[0], p[1] + 14);
      const fixer = players.find(pl => pl.rep > 0 && pl.repAt === sl.i);
      if (fixer) ring(p[0] + 56, p[1], fixer.rep / REPAIR_T, "#bff0c0");
    }
  }


  // During the raid, ready defenses go up by themselves; if the fort is full they wait in the yard until a spot opens
  // A defense finished during the raid: stop the game and let the player place it (the place tray and yellow
  // spots, over the raid). Enter, or the button, places the rest for them. One with no spot waits in the yard.
  function offerPlace() {
    if (midPlace || phase !== "defend" || layoutGame || SD.UI.busy()) return;
    const ready = yard.filter(d => targets(d).length);
    if (!ready.length) return;
    yard = yard.filter(d => !ready.includes(d));
    placeQ = ready; placeSel = 0; midPlace = true; S.tick();
  }
  function midDone() {
    // anything left that can't go anywhere goes back to the yard
    for (const d of placeQ) yard.push(d);
    placeQ = []; placeSel = 0; midPlace = false; last = performance.now();
  }
  function midPlaceOne(def, t) {
    const at = placeAt(def, t); thud(at);
    const q = I.toScreen(at.x, at.y, 60); FX.float(SD.RECIPES[def.type].short + " up!", q[0], q[1], "#bff0c0", 18);
    placeQ.splice(placeQ.indexOf(def), 1);
    placeQ = placeQ.filter(d => targets(d).length || (yard.push(d), false));
    placeSel = Math.min(placeSel, Math.max(0, placeQ.length - 1));
    if (!placeQ.length) midDone();
  }
  // Keep the new ones for a later wave: the raid goes on
  function midKeep() { for (const d of placeQ) { d.kept = true; kept.push(d); } placeQ = []; midDone(); }
  function midAuto() {
    while (placeQ.length) { const d = placeQ.shift(), at = autoPlace(d); if (at) thud(at); else yard.push(d); }
    midDone();
  }
  // tray card, the button, or a yellow spot (screen px); used by the host's own clicks and the friend's
  function midClick(mx, my) {
    if (mx > 800 && my > 492) { midAuto(); return; }
    if (mx > 640 && mx < 790 && my > 492) { midKeep(); return; }
    for (let i = 0; i < placeQ.length; i++) { const x = 16 + i * 66; if (mx > x && mx < x + 62 && my > 462 && my < 530) { placeSel = i; S.tick(); return; } }
    const def = placeQ[placeSel]; if (!def) return;
    const t = targets(def).find(t => Math.hypot(wx(mx) - t.x, wy(my) - t.y) < 34);
    if (t) midPlaceOne(def, t);
  }
  // Traits on foot raiders (not machines): armour takes a bite out of every hit, so weak towers barely hurt them (level up!);
  // healers mend if nothing hits them for a moment (keep hitting them). More of them as the levels go up.
  const TRAIT = { armour: "Armoured: weak hits bounce off. Level up your towers", heal: "Healers: hit them again fast or they mend" };
  function pickTrait() {
    const st = SG.stageOf(G.level, G.wave), x = Math.random();
    const arm = st >= 7 ? Math.min(0.3, 0.1 + (st - 7) * 0.025) : 0, heal = st >= 10 ? Math.min(0.25, 0.1 + (st - 10) * 0.025) : 0;
    return x < arm ? "armour" : x < arm + heal ? "heal" : null;
  }
  const armourOf = () => 0.2 * dmgK();
  // Spike barricade: foot raiders slow down and get hurt climbing through; machines roll over it and crush it
  const SPIKE_SLOW = 0.4;
  const spikeAt = r => spikes.find(k => { const R = ROAD_SPOTS[k.spot]; return Math.abs(r.x - R.x) < (R.ax === "x" ? 0.75 : 0.45) && Math.abs(r.y - R.y) < (R.ax === "x" ? 0.45 : 0.75); }) || null;
  function spikeHit(k, r, d, machine, dt) {
    k.hp -= (machine ? 30 : d.dmg * 0.5 * dmgK()) * dt;
    if (!machine) { r.hp -= 0.15 * (k.str || 70) / 80 * dt; r.since = 0; if (r.hp <= 0 && active(r)) { r.state = "flee"; r.flee = true; r.dizzy = 1.5; stopRaider(r, true); } }
    if (Math.random() < dt * 2) { const p = I.toScreen(r.x, r.y, 14); FX.emit("chip", p[0], p[1], 1); }
    if (k.hp <= 0) breakSpikes(k);
  }
  function breakSpikes(k) {
    if (!spikes.includes(k)) return;
    spikes.splice(spikes.indexOf(k), 1);
    const R = ROAD_SPOTS[k.spot], p = I.toScreen(R.x, R.y, 20);
    FX.emit("plank", p[0], p[1], 4); FX.emit("chip", p[0], p[1], 8); S.crack(); FX.float("Spikes down", p[0], p[1] - 30, "#fff", 16);
  }
  // walk toward a corner; true once there. faceR: walking right on screen (the drawing is flipped)
  function stepTo(r, pt, sp) {
    const dx = pt[0] - r.x, dy = pt[1] - r.y, l = Math.hypot(dx, dy);
    if (l > 0.001) { const sx = dx - dy; if (Math.abs(sx) > 0.001) r.faceR = sx > 0; }
    if (l <= sp) { r.x = pt[0]; r.y = pt[1]; return true; }
    r.x += dx / l * sp; r.y += dy / l * sp; return false;
  }
  // how far a raider still has to walk to the wall (towers go for the one closest to getting in)
  function leftOf(r) {
    if (!r.rt || r.wp >= r.rt.length) return r.x - 10.6;
    let d = Math.hypot(r.rt[r.wp][0] - r.x, r.rt[r.wp][1] - r.y);
    for (let k = r.wp; k < r.rt.length - 1; k++) d += Math.hypot(r.rt[k + 1][0] - r.rt[k][0], r.rt[k + 1][1] - r.rt[k][1]);
    return d + r.rt[r.rt.length - 1][0] - 10.6;
  }
  function updateDefend(dt) {
    defendT += dt;
    if (yard.length && Math.floor(defendT) !== Math.floor(defendT - dt)) offerPlace();
    const E = SG.ENEMY;
    while (spawnQ.length && spawnQ[0].at <= defendT) {
      const q = spawnQ.shift(), d = E[q.type];
      if (q.g > 0 && q.g !== lastGroup) { lastGroup = q.g; const p = I.toScreen(22, 2, 60); FX.float("More raiders!", p[0], p[1], "#ff8a7a", 20); S.bad(); }
      // each one walks the road to its gap, a little off the middle line so they don't all walk single file
      const big = ["ram", "siege", "ecat"].includes(q.type), j = big ? [0, 0] : [(Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6], rt = SG.route(q.slot, j), hp = d.hp * (big ? Math.sqrt(SG.hpScale(G.level, G.wave)) : SG.hpScale(G.level, G.wave));
      const trait = big ? null : pickTrait();
      raiders.push({ id: ++raiderId, type: q.type, big: q.type === "big", trait, since: 9, x: rt[0][0], y: rt[0][1], rt, wp: 1, left: 99, faceR: false, slot: q.slot, hp, max: hp, walk: Math.random() * 6, state: "walk", pat: d.pat, hit: 0, dizzy: 0, flee: false, climbT: 0, shots: d.shots || 0, t: 0, arm: 0 });
      if (trait && !tipSeen[trait]) { tipSeen[trait] = true; const p = I.toScreen(rt[0][0] - 2, 2, 70); FX.float(TRAIT[trait], p[0] - 140, p[1] + 60, "#ffd166", 18); }
      if (d.tip && !tipSeen[q.type]) { tipSeen[q.type] = true; const p = I.toScreen(rt[0][0] - 2, 0, 70); FX.float(d.name + ": " + d.tip, p[0] - 120, p[1] + 40, "#ffd166", 18); }
    }
    // wet wood warps partway through (more in the rain)
    if (!warpDone && defendT > 8) {
      warpDone = true;
      for (const s of slots) for (const L of s.layers) if (L.wet && !L.warped) {
        L.warped = true; L.hp *= cfg.scen.rain ? 0.55 : 0.7; const p = I.toScreen(10.2, s.i * 2 + 1, 50);
        FX.float("Warped!", p[0], p[1], "#8fd3ff"); queueClose("wet", p);
      }
    }
    for (let i = raiders.length - 1; i >= 0; i--) {
      const r = raiders[i], s = slots[r.slot], d = E[r.type], spk = r.state === "walk" ? spikeAt(r) : null, machine = ["ram", "siege", "ecat"].includes(r.type);
      if (spk) spikeHit(spk, r, d, machine, dt);
      const sp = (spk && !machine ? SPIKE_SLOW : 1) * d.sp * ROAD_SP * (cfg.pace || 1) * SG.slowAt(cfg.scen, r.x) * (craters.some(c => Math.hypot(c.x - r.x, c.y - r.y) < 0.85) ? 0.5 : 1) * dt;
      if (!wadeTip && SG.slowAt(cfg.scen, r.x) < 1) { wadeTip = true; const q = I.toScreen(r.x, r.y, 50); FX.float(cfg.scen.moat ? "Slowed in the moat!" : "Slowed in the river!", q[0], q[1], "#bfe6ff", 18); }
      r.dizzy = Math.max(0, r.dizzy - dt); r.since = (r.since || 0) + dt;
      if (r.trait === "heal" && r.since > 1.5 && active(r) && r.hp < r.max) r.hp = Math.min(r.max, r.hp + r.max * 0.15 * dt);
      if (r.state === "walk") {
        r.walk += dt * 9;
        // along the road first (corner to corner), then straight down the lane to the wall
        if (r.rt && r.wp < r.rt.length) { stepTo(r, r.rt[r.wp], sp) && r.wp++; r.left = leftOf(r);
          // enemy catapults stop on the road across the bottom and throw rocks at the wall
          if (r.type === "ecat" && r.wp === SG.ROAD.ecatWp && r.x <= SG.ROAD.near + 2.6) { r.state = "shoot"; r.t = 1.5; }
          continue; }
        r.x -= sp; r.faceR = false; r.left = leftOf(r);
        // decoys draw the small raiders in
        const dec = decoys.find(o => o.slot === r.slot);
        if (dec && ["raider", "big", "ladder", "shield", "runner"].includes(r.type) && r.x <= DECOY_X + 0.65 && r.x > DECOY_X) { r.x = DECOY_X + 0.65; r.state = "decoy"; continue; }
        const fx = s.layers.length ? frontX(s) : 9.0;
        if (r.x <= fx) {
          if (!s.layers.length) { gotIn(r, i); continue; }
          r.x = fx;
          // a gate or a braced post stops a ladder from leaning on the wall
          if (r.type === "ladder" && !hasGate(s) && !s.post) { r.state = "climb"; r.climbT = 0; }
          else if (r.type === "ladder" && !hasGate(s)) { wearPost(s, 0.14); crash(r, i, s); continue; }
          else if (r.type === "siege" && !hasGate(s)) { r.state = "unload"; r.t = 2; }
          else if (CRASH.includes(r.type)) { crash(r, i, s); continue; }
          else r.state = "attack";
        }
      } else if (r.state === "decoy") {
        const dec = decoys.find(o => o.slot === r.slot);
        if (!dec) { r.state = "walk"; continue; }
        r.hit = (r.hit + dt * 2.2) % 1; r.pat -= dt * 1.4;
        dec.hp -= d.dmg * dt * dmgK();
        if (Math.random() < dt * 3) { const p = I.toScreen(DECOY_X + 0.1, r.y, 30); FX.emit("chip", p[0], p[1], 2); if (Math.random() < 0.4) S.bonk(); }
        if (dec.hp <= 0) breakDecoy(dec);
        if (r.pat <= 0) { r.state = "flee"; r.flee = true; r.dizzy = 1; stopRaider(r, false); }
      } else if (r.state === "climb") {
        r.climbT += dt;
        if (!s.layers.length || r.climbT >= d.climb) { gotIn(r, i, "Over the wall!"); if (!ladderTip) { ladderTip = true; const p = I.toScreen(9, r.y, 60); FX.float("Brace that wall with a post!", p[0], p[1] - 24, "#ffd166", 18); } continue; }
      } else if (r.state === "unload") {
        r.t -= dt;
        if (!s.layers.length) { gotIn(r, i); continue; }
        if (r.t <= 0) { r.t = 6; gotIn(r, -1, "Over the wall!"); }
      } else if (r.state === "shoot") {
        r.arm = Math.max(0, r.arm - dt * 3);
        r.t -= dt;
        if (r.t <= 0) {
          if (r.shots <= 0) { r.state = "flee"; r.flee = true; continue; }
          r.shots--; r.t = 4.5; r.arm = 1;
          const lanes = laneSlots().filter(x => x.layers.length), tgt = lanes.find(x => x.i === r.slot) || lanes[Math.floor(Math.random() * lanes.length)];
          if (tgt) rocks.push({ enemy: true, fx: r.x, fy: r.y, tx: frontX(tgt) - 0.3, ty: tgt.i * 2 + 1, t: 0, dur: 1.2, slot: tgt.i });
          S.thud();
        }
      } else if (r.state === "attack") {
        if (!s.layers.length) { r.state = "walk"; continue; }
        r.hit = (r.hit + dt * 2.2) % 1;
        r.pat -= dt;
        const L = s.layers[s.layers.length - 1];
        L.hp -= d.dmg * dt * dmgK(); if (r.type === "ram") wearPost(s, dt * 0.02);
        if (Math.random() < dt * 3) { const p = I.toScreen(r.x - 0.3, r.y, 22); FX.emit("chip", p[0], p[1], 2); if (Math.random() < 0.4) S.bonk(); FX.addShake(r.type === "ram" ? 2 : 0.6); }
        if (L.hp <= 0) breakLayer(s, L);
        if (r.pat <= 0) { r.state = "flee"; r.flee = true; r.dizzy = 1; stopRaider(r, false); }
      } else if (r.state === "flee") {
        // run back the way they came, then off the map
        r.walk += dt * 14; r.fleeT = (r.fleeT || 0) + dt;
        const back = r.rt ? Math.min(r.wp, r.rt.length) - 1 : -1, sp2 = Math.max(sp, d.sp * dt) * 2.2;
        if (back >= 0) { if (stepTo(r, r.rt[back], sp2)) r.wp = back; }
        else { r.x += sp2; r.faceR = true; }
        if (r.x > SG.ROAD.entry - 1 || r.fleeT > 7) raiders.splice(i, 1);
      }
    }
    updateTowers(dt);
    for (let i = craters.length - 1; i >= 0; i--) if ((craters[i].t -= dt) <= 0) craters.splice(i, 1);
    for (let i = rocks.length - 1; i >= 0; i--) {
      const k = rocks[i]; k.t += dt / k.dur;
      if (k.t < 1) continue;
      rocks.splice(i, 1); const p = I.toScreen(k.tx, k.ty, 0);
      FX.emit("dust", p[0], p[1], 6);
      if (k.enemy) {
        const s = slots[k.slot], L = s.layers[s.layers.length - 1];
        if (L) { L.hp -= 20; FX.addShake(4); S.crack(); FX.emit("chip", p[0], p[1] - 20, 8); if (L.hp <= 0) breakLayer(s, L); }
        continue;
      }
      if (k.target && raiders.includes(k.target) && active(k.target)) hitEnemy(k.target, k.dmg, k.kind, k.heavy);
      else FX.float("Miss", p[0], p[1] - 10, "#fff", 14);
      // the rock splashes onto the ones next to it (Scatter shot: wider and harder)
      if (k.splash) for (const r of raiders) if (r !== k.target && active(r) && Math.hypot(r.x - k.tx, r.y - k.ty) < k.splash) hitEnemy(r, k.wide ? k.dmg * k.wide : Math.min(k.dmg, CAT_DMG) / 2, k.kind);
      if (k.wide) FX.emit("dust", p[0], p[1], 6);
      // level 3 catapult: the rock leaves a crater that slows enemies for a while
      if (k.crater && k.tx > 10.8) craters.push({ x: k.tx, y: k.ty, t: 7 });
      // level 3 ballista: the bolt goes on through to the next enemy behind
      // (Long bolt: through more of them, one after another)
      if (k.pierce && k.target) {
        const done = [k.target]; let at = k.target;
        for (let j = 0; j < k.pierce; j++) {
          const n = raiders.filter(r => !done.includes(r) && active(r) && Math.hypot(r.x - at.x, r.y - at.y) < (k.pierce > 1 ? 2.6 : 1.8)).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
          if (!n) break; hitEnemy(n, k.dmg * 0.7, k.kind, k.heavy); done.push(n); at = n;
        }
      }
    }
    if (hearts <= 0) return endRound(true);
    if (!spawnQ.length && !raiders.some(active) && !rocks.length) endRound(false);
  }
  // Catapults lob rocks (a little splash) far, but slowly; ballistas shoot quick, straight bolts at short range and go for the big threats.
  // Each only shoots what is inside its range (towerRange). Enemies take more or less from rocks and bolts (ENEMY res); runners dodge rocks.
  // TOWER_K sets how strong towers are overall: check with a node + Playwright run of SD.Game.sim() (see CLAUDE.md)
  const TOWER_K = 0.5, CAT_DMG = 0.72 * TOWER_K, BOLT_DMG = 0.7 * TOWER_K; // raiders get tougher each wave (SG.hpScale): a few rocks or bolts each
  function updateTowers(dt) {
    const pri = { siege: 5, ram: 4, ecat: 3, ladder: 2, big: 1, shield: 0, runner: 0, raider: 0 };
    for (const c of cats) {
      c.arm = Math.max(0, c.arm - dt * 3); c.pull = Math.max(0, c.pull - dt * 4);
      c.t -= dt; if (c.t > 0) continue;
      const T = TOWERS[c.spot], cx = T.x + 0.9, cy = T.y + 0.9, bal = c.kind === "ballista";
      const lv = c.lv || 1, L = Math.min(3, lv), up = Math.max(0, lv - 3), P = c.path;
      // Level 4 and 5 paths: faster (fast), harder (power), wider splash (splash) or more raiders in a row (pierce)
      const rate = [1.25, 1, 0.8][L - 1] * (P === "fast" ? [1, 0.65, 0.5][up] : 1), hit = [0.8, 1, 1.2][L - 1] * (P === "power" ? [1, 1.3, 1.55][up] : P === "splash" || P === "pierce" ? [1, 1.2, 1.4][up] : 1);
      const range = towerRange(c), res = r => (SG.ENEMY[r.type].res || {})[bal ? "bolt" : "rock"] || 1;
      const inRange = raiders.filter(r => active(r) && r.x > 10.6 && Math.hypot(r.x - cx, r.y - cy) < range);
      if (!inRange.length) continue;
      // ballistas: the biggest threat their bolts can hurt; catapults: whoever is climbing, then whoever is closest to getting in
      const sc = r => res(r) < 0.5 ? pri[r.type] - 10 : pri[r.type]; // bolts that would bounce off go last
      const tgt = bal ? inRange.sort((a, b) => (sc(b) - sc(a)) || (a.left - b.left))[0]
        : inRange.sort((a, b) => (b.state === "climb") - (a.state === "climb") || a.left - b.left)[0];
      // catapults: slow, lobbed rocks that miss more often (fast runners more still) and take 2 or 3 hits to stop a raider
      const dodge = !bal && tgt.state === "walk" ? SG.ENEMY[tgt.type].dodge || 0 : 0;
      const miss = Math.random() < (bal ? (100 - c.q) / 200 : 0.08 + (100 - c.q) / 150 + dodge);
      c.ang = Math.atan2((tgt.y - cy) * 16 + (tgt.x - cx) * 16, (tgt.x - cx) * 32 - (tgt.y - cy) * 32);
      if (bal) {
        c.t = 1.0 * (2 - c.q / 100) * rate; c.pull = 1;
        rocks.push({ bolt: true, fx: cx, fy: cy, tx: tgt.x + (miss ? 0.8 : 0), ty: tgt.y + (miss ? -0.6 : 0), t: 0, dur: 0.3, target: miss ? null : tgt, dmg: BOLT_DMG * hit, kind: "bolt", pierce: lv >= 3 ? 1 + (P === "pierce" ? up : 0) : 0, heavy: P === "power" ? up : 0 });
        S.pick();
      } else {
        c.t = 1.8 * (2 - c.q / 100) * rate; c.arm = 1;
        rocks.push({ fx: cx, fy: cy, tx: tgt.x + (miss ? 1.2 : 0), ty: tgt.y + (miss ? 0.6 : 0), t: 0, dur: 0.8, target: miss ? null : tgt, dmg: CAT_DMG * hit, kind: "rock", splash: P === "splash" ? [1, 1.7, 2.3][up] : 1, wide: P === "splash" ? [0.5, 0.75, 0.9][up] : 0, crater: lv >= 3 });
        S.thud();
      }
    }
  }
  function hitEnemy(r, dmg, kind, heavy) {
    let k = kind ? (SG.ENEMY[r.type].res || {})[kind] || 1 : 1;
    // Heavy bolt: shields and roofs stop less of it (Level 4), less again (Level 5)
    if (heavy) k = Math.max(k, heavy >= 2 ? 0.7 : 0.5);
    // armour: a set amount off each hit (at least a quarter still gets through); a heavy bolt goes through some of it
    if (r.trait === "armour") { const hit = Math.max(dmg * k - armourOf() * (heavy ? (heavy >= 2 ? 0.45 : 0.7) : 1), dmg * k * 0.25); k = hit / dmg; if (k < 0.5 && Math.random() < 0.25) { const q = I.toScreen(r.x, r.y, 64); FX.float("Clank", q[0], q[1], "#c9d4da", 15); } }
    r.hp -= dmg * k; r.dizzy = 0.6; r.since = 0;
    const p = I.toScreen(r.x, r.y, 50);
    if (r.hp <= 0) { r.state = "flee"; r.flee = true; r.dizzy = 1.5; stopRaider(r, true); }
    else { if (k >= 0.5 || Math.random() < 0.35) FX.float(k < 0.5 ? (kind === "bolt" && SG.ENEMY[r.type].res.bolt ? "Bounced off" : "Barely hurt") : k > 1.5 ? "Crunch!" : "Hit!", p[0], p[1], k < 0.5 ? "#c9d4da" : "#fff", 16); S.bonk(); }
  }
  function stopRaider(r, byRock) {
    roundStats.stopped++;
    const p = I.toScreen(r.x, r.y, 40);
    FX.float(byRock ? (r.type === "ram" || r.type === "siege" || r.type === "ecat" ? "Smashed!" : "Bonk!") : "Ran off", p[0], p[1], "#ffd166", byRock ? 22 : 16);
    addCoins(SG.ENEMY[r.type].coins, p[0], p[1]); S.bonk(); hev("stop", { type: r.type });
  }
  function breakLayer(s, L) {
    s.layers.splice(s.layers.indexOf(L), 1); roundStats.broke++;
    if (s.post && !s.layers.length) s.post = null;
    const p = I.toScreen(10.2, s.i * 2 + 1, 30);
    FX.emit("plank", p[0], p[1], 6); FX.emit("chip", p[0], p[1], 10); FX.addShake(9); S.crack();
    const kind = L.fastFault || (L.warped ? "wet" : L.faults[0]) || null;
    if (kind) queueClose(kind, p); else FX.float("Too many raiders", p[0], p[1] - 20, "#fff", 16);
  }
  function breakDecoy(dec) {
    decoys.splice(decoys.indexOf(dec), 1);
    const p = I.toScreen(DECOY_X, dec.slot * 2 + 1, 20);
    FX.emit("plank", p[0], p[1], 4); FX.emit("chip", p[0], p[1], 8); S.crack();
    FX.float("Decoy down", p[0], p[1] - 30, "#fff", 16);
    for (const r of raiders) if (r.state === "decoy" && r.slot === dec.slot) r.state = "walk";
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
    const standCoins = lost ? 0 : standing;
    G.coins += standCoins;
    const stars = lost ? 0 : hearts === 3 && roundStats.broke === 0 ? 3 : hearts === 3 ? 2 : 1;
    const lines = [["Enemies stopped", roundStats.stopped], ["Defenses standing", standing + (lost ? "" : "  (+" + standCoins + ")")], ["Clean boards", roundStats.clean]];
    if (roundStats.hurt) lines.push(["Injuries (no gear)", roundStats.hurt]);
    if (roundStats.early) lines.push(["Early start bonus", "+" + roundStats.early]);
    lines.push(["Coins this wave", "+" + (G.coins - roundStartCoins)]);
    let note = "", goal = null, title = null;
    if (!lost && (close || hearts === 1)) note = "Close! One more hit and they were in.";
    if (lost) note = "You keep your coins and everything you built. Shop, then try again.";
    if (!lost) {
      hev("wave", { stars, power: roundStats.power, level: G.level, wave: G.wave });
      G.round++; G.lvl.stars.push(stars);
      if (careerStash) {
        // quick game: no level goals, just keep going
        G.quickBest = Math.max(G.quickBest || 0, G.level * 1000 + G.wave);
        if (G.level > 5) G.wave++;
        else if (G.wave < SG.WAVES_PER_LEVEL) G.wave++;
        else { title = levelName() + " cleared!"; G.level++; G.wave = 1; G.lvl = { stars: [], q: [] }; note = "Next: " + (G.level <= 5 ? "Level " + G.level + ", " + SG.SCEN[G.level - 1].name : "Endless waves") + "."; }
      } else {
      G.best = Math.max(G.best, G.level * 1000 + G.wave);
      if (G.level > 5) G.wave++;
      else if (G.wave < SG.WAVES_PER_LEVEL) G.wave++;
      else {
        // end of a level: check the goal
        const avgS = G.lvl.stars.reduce((a, b) => a + b, 0) / G.lvl.stars.length;
        const avgQ = G.lvl.q.length ? G.lvl.q.reduce((a, b) => a + b, 0) / G.lvl.q.length : 0;
        const pass = avgS >= SG.GOAL.stars && avgQ >= SG.GOAL.quality;
        goal = { pass, avgS: avgS.toFixed(1), avgQ: Math.round(avgQ), needS: SG.GOAL.stars, needQ: SG.GOAL.quality };
        title = pass ? (G.level === 5 ? "The siege is beaten!" : levelName() + " complete!") : levelName() + " not passed";
        note = pass ? (G.level === 5 ? "Endless rounds next. The enemy changes every 10 waves." : "Next: " + SG.SCEN[G.level].name + ".") : "Play the level again. You keep your coins and tools.";
        if (pass) { SD.Hook.ev("level", { level: G.level }); G.level++; }
        G.wave = 1; G.lvl = { stars: [], q: [] };
      }
      }
      save();
    }
    if (remote) SD.Coop.send("result", { lost, stars, coins: G.coins - roundStartCoins, title: lost ? "They got in!" : "Wave held!" });
    if (!lost) { FX.confetti(goal && goal.pass ? 120 : stars === 3 ? 70 : 35); S[goal && goal.pass ? "fanfare" : "cheer"](); }
    const daily = SD.Hook.daily(), dl = daily && { text: daily.text, n: Math.min(G.daily.n, daily.n), of: daily.n, done: G.daily.done, coins: SD.Hook.DAILY_COINS };
    setTimeout(() => SD.UI.summary({ title: title || (lost ? "They got in!" : levelName() + ", Wave " + (G.level > 5 ? G.wave - 1 : G.wave === 1 ? SG.WAVES_PER_LEVEL : G.wave - 1) + " held!"), lost, stars, lines, note, goal, daily: dl }, () => {
      if (lost) { afterLoss(); save(); }
      phase = "shop";
      SD.UI.shop(G, () => startBuild(lost));
    }), 700);
  }
  // A lost wave: what you had before the raid comes back as it was, and everything placed this try stays
  // (towers keep their new levels; what broke this try is gone). Then the store, and the same wave again.
  function afterLoss() {
    const sn = JSON.parse(snapshot), mine = o => o && o.at === tryId;
    sn.slots.forEach((o, i) => {
      const s = slots[i], fresh = s.layers.filter(mine);
      o.post = mine(s.post) ? s.post : o.post;
      o.layers = o.layers.concat(fresh);
      // a full gap keeps its three strongest walls (a wall swapped out this try stays out)
      while (o.layers.length > 3) { const old = o.layers.filter(L => !mine(L)); const w = old.reduce((a, b) => (b.hp < a.hp ? b : a)); o.layers.splice(o.layers.indexOf(w), 1); }
      for (const L of o.layers.slice(1)) if (L.braced) { L.braced = false; L.max /= 1.5; L.hp = Math.min(L.hp, L.max); }
      if (o.post && o.layers[0]) brace(o.layers[0]);
    });
    slots = sn.slots;
    decoys = sn.decoys.filter(d => !decoys.some(n => mine(n) && n.slot === d.slot)).concat(decoys.filter(mine));
    spikes = (sn.spikes || []).filter(k => !spikes.some(n => mine(n) && n.spot === k.spot)).concat(spikes.filter(mine));
  }

  // ---------- Guide arrow ----------
  function guideTarget() {
    if (!G.guide || !shopOn()) return null;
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
      if (!next) next = partNeeded(c);
      if (!next) return "assembly";
      const k = CODE_ST[next];
      if (missingGearFor(k)) return "safety";
      const st = stations[k];
      if (!st.board || st.queue.length < qMax(k)) return k;
      return null;
    }
    for (const k of PROC) if (stations[k].out.length || (stations[k].board && stations[k].done)) return k;
    for (const k of PROC) if (stations[k].board && present(k) && !stations[k].done) return k;
    if (drying.some(d => !d.b.wet)) return "dry";
    if (assembling && tool("assembly").kind !== "machine") return "assembly";
    return "rack";
  }
  // which special part the current recipe still needs that this board could carry
  function partNeeded(b) {
    const R = SD.RECIPES[recipe];
    for (const c in R.parts || {}) {
      if (b.has(c) || !owned(CODE_ST[c])) continue;
      const have = pile.filter(x => x.has(c)).length;
      if (have < R.parts[c]) return c;
    }
    return null;
  }
  // gear check before a board is on the machine
  function missingGearFor(k) { return missingGear(k); }

  // ---------- Drawing ----------
  function drawWorld() {
    if (phase !== "build" || cam.x > -150) SG.water(ctx, cfg.scen, clock);
    const items = [];
    // skip what is off screen (the shop while looking at the far road, the far road while building)
    const vx0 = cam.x - 140, vx1 = cam.x + W / cam.z + 140, vy0 = cam.y - 40, vy1 = cam.y + H / cam.z + 200;
    const vis = (x, y) => { const p = I.toScreen(x, y, 0); return p[0] > vx0 && p[0] < vx1 && p[1] > vy0 && p[1] < vy1; };
    for (const k in ST) {
      const s = ST[k];
      if (vis(s.x + s.w / 2, s.y + s.d / 2)) items.push({ key: s.x + s.y + (s.w + s.d) / 2, draw: () => drawStation(k) });
    }
    for (const s of slots) {
      if (!s.gap) for (const y of [s.i * 2, s.i * 2 + 1]) items.push({ key: 10.15 + y + 0.5, draw: () => I.drawSprite(ctx, A.pal(), 10, y, 0) });
      else {
        for (const y of [s.i * 2, s.i * 2 + 2]) items.push({ key: 10.2 + y, draw: () => { I.drawSprite(ctx, A.gatePost(), 9.9, y - 0.2, 0); if (y === 0 || y === 10) { const q = I.toScreen(10.4, y + 0.3, 70); A.flag(ctx, q[0], q[1], SD.Hook.look("flag").col, clock); } } });
        s.layers.forEach((L, li) => items.push({ key: 10.3 + li * 0.3 + s.i * 2 + 1, draw: () => drawLayer(s, L, li) }));
        if (s.post) items.push({ key: 11.2 + s.i * 2 + 1, draw: () => I.drawSprite(ctx, A.brace(s.post.species), 10, s.i * 2, 0) });
      }
    }
    TOWERS.forEach(T => { if (T.out && vis(T.x + 0.9, T.y + 0.9)) items.push({ key: T.x + T.y + 0.5, draw: () => I.drawSprite(ctx, A.pad(), T.x, T.y, 0) }); });
    cats.forEach(c => { const T = TOWERS[c.spot]; if (vis(T.x + 0.9, T.y + 0.9)) items.push({ key: T.x + T.y + 1.8, draw: () => drawCat(c) }); });
    spikes.forEach(k => { const R = ROAD_SPOTS[k.spot]; if (vis(R.x, R.y)) items.push({ key: R.x + R.y - 0.3, draw: () => drawSpikes(k) }); });
    decoys.forEach(d => items.push({ key: DECOY_X + d.slot * 2 + 1, draw: () => drawDecoy(d) }));
    players.forEach(pl => items.push({ key: pl.x + pl.y, draw: () => drawPlayer(pl) }));
    // the drawings face left (or right when fleeing); flip one that walks the other way along the road
    raiders.forEach(r => vis(r.x, r.y) && items.push({ key: r.x + r.y, draw: () => {
      const flip = !!r.faceR !== !!r.flee && r.state !== "climb";
      if (flip) { const p = I.toScreen(r.x, r.y, 0); ctx.save(); ctx.translate(p[0] * 2, 0); ctx.scale(-1, 1); }
      drawRaider(r); if (flip) ctx.restore(); hpBar(r); } }));
    function hpBar(r) {
      // a hit enemy shows what is left of it, so it is clear it takes more than one rock
      const max = r.max || SG.ENEMY[r.type].hp; if (!active(r) || r.hp >= max) return;
      const p = I.toScreen(r.x, r.y, 0), w = 30, f = Math.max(0, r.hp / max);
      ctx.fillStyle = "rgba(40,26,14,.8)"; ctx.fillRect(p[0] - w / 2 - 2, p[1] + 7, w + 4, 7);
      ctx.fillStyle = f > 0.5 ? "#9be89b" : f > 0.25 ? "#ffd166" : "#ff6b5b"; ctx.fillRect(p[0] - w / 2, p[1] + 9, w * f, 3);
    }
    function drawRaider(r) {
      const p = I.toScreen(r.x, r.y, 0), wet = SG.slowAt(cfg.scen, r.x) < 1;
      if (!wet) return SG.drawEnemy(ctx, p[0], p[1], r, clock);
      // wading: drawn a little lower with the water over their legs and rings around them, so it reads as slow going
      SG.drawEnemy(ctx, p[0], p[1] + 7, r, clock);
      const k = 1 + Math.sin(clock * 5 + r.y * 3) * 0.12;
      ctx.fillStyle = "rgba(70,140,200,.85)"; ctx.beginPath(); ctx.ellipse(p[0], p[1] - 1, 15, 6, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(225,245,255,.9)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(p[0], p[1] - 1, 15 * k, 6 * k, 0, 0, 7); ctx.stroke();
      ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(p[0], p[1], 23 * k, 9 * k, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    }
    drawCraters();
    items.sort((a, b) => a.key - b.key).forEach(it => it.draw());
    for (const k of rocks) {
      const x = k.fx + (k.tx - k.fx) * k.t, y = k.fy + (k.ty - k.fy) * k.t;
      if (k.bolt) {
        const p = I.toScreen(x, y, 34), q = I.toScreen(x - (k.tx - k.fx) * 0.08, y - (k.ty - k.fy) * 0.08, 34);
        ctx.lineCap = "round"; ctx.strokeStyle = I.OL; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
        ctx.strokeStyle = "#e3c08a"; ctx.lineWidth = 2.5; ctx.stroke(); continue;
      }
      const z = 30 + Math.sin(k.t * Math.PI) * (k.enemy ? 90 : 110);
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
    I.drawSprite(ctx, (L.type === "gate" ? A.gate : A.wall)(L.species, L.bucket, li), 9.75 + shake * 0.02, s.i * 2, 0);
    if (phase === "defend" || phase === "place") {
      const p = I.toScreen(10.2 + li * 0.32, s.i * 2 + 1, 64 + li * 6);
      ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(p[0] - 16, p[1], 32, 5);
      ctx.fillStyle = L.hp / L.max > 0.5 ? "#5cd16a" : L.hp / L.max > 0.25 ? "#f2b632" : "#ff6b5b";
      ctx.fillRect(p[0] - 16, p[1], 32 * Math.max(0, L.hp / L.max), 5);
    }
  }
  function drawSpikes(k) {
    const R = ROAD_SPOTS[k.spot];
    I.drawSprite(ctx, A.spikes(k.species, k.bucket, R.ax), R.x - 0.8, R.y - 0.8, 0);
    if (phase === "defend" && k.hp < k.max) { const p = I.toScreen(R.x, R.y, 56); bar(p[0], p[1], k.hp / k.max); }
  }
  function drawDecoy(d) {
    I.drawSprite(ctx, A.decoy(d.species, d.bucket), DECOY_X - 0.5, d.slot * 2 + 0.5, 0);
    if (phase === "defend" && d.hp < d.max) { const p = I.toScreen(DECOY_X, d.slot * 2 + 1, 86); bar(p[0], p[1], d.hp / d.max); }
  }
  function bar(x, y, f) {
    ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(x - 16, y, 32, 5);
    ctx.fillStyle = f > 0.5 ? "#5cd16a" : f > 0.25 ? "#f2b632" : "#ff6b5b"; ctx.fillRect(x - 16, y, 32 * Math.max(0, f), 5);
  }
  // tower level: gold pips on a small tag above the tower
  function drawCat(c) {
    drawCatBody(c);
    const T = TOWERS[c.spot], lv = c.lv || 1, p = I.toScreen(T.x + 1, T.y + 1, 78);
    ctx.fillStyle = "rgba(40,26,14,.8)"; A.rr(ctx, p[0] - 7 - lv * 7, p[1] - 8, 14 + lv * 14, 16, 6);
    const pa = pathOf(c);
    // a chosen path flies a pennant in its colour
    if (pa) { const f = I.toScreen(T.x + 0.2, T.y + 1.6, 0), w = Math.sin(clock * 4 + c.spot) * 2; ctx.strokeStyle = "#5a3b22"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(f[0], f[1]); ctx.lineTo(f[0], f[1] - 62); ctx.stroke(); ctx.fillStyle = pa.col; ctx.strokeStyle = I.OL; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(f[0], f[1] - 62); ctx.lineTo(f[0] + 20, f[1] - 55 + w); ctx.lineTo(f[0], f[1] - 47); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    for (let i = 0; i < lv; i++) { const x = p[0] - (lv - 1) * 7 + i * 14; ctx.fillStyle = i >= 3 ? (pa ? pa.col : "#fff") : "#ffd166"; ctx.beginPath(); ctx.moveTo(x, p[1] - 5); ctx.lineTo(x + 5, p[1]); ctx.lineTo(x, p[1] + 5); ctx.lineTo(x - 5, p[1]); ctx.closePath(); ctx.fill(); }
  }
  function drawCraters() {
    for (const c of craters) {
      const p = I.toScreen(c.x, c.y, 0), a = Math.min(1, c.t / 2);
      ctx.globalAlpha = a; ctx.fillStyle = "#6b4a2f"; ctx.beginPath(); ctx.ellipse(p[0], p[1], 22, 10, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#4a3422"; ctx.beginPath(); ctx.ellipse(p[0], p[1] + 1, 14, 6, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  function drawCatBody(c, g = ctx, T = TOWERS[c.spot]) {
    if (c.kind === "ballista") {
      I.drawSprite(g, A.ballistaBase(c.species), T.x, T.y, 0);
      const p = I.toScreen(T.x + 1, T.y + 1, 36); A.ballistaTop(g, p[0], p[1], c.ang, c.pull, c.species); return;
    }
    I.drawSprite(g, A.catapultBase(c.species), T.x, T.y, 0);
    const piv = I.toScreen(T.x + 1, T.y + 0.9, 38), ang = -0.4 - c.arm * 1.6;
    const tip = [piv[0] + Math.cos(ang) * 34, piv[1] + Math.sin(ang) * 34];
    g.lineCap = "round"; g.strokeStyle = I.OL; g.lineWidth = 10; g.beginPath(); g.moveTo(piv[0] - Math.cos(ang) * 12, piv[1] - Math.sin(ang) * 12); g.lineTo(tip[0], tip[1]); g.stroke();
    g.strokeStyle = "#b07a46"; g.lineWidth = 5; g.stroke();
    g.fillStyle = "#7a4a24"; g.beginPath(); g.arc(tip[0], tip[1], 8, 0, 7); g.fill(); g.strokeStyle = I.OL; g.lineWidth = 2.4; g.stroke();
  }
  // a tower drawn on its own, for the shop book
  function towerPic(kind) {
    const [cv, g] = I.canvas(150, 110), o = I.toScreen(0, 0, 0);
    g.fillStyle = "#eef3f6"; g.fillRect(0, 0, 150, 110);
    g.translate(75 - o[0], 30 - o[1]);
    drawCatBody({ kind, species: "oak", ang: Math.PI * 0.8, pull: 0, arm: 0 }, g, { x: 0, y: 0 });
    return cv;
  }
  SD.towerPic = towerPic; SD.TOWER_PATHS = PATHS;
  // Player 2 wears its own colours so the two are easy to tell apart
  const P2_LOOK = { shirt: "#8e44ad", apron: "#4a6a9a", hat: "hatCap", hatCol: "#3c8dd6" };
  const P_COL = ["#ffd166", "#8fd3ff"];
  function drawPlayer(player) {
    const p = I.toScreen(player.x, player.y, 0), L = SD.Hook.look;
    const lk = Object.assign({}, player.look || (player.i === 1 ? P2_LOOK : { shirt: L("shirt").col, apron: L("apron").col, hat: L("hat").id, hatCol: L("hat").col }));
    const other = players[1 - player.i];
    if (player.i === 1 && other && lk.shirt === (other.look ? other.look.shirt : L("shirt").col)) lk.shirt = "#d9483b";
    A.person(ctx, p[0], p[1], Object.assign({ walk: player.moving ? player.walk : 0, face: player.face, glasses: player.gear.glasses, muffs: player.gear.muffs, carry: !!player.carry }, lk));
    if (twoOn()) { ctx.fillStyle = P_COL[player.i]; ctx.strokeStyle = I.OL; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1] - 78, 9, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#3b2a1e"; ctx.font = '13px "Lilita One"'; ctx.textAlign = "center"; ctx.fillText(player.i + 1, p[0], p[1] - 73); }
    if (player.hurt > 0) {
      // first aid: a red cross badge and a bar that empties, then back to work
      const y = p[1] + 22, f = player.hurt / HURT_T; // under the feet, clear of the station's gear sign
      ctx.fillStyle = "rgba(40,26,14,.8)"; ctx.beginPath(); ctx.roundRect(p[0] - 40, y - 12, 80, 30, 8); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillRect(p[0] - 34, y - 8, 14, 14); ctx.fillStyle = "#e0453a"; ctx.fillRect(p[0] - 29, y - 6, 4, 10); ctx.fillRect(p[0] - 32, y - 3, 10, 4);
      ctx.font = "800 11px Nunito, sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.fillText("First aid", p[0] - 15, y + 3);
      ctx.fillStyle = "#5a4030"; ctx.fillRect(p[0] - 34, y + 10, 68, 4); ctx.fillStyle = "#ff6b5b"; ctx.fillRect(p[0] - 34, y + 10, 68 * f, 4);
    }
    if (player.tool === "broom") {
      // swings while sweeping (next to a dusty station) or walking
      const busy = sweepNear(player).length > 0, sw = busy ? Math.sin(clock * 14) : player.moving ? Math.sin(player.walk * 0.5) * 0.4 : 0;
      A.broom(ctx, p[0], p[1], G.has("vac"), player.face, sw);
    }
    if (player.carry) {
      const bx = p[0] + 9 * player.face, by = p[1] - 33;
      A.boardItem(ctx, bx, by, player.carry);
      if (player.carry.ruined) { ctx.strokeStyle = "#ff6b5b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx - 10, by - 6); ctx.lineTo(bx + 10, by + 10); ctx.stroke(); }
    }
  }

  function drawOverlays() {
    const near = shopOn() && !layoutGame ? players.map(pl => as(pl, nearStation)) : [];
    // a station's name shows only as a player walks up to it (and over the helper arrow)
    if (shopOn()) for (const k in ST) {
      if (!owned(k)) continue; const s = ST[k], p = I.toScreen(s.x + s.w, s.y + s.d, 0);
      const tp = players.find(pl => pl.push.k === k), fill = tp ? (tp.push.hold ? Math.min(1, tp.push.t / HOLD_T) : 1) : near.includes(k) ? 0 : -1;
      if (!tp && !near.includes(k) && !players.some(pl => rectDist(pl.x, pl.y, s) < TAG_NEAR)) continue;
      nameTag(ST[k].label || tool(k).name, p[0] - 4, p[1] - 4, fill);
    }
    for (const k of PROC) {
      const st = stations[k], s = ST[k];
      // dust meter: while a tool is in use, or while you stand at a dusty one
      if (shopOn() && k !== "layout" && owned(k) && ((st.board && !st.done) || (st.dust > 0.05 && (near.includes(k) || players.some(pl => pl.push.k === k))))) {
        const q = stPos(k, s.top + 34); dustMeter(q[0] + 26, q[1] + 20, st.dust, st.clog);
      }
      if (!st.board) continue;
      const p = stPos(k, s.top + 34);
      if (st.blocked) { gearIcon(p[0], p[1] - 6, st.blocked); continue; }
      if (st.stall > 0) { label("Stopped", p[0], p[1], "#ff6b5b", 16); continue; }
      if (st.done) { ring(p[0], p[1], 1, "#5cd16a"); tickMark(p[0], p[1]); continue; }
      if (st.clog) { label("Clogged!", p[0], p[1], "#ff8a7a", 16); continue; }
      if (k !== "layout") ring(p[0], p[1], st.work, present(k) ? "#ffd166" : "#8fd3ff");
      if (present(k) && k !== "layout" && !nearP(k).length) handIcon(p[0], p[1] - 22);
    }
    for (const d of drying) if (d.b.wet) { const p = stPos("dry", 84); ring(p[0], p[1], d.t, "#8fd3ff"); break; }
    if (assembling) {
      const p = stPos("assembly", 70);
      if (assembling.blocked) gearIcon(p[0], p[1] - 6, assembling.blocked);
      else { ring(p[0], p[1], assembling.work, "#ffd166"); if (tool("assembly").kind !== "machine" && !nearP("assembly").length) handIcon(p[0], p[1] - 22); }
    }
    if (shopOn()) {
      const n = SD.RECIPES[recipe].boards, p = stPos("assembly", 64);
      label(SD.RECIPES[recipe].short + " " + Math.min(pile.length, n) + "/" + n + (pile.length > n ? " +" + (pile.length - n) : ""), p[0] + 44, p[1] + 26, "#fff");
      const wait = yard.concat(kept); // ready and kept defenses stand by the assembly table
      if (wait.length) { const q = I.toScreen(ST.assembly.x + 3.1, ST.assembly.y + 2.2, 0); wait.slice(0, 8).forEach((d, i) => { ctx.fillStyle = A.SPEC[d.species]; ctx.fillRect(q[0] - 30 + i * 9, q[1] - 26 - (i % 2) * 4, 7, 24); }); label((yard.length ? "Ready: " + yard.length : "") + (yard.length && kept.length ? ", " : "") + (kept.length ? "Kept: " + kept.length : ""), q[0], q[1] + 14, "#fff"); }
      if (G.has("dc") || G.has("cyclone")) {
        const q = stPos("dust", 118); ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(q[0] - 18, q[1], 36, 6);
        ctx.fillStyle = bin >= 1 ? "#ff6b5b" : bin > 0.7 ? "#f2b632" : "#8fd3ff"; ctx.fillRect(q[0] - 18, q[1], 36 * bin, 6);
        if (bin >= 1) label("Bin full!", q[0], q[1] - 6, "#ff8a7a", 15);
      }
    }
    if (phase === "place" || midPlace) drawTargets();
    if (info && info.tower != null) { const c = cats.find(c => c.spot === info.tower); if (c) rangeRing(TOWERS[c.spot].x + 0.9, TOWERS[c.spot].y + 0.9, towerRange(c), 0.85, "255,209,102"); }
    if (phase === "build") drawRepairs();
    const gs = players.map(pl => as(pl, guideTarget));
    gs.forEach((g, i) => {
      if (!g) return;
      const two = twoOn() && gs[0] === gs[1], p = stPos(g, ST[g].top + 70); p[0] += two ? (i ? 13 : -13) : 0; p[1] = Math.max(p[1], 66 / cam.z + cam.y);
      const b = Math.sin(clock * 6 + i) * 5;
      if (!(two && i) && rectDist(players[i].x, players[i].y, ST[g]) >= TAG_NEAR) nameTag(ST[g].label || as(players[i], () => tool(g).name), p[0], p[1] - 20 + b, -1);
      ctx.fillStyle = P_COL[i]; ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p[0] - 12, p[1] - 14 + b); ctx.lineTo(p[0] + 12, p[1] - 14 + b); ctx.lineTo(p[0], p[1] + 2 + b); ctx.closePath(); ctx.stroke(); ctx.fill();
    });
  }
  function ring(x, y, f, col) {
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.stroke();
    ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, f)); ctx.stroke();
  }
  // Vertical dust meter: green at the bottom, yellow, red at the top (clogged at 1)
  const METER_W = 11, METER_H = 48;
  let meterCv = null;
  function dustMeter(x, y, f, clog) {
    if (!meterCv) {
      const [cv2, c] = I.canvas(METER_W + 4, METER_H + 4);
      c.fillStyle = "#3b2a1e"; A.rr(c, 0, 0, METER_W + 4, METER_H + 4, 4);
      const g = c.createLinearGradient(0, METER_H + 2, 0, 2);
      g.addColorStop(0, "#4cc35a"); g.addColorStop(0.42, "#7fd04e"); g.addColorStop(0.55, "#f2d032"); g.addColorStop(0.78, "#f28a2e"); g.addColorStop(1, "#e8402f");
      c.fillStyle = g; c.fillRect(2, 2, METER_W, METER_H);
      meterCv = cv2;
    }
    const v = Math.max(0, Math.min(1, f)), bx = I.snap(x - METER_W / 2 - 2), by = I.snap(y - METER_H - 2);
    // empty part dark, filled part shows the colours up to the level
    ctx.fillStyle = "#3b2a1e"; A.rr(ctx, bx, by, METER_W + 4, METER_H + 4, 4);
    ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(bx + 2, by + 2, METER_W, METER_H);
    const fh = METER_H * v, R = I.RES;
    if (fh > 0) ctx.drawImage(meterCv, 2 * R, (2 + METER_H - fh) * R, METER_W * R, fh * R, bx + 2, by + 2 + METER_H - fh, METER_W, fh);
    ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fillRect(bx + 2, by + 2 + METER_H * 0.5, METER_W, 1);
    if (clog || v >= 1) { const a = 0.5 + 0.5 * Math.sin(clock * 10); ctx.strokeStyle = `rgba(255,90,70,${a})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(bx - 1, by - 1, METER_W + 6, METER_H + 6, 5); ctx.stroke(); }
    else if (v >= 0.5) { ctx.fillStyle = "#f2d032"; ctx.font = "900 12px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.fillText("!", bx + METER_W / 2 + 2, by - 3); }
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
  const TAG_NEAR = 1.6; // tiles: how close you walk before a station's name shows
  function nameTag(t, x, y, on) {
    ctx.font = "800 11px Nunito, sans-serif"; const w = ctx.measureText(t).width + 10;
    ctx.fillStyle = on >= 0 ? "#ffd166" : "rgba(255,247,230,.85)"; A.rr(ctx, x - w / 2, y - 12, w, 16, 6);
    if (on >= 0) { ctx.strokeStyle = "#d9483b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 12, w, 16, 6); ctx.stroke(); ctx.fillStyle = "#d9483b"; ctx.fillRect(x - w / 2 + 3, y + 1, (w - 6) * Math.min(1, on), 3); }
    ctx.fillStyle = "#3b2a1e"; ctx.textAlign = "center"; ctx.fillText(t, x, y);
  }
  function label(t, x, y, col, size) {
    ctx.font = `${size || 15}px "Lilita One", sans-serif`; ctx.textAlign = "center";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(40,25,10,.8)"; ctx.strokeText(t, x, y); ctx.fillStyle = col || "#fff"; ctx.fillText(t, x, y);
  }
  function drawLayoutGame() {
    const q = layoutGame, { x, y, w, h } = LQ;
    ctx.fillStyle = "rgba(30,20,10,.88)"; A.rr(ctx, x, y, w, h, 14);
    label("Read the tape at the red mark", x + w / 2, y + 30, "#ffd166", 20);
    ctx.font = "800 11px Nunito, sans-serif"; ctx.fillStyle = "#d8c8b0"; ctx.textAlign = "center";
    ctx.fillText("The clock is stopped. Press 1 to 4 or click.", x + w / 2, y + 46);
    // the tape: 6 inches
    const tx = x + 40, tw = w - 80, ty = y + 62, th = 54, ppi = tw / 6;
    ctx.fillStyle = "#e0b000"; ctx.fillRect(tx - 22, ty + 3, tw + 44, th);
    ctx.fillStyle = "#f6cf1c"; ctx.fillRect(tx - 22, ty, tw + 44, th);
    ctx.fillStyle = "#2a2018";
    for (let i = 0; i <= 6 * q.den; i++) {
      const px = I.snap(tx + i / q.den * ppi), f = i * 16 / q.den;
      const len = f % 16 === 0 ? 26 : f % 8 === 0 ? 19 : f % 4 === 0 ? 14 : f % 2 === 0 ? 10 : 7;
      ctx.fillRect(px - (f % 16 === 0 ? 1 : 0.5), ty, f % 16 === 0 ? 2 : 1, len);
      if (f % 16 === 0) { ctx.font = "900 15px Nunito, sans-serif"; ctx.fillText(String(q.start + i / q.den), px, ty + 44); }
    }
    // pencil mark
    const mx = I.snap(tx + (q.target - q.start * 16) / 16 * ppi);
    ctx.fillStyle = "#d9483b"; ctx.fillRect(mx - 1.5, ty - 10, 3, 38);
    ctx.beginPath(); ctx.moveTo(mx - 7, ty - 16); ctx.lineTo(mx + 7, ty - 16); ctx.lineTo(mx, ty - 6); ctx.fill();
    // choices
    for (let i = 0; i < 4; i++) {
      const [bx, by, bw, bh] = layoutButton(i);
      ctx.fillStyle = "#fff7e6"; A.rr(ctx, bx, by, bw, bh, 10);
      ctx.fillStyle = "#d9483b"; A.rr(ctx, bx + 6, by + 10, 22, 24, 6);
      ctx.fillStyle = "#fff"; ctx.font = "900 14px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.fillText(String(i + 1), bx + 17, by + 27);
      ctx.fillStyle = "#3b2a1e"; ctx.font = "900 14px Nunito, sans-serif"; ctx.fillText(inches(q.choices[i]), bx + 71, by + 27);
    }
  }

  const RW = 46, RX = 540, BAR_Y = 5, BAR_H = 36, MENU_X = 908, FULL_X = 862, LB_X = 414, LB_W = 118;
  // Build choices: small picture tiles in the header (keys 1 to 6 or click). The chosen one is gold; its name and
  // boards show at assembly. Pointing at a tile shows its name and boards underneath.
  let hover = null;
  const recipeAt = (mx, my) => my >= BAR_Y && my <= BAR_Y + BAR_H && mx >= RX && mx < RX + Object.keys(SD.RECIPES).length * RW ? Object.keys(SD.RECIPES)[Math.floor((mx - RX) / RW)] || null : null;
  const recipeWords = R => R.parts ? R.boards + " boards, " + Object.entries(R.parts).map(([c, n]) => n + " " + SD.PART_WORD[c]).join(", ") : R.boards + " boards";
  function drawBuildBar() {
    const ids = Object.keys(SD.RECIPES);
    ids.forEach((id, i) => {
      const x = RX + i * RW, on = recipe === id, lock = !recipeOpen(id);
      ctx.fillStyle = lock ? "rgba(255,255,255,.06)" : on ? "#ffd166" : "rgba(255,255,255,.18)"; A.rr(ctx, x, BAR_Y, RW - 4, BAR_H, 8);
      const spr = trayPic({ type: id, species: "pine", str: 90 }), k = Math.min(28 / spr.cv.width, 28 / spr.cv.height);
      ctx.globalAlpha = lock ? 0.28 : 1;
      ctx.drawImage(spr.cv, x + (RW - 4) / 2 + 3 - spr.cv.width * k / 2, BAR_Y + 19 - spr.cv.height * k / 2, spr.cv.width * k, spr.cv.height * k);
      ctx.globalAlpha = 1;
      ctx.font = "900 11px Nunito"; ctx.textAlign = "left"; ctx.fillStyle = lock ? "rgba(255,255,255,.35)" : on ? "#3b2a1e" : "#fff"; ctx.fillText(String(i + 1), x + 5, BAR_Y + 13);
    });
    const id = hover && recipeAt(hover.x, hover.y);
    if (id) {
      const R = SD.RECIPES[id], x = RX + ids.indexOf(id) * RW + (RW - 4) / 2, lock = !recipeOpen(id);
      const t1 = R.name, t2 = lock ? (R.round > G.level ? "Opens at Level " + R.round : needWords(R)) : recipeWords(R);
      ctx.font = "800 11px Nunito"; const w = Math.max(ctx.measureText(t2).width, 90) + 18, bx = Math.min(W - w - 6, x - w / 2);
      ctx.fillStyle = "rgba(40,26,14,.92)"; A.rr(ctx, bx, 46, w, 38, 8);
      ctx.textAlign = "center"; label(t1, bx + w / 2, 63, "#ffd166", 14); ctx.font = "800 11px Nunito"; ctx.fillStyle = "#fff"; ctx.fillText(t2, bx + w / 2, 78);
    }
  }
  // Inventory: every defense made this wave, with its strength and where it is (waiting, or up in the fort)
  let guestMade = [];
  // every defense made this wave, plus ones kept from earlier waves (first)
  const madeAll = () => kept.filter(d => !made.includes(d)).concat(made);
  const madeList = () => madeAll().map(d => ({ t: d.type, s: d.species, q: Math.round(d.str), r: yard.includes(d) || placeQ.includes(d) || kept.includes(d) ? 1 : 0, k: kept.includes(d) ? 1 : 0 }));
  // where each row of the Made panel sits (shared by drawing and clicking)
  function madeLayout(list) {
    const ROW = 30, MAX = 8, x = 8, first = list.length > MAX ? list.length - (MAX - 1) : 0, show = list.slice(first), more = first;
    const h = 30 + Math.max(1, show.length) * ROW + (more ? 16 : 0), y0 = 496 - h;
    return { ROW, x, show, more, first, h, y0, rowY: i => y0 + 28 + (more ? 16 : 0) + i * ROW };
  }
  // the Made row under a click: its index in the full list, if it is ready to place
  function madeAt(mx, my) {
    if (!shopOn() || midPlace) return -1;
    const list = guest ? guestMade : madeList(), L = madeLayout(list);
    if (mx < L.x || mx > L.x + 132) return -1;
    for (let i = 0; i < L.show.length; i++) { const y = L.rowY(i); if (my > y && my < y + L.ROW - 2) return L.show[i].r ? L.first + i : -1; }
    return -1;
  }
  // Click a ready one in the Made panel: place it now (the game waits, as for a defense finished in the raid)
  function placeFromMade(i) {
    const def = madeAll()[i]; if (!def || midPlace || !shopOn()) return;
    if (!targets(def).length) { const q = I.toScreen(ST.assembly.x + 3, ST.assembly.y + 2, 60); FX.float("No free spot for it right now", q[0], q[1], "#ffd166", 16); S.tick(); return; }
    yard = yard.filter(d => d !== def); kept = kept.filter(d => d !== def);
    placeQ = [def]; placeSel = 0; midPlace = true; S.tick();
  }
  function drawMade() {
    const list = guest ? guestMade : madeList(), L = madeLayout(list), { ROW, x, show, more, h, y0 } = L;   // sits on the grass, bottom left, grows up
    ctx.fillStyle = "rgba(40,26,14,.78)"; A.rr(ctx, x, y0, 132, h, 10);
    ctx.textAlign = "left"; label("Made: " + list.length, x + 66, y0 + 20, "#ffd166", 15);
    if (list.some(d => d.r)) { ctx.font = "800 9px Nunito"; ctx.fillStyle = "#fff7e6"; ctx.textAlign = "center"; ctx.fillText("Click or drag one to place it", x + 66, y0 + h + 11); }
    if (!list.length) { ctx.font = "800 11px Nunito"; ctx.fillStyle = "#fff7e6"; ctx.textAlign = "center"; ctx.fillText("Nothing yet", x + 66, y0 + 46); return; }
    if (more) { ctx.font = "800 11px Nunito"; ctx.fillStyle = "#fff7e6"; ctx.textAlign = "center"; ctx.fillText("+" + more + " more", x + 66, y0 + 40); }
    show.forEach((d, i) => {
      const y = L.rowY(i);
      ctx.fillStyle = "rgba(255,247,230,.92)"; A.rr(ctx, x + 5, y, 30, ROW - 4, 6);
      const spr = trayPic({ type: d.t, species: d.s, str: d.q }), k = Math.min(26 / spr.cv.width, (ROW - 8) / spr.cv.height);
      ctx.drawImage(spr.cv, x + 20 - spr.cv.width * k / 2, y + (ROW - 4) / 2 - spr.cv.height * k / 2, spr.cv.width * k, spr.cv.height * k);
      ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = '13px "Lilita One"'; ctx.fillText(SD.RECIPES[d.t].short, x + 40, y + 12);
      ctx.font = "800 10px Nunito"; ctx.fillStyle = d.q >= 80 ? "#9be89b" : d.q >= 55 ? "#ffd166" : "#ff8a7a";
      ctx.fillText("Str " + d.q, x + 40, y + 24);
      if (d.r) { ctx.fillStyle = "#ffd166"; A.rr(ctx, x + 88, y + 14, 40, 13, 6); ctx.fillStyle = "#3b2a1e"; ctx.textAlign = "center"; ctx.fillText(d.k ? "Kept" : "Place", x + 108, y + 24); }
      else { ctx.fillStyle = "#bff0c0"; ctx.textAlign = "right"; ctx.fillText("In fort", x + 127, y + 24); }
    });
  }
  function drawHud() {
    if (phase === "title") return;
    ctx.fillStyle = "rgba(40,26,14,.82)"; ctx.fillRect(0, 0, W, 46);
    label(levelName(), 50, 22, "#ffd166", 18);
    label((careerStash ? "Quick: " : "") + (G.level <= 5 ? "Wave " + G.wave + "/" + SG.WAVES_PER_LEVEL : "Wave " + G.wave), 50, 40, careerStash ? "#bff0c0" : "#fff", 13);
    // coins
    ctx.fillStyle = "#f2b632"; ctx.beginPath(); ctx.arc(120, 23, 10, 0, 7); ctx.fill(); ctx.fillStyle = "#c9862b"; ctx.fillRect(118, 17, 4, 12);
    ctx.textAlign = "left"; label(String(G.coins), 136, 30, "#fff", 20);
    if (phase === "defend") {
      for (let i = 0; i < 3; i++) shield(232 + i * 30, 23, i < hearts);
      const left = raiders.filter(r => r.state !== "flee").length + spawnQ.length;
      ctx.textAlign = "center"; label(left + (left === 1 ? " enemy" : " enemies"), 360, 24, "#fff", 16);
      const nx = nextIn();
      ctx.font = "800 11px Nunito, sans-serif"; ctx.fillStyle = "#fff7e6";
      ctx.fillText(nx > 0 ? "More in " + nx + " s" : spawnQ.length ? "More coming" : left === 1 ? "Last one!" : "Last ones!", 360, 39);
    }
    if (shopOn()) {
      if (phase === "build") {
        const m = Math.max(0, Math.ceil(time)), s = Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
        const pulse = time < 20 ? 1 + Math.abs(Math.sin(clock * 6)) * 0.25 : 1;
        ctx.textAlign = "center"; label(s, 240, 32, time < 20 ? "#ff8a7a" : "#fff", Math.round(26 * pulse));
        if (streak > 1) label("Streak x" + streak, 340, 30, "#ffd166", 16);
      }
      drawBuildBar(); if (!midPlace) drawMade();
    } else if (phase === "place") {
      ctx.textAlign = "center"; label("Place your defenses", 290, 30, "#fff", 18);
    }
    // Leaderboard (trophy)
    ctx.fillStyle = "rgba(255,255,255,.18)"; A.rr(ctx, LB_X, 5, LB_W, 36, 8);
    { const tx = LB_X + 19; ctx.fillStyle = "#ffd166"; ctx.strokeStyle = "#7a5212"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(tx - 9, 9); ctx.lineTo(tx + 9, 9); ctx.lineTo(tx + 7, 20); ctx.quadraticCurveTo(tx, 26, tx - 7, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(tx - 9, 14, 4, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke(); ctx.beginPath(); ctx.arc(tx + 9, 14, 4, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.fillRect(tx - 2, 24, 4, 4); ctx.fillRect(tx - 6, 28, 12, 3);
      label("Leaderboard", LB_X + 76, 25, "#fff", 14); ctx.font = "800 10px Nunito"; ctx.fillStyle = "#fff7e6"; ctx.fillText("L", LB_X + 76, 38); }
    // Full screen and menu buttons, top right
    ctx.fillStyle = "rgba(255,255,255,.18)"; A.rr(ctx, FULL_X, 5, 42, 36, 8); A.rr(ctx, MENU_X, 5, W - MENU_X - 6, 36, 8);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath();
    const fx = FULL_X + 21, fy = 19, d = SD.UI.isFull() ? -1 : 1;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const cx = fx + sx * 9, cy = fy + sy * 7; ctx.moveTo(cx, cy - sy * 5 * d); ctx.lineTo(cx, cy); ctx.lineTo(cx - sx * 5 * d, cy); }
    ctx.stroke();
    ctx.fillStyle = "#fff"; for (let i = 0; i < 3; i++) ctx.fillRect(MENU_X + 15, 12 + i * 7, 16, 3);
    ctx.font = "800 10px Nunito"; ctx.textAlign = "center"; ctx.fillText("F", fx, 38); ctx.fillText("Esc", MENU_X + 23, 38);
    if (paused) { ctx.fillStyle = "rgba(20,14,8,.35)"; ctx.fillRect(0, 46, W, H - 46); }
    if (phase === "defend" && !midPlace) {
      ctx.fillStyle = "rgba(40,26,14,.72)"; ctx.fillRect(0, twoOn() && owned("safety") ? 500 : 514, SPX - 14, 40);
      ctx.font = "800 12px Nunito"; ctx.textAlign = "left"; ctx.fillStyle = "#fff7e6";
      ctx.fillText(yard.length ? "Fort is full. Ready defenses wait for a spot to open." : "Keep building! The raid stops so you can place each new defense.", 12, 528);
      if (owned("safety")) gearRow(true);
    }
    if (phase === "build") {
      ctx.fillStyle = "rgba(40,26,14,.72)"; ctx.fillRect(0, twoOn() && owned("safety") ? 500 : 514, 826, 40);
      ctx.fillStyle = "#d9483b"; A.rr(ctx, 836, 498, 114, 34, 9); label("Raid! (Enter)", 893, 521, "#fff", 16);
      ctx.font = "800 12px Nunito"; ctx.textAlign = "left"; ctx.fillStyle = "#fff7e6";
      if (touchSeen) ctx.fillText("Drag to walk. Walk into a station to use it. Tap things to see them.", 12, 528); else
      ctx.fillText(guest ? "You are player 2.   Arrows: move   Walk into it: use   Enter: raid" : remote ? "Online with " + remote.name + ".   Arrows: move   Walk into it: use" : "Arrows: move   Walk into a station to use it   Esc: menu", 12, 528);
      if (owned("safety")) gearRow();
    }
    if (phase === "place" || midPlace) drawPlaceTray();
    if (phase === "defend" && !midPlace) speedButtons();
  }
  function speedButtons() {
    ctx.fillStyle = "rgba(40,26,14,.72)"; A.rr(ctx, SPX - 8, 490, W - SPX + 2, 46, 10);
    SPEEDS.forEach((n, i) => {
      const x = SPX + i * 60, on = speed === n;
      ctx.fillStyle = on ? "#ffd166" : "rgba(255,255,255,.18)"; A.rr(ctx, x, 496, 54, 34, 8);
      ctx.textAlign = "center";
      if (on) { ctx.font = '20px "Lilita One", sans-serif'; ctx.fillStyle = "#3b2a1e"; ctx.fillText(n + "x", x + 27, 520); } else label(n + "x", x + 27, 520, "#fff", 20);
    });
    ctx.font = "800 11px Nunito"; ctx.fillStyle = "#fff7e6"; ctx.textAlign = "left"; ctx.fillText("Speed (X)", SPX - 2, 486);
  }
  function laneNumbers() {
    laneSlots().forEach((s, i) => {
      const p = I.toScreen(9.6, s.i * 2 + 1, 92);
      ctx.fillStyle = "rgba(40,26,14,.75)"; ctx.beginPath(); ctx.arc(p[0], p[1], 11, 0, 7); ctx.fill();
      ctx.textAlign = "center"; label(String(i + 1), p[0], p[1] + 6, "#ffd166", 15);
    });
  }
  // Placement: a tray of built defenses; click one, then click a glowing spot
  const trayPics = {};
  function trayPic(def) {
    const key = def.type + def.species + bucketOf(def.str);
    if (trayPics[key]) return trayPics[key];
    const spr = def.type === "catapult" ? A.catapultBase(def.species) : def.type === "ballista" ? A.ballistaBase(def.species) : def.type === "decoy" ? A.decoy(def.species, bucketOf(def.str)) : def.type === "spikes" ? A.spikes(def.species, bucketOf(def.str), "x")
      : def.type === "gate" ? A.gate(def.species, bucketOf(def.str), 0) : def.type === "post" ? A.brace(def.species) : A.wall(def.species, bucketOf(def.str), 0);
    return (trayPics[key] = spr);
  }
  function drawPlaceTray() {
    ctx.fillStyle = "rgba(40,26,14,.82)"; ctx.fillRect(0, 456, W, 84);
    placeQ.forEach((d, i) => {
      const x = 16 + i * 66, on = i === placeSel;
      ctx.fillStyle = on ? "#ffd166" : "rgba(255,247,230,.9)"; A.rr(ctx, x, 462, 62, 68, 8);
      const spr = trayPic(d), k = Math.min(54 / spr.cv.width, 40 / spr.cv.height);
      ctx.drawImage(spr.cv, x + 31 - spr.cv.width * k / 2, 468, spr.cv.width * k, spr.cv.height * k);
      ctx.fillStyle = "#3b2a1e"; ctx.font = "800 10px Nunito"; ctx.textAlign = "center";
      ctx.fillText(SD.RECIPES[d.type].short, x + 31, 518); ctx.fillText("Str " + Math.round(d.str), x + 31, 528);
      if (d.kept) { ctx.fillStyle = "#3c8dd6"; A.rr(ctx, x + 12, 456, 38, 13, 6); ctx.fillStyle = "#fff"; ctx.font = "800 9px Nunito"; ctx.fillText("Kept", x + 31, 466); }
    });
    if (midPlace) {
      ctx.fillStyle = "#3ab54a"; A.rr(ctx, 800, 498, 150, 34, 9); label("Place for me (Enter)", 875, 521, "#fff", 15);
      ctx.fillStyle = "#3c8dd6"; A.rr(ctx, 640, 498, 150, 34, 9); label("Keep for later (K)", 715, 521, "#fff", 15);
      ctx.textAlign = "center"; label(phase === "build" ? "Click a yellow spot to place it." : placeQ.length > 1 ? "New defenses ready! Click a yellow spot." : "New defense ready! Click a yellow spot.", W / 2, 440, "#ffd166", 20);
      ctx.font = "800 12px Nunito"; ctx.textAlign = "left"; ctx.fillStyle = "#fff";
      ctx.fillText(phase === "build" ? "The clock waits for you." : "The raid waits for you. Tab: next.", 640, 478);
      return;
    }
    ctx.fillStyle = "#d9483b"; A.rr(ctx, 836, 498, 114, 34, 9); label("Raid! (Enter)", 893, 521, "#fff", 16);
    ctx.fillStyle = "#3ab54a"; A.rr(ctx, 690, 498, 136, 34, 9); label("Place for me (A)", 758, 521, "#fff", 15);
    ctx.textAlign = "center"; label("Click a defense, then a yellow spot. What you don't place is kept for later.", W / 2, 444, "#fff", 15);
    ctx.font = "800 12px Nunito"; ctx.textAlign = "left"; ctx.fillStyle = "#fff";
    ctx.fillText("Click a tower to see its range or sell it.", 690, 478);
  }
  function drawTargets() {
    const def = placeQ[placeSel]; if (!def) return;
    const b = 1 + Math.sin(clock * 6) * 0.15, ht = heldTarget();
    if (ht) { ctx.fillStyle = "rgba(255,209,102,.45)"; ctx.beginPath(); ctx.ellipse(ht.x, ht.y, 30, 15, 0, 0, 7); ctx.fill(); }
    // placing a tower: the range it would have at each spot (bright under the pointer), and the towers already up, faint
    if (SD.RECIPES[def.type].where === "tower") {
      const px = held ? wx(held.x) : hover ? wx(hover.x) : -1e9, py = held ? wy(held.y) : hover ? wy(hover.y) : -1e9;
      for (const c of cats) rangeRing(TOWERS[c.spot].x + 0.9, TOWERS[c.spot].y + 0.9, towerRange(c), 0.25, "255,255,255");
      const ts = targets(def), near = ts.find(t => Math.hypot(px - t.x, py - t.y) < 34);
      for (const t of ts) {
        const c = cats.find(c => c.spot === t.spot), lv = c ? (c.lv || 1) + 1 : 1, T = TOWERS[t.spot];
        rangeRing(T.x + 0.9, T.y + 0.9, towerRange({ kind: def.type, lv, q: c ? (c.q * (lv - 1) + def.str) / lv : def.str }), t === near ? 0.9 : 0.3, "255,209,102");
      }
    }
    for (const t of targets(def)) {
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(t.x, t.y, 26 * b, 13 * b, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = "rgba(60,40,20,.6)"; ctx.lineWidth = 1.5; ctx.stroke();
      if (t.up) { ctx.textAlign = "center"; label("Level " + t.up, t.x, t.y - 18, "#ffd166", 14); }
      if (t.swap) { ctx.textAlign = "center"; label("Replace " + Math.round(100 * t.swap.hp / t.swap.max) + "%", t.x, t.y - 18, "#ffd166", 14); }
      if (t.swapPost) { ctx.textAlign = "center"; label("Replace post " + Math.round(100 * postLife(t.s.post)) + "%", t.x, t.y - 18, "#ffd166", 14); }
    }
  }
  function gearRow() {
    const items = [["glasses", "Glasses"], ["muffs", "Muffs"], ["stick", "Push stick"]];
    ctx.font = "800 11px Nunito, sans-serif"; ctx.textAlign = "left";
    players.forEach((pl, i) => {
      const g = pl.gear, y = twoOn() ? 512 + i * 16 : 528;
      let x = 560;
      if (twoOn()) { ctx.fillStyle = "#fff7e6"; ctx.fillText("P" + (i + 1), x - 22, y); }
      for (const [k, t] of items) { ctx.fillStyle = g[k] ? "#7ee08f" : "rgba(255,247,230,.5)"; ctx.fillText((g[k] ? "\u2713 " : "\u2013 ") + t, x, y); x += ctx.measureText(t).width + 26; }
    });
  }
  function shield(x, y, on) {
    ctx.fillStyle = on ? "#d9483b" : "rgba(255,255,255,.2)"; ctx.beginPath();
    ctx.moveTo(x - 11, y - 11); ctx.lineTo(x + 11, y - 11); ctx.lineTo(x + 11, y + 1); ctx.quadraticCurveTo(x, y + 14, x, y + 14); ctx.quadraticCurveTo(x - 11, y + 8, x - 11, y + 1); ctx.closePath(); ctx.fill();
  }

  // Close-up card (top right), about 3 seconds each
  const [closeCv, cc] = I.canvas(300, 146);
  function updateClose(dt) {
    if (!closeNow && closeups.length) { closeNow = { ...closeups.shift(), t: 0 }; SD.Closeup.card(cc, closeNow.kind, 300, 146); }
    if (closeNow) { closeNow.t += dt; if (closeNow.t > 3.2) closeNow = null; }
  }
  function drawClose() {
    if (!closeNow) return;
    const k = Math.min(1, closeNow.t * 5, (3.2 - closeNow.t) * 5);
    ctx.save(); ctx.globalAlpha = k; ctx.translate(648, 58 + (1 - k) * -20);
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(4, 6, 300, 146); ctx.drawImage(closeCv, 0, 0, 300, 146); ctx.restore();
  }
  function drawBanner(dt) {
    if (!banner) return; banner.t += dt; const dur = banner.long ? 4 : 2.6; if (banner.t > dur) { banner = null; return; }
    const k = Math.min(1, banner.t * 4, (dur - banner.t) * 3);
    ctx.globalAlpha = k; ctx.fillStyle = "rgba(40,26,14,.8)"; ctx.fillRect(0, 210, W, 90);
    label(banner.text, W / 2, 256, "#ffd166", 44); label(banner.sub, W / 2, 286, "#fff", 18); ctx.globalAlpha = 1;
  }

  // ---------- Loop ----------
  let last = performance.now();
  function frame(now) {
    if (SD.Gfx.lite && now - last < 28) { requestAnimationFrame(frame); return; } // Lite: 30 frames a second
    watchSpeed(Math.min(1, (now - last) / 1000));
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    if (paused) { /* menu open */ }
    else if (guest) guestFrame(dt);
    else if (phase === "build") {
      if (!choosing()) { // the layout quiz and the fastener choice stop the clock and the shop
        time -= dt; if (time <= 0) { time = 0; endBuild(false); }
        movePlayers(dt); updateStations(dt); repairCheck(dt);
      }
      if (stations.layout.board && !stations.layout.done && !layoutGame) startLayout();
    } else if (phase === "defend" && !choosing()) {
      movePlayers(dt); updateStations(dt);
      for (let i = 0; i < speed && phase === "defend"; i++) updateDefend(dt);
    }
    if (phase === "defend" && stations.layout.board && !stations.layout.done && !layoutGame) startLayout();
    if (!paused) { updateClose(dt); FX.update(dt); }
    if (!bg) { bg = makeBg(); miniBg = null; }
    moveCam(dt);
    const [ox, oy] = FX.offset();
    ctx.setTransform(RES, 0, 0, RES, 0, 0);
    ctx.save(); ctx.translate(I.snap(ox), I.snap(oy)); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
    ctx.drawImage(bg, -BGX, -BGY, bg.w, bg.h); SD.Scene.clockHands(ctx); drawWorld(); FX.draw(ctx); drawOverlays();
    ctx.restore();
    if (cfg.scen.rain && phase !== "shop") SG.rain(ctx, clock);
    drawMini(); drawHud(); drawClose(); drawBanner(dt);
    if (fortView) drawFortView();
    drawInfo(dt); drawTouch(); drawHeld();
    if (sellAsk != null) drawSellBox(); // on top of the banner
    if (forkCat()) drawForkBox();
    if (layoutGame) drawLayoutGame(); SD.Hook.drawToasts(dt);
    requestAnimationFrame(frame);
  }
  // A slow computer (under about 22 frames a second for 8 s while playing) turns on Lite graphics, unless a choice was made
  const speedW = { t: 0, n: 0, bad: 0 };
  function watchSpeed(dt) {
    if (SD.Gfx.pick || SD.Gfx.auto || paused || !(phase === "build" || phase === "defend")) return;
    speedW.t += dt; speedW.n++;
    if (speedW.t < 4) return;
    speedW.bad = speedW.t / speedW.n > 0.046 ? speedW.bad + 1 : 0; speedW.t = speedW.n = 0;
    if (speedW.bad >= 2) { SD.Gfx.auto = true; SD.Hook.toast("Lite graphics on", "So the game runs faster. Change it in the menu", "info"); }
  }
  // Camera: the whole shop while you build (and in the store), the fort for placing and the raid
  // During the raid the camera zooms out to show the shop and the fort together (RAID_CAM)
  const SHOP_CAM = { x: -208, y: -96, z: 1 }, FORT_CAM = { x: 150, y: 40, z: 0.84 }, RAID_CAM = { x: -40, y: -60, z: 0.84 };
  const cam = SD.cam = { x: SHOP_CAM.x, y: SHOP_CAM.y, z: 1 };
  // While placing and during the raid, drag the map or scroll to look around (pan, kept inside PAN)
  const pan = { x: 0, y: 0 }, PAN = { x0: -140, x1: 760, y0: -60, y1: 300 };
  let drag = null;
  const canPan = () => !!fortView || phase === "build" || phase === "place" || phase === "defend";
  const baseCam = () => phase === "place" || fortView ? FORT_CAM : phase === "defend" || midPlace ? RAID_CAM : SHOP_CAM;
  function panBy(dx, dy) {
    pan.x = Math.max(PAN.x0, Math.min(PAN.x1, pan.x + dx)); pan.y = Math.max(PAN.y0, Math.min(PAN.y1, pan.y + dy));
    // and keep the view on the drawn background
    const b = baseCam();
    pan.x = Math.max(-BGX - b.x, Math.min(W + BGR - W / b.z - b.x, pan.x)); pan.y = Math.max(-BGY - b.y, Math.min(H + BGB - H / b.z - b.y, pan.y));
  }
  // ---------- Mini map (top right): the shop, the road, towers and enemies; click or drag it to move the view there ----------
  const MM = [742, 52, 210, 100], MW = { x0: -170, y0: -20, x1: 1520, y1: 785 };
  const mk = Math.min(MM[2] / (MW.x1 - MW.x0), MM[3] / (MW.y1 - MW.y0));
  const miniOn = () => canPan() && phase !== "title" && phase !== "summary" && !layoutGame;
  const toMini = (x, y) => [MM[0] + (x - MW.x0) * mk, MM[1] + (y - MW.y0) * mk];
  let miniBg = null;
  function makeMini() {
    const [c, g] = I.canvas(MM[2], MM[3]);
    g.fillStyle = "#6cbd4c"; g.fillRect(0, 0, MM[2], MM[3]);
    const q = pts => { g.beginPath(); pts.forEach(([x, y], i) => { const p = I.toScreen(x, y, 0), a = (p[0] - MW.x0) * mk, b = (p[1] - MW.y0) * mk; i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.fill(); };
    const rect = (x0, y0, x1, y1) => q([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    for (const [x0, x1] of SG.BANDS(cfg.scen)) { g.fillStyle = "#3f9fd6"; rect(x0, -7, x1, 13); }
    g.fillStyle = "#eec27f"; rect(X0, 0, 10, 10);
    g.fillStyle = "#7a5434"; rect(X0, -0.3, 10, 0); rect(X0 - 0.3, 0, X0, 10);
    g.fillStyle = "#e6b878"; for (const [x0, y0, x1, y1] of SG.roadStrips(laneSlots().map(s => s.i))) rect(x0, y0, x1, y1);
    g.fillStyle = "#5a3b22"; for (const s of laneSlots()) rect(9.9, s.i * 2 + 0.4, 10.4, s.i * 2 + 1.6);
    return c;
  }
  function drawMini() {
    if (!miniOn()) return;
    if (!miniBg) miniBg = makeMini();
    const [x, y, w, h] = MM;
    ctx.fillStyle = "rgba(40,26,14,.85)"; A.rr(ctx, x - 4, y - 4, w + 8, h + 8, 8);
    ctx.drawImage(miniBg, x, y, w, h);
    const dot = (tx, ty, r, col) => { const p = I.toScreen(tx, ty, 0), m = toMini(p[0], p[1]); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(m[0], m[1], r, 0, 7); ctx.fill(); };
    for (const T of TOWERS) dot(T.x + 0.9, T.y + 0.9, 2.6, "rgba(90,80,70,.8)");
    for (const c of cats) dot(TOWERS[c.spot].x + 0.9, TOWERS[c.spot].y + 0.9, 3.6, c.kind === "ballista" ? "#3c8dd6" : "#ffd166");
    for (const d of decoys) dot(DECOY_X, d.slot * 2 + 1, 2.4, "#c9a26a");
    for (const k of spikes) dot(ROAD_SPOTS[k.spot].x, ROAD_SPOTS[k.spot].y, 2.6, "#8a5a30");
    for (const r of raiders) if (active(r)) dot(r.x, r.y, ["ram", "siege", "ecat"].includes(r.type) ? 3 : 2, "#ff3b2f");
    for (const pl of players) dot(pl.x, pl.y, 2.4, "#fff");
    // the part of the world on screen
    const a = toMini(cam.x, cam.y), b = toMini(cam.x + W / cam.z, cam.y + H / cam.z);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); ctx.restore();
  }
  // centre the view on the point of the mini map under (mx, my)
  function miniGo(mx, my) {
    const wxp = MW.x0 + (mx - MM[0]) / mk, wyp = MW.y0 + (my - MM[1]) / mk, b = baseCam();
    pan.x = 0; pan.y = 0; panBy(wxp - W / b.z / 2 - b.x, wyp - H / b.z / 2 - b.y);
  }
  const inMini = (mx, my) => miniOn() && mx > MM[0] - 4 && mx < MM[0] + MM[2] + 4 && my > MM[1] - 4 && my < MM[1] + MM[3] + 4;
  function moveCam(dt) {
    const b = baseCam(), on = canPan();
    const t = { x: b.x + (on ? pan.x : 0), y: b.y + (on ? pan.y : 0), z: b.z }, k = Math.min(1, dt * (drag && drag.on ? 14 : 3.5));
    cam.x += (t.x - cam.x) * k; cam.y += (t.y - cam.y) * k; cam.z += (t.z - cam.z) * k;
    if (Math.abs(t.x - cam.x) < 0.5 && Math.abs(t.y - cam.y) < 0.5 && Math.abs(t.z - cam.z) < 0.002) { cam.x = t.x; cam.y = t.y; cam.z = t.z; }
  }
  cv.addEventListener("wheel", e => {
    if (!canPan()) return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 16 : 1;
    panBy(e.deltaX * k * 0.7 / cam.z, e.deltaY * k * 0.7 / cam.z);
  }, { passive: false });
  cv.addEventListener("pointermove", e => {
    if (held && e.pointerId === held.id) { [held.x, held.y] = evXY(e); if (Math.hypot(held.x - held.ox, held.y - held.oy) > 8) held.moved = true; return; }
    if (stick && e.pointerId === stick.id) { [stick.x, stick.y] = evXY(e); if (Math.hypot(stick.x - stick.ox, stick.y - stick.oy) > 10) stick.moved = true; return; }
    { const r = cv.getBoundingClientRect(); hover = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
    if (drag && drag.mini && (e.buttons & 1)) { miniGo(hover.x, hover.y); return; }
    if (!drag || !(e.buttons & 1) || !canPan()) { drag = null; return; }
    const r = cv.getBoundingClientRect(), sx = W / r.width, dx = (e.clientX - drag.x) * sx, dy = (e.clientY - drag.y) * sx;
    if (!drag.on && Math.hypot(dx, dy) > 6) drag.on = true;
    if (drag.on) { panBy(-(dx) / cam.z, -(dy) / cam.z); drag.x = e.clientX; drag.y = e.clientY; }
  });
  addEventListener("pointerup", () => { drag = null; });
  cv.addEventListener("pointerleave", () => { hover = null; });

  function fit() {
    const k = Math.min(innerWidth / 990, innerHeight / 570, 2);
    document.getElementById("stage").style.transform = `translate(-50%, -50%) scale(${k})`; // centred even when the screen is narrower than 960 px
  }
  addEventListener("resize", fit); fit();

  // ---------- Start: no menu, straight into the shop ----------
  newGame();
  const had = load();
  SD.Hook.init(G); applyClass(); save(); SD.save = save; SD.applyClass = applyClass;
  cfg = SG.waveCfg(G.level, G.wave);
  // Start screen first: pick how to play. A new game goes straight to wave 1; a saved one visits the store first.
  if (had) firstBoard = false;
  phase = "title";
  function showTitle() {
    const nx = G.level <= 5 ? "Next: Level " + G.level + ", Wave " + G.wave : "Next: Endless, Wave " + G.wave;
    SD.UI.title(G, { next: had ? nx + ". Coins: " + G.coins : "New game", maxLevel: G.level, onPlay: (mode, lv) => {
      G.two = false; setPlayers();
      if (mode === "quick") enterQuick(lv);
      save();
      if (had) { phase = "shop"; SD.UI.shop(G, () => startBuild(false)); } else startBuild(false);
    } });
  }
  showTitle();
  requestAnimationFrame(frame);

  // ---------- Online co-op (SD.Coop carries the messages) ----------
  // Host: runs the game, player 2 is the friend. It sends a snapshot of the world several times a second.
  // Guest: shows the snapshots, moves its own player 2 here and sends its position and actions.
  const plain = b => b ? Object.assign({}, b) : null;
  function snap() {
    const st = {};
    for (const k in stations) { const x = stations[k]; st[k] = { board: plain(x.board), queue: x.queue.map(plain), out: x.out.map(plain), work: x.work, done: x.done, stall: x.stall, dust: x.dust, blocked: x.blocked, clog: x.clog }; }
    return {
      ph: phase, time, hearts, nx: phase === "defend" ? nextIn() : 0, recipe, bin, speed, level: G.level, wave: G.wave, coins: G.coins, up: G.upgrades, lumber: lumber.length, spawn: spawnQ.length,
      pl: players.map(p => ({ x: p.x, y: p.y, face: p.face, walk: p.walk, moving: p.moving, carry: plain(p.carry), tool: p.tool, gear: p.gear, look: p.look, hurt: p.hurt || 0 })),
      st, pile: pile.map(plain), yard, kept, made: madeList(), slots, cats, decoys, spikes, placeQ, placeSel, raiders,
      rocks: rocks.map(k => Object.assign({}, k, { target: null })), drying: drying.map(d => ({ b: plain(d.b), t: d.t })),
      asm: assembling && { recipe: assembling.recipe, work: assembling.work, dur: assembling.dur, blocked: assembling.blocked, boards: assembling.boards.map(plain), fast: assembling.fast.id },
      lay: layoutGame, mp: midPlace, cr: craters, bn: banner && { text: banner.text, sub: banner.sub }, close: closeNow && closeNow.kind, busy: SD.UI.busy(), fx: SD.Coop.takeFx()
    };
  }
  let lastSnapKey = "", lastBanner = "", lastSend = 0, lastPos = "";
  const revive = o => o ? new SD.Board(o) : null;
  function applySnap(s) {
    const key = s.level + "/" + s.wave + "/" + s.up.length;
    G.level = s.level; G.wave = s.wave; G.upgrades = s.up; G.coins = s.coins;
    if (key !== lastSnapKey) { lastSnapKey = key; cfg = twoCfg(SG.waveCfg(G.level, G.wave)); bg = null; }
    phase = s.ph; time = s.time; hearts = s.hearts; recipe = s.recipe; bin = s.bin; speed = s.speed || 1;
    lumber = new Array(s.lumber).fill(null); spawnQ = new Array(s.spawn).fill(null);
    setPlayers();
    s.pl.forEach((q, i) => {
      const p = players[i]; if (!p) return;
      Object.assign(p, { carry: revive(q.carry), tool: q.tool, gear: q.gear, look: q.look, hurt: q.hurt || 0 });
      if (i === 0) Object.assign(p, { tx: q.x, ty: q.y, face: q.face, walk: q.walk, moving: q.moving });
    });
    for (const k in s.st) { const q = s.st[k]; Object.assign(stations[k], q, { board: revive(q.board), queue: q.queue.map(revive), out: q.out.map(revive) }); }
    pile = s.pile.map(revive); yard = s.yard; kept = s.kept || []; guestMade = s.made || []; slots = s.slots; cats = s.cats; decoys = s.decoys; spikes = s.spikes || []; guestNext = s.nx || 0; placeQ = s.placeQ; placeSel = s.placeSel;
    const old = {}; raiders.forEach(r => { old[r.id] = r; });
    raiders = s.raiders.map(r => { const o = old[r.id]; r.tx = r.x; r.ty = r.y; if (o) { r.x = o.x; r.y = o.y; } return r; });
    rocks = s.rocks; drying = s.drying.map(d => ({ b: revive(d.b), t: d.t }));
    assembling = s.asm && Object.assign({}, s.asm, { boards: s.asm.boards.map(revive), fast: SD.FASTENERS.find(f => f.id === s.asm.fast) });
    layoutGame = s.lay || null; midPlace = !!s.mp; craters = s.cr || [];
    const bk = s.bn ? s.bn.text + s.bn.sub : "";
    if (bk && bk !== lastBanner) banner = { text: s.bn.text, sub: s.bn.sub, t: 0 };
    lastBanner = bk;
    if (s.close && (!closeNow || closeNow.kind !== s.close)) { closeNow = { kind: s.close, t: 0 }; SD.Closeup.card(cc, s.close, 300, 146); }
    hostBusy = s.busy;
    SD.Coop.playFx(s.fx);
  }
  let hostBusy = false;
  function guestFrame(dt) {
    const me = players[1];
    if (me && shopOn() && !layoutGame) {
      as(me, () => { const sets = [ARROWS, WASD]; let sx = 0, sy = 0; for (const [u, d, l, r] of sets) { if (keys[u]) sy = -1; if (keys[d]) sy = 1; if (keys[l]) sx = -1; if (keys[r]) sx = 1; } movePlayer(dt, sx, sy); });
      const now = performance.now();
      const pos = [+me.x.toFixed(3), +me.y.toFixed(3), me.face, me.moving ? 1 : 0, +me.walk.toFixed(2)], key = pos.slice(0, 4).join();
      if (now - lastSend > 1000 / ((SD.CONFIG && SD.CONFIG.coopHz) || 8) && key !== lastPos) { lastSend = now; lastPos = key; SD.Coop.send("in", { pos }); }
    }
    if (phase === "build" && !layoutGame) time = Math.max(0, time - dt);
    const k0 = Math.min(1, dt * 10), k = Math.min(1, dt * 10 * (phase === "defend" ? speed : 1)), p0 = players[0];
    if (p0 && p0.tx != null) { p0.x += (p0.tx - p0.x) * k0; p0.y += (p0.ty - p0.y) * k0; if (p0.moving) p0.walk += dt * 14; }
    for (const r of raiders) if (r.tx != null) { r.x += (r.tx - r.x) * k; r.y += (r.ty - r.y) * k; r.walk += dt * 8; }
  }
  function guestKey(e) {
    const n = parseInt(e.key, 10), ids = Object.keys(SD.RECIPES);
    if (forkCat()) { if (n >= 1 && n <= 3) pickPath(forkCat(), n - 1); return; }
    if (layoutGame) { if (n >= 1 && n <= 4) SD.Coop.send("in", { pick: n - 1 }); return; }
    if (midPlace) { if (e.key === "Enter") SD.Coop.send("in", { midAuto: 1 }); if (e.key.toLowerCase() === "k") SD.Coop.send("in", { midKeep: 1 }); return; }
    if (phase === "place" && e.key.toLowerCase() === "a") SD.Coop.send("in", { auto: 1 });
    if (shopOn() && n >= 1 && n <= ids.length) SD.Coop.send("in", { recipe: ids[n - 1] });
    if (phase === "defend" && e.key.toLowerCase() === "x") setSpeed(nextSpeed());
    if (e.key === "Enter" && (phase === "build" || phase === "place")) SD.Coop.send("in", { raid: 1 });
  }
  function guestClick(mx, my) {
    if (layoutGame) { const i = layoutHit(mx, my); if (i >= 0) SD.Coop.send("in", { pick: i }); return; }
    if (midPlace) { SD.Coop.send("in", { mid: [Math.round(mx), Math.round(my), Math.round(wx(mx)), Math.round(wy(my))] }); return; }
    if (sellAsk != null) { sellClick(mx, my); return; }
    if (sellBtnHit(mx, my)) return;
    info = null;
    if (phase !== "title" && my > 46 && my < 456 && !(phase === "place" && placeHit(mx, my))) { const inf = inspectAt(mx, my); if (inf) { info = inf; S.tick(); return; } }
    if (shopOn() && recipeAt(mx, my)) { SD.Coop.send("in", { recipe: recipeAt(mx, my) }); return; }
    if ((phase === "build" || phase === "place") && mx > 836 && my > 492) SD.Coop.send("in", { raid: 1 });
    if (phase === "place" && mx > 690 && mx < 826 && my > 492) SD.Coop.send("in", { auto: 1 });
    if (phase === "defend" && my > 496 && mx > SPX) { SPEEDS.forEach((n, i) => { if (mx > SPX + i * 60 && mx < SPX + i * 60 + 54) setSpeed(n); }); return; }
  }
  // Host: the friend's position and actions
  function remoteIn(m) {
    if (!remote) return;
    remote.last = performance.now();
    const p2 = players[1];
    if (m.pos && p2) { [p2.x, p2.y, p2.face] = m.pos; p2.moving = !!m.pos[3]; p2.walk = m.pos[4]; }
    if (shopOn()) {
      if (m.bump && stations[m.bump] && p2) { stations[m.bump].cd = 0; as(p2, () => bump(m.bump)); }
      if (m.pick != null && layoutGame) pickLayout(m.pick);
      if (m.recipe && SD.RECIPES[m.recipe] && recipeOpen(m.recipe)) setRecipe(m.recipe);
      if (m.raid && phase === "build") endBuild(true);
    }
    if (phase === "place" && m.raid) raidNow();
    if (phase === "place" && m.auto) autoPlaceAll();
    if (midPlace && m.midAuto) midAuto();
    if (midPlace && m.midKeep) midKeep();
    if (m.placeMade != null && !midPlace) placeFromMade(m.placeMade);
    if (m.sell != null && phase !== "summary" && cats.some(c => c.spot === m.sell)) { sellAsk = m.sell; sellTower(); }
    if (m.fork) { const c = cats.find(c => c.spot === m.fork[0]); if (c && !c.path && (c.lv || 1) >= 4) pickPath(c, m.fork[1]); }
    if (midPlace && m.mid) {
      // the friend's camera may differ: tray and button by screen px, spots by their world px
      const [mx, my, px, py] = m.mid;
      if ((mx > 800 && my > 492) || (my > 462 && my < 530 && mx < 16 + placeQ.length * 66)) midClick(mx, my);
      else { const def = placeQ[placeSel], t = def && targets(def).find(t => Math.hypot(px - t.x, py - t.y) < 34); if (t) midPlaceOne(def, t); }
    }
    if (phase === "defend" && m.speed) setSpeed(m.speed);
  }
  function remoteTick(now) {
    const hz = phase === "shop" || phase === "summary" ? 1 : ((SD.CONFIG && SD.CONFIG.coopHz) || 8);
    if (now - lastSend > 1000 / hz) { lastSend = now; SD.Coop.send("snap", snap()); }
    if (now - remote.last > 10000) { SD.Hook.toast(remote.name + " left", "Back to one player", "streak"); remote = null; }
  }
  // On its own timer, so a host tab in the background still keeps its friend connected
  setInterval(() => { if (remote) remoteTick(performance.now()); }, 40);
  function startHost(info) {
    if (!careerStash) careerStash = { level: G.level, wave: G.wave, lvl: G.lvl, fort: JSON.parse(JSON.stringify(fortData())) }; // two players: a quick game from here
    remote = { name: info.name || "Player 2", last: performance.now(), boosts: (info.boosts || []).filter(id => BOOSTS.includes(id)) };
    setPlayers(); if (players[1]) players[1].look = info.look;
    players[0].look = myLook();
  }
  function myLook() { const L = SD.Hook.look; return { shirt: L("shirt").col, apron: L("apron").col, hat: L("hat").id, hatCol: L("hat").col }; }
  function startGuest() {
    coopStash = { round: G.round, level: G.level, wave: G.wave, lvl: G.lvl, coins: G.coins, upgrades: G.upgrades.slice(), seen: G.seen, best: G.best, mastery: G.mastery, fort: JSON.parse(JSON.stringify(fortData())) };
    guest = {}; remote = null; setPlayers();
    players[1].x = START[1][0]; players[1].y = START[1][1];
  }
  // Guest: a wave ended on the host. Coins earned go into the guest's own save.
  function guestResult(m) { if (coopStash && !m.lost) { coopStash.coins += m.coins; } save(); }

  // Test hooks
  SD.Game = {
    enemies: () => raiders, state: () => ({ level: G.level, wave: G.wave, placeQ: placeQ.length, phase, time, hearts, recipe, lumber: lumber.length, pile: pile.length, yard: yard.length, player, stations, slots, cats, raiders: raiders.length, coins: G.coins, layoutGame: !!layoutGame, assembling: !!assembling, bin, drying: drying.length, mastery: G.mastery }),
    tools: () => TOOLS, ST, snap, applySnap, startHost, startGuest, remoteIn, guestResult, myLook, myBoosts, boostOf: i => BOOSTS.filter(id => pHas(players[i], id)), coop: () => ({ remote: !!remote, guest: !!guest, phase, busy: hostBusy }),
    stopHost: () => { remote = null; },
    endBuild: () => endBuild(true), setTime: t => { time = t; }, teleport: (x, y, i) => { const p = players[i || 0]; p.x = x; p.y = y; }, players: () => players,
    bump: (k, i) => as(players[i || 0], () => bump(k)), pickLayout, layoutQ: () => layoutGame, tool, guide: guideTarget, hook: () => ({ stats: G.stats, badges: G.badges, daily: G.daily, looks: G.looks, days: G.days }),
    give: (type, str, species) => { const d = { type, species: species || "pine", str, mult: 1, fastFault: null, faults: str < 70 ? ["cup"] : [], wet: false }; yard.push(d); made.push(d); },
    own: (...ids) => { ids.forEach(id => { if (!G.has(id)) G.upgrades.push(id); }); bg = null; },
    carry: (o, i) => { players[i || 0].carry = new SD.Board(o); },
    setRound: r => { G.level = r; G.wave = 1; startBuild(false); },
    setLevel: (l, w) => { G.level = l; G.wave = w || 1; slots = freshSlots(); cats = []; decoys = []; spikes = []; startBuild(false); },
    sell: spot => { sellAsk = spot; sellTower(); }, askSell: spot => { sellAsk = spot; },
    placeAll: () => { autoPlaceAll(); raidNow(); }, kept: () => kept, targets: () => placeQ[placeSel] ? targets(placeQ[placeSel]) : [], placeClick,
    speed: n => { if (n) speed = n; return speed; },
    defs: () => ({ slots, cats, decoys, spikes, pile: pile.length, raiders, hearts, queued: spawnQ.length }), bgCanvas: () => bg, pads: () => TOWERS, fork: () => forkCat(), pickPath: i => forkCat() && pickPath(forkCat(), i), infoBtn: () => info && info.btn, sim: sec => { let n = 0; while (n < sec * 30 && phase === "defend") { updateDefend(1 / 30); n++; } return n / 30; }, repair: (i, dt) => { players[0].x = repairSpot(laneSlots()[i])[0]; players[0].y = repairSpot(laneSlots()[i])[1]; repairCheck(dt || 2); }
  };
})();
