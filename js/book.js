// The book: badges, the tool book (one plain fact per tool) and the fixes you have seen.
(function () {
  const $ = id => document.getElementById(id);

  // Tools you start with (crosscut saw, hammer, safety gear), then every store tool, the basic hand tools first. fact: one short, true thing to know.
  const START = [
    { id: "_cross", name: "Crosscut saw", pic: () => SD.Art.STATIONS.cross("hand"), fact: "Its teeth are like little knives. Crosscut saws cut across the grain." },
    { id: "_hammer", name: "Hammer and nails", pic: () => SD.Art.STATIONS.assembly("hand"), fact: "A nail should be about 3 times as long as the board it goes through." },
    { id: "_gear", name: "Safety gear", pic: () => SD.Art.STATIONS.safety(), fact: "Glasses for every power tool, ear muffs for loud ones, a push stick on the table saw." }
  ];
  const FACTS = {
    jack: "A long hand plane. Its length rides over the low spots, so it flattens a board.",
    smooth: "A short plane for the last thin shavings. Plane with the grain to stop tearout.",
    ripsaw: "Its teeth are like little chisels. Rip saws cut along the grain.",
    tape: "Measure twice, cut once. The square makes your line 90 degrees to the edge.",
    coping: "A thin blade in a frame for tight curves. The teeth point toward the handle.",
    brace: "Turn the handle in a circle to drill. People used it for hundreds of years.",
    chisel: "Keep the bevel facing the waste. Hit the chisel with a mallet, not a hammer.",
    broom: "Sawdust on the floor is slippery, and chips can get pressed into your boards.",
    boots: "Wear closed shoes in the shop. Steel toes guard your feet from dropped boards.",
    sneak: "Good grip matters: sawdust on the floor is slippery. Sweep it up.",
    stone: "A sharp tool is a safe tool. A dull one needs more force and slips.",
    tune: "Change dull blades and loose belts. A tuned machine cuts cleaner and faster.",
    belt: "Keep fasteners and tools close by, so you are not walking back and forth.",
    j6: "A jointer makes one face flat and one edge square. Always joint before you plane.",
    j8: "A wider jointer can flatten wider boards in one pass.",
    bplaner: "A planer makes the second face parallel to the first. It copies any bend, so joint first.",
    helical: "Many small square cutters at an angle. They slice hard wood without tearing it.",
    fplaner: "A big planer with a heavy motor. It can take more wood off in one pass.",
    circ: "Let the blade reach full speed before it touches the wood. Clamp a guide for a straight cut.",
    backsaw: "A stiff back keeps the thin blade straight. The mitre box holds the angle.",
    mitre: "A mitre saw cuts across boards fast and square, or at an angle.",
    tablesaw: "Keep the jointed edge against the fence. Use a push stick when your hand gets close.",
    riving: "A riving knife stops the cut from closing on the blade. That is what causes kickback.",
    jigsaw: "A short blade that moves up and down. Good for curves in the middle of a board.",
    scroll: "A very thin blade for small, tight curves. It runs slow and safe.",
    bandsaw: "A long loop of blade. It cuts curves and thick wood fast.",
    press: "A drill press drills straight down every time, at the depth you set.",
    router: "A router spins a bit very fast to cut grooves and joints. Feed it against the spin.",
    rtable: "A router fixed under a table. You move the wood, not the router.",
    cnc: "A computer moves the router. You draw the part, the machine cuts it.",
    drill: "A cordless drill drives screws and drills pilot holes, so hard wood does not split.",
    clamps: "Glue is often stronger than the wood. Clamps hold the joint tight while it dries.",
    deck: "Coated screws for outside. They do not rust in the rain.",
    brad: "A brad nailer shoots thin nails. They hold parts while the glue dries.",
    vac: "A shop vac catches dust right at the tool, before it gets in the air.",
    dc: "A dust collector moves lots of air through pipes to catch chips from big machines.",
    cyclone: "A cyclone spins the dust so the heavy chips drop into a bin before the filter.",
    meter: "Wood for inside should be about 6 to 8 percent water. Wet wood shrinks and warps.",
    dry: "Stickers are thin sticks between boards, so air can dry both sides.",
    cart: "Moving lumber on a cart is faster and kinder to your back.",
    stop: "A stop block clamps to the fence. Every board comes out the same length, no marking.",
    infeed: "An infeed table holds long boards level, so the planer does not snipe the ends.",
    feeder: "A power feeder pushes the board past the blade, so your hands stay away.",
    jig: "A jig holds parts in the right place, so every build comes out the same."
  };

  const TOWER_WORDS = {
    catapult: "Throws rocks far, but slowly. Put another catapult on the same spot to level it up. Level 3 rocks leave craters that slow raiders. At Level 4 you pick one upgrade, and Level 5 makes it better.",
    ballista: "Shoots bolts quickly, but not as far. Put another ballista on the same spot to level it up. Level 3 bolts hit two raiders. At Level 4 you pick one upgrade, and Level 5 makes it better."
  };
  let tab = "badges";
  function open(G, onClose) {
    tab = "badges"; render(G);
    $("ovBook").classList.add("on");
    const close = () => { $("ovBook").classList.remove("on"); SD.UI.setKeys(prev); onClose && onClose(); };
    const prev = SD.UI.getKeys();
    $("bookClose").onclick = close;
    SD.UI.setKeys(e => { if (e.key === "Escape" || e.key.toLowerCase() === "b") { close(); return true; } return true; });
  }
  function render(G) {
    const body = $("bookBody");
    const nB = G.badges.length, nT = START.length + G.upgrades.length, nF = Object.keys(G.seen).filter(k => SD.FAULTS[k]).length;
    body.innerHTML = `<div class="tabs">
      <button data-t="badges" class="${tab === "badges" ? "on" : ""}">Badges ${nB}/${SD.Hook.BADGES.length}</button>
      <button data-t="tools" class="${tab === "tools" ? "on" : ""}">Tools ${nT}/${START.length + SD.UPGRADES.length}</button>
      <button data-t="fixes" class="${tab === "fixes" ? "on" : ""}">Fixes ${nF}/${Object.keys(SD.FAULTS).length}</button>
      <button data-t="towers" class="${tab === "towers" ? "on" : ""}">Tower upgrades</button></div>`;
    body.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { tab = b.dataset.t; render(G); });
    const grid = document.createElement("div"); grid.className = "bookGrid";
    if (tab === "badges") for (const b of SD.Hook.BADGES) {
      const got = G.badges.includes(b.id), d = document.createElement("div"); d.className = "entry" + (got ? "" : " locked");
      const cv = document.createElement("canvas"); cv.width = 64; cv.height = 64; const c = cv.getContext("2d"); c.scale(2, 2); SD.Hook.medal(c, 16, 18, "badge", !got);
      d.appendChild(cv); d.insertAdjacentHTML("beforeend", `<b>${got ? b.name : "?"}</b><small>${b.how}</small>`); grid.appendChild(d);
    }
    if (tab === "tools") {
      const list = START.map(t => ({ ...t, got: true })).concat(SD.UPGRADES.map(u => ({ id: u.id, name: u.name, got: G.has(u.id), fact: FACTS[u.id] || u.note, u })));
      for (const t of list) {
        const d = document.createElement("div"); d.className = "entry wide" + (t.got ? "" : " locked");
        const cv = t.u ? SD.UI.upgPic(t.u) : SD.UI.spritePic(t.pic());
        d.appendChild(cv); d.insertAdjacentHTML("beforeend", `<b>${t.got ? t.name : t.name + " (not yet)"}</b><small>${t.got ? t.fact : "Buy it in the store to learn about it."}</small>`); grid.appendChild(d);
      }
    }
    if (tab === "fixes") {
      const kinds = Object.keys(SD.FAULTS);
      for (const k of kinds) {
        const got = !!G.seen[k], d = document.createElement("div"); d.className = "entry fix" + (got ? "" : " locked");
        if (got) { const cv = document.createElement("canvas"); cv.width = 300; cv.height = 146; SD.Closeup.card(cv.getContext("2d"), k, 300, 146); d.appendChild(cv); }
        else d.insertAdjacentHTML("beforeend", `<div class="blank">?</div><small>Not seen yet</small>`);
        grid.appendChild(d);
      }
    }
    // Towers: Levels 1 to 3, then the three Level 4 paths. Point at (or tap) a path to read what it does.
    if (tab === "towers") for (const kind of ["catapult", "ballista"]) {
      const R = SD.RECIPES[kind], open = G.level >= R.round, d = document.createElement("div"); d.className = "entry tower" + (open ? "" : " locked");
      d.appendChild(SD.towerPic(kind));
      d.insertAdjacentHTML("beforeend", `<b>${R.name}${open ? "" : " (Level " + R.round + ")"}</b><small>${TOWER_WORDS[kind]}</small>
        <div class="paths">${SD.TOWER_PATHS[kind].map((p, i) => `<button class="pathChip" style="background:${p.col}" data-tip="${p.more}"><span>${i + 1}</span>${p.name}</button>`).join("")}</div>
        <small class="dim">Point at or tap an upgrade to read about it</small>`);
      grid.appendChild(d);
    }
    body.appendChild(grid);
  }

  SD.Book = { open, START, FACTS };
})();
