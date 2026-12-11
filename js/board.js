// Boards, quality, fasteners, recipes, upgrades and round settings.
(function () {
  const I = SD.Iso;
  let nextId = 1;
  const ROUGH = "#8f7a5c", MILLED = { pine: "#ecc98f", oak: "#c79458" };

  class Board {
    constructor(o) {
      Object.assign(this, { id: nextId++, species: "pine", cup: false, knot: false, knotEnd: false, wet: false, wide: false,
        steps: [], markErr: -1, tearout: false, ruined: false, wobble: 0 }, o || {});
    }
    has(s) { return this.steps.includes(s); }
    get flat() { return this.has("J"); }
    needed() { return this.wide ? ["J", "P", "R", "L", "C"] : ["J", "P", "L", "C"]; }
    progress() { const n = this.needed(); return n.filter(s => this.has(s)).length / n.length; }
    color() {
      let c = I.mix(ROUGH, MILLED[this.species], this.progress());
      if (this.wet) c = I.mix(c, "#6f7a82", 0.28);
      return c;
    }
    // Quality 0..100 and the faults behind it, worst first
    evaluate() {
      const f = [], st = this.steps, at = s => st.indexOf(s);
      const add = (k, p) => f.push({ k, p });
      const J = at("J"), P = at("P"), R = at("R"), C = at("C"), L = at("L");
      if (this.cup) {
        if (J < 0) add(P >= 0 ? "planerCopy" : "cup", 30);
        else if (P >= 0 && P < J) add("planerCopy", 10);
      } else if (J < 0) add("wavy", 12);
      if (P < 0) add("rough", 20);
      if (this.wide && R < 0) add("wide", 15);
      if (R >= 0 && (J < 0 || R < J)) add("wavy", 10);
      if (C < 0) add("offlength", 15);
      else {
        const sq = Math.max(J, P, this.wide ? R : -1);
        if (C < sq || J < 0 || P < 0) add("cutEarly", 10);
        if (L < 0 || L > C) add("offlength", 10);
        else if (this.markErr === 2) add("offlength", 12);
        else if (this.markErr === 1) add("", 4);
      }
      if (this.knot && !(this.knotEnd && C >= 0)) add("knot", 15);
      if (this.tearout) add("tearout", 10);
      let q = 100 - f.reduce((a, b) => a + b.p, 0);
      q = Math.max(5, Math.min(100, q));
      f.sort((a, b) => b.p - a.p);
      return { q, faults: f.filter(x => x.k) };
    }
  }

  const RECIPES = {
    wall: { name: "Plank wall", boards: 3, round: 1 },
    post: { name: "Braced post", boards: 2, round: 2 },
    catapult: { name: "Catapult", boards: 4, round: 3 }
  };

  const FASTENERS = [
    { id: "nail3", name: "Nails 3 in.", note: "Fast. Can split hard wood.", mult: sp => sp === "oak" ? 0.7 : 0.92, fault: sp => sp === "oak" ? "split" : null, screw: false },
    { id: "nail1", name: "Nails 1 in.", note: "Short and fast.", mult: () => 0.6, fault: () => "pullout", screw: false },
    { id: "screw", name: "Wood screws 2\u00bd in.", note: "Strong. Slow without a drill.", mult: () => 1, fault: () => null, screw: true },
    { id: "drywall", name: "Drywall screws", note: "Cheap and black.", mult: () => 0.62, fault: () => "snapped", screw: true }
  ];

  const UPGRADES = [
    { id: "j6", name: "6 in. jointer", tag: "speed", price: 30, round: 1, note: "Runs by itself. Faster." },
    { id: "bplaner", name: "Benchtop planer", tag: "speed", price: 35, round: 1, note: "Runs by itself. Faster." },
    { id: "drill", name: "Cordless drill", tag: "speed", price: 30, round: 1, note: "Screws go in fast." },
    { id: "meter", name: "Moisture meter", tag: "quality", price: 25, round: 2, note: "Shows wet boards." },
    { id: "helical", name: "Helical head", tag: "quality", price: 60, round: 2, need: "bplaner", note: "No tearout. Quieter." },
    { id: "brad", name: "Brad nailer and clamps", tag: "speed", price: 60, round: 2, note: "Fast assembly." },
    { id: "j8", name: "8 in. jointer", tag: "speed", price: 55, round: 3, need: "j6", note: "Even faster jointing." },
    { id: "fplaner", name: "Floor planer", tag: "speed", price: 70, round: 3, need: "bplaner", note: "Fastest planing." },
    { id: "cart", name: "Lumber cart", tag: "waste", price: 40, round: 3, note: "Two more boards each round." }
  ];

  function roundCfg(r) {
    const R = Math.min(r, 5);
    return {
      lumber: [6, 8, 10, 12, 14][R - 1] + Math.max(0, r - 5) * 2,
      time: r === 1 ? 150 : 150,
      gaps: Math.min(5, r),
      raiders: [3, 6, 9, 12, 16][R - 1] + Math.max(0, r - 5) * 4,
      big: r >= 4 ? 0.25 + Math.min(0.25, (r - 5) * 0.03) : 0,
      oak: r >= 2 ? 0.4 : 0, wet: r >= 2 ? 0.2 : 0, cup: 0.4, knot: 0.25, wide: 0.3,
      news: ["Build a plank wall", "New: braced posts, oak and wet wood", "New: catapults", "New: big raiders", "Full siege"][R - 1] || "Endless siege"
    };
  }
  function randomBoard(cfg) {
    const rnd = p => Math.random() < p;
    const knot = rnd(cfg.knot);
    return new Board({ species: rnd(cfg.oak) ? "oak" : "pine", cup: rnd(cfg.cup), knot, knotEnd: knot && rnd(0.5), wet: rnd(cfg.wet), wide: rnd(cfg.wide) });
  }

  // Words and pictures for failure close-ups
  const FAULTS = {
    cup: { say: "Cupped board: gaps", fix: "Joint it flat first" },
    planerCopy: { say: "Planer copied the cup", fix: "Jointer, then planer" },
    wavy: { say: "Wavy edge: gaps", fix: "Joint an edge first" },
    rough: { say: "Not planed: uneven", fix: "Plane to thickness" },
    wide: { say: "Too wide: won't fit", fix: "Rip to width" },
    offlength: { say: "Wrong length", fix: "Measure and mark" },
    cutEarly: { say: "Cut before square", fix: "Square it, then cut" },
    knot: { say: "Knot: weak spot", fix: "Cut around it" },
    tearout: { say: "Tearout", fix: "Helical head" },
    wet: { say: "Wet wood warped", fix: "Use dry wood" },
    split: { say: "No pilot hole: split", fix: "Drill first, or screws" },
    pullout: { say: "Nail too short", fix: "3 times the board" },
    snapped: { say: "Drywall screw snapped", fix: "Use wood screws" }
  };

  SD.Board = Board; SD.RECIPES = RECIPES; SD.FASTENERS = FASTENERS; SD.UPGRADES = UPGRADES;
  SD.roundCfg = roundCfg; SD.randomBoard = randomBoard; SD.FAULTS = FAULTS;
})();
