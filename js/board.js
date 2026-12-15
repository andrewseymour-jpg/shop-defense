// Boards, quality, fasteners, recipes, the tool store and round settings.
(function () {
  const I = SD.Iso;
  let nextId = 1;
  const stepOn = s => !SD.OPEN || SD.OPEN.includes(s);

  // Wood: time = how slow to work, hp = how tough as a defense, hard = splits with nails
  const SPECIES = {
    pine: { name: "Pine", note: "soft", time: 1, hp: 1, hard: false, rough: "#8f7a5c", milled: "#ecc98f", wall: "#e3c08a" },
    cedar: { name: "Cedar", note: "light", time: 0.9, hp: 0.9, hard: false, rough: "#86634f", milled: "#dc9a72", wall: "#cf8a62" },
    oak: { name: "Oak", note: "hard", time: 1.4, hp: 1.3, hard: true, rough: "#7d6a4e", milled: "#c79458", wall: "#b98a52" },
    maple: { name: "Maple", note: "very hard", time: 1.6, hp: 1.4, hard: true, rough: "#9a8a6e", milled: "#f1dfb8", wall: "#e8d2a0" }
  };
  // Board shape problems: all fixed on the jointer first
  const SHAPES = { cup: { name: "Cupped", t: 1, p: 30 }, bow: { name: "Bowed", t: 1.25, p: 25 }, twist: { name: "Twisted", t: 1.5, p: 35 } };

  class Board {
    constructor(o) {
      Object.assign(this, { id: nextId++, species: "pine", shape: null, knot: false, knotEnd: false, check: false, wet: false, wide: false,
        steps: [], markErr: -1, tearout: false, chips: false, ruined: false }, o || {});
      if (this.cup) { this.shape = "cup"; delete this.cup; }
    }
    has(s) { return this.steps.includes(s); }
    get flat() { return this.has("J"); }
    get hard() { return SPECIES[this.species].hard; }
    // the steps this board needs; early waves teach only some of them (SD.OPEN, set each wave)
    needed() { return (this.wide ? ["J", "P", "R", "L", "C"] : ["J", "P", "L", "C"]).filter(stepOn); }
    progress() { const n = this.needed(); return n.filter(s => this.has(s)).length / n.length; }
    color() {
      const S = SPECIES[this.species];
      let c = I.mix(S.rough, S.milled, this.progress());
      if (this.wet) c = I.mix(c, "#6f7a82", 0.28);
      return c;
    }
    // Quality 0..100 and the faults behind it, worst first
    evaluate() {
      const f = [], st = this.steps, at = s => st.indexOf(s);
      const add = (k, p) => f.push({ k, p });
      const J = at("J"), P = at("P"), R = at("R"), C = at("C"), L = at("L");
      const onJ = stepOn("J"), onP = stepOn("P"), onR = stepOn("R"), onL = stepOn("L");
      if (!onJ) { /* jointer not open yet: shape faults don't count */ }
      else if (this.shape) {
        if (J < 0) add(P >= 0 ? "planerCopy" : this.shape, SHAPES[this.shape].p);
        else if (P >= 0 && P < J) add("planerCopy", 10);
      } else if (J < 0) add("wavy", 12);
      if (onP && P < 0) add("rough", 20);
      if (onR && this.wide && R < 0) add("wide", 15);
      if (onJ && R >= 0 && (J < 0 || R < J)) add("wavy", 10);
      if (C < 0) add("offlength", 15);
      else {
        const sq = Math.max(onJ ? J : -1, onP ? P : -1, onR && this.wide ? R : -1);
        if (C < sq || (onJ && J < 0) || (onP && P < 0)) add("cutEarly", 10);
        if (!onL) { /* no layout table yet: cut by eye */ }
        else if (L < 0 || L > C) add("offlength", 10);
        else if (this.markErr === 2) add("offlength", 12);
        else if (this.markErr === 1) add("", 4);
      }
      if (this.knot && !(this.knotEnd && C >= 0)) add("knot", 15);
      if (this.check && C < 0) add("check", 12);
      if (this.tearout) add("tearout", 10);
      if (this.chips) add("chips", 8);
      let q = 100 - f.reduce((a, b) => a + b.p, 0);
      q = Math.max(5, Math.min(100, q));
      f.sort((a, b) => b.p - a.p);
      return { q, faults: f.filter(x => x.k) };
    }
  }

  // Defenses. parts: boards that need a special step (S curve, D holes, M routed). where: gap, tower or field.
  const RECIPES = {
    wall: { name: "Plank wall", short: "Wall", boards: 3, round: 1, where: "gap" },
    post: { name: "Braced post", short: "Post", boards: 2, round: 1, where: "gap" },
    decoy: { name: "Decoy", short: "Decoy", boards: 2, round: 2, where: "field", parts: { S: 2 } },
    gate: { name: "Fort gate", short: "Gate", boards: 4, round: 2, where: "gap", parts: { D: 2, M: 1 } },
    catapult: { name: "Catapult", short: "Catapult", boards: 4, round: 2, where: "tower", parts: { S: 1, D: 1 } },
    ballista: { name: "Ballista", short: "Ballista", boards: 3, round: 3, where: "tower", parts: { D: 2, M: 1 } },
    // a log with sharpened stakes through drilled holes, set across the road: raiders slow down climbing through it
    spikes: { name: "Spike barricade", short: "Spikes", boards: 3, round: 2, where: "road", parts: { D: 2 } }
  };
  const PART_WORD = { S: "curve", D: "holes", M: "routed" };

  // The fastener bin. t = seconds by hand (hammer or screwdriver); drill / brad nailer make some faster.
  // A screw needs a pilot hole in hard wood: the cordless drill makes one.
  const FASTENERS = [
    { id: "nail1", name: "Nails 1 in.", note: "Short and fast.", kind: "nail", t: 2.5, mult: () => 0.6, fault: () => "pullout" },
    { id: "nail2", name: "Nails 2 in.", note: "Fast.", kind: "nail", t: 3, mult: hard => hard ? 0.7 : 0.85, fault: hard => hard ? "split" : "pullout" },
    { id: "nail3", name: "Nails 3 in.", note: "Fast. Strong in soft wood.", kind: "nail", t: 3, mult: hard => hard ? 0.7 : 0.95, fault: hard => hard ? "split" : null },
    { id: "drywall", name: "Drywall screws", note: "Cheap and black.", kind: "screw", t: 5, mult: () => 0.62, fault: () => "snapped" },
    { id: "screw", name: "Wood screws 2½ in.", note: "Strong. Slow by hand.", kind: "screw", t: 5, mult: (hard, drill) => hard && !drill ? 0.85 : 1, fault: (hard, drill) => hard && !drill ? "nopilot" : null },
    { id: "deck", name: "Deck screws 3 in.", note: "Strongest screw. Coated.", kind: "screw", need: "deck", t: 6, mult: (hard, drill) => hard && !drill ? 0.9 : 1.05, fault: (hard, drill) => hard && !drill ? "nopilot" : null },
    { id: "glue", name: "Glue and screws", note: "Very strong. Needs clamps.", kind: "screw", need: "clamps", t: 6.5, glue: true, mult: (hard, drill) => hard && !drill ? 1.0 : 1.2, fault: (hard, drill) => hard && !drill ? "nopilot" : null },
    { id: "brad", name: "Brad nails", note: "Very fast. Thin.", kind: "brad", need: "brad", t: 0.8, mult: () => 0.75, fault: () => "pullout" },
    { id: "gbrad", name: "Glue and brads", note: "Fast and strong.", kind: "brad", need: ["brad", "clamps"], t: 2.3, glue: true, mult: () => 1.1, fault: () => null }
  ];
  function fastTime(f, has) {
    let t = f.t;
    if (f.kind === "screw" && has("drill")) t = f.glue ? 3.2 : 1.6;
    return t;
  }

  // Tool store. sec = shelf, round = in stock from, need = buy this first,
  // skill = do the step yourself this many times first (automation).
  const UPGRADES = [
    // basic hand tools: each adds its station to the shop (opens: station). In stock once that station's wave comes.
    { id: "jack", sec: "Milling", st: "jointer", opens: "jointer", name: "Jack plane", tag: "basic", price: 10, round: 1, note: "Adds a jointer station. Flatten boards by hand." },
    { id: "smooth", sec: "Milling", st: "planer", opens: "planer", name: "Smoothing plane", tag: "basic", price: 10, round: 1, note: "Adds a planer station. Plane boards by hand." },
    { id: "ripsaw", sec: "Saws", st: "rip", opens: "rip", name: "Rip saw", tag: "basic", price: 12, round: 1, note: "Adds a rip station. Cut along the grain by hand." },
    { id: "coping", sec: "Saws", st: "curve", opens: "curve", name: "Coping saw", tag: "basic", price: 12, round: 1, note: "Adds a curve station. Cut curves by hand." },
    { id: "brace", sec: "Drill and route", st: "drill", opens: "drill", name: "Brace and bit", tag: "basic", price: 12, round: 1, note: "Adds a drill station. Bore holes by hand." },
    { id: "chisel", sec: "Drill and route", st: "router", opens: "router", name: "Chisel and mallet", tag: "basic", price: 12, round: 1, note: "Adds a joint station. Cut joints by hand." },
    { id: "tape", sec: "Wood", st: "layout", opens: "layout", name: "Tape and square", tag: "basic", price: 8, round: 1, note: "Adds a layout bench. Mark boards to length." },
    { id: "broom", sec: "Dust", st: "dust", opens: "dust", name: "Broom and dustpan", tag: "basic", price: 5, round: 1, note: "Adds a dust corner. Sweep up sawdust." },
    { id: "j6", sec: "Milling", st: "jointer", name: "6 in. jointer", tag: "speed", price: 30, round: 1, note: "Flattens by itself." },
    { id: "bplaner", sec: "Milling", st: "planer", name: "Benchtop planer", tag: "speed", price: 35, round: 1, note: "Planes by itself." },
    { id: "helical", sec: "Milling", st: "planer", name: "Helical head", tag: "quality", price: 60, round: 2, need: "bplaner", note: "No tearout in hard wood." },
    { id: "j8", sec: "Milling", st: "jointer", name: "8 in. jointer", tag: "speed", price: 55, round: 3, need: "j6", note: "Even faster." },
    { id: "fplaner", sec: "Milling", st: "planer", name: "Floor planer", tag: "speed", price: 70, round: 3, need: "bplaner", note: "Fastest planing." },
    { id: "circ", sec: "Saws", st: "cross", name: "Circular saw and guide", tag: "speed", price: 30, round: 1, note: "Rips and cuts faster. You hold it." },
    { id: "mitre", sec: "Saws", st: "cross", name: "Mitre saw", tag: "speed", price: 40, round: 2, note: "Cuts by itself. Square." },
    { id: "tablesaw", sec: "Saws", st: "rip", name: "Table saw", tag: "speed", price: 50, round: 2, note: "Fast ripping. Use a push stick." },
    { id: "backsaw", sec: "Saws", st: "cross", name: "Back saw and mitre box", tag: "speed", price: 15, round: 1, note: "Faster, square hand cuts." },
    { id: "jigsaw", sec: "Saws", st: "curve", name: "Jig saw", tag: "speed", price: 30, round: 2, note: "Cuts curves fast. You hold it." },
    { id: "scroll", sec: "Saws", st: "curve", name: "Scroll saw", tag: "speed", price: 35, round: 2, note: "Curves. Runs by itself." },
    { id: "bandsaw", sec: "Saws", st: "curve", name: "Band saw", tag: "speed", price: 60, round: 3, note: "Fastest curves." },
    { id: "riving", sec: "Saws", st: "rip", name: "Riving knife and guard", tag: "safety", price: 20, round: 2, need: "tablesaw", note: "Less kickback." },
    { id: "drill", sec: "Assembly", name: "Cordless drill", tag: "speed", price: 30, round: 1, note: "Screws go in fast. Pilot holes." },
    { id: "press", sec: "Drill and route", st: "drill", name: "Drill press", tag: "speed", price: 45, round: 3, note: "Straight holes. Runs by itself." },
    { id: "router", sec: "Drill and route", st: "router", name: "Router", tag: "speed", price: 40, round: 3, note: "Routs fast. You hold it." },
    { id: "rtable", sec: "Drill and route", st: "router", name: "Router table", tag: "speed", price: 50, round: 4, need: "router", note: "Routs by itself." },
    { id: "clamps", sec: "Assembly", name: "Clamps and glue", tag: "quality", price: 25, round: 2, note: "Glue makes joints stronger." },
    { id: "deck", sec: "Assembly", name: "Box of deck screws", tag: "quality", price: 15, round: 3, note: "3 in. coated screws." },
    { id: "brad", sec: "Assembly", name: "Brad nailer", tag: "speed", price: 50, round: 3, note: "Very fast. Best with glue." },
    { id: "vac", sec: "Dust", st: "dust", name: "Shop vac", tag: "dust", price: 25, round: 1, note: "Fast clean up. Hooks to the circular saw." },
    { id: "dc", sec: "Dust", st: "dust", name: "Dust collector", tag: "dust", price: 50, round: 2, note: "Pipes to the jointer and planer." },
    { id: "cyclone", sec: "Dust", st: "dust", name: "Cyclone collector", tag: "dust", price: 80, round: 4, need: "dc", note: "All machines. Big bin." },
    { id: "meter", sec: "Wood", st: "layout", name: "Moisture meter", tag: "quality", price: 25, round: 2, note: "Shows wet boards." },
    { id: "dry", sec: "Wood", st: "layout", name: "Drying rack", tag: "quality", price: 30, round: 2, note: "Wet boards dry on stickers." },
    { id: "stop", sec: "Automation", st: "layout", name: "Stop block", tag: "auto", price: 20, round: 2, need: "mitre", skill: ["L", 3, "Mark 3 boards on the line"], note: "Mitre saw cuts to length. No marking." },
    { id: "infeed", sec: "Automation", st: "planer", name: "Planer infeed table", tag: "auto", price: 40, round: 3, need: "bplaner", skill: ["P", 6, "Plane 6 boards"], note: "Line up 3 more boards." },
    { id: "feeder", sec: "Automation", st: "rip", name: "Power feeder", tag: "auto", price: 60, round: 4, need: "tablesaw", skill: ["R", 4, "Rip 4 boards"], note: "Table saw runs by itself." },
    { id: "cnc", sec: "Automation", st: "router", name: "CNC router", tag: "auto", price: 120, round: 4, need: "rtable", skill: ["M", 5, "Rout 5 boards"], note: "Curves, holes and routing in one pass." },
    { id: "boots", sec: "Boosts", name: "Work boots", tag: "boost", price: 150, round: 1, note: "You walk 15% faster. Steel toes too." },
    { id: "sneak", sec: "Boosts", name: "Shop sneakers", tag: "boost", price: 300, round: 2, need: "boots", note: "You walk 30% faster." },
    { id: "stone", sec: "Boosts", name: "Sharpening stone", tag: "boost", price: 120, round: 1, note: "Hand tools work 20% faster." },
    { id: "tune", sec: "Boosts", name: "Tune-up kit", tag: "boost", price: 200, round: 2, note: "New blades and belts. Power tools 15% faster." },
    { id: "belt", sec: "Boosts", name: "Tool belt", tag: "boost", price: 160, round: 2, note: "Fasteners close at hand. Assembly 20% faster." },
    { id: "jig", sec: "Automation", name: "Assembly jig", tag: "auto", price: 45, round: 4, skill: ["A", 4, "Build 4 defenses"], note: "Assembly runs by itself." }
  ];
  const SECTIONS = ["Boosts", "Milling", "Saws", "Drill and route", "Assembly", "Dust", "Wood", "Automation"];

  function roundCfg(r) {
    const R = Math.min(r, 5);
    return {
      lumber: [6, 8, 10, 12, 14][R - 1] + Math.max(0, r - 5) * 2,
      time: 150,
      gaps: Math.min(5, r),
      raiders: [3, 6, 9, 12, 16][R - 1] + Math.max(0, r - 5) * 4,
      big: r >= 4 ? 0.25 + Math.min(0.25, (r - 5) * 0.03) : 0,
      wood: r === 1 ? { pine: 1 } : r === 2 ? { pine: 0.5, cedar: 0.2, oak: 0.3 } : { pine: 0.35, cedar: 0.2, oak: 0.25, maple: 0.2 },
      shapes: r === 1 ? { cup: 0.4 } : r === 2 ? { cup: 0.3, bow: 0.15 } : { cup: 0.25, bow: 0.15, twist: 0.1 },
      wet: r >= 2 ? 0.2 : 0, knot: 0.25, check: r >= 2 ? 0.15 : 0, wide: r >= 2 ? 0.3 : 0,
      news: ["Build a plank wall", "New: posts, oak, cedar, wet wood", "New: catapults and maple", "New: big raiders", "Full siege"][R - 1] || "Endless siege"
    };
  }
  function pick(weights) {
    let r = Math.random(), last = null;
    for (const k in weights) { last = k; if ((r -= weights[k]) < 0) return k; }
    return null;
  }
  function randomBoard(cfg) {
    const rnd = p => Math.random() < p;
    const knot = rnd(cfg.knot);
    return new Board({ species: pick(cfg.wood) || "pine", shape: pick(cfg.shapes), knot, knotEnd: knot && rnd(cfg.knotEnd == null ? 0.5 : cfg.knotEnd), check: rnd(cfg.check), wet: rnd(cfg.wet), wide: rnd(cfg.wide) });
  }

  // Words for failure close-ups
  const FAULTS = {
    cup: { say: "Cupped board: gaps", fix: "Joint it flat first" },
    bow: { say: "Bowed board: gaps", fix: "Joint it flat first" },
    twist: { say: "Twisted board: rocks", fix: "Joint it flat first" },
    planerCopy: { say: "Planer copied the bend", fix: "Jointer, then planer" },
    wavy: { say: "Wavy edge: gaps", fix: "Joint an edge first" },
    rough: { say: "Not planed: uneven", fix: "Plane to thickness" },
    wide: { say: "Too wide: won't fit", fix: "Rip to width" },
    offlength: { say: "Wrong length", fix: "Measure and mark" },
    cutEarly: { say: "Cut before square", fix: "Square it, then cut" },
    knot: { say: "Knot: weak spot", fix: "Cut around it" },
    check: { say: "End check: split", fix: "Cut the end off" },
    tearout: { say: "Tearout", fix: "Helical head" },
    chips: { say: "Chips pressed in", fix: "Clean up dust" },
    wet: { say: "Wet wood warped", fix: "Use dry wood" },
    split: { say: "Nail split hard wood", fix: "Screws and a drill" },
    nopilot: { say: "No pilot hole: split", fix: "Drill pilot holes" },
    pullout: { say: "Too short: pulled out", fix: "3 times the board" },
    snapped: { say: "Drywall screw snapped", fix: "Use wood screws" },
    noCurve: { say: "No curved part", fix: "Cut the curve" },
    noHoles: { say: "No bolt holes: loose", fix: "Drill the holes" },
    noRoute: { say: "Joint not routed: weak", fix: "Rout the joint" }
  };

  SD.Board = Board; SD.SPECIES = SPECIES; SD.SHAPES = SHAPES; SD.RECIPES = RECIPES;
  SD.FASTENERS = FASTENERS; SD.fastTime = fastTime; SD.UPGRADES = UPGRADES; SD.SECTIONS = SECTIONS;
  SD.PART_WORD = PART_WORD; SD.roundCfg = roundCfg; SD.randomBoard = randomBoard; SD.FAULTS = FAULTS;
})();
