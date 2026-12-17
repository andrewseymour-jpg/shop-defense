// DOM overlays: fastener pick, round summary, upgrade shop.
(function () {
  const $ = id => document.getElementById(id);
  let keyHandler = null;
  function setKeys(fn) { keyHandler = fn; }
  function onKey(e) { if (keyHandler) return keyHandler(e); return false; }

  function pic(w, h, fn) {
    const cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2;
    const c = cv.getContext("2d"); c.scale(2, 2); fn(c, w, h); return cv;
  }
  function fastPic(f) {
    return pic(150, 96, (c) => {
      c.fillStyle = "#f6ead2"; c.fillRect(0, 0, 150, 96);
      const id = f.id, metal = id === "drywall" ? "#2b2b2b" : id === "deck" ? "#6f8a5a" : f.kind === "screw" ? "#c9a227" : "#8c959b";
      const len = { nail1: 22, nail2: 44, nail3: 62, brad: 30, gbrad: 30, deck: 66 }[id] || 56, x0 = 75 - len / 2 - 8;
      const n = f.glue ? 2 : 3, thin = f.kind === "brad";
      for (let k = 0; k < n; k++) {
        const y = 26 + k * 22;
        c.fillStyle = metal; if (!thin) c.fillRect(x0, y - 6, 5, 12);
        c.fillRect(x0 + 5, y - (thin ? 1 : 2), len, thin ? 2 : 4);
        c.beginPath(); c.moveTo(x0 + 5 + len, y - 2); c.lineTo(x0 + 13 + len, y); c.lineTo(x0 + 5 + len, y + 2); c.fill();
        if (f.kind === "screw") { c.strokeStyle = metal; c.lineWidth = 1.5; for (let i = 8; i < len; i += 5) { c.beginPath(); c.moveTo(x0 + 5 + i, y - 4); c.lineTo(x0 + 8 + i, y + 4); c.stroke(); } }
      }
      if (f.glue) { c.fillStyle = "#f2f2f2"; c.strokeStyle = "#555"; c.lineWidth = 1.5; SD.Art.rr(c, 104, 58, 26, 32, 5); c.strokeRect(104, 58, 26, 32); c.fillStyle = "#f2b632"; c.fillRect(112, 50, 10, 9); }
    });
  }
  // Crop a sprite canvas to what is drawn on it (cached)
  const trimmed = new WeakMap();
  function trim(cv) {
    if (trimmed.has(cv)) return trimmed.get(cv);
    const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
    let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const r = x1 > x0 ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } : { x: 0, y: 0, w: cv.width, h: cv.height };
    trimmed.set(cv, r); return r;
  }
  function fit(c, cv) {
    const r = trim(cv), k = Math.min(136 / r.w, 86 / r.h, 1.6);
    c.drawImage(cv, r.x, r.y, r.w, r.h, 75 - r.w * k / 2, 48 - r.h * k / 2, r.w * k, r.h * k);
  }
  // Any cached station sprite, fitted into a card picture
  function spritePic(sp) {
    return pic(150, 96, (c) => {
      c.fillStyle = "#eef3f6"; c.fillRect(0, 0, 150, 96);
      fit(c, sp.cv);
    });
  }
  // A look (shirt, apron, hat, flag) shown on a little person or flag
  function lookPic(l) {
    return pic(150, 96, (c) => {
      c.fillStyle = "#fbf3e2"; c.fillRect(0, 0, 150, 96);
      const on = Object.assign({}, ...["shirt", "apron", "hat"].map(k => ({ [k]: SD.Hook.look(k) })));
      on[l.kind] = l;
      if (l.kind === "flag") { c.fillStyle = "#8a6440"; c.fillRect(40, 84, 70, 8); SD.Art.flag(c, 62, 86, l.col, 0.6); return; }
      c.save(); c.translate(75, 90); c.scale(1.1, 1.1);
      SD.Art.person(c, 0, 0, { face: 1, shirt: on.shirt.col, apron: on.apron.col, hat: on.hat.id, hatCol: on.hat.col });
      c.restore();
    });
  }
  // outlined path helper for the store pictures
  function blob(c, pts, fill, lw) {
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    c.fillStyle = fill; c.fill(); c.strokeStyle = "#2a1a10"; c.lineWidth = lw || 2.5; c.lineJoin = "round"; c.stroke();
  }
  // Helical cutterhead on its own: a steel drum with small square carbide inserts in staggered rows that wind around it,
  // each one turned a little to the cut, shafts and bearings at the ends, a drive pulley on the right
  function helicalHead(c) {
    const x0 = 28, x1 = 122, cy = 48, R = 20;
    c.lineJoin = "round"; c.strokeStyle = "#2a1a10";
    // shafts, bearings, pulley
    c.fillStyle = "#9aa7ad"; c.lineWidth = 2.5; c.fillRect(10, cy - 5, 18, 10); c.strokeRect(10, cy - 5, 18, 10); c.fillRect(122, cy - 5, 20, 10); c.strokeRect(122, cy - 5, 20, 10);
    c.fillStyle = "#555"; SD.Art.rr(c, 14, cy - 10, 8, 20, 3); c.strokeRect(14, cy - 10, 8, 20);
    c.fillStyle = "#3a3f44"; SD.Art.rr(c, 130, cy - 13, 12, 26, 3); c.strokeRect(130, cy - 13, 12, 26);
    c.strokeStyle = "#777"; c.lineWidth = 1.5; for (let y = cy - 9; y <= cy + 9; y += 4.5) { c.beginPath(); c.moveTo(131, y); c.lineTo(141, y); c.stroke(); }
    // the drum, shaded round
    const g = c.createLinearGradient(0, cy - R, 0, cy + R);
    g.addColorStop(0, "#7e8a91"); g.addColorStop(0.3, "#e3e9ec"); g.addColorStop(0.55, "#b4bfc5"); g.addColorStop(1, "#5d6870");
    c.fillStyle = g; c.strokeStyle = "#2a1a10"; c.lineWidth = 3; c.beginPath(); c.roundRect(x0, cy - R, x1 - x0, R * 2, 4); c.fill(); c.stroke();
    // inserts: rows wind round the drum; only the ones on the front half show, squashed near the top and bottom
    const rows = 6, step = 9;
    for (let r = 0; r < rows; r++) for (let x = x0 + 6; x < x1 - 4; x += step) {
      const a = (x - x0) * 0.055 + r * Math.PI * 2 / rows + ((x - x0) / step % 2) * 0.25;
      const ca = Math.cos(a); if (ca < 0.18) continue;
      const y = cy - Math.sin(a) * (R - 3), h = 6 * ca, w = 6;
      c.save(); c.translate(x, y); c.transform(1, 0, -0.25, 1, 0, 0);
      c.fillStyle = ca > 0.7 ? "#4f565c" : "#3b4146"; c.fillRect(-w / 2, -h / 2, w, h);
      c.strokeStyle = "#1c1f22"; c.lineWidth = 1; c.strokeRect(-w / 2, -h / 2, w, h);
      if (ca > 0.55) { c.fillStyle = "#c9d3d8"; c.fillRect(-w / 2 + 1, -h / 2 + 0.6, w - 2, 1); }
      c.fillStyle = "#9aa7ad"; c.beginPath(); c.arc(0, 0, 0.9, 0, 7); c.fill();      // the little screw
      c.restore();
    }
    // a soft shine line along the drum
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + 4, cy - R + 6); c.lineTo(x1 - 4, cy - R + 6); c.stroke();
    // one insert drawn big, to show its shape
    c.save(); c.translate(64, 84); c.rotate(-0.2); c.fillStyle = "#4f565c"; c.strokeStyle = "#1c1f22"; c.lineWidth = 2; c.beginPath(); c.roundRect(-7, -7, 14, 14, 2); c.fill(); c.stroke();
    c.fillStyle = "#9aa7ad"; c.beginPath(); c.arc(0, 0, 2.5, 0, 7); c.fill(); c.restore();
    c.strokeStyle = "#2a1a10"; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(72, 78); c.lineTo(80, 64); c.stroke(); c.setLineDash([]);
  }
  // One-handed bar clamp (yellow and black): a steel bar, a fixed jaw on the end, a sliding head with a pistol grip
  // and a trigger you squeeze to close it, soft black pads on both jaws
  function quickClamp(c) {
    const Y = "#f6c419", K = "#2b2b2b";
    // bar
    c.fillStyle = "#b9c3c8"; c.strokeStyle = "#2a1a10"; c.lineWidth = 2.5; c.fillRect(8, 22, 120, 8); c.strokeRect(8, 22, 120, 8);
    c.fillStyle = "#e3e9ec"; c.fillRect(10, 23.5, 116, 2);
    // fixed jaw at the far end
    blob(c, [[110, 18], [126, 18], [126, 60], [118, 66], [110, 60]], Y);
    blob(c, [[104, 46], [110, 46], [110, 68], [104, 68]], K);                                           // pad
    // sliding head with the pistol grip
    blob(c, [[34, 16], [58, 16], [60, 34], [60, 62], [52, 68], [44, 62], [44, 34]], Y);
    blob(c, [[60, 46], [66, 46], [66, 68], [60, 68]], K);                                               // pad
    blob(c, [[22, 30], [44, 30], [44, 46], [36, 86], [20, 86], [16, 80], [24, 46]], K);                  // grip
    c.strokeStyle = "#555"; c.lineWidth = 1.5; for (let y = 54; y < 82; y += 6) { c.beginPath(); c.moveTo(22 + (y - 54) * -0.1, y); c.lineTo(34 - (y - 54) * 0.05, y); c.stroke(); }
    blob(c, [[44, 40], [50, 42], [50, 52], [44, 80], [38, 80], [40, 60]], Y);                            // trigger
    blob(c, [[26, 14], [34, 12], [36, 22], [28, 22]], K, 2);                                             // release lever
    // a board held in the jaws
    c.fillStyle = "#d9b27a"; c.strokeStyle = "#2a1a10"; c.lineWidth = 2; c.fillRect(66, 50, 38, 16); c.strokeRect(66, 50, 38, 16);
    c.strokeStyle = "#b98a55"; c.lineWidth = 1; c.beginPath(); c.moveTo(68, 56); c.quadraticCurveTo(85, 53, 102, 57); c.moveTo(68, 61); c.quadraticCurveTo(85, 64, 102, 60); c.stroke();
  }
  function upgPic(u) {
    const A = SD.Art.STATIONS;
    const map = { jack: () => A.jointer("hand"), smooth: () => A.planer("hand"), ripsaw: () => A.rip("hand"), coping: () => A.curve("coping"),
      brace: () => A.drill("brace"), chisel: () => A.router("chisel"), tape: () => A.layout(), broom: () => A.dust("broom"), j6: () => A.jointer("j6"), j8: () => A.jointer("j8"), bplaner: () => A.planer("bench"),
      fplaner: () => A.planer("floor"), jig: () => A.assembly("handJ"),
      circ: () => A.rip("circ"), tablesaw: () => A.tablesaw(""), riving: () => A.tablesaw("g"), feeder: () => A.tablesaw("gf"),
      mitre: () => A.mitre(""), stop: () => A.mitre("S"), infeed: () => A.planer("benchQ"),
      backsaw: () => A.cross("hand"), jigsaw: () => A.curve("jig"), scroll: () => A.curve("scroll"), bandsaw: () => A.curve("band"),
      press: () => A.drill("press"), router: () => A.router("router"), rtable: () => A.router("table"), cnc: () => A.router("cnc"),
      vac: () => A.dust("vac"), dc: () => A.dust("dc"), cyclone: () => A.dust("cyclone"), dry: () => A.dry() };
    return pic(150, 96, (c) => {
      c.fillStyle = "#eef3f6"; c.fillRect(0, 0, 150, 96);
      if (map[u.id]) fit(c, map[u.id]().cv);
      else if (u.id === "boots" || u.id === "sneak") {
        const col = u.id === "boots" ? "#7a4e2c" : "#3c8dd6", sole = u.id === "boots" ? "#3b2a1e" : "#fff";
        for (const dx of [0, 40]) { c.save(); c.translate(38 + dx, 20 + dx * 0.3); c.fillStyle = col; c.strokeStyle = "#3b2a1e"; c.lineWidth = 2.5;
          c.beginPath(); c.moveTo(4, 0); c.lineTo(26, 0); c.lineTo(28, 34); c.quadraticCurveTo(52, 36, 54, 50); c.lineTo(2, 50); c.closePath(); c.fill(); c.stroke();
          c.fillStyle = sole; c.fillRect(2, 48, 52, 7); c.strokeRect(2, 48, 52, 7); c.restore(); }
      }
      else if (u.id === "stone") { c.fillStyle = "#6f7a82"; SD.Art.rr(c, 30, 50, 90, 22, 5); c.fillStyle = "#9aa4ab"; SD.Art.rr(c, 30, 44, 90, 14, 5); c.save(); c.translate(75, 40); c.rotate(-0.3); c.fillStyle = "#c9862b"; c.fillRect(-46, -5, 40, 10); c.fillStyle = "#d0d8dd"; c.fillRect(-6, -6, 46, 12); c.restore(); }
      else if (u.id === "tune") { c.save(); c.translate(75, 48); c.rotate(-0.6); c.fillStyle = "#9aa4ab"; c.fillRect(-36, -6, 58, 12); c.beginPath(); c.arc(28, 0, 14, 0, 7); c.fill(); c.fillStyle = "#eef3f6"; c.fillRect(26, -5, 18, 10); c.restore(); c.fillStyle = "#d9483b"; c.beginPath(); c.arc(40, 70, 12, 0, 7); c.fill(); }
      else if (u.id === "belt") { c.fillStyle = "#7a4e2c"; c.fillRect(14, 36, 122, 14); c.fillStyle = "#a8743f"; SD.Art.rr(c, 30, 44, 30, 32, 5); SD.Art.rr(c, 90, 44, 30, 32, 5); c.fillStyle = "#c9c9c9"; c.fillRect(66, 30, 12, 26); c.fillStyle = "#333"; c.fillRect(38, 34, 4, 14); c.fillRect(98, 30, 3, 16); }
      else if (u.id === "meter") { c.fillStyle = "#f2c400"; SD.Art.rr(c, 55, 16, 40, 64, 8); c.fillStyle = "#cfe8d5"; c.fillRect(62, 24, 26, 18); c.fillStyle = "#3c8dd6"; c.beginPath(); c.arc(75, 60, 7, 0, 7); c.fill(); c.fillStyle = "#333"; c.fillRect(66, 6, 3, 12); c.fillRect(81, 6, 3, 12); }
      else if (u.id === "drill" || u.id === "brad") {
        const body = u.id === "drill" ? "#f2b632" : "#2b8a4a";
        c.lineJoin = "round"; c.strokeStyle = "#2a1a10"; c.lineWidth = 3;
        c.fillStyle = body; c.beginPath(); c.roundRect(40, 24, 58, 22, 8); c.fill(); c.stroke();
        c.fillStyle = "#333"; c.beginPath(); c.roundRect(60, 44, 16, 30, 5); c.fill(); c.stroke();
        c.fillStyle = body; c.beginPath(); c.roundRect(54, 70, 30, 12, 4); c.fill(); c.stroke();
        if (u.id === "drill") { c.fillStyle = "#555"; c.fillRect(98, 30, 12, 10); c.strokeRect(98, 30, 12, 10); c.fillStyle = "#c0c0c0"; c.fillRect(110, 33, 18, 4); }
        else { c.fillStyle = "#555"; c.fillRect(28, 24, 12, 34); c.strokeRect(28, 24, 12, 34); c.fillStyle = "#c0c0c0"; c.fillRect(84, 48, 22, 6); }
      }
      else if (u.id === "cart") { c.fillStyle = "#c0392b"; c.fillRect(30, 50, 90, 10); c.fillStyle = "#8f7a5c"; for (let i = 0; i < 4; i++) c.fillRect(34, 26 + i * 6, 82, 5); c.fillStyle = "#333"; [42, 108].forEach(x => { c.beginPath(); c.arc(x, 66, 8, 0, 7); c.fill(); }); }
      else if (u.id === "clamps") quickClamp(c);
      else if (u.id === "helical") helicalHead(c);
      else if (u.id === "deck") { const f = SD.FASTENERS.find(x => x.id === "deck"); c.drawImage(fastPic(f), 0, 0, 150, 96); }
    });
  }

  function card(key, picCv, title, note, extra, cls) {
    const b = document.createElement("button"); b.className = "card " + (cls || "");
    b.innerHTML = `<span class="key">${key}</span>`; b.appendChild(picCv);
    const t = document.createElement("b"); t.textContent = title; b.appendChild(t);
    const s = document.createElement("small"); s.textContent = note; b.appendChild(s);
    if (extra) b.insertAdjacentHTML("beforeend", extra);
    return b;
  }
  function show(id, on) { $(id).classList.toggle("on", on); }

  // Fastener pick: the round timer keeps running
  function fastener(onPick) {
    const box = $("fastCards"); box.innerHTML = "";
    const has = id => SD.G.has(id);
    const list = SD.FASTENERS.filter(f => !f.need || [].concat(f.need).every(has));
    list.forEach((f, i) => {
      const t = SD.fastTime(f, has);
      const b = card(i + 1, fastPic(f), f.name, f.note, `<div class="dim" style="font-size:12px">${t < 2 ? "Fast" : t < 4 ? "Medium" : "Slow"}</div>`, "small");
      b.onclick = () => done(i); box.appendChild(b);
    });
    $("fastNote").textContent = "Press 1 to " + list.length;
    show("ovFast", true);
    function done(i) { show("ovFast", false); setKeys(null); onPick(list[i]); }
    setKeys(e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= list.length) { done(n - 1); return true; } return false; });
  }

  function summary(d, onNext) {
    const s = $("sumBody");
    const stars = [0, 1, 2].map(i => `<span class="${i < d.stars ? "pop" : "off"}" style="animation-delay:${0.25 + i * 0.3}s">★</span>`).join("");
    const dl = d.daily ? `<div class="daily ${d.daily.done ? "done" : ""}"><b>Daily challenge</b> ${d.daily.text}: ${d.daily.done ? "done! +" + d.daily.coins : d.daily.n + " / " + d.daily.of}</div>` : "";
    const goal = d.goal ? `<div class="goal ${d.goal.pass ? "pass" : "fail"}"><b>Level goal</b>
        <div><span>Average stars</span><b>${d.goal.avgS} / ${d.goal.needS}</b></div>
        <div><span>Average board quality</span><b>${d.goal.avgQ} / ${d.goal.needQ}</b></div></div>` : "";
    s.innerHTML = `<h2>${d.title}</h2>
      <div class="stars">${stars}</div>
      <div class="lines">${d.lines.map(l => `<div><span>${l[0]}</span><b>${l[1]}</b></div>`).join("")}</div>
      ${goal}${dl}<div class="dim">${d.note || ""}</div>
      <div class="row"><button class="big" id="sumNext">${d.lost ? "Try again" : "To the shop"}</button></div>`;
    show("ovSum", true);
    const go = () => { show("ovSum", false); setKeys(null); onNext(); };
    $("sumNext").onclick = go; setKeys(e => { if (e.key === "Enter" || e.key === " ") { go(); return true; } return false; });
    setTimeout(() => $("sumNext") && $("sumNext").focus(), 50);
  }

  function shop(G, onStart) {
    const body = $("shopBody");
    const name = id => SD.UPGRADES.find(x => x.id === id).name;
    function status(u) {
      if (G.has(u.id)) return { cls: "own", price: "Owned" };
      if (u.need && !G.has(u.need)) return { cls: "own", price: "Needs " + name(u.need) };
      if (u.skill && G.mastery[u.skill[0]] < u.skill[1]) return { cls: "own", price: u.skill[2] + ": " + Math.min(G.mastery[u.skill[0]], u.skill[1]) + "/" + u.skill[1], small: true };
      return { cls: G.coins < u.price ? "poor" : "", price: u.price, ok: true };
    }
    function render() {
      const next = G.level, wc = SD.Siege.waveCfg(G.level, G.wave);
      // in stock from its level, once its station is in the shop
      const list = SD.UPGRADES.filter(u => u.round <= next && (!SD.stockOk || SD.stockOk(u)));
      const lv = G.level <= 5 ? "Level " + G.level + ": " + wc.scen.name + ", Wave " + G.wave : "Endless: " + wc.scen.name + ", Wave " + G.wave;
      body.innerHTML = `<div class="row" style="justify-content:space-between;margin:0"><h2 style="margin:0">Tool store</h2><div class="row shopBtns" style="margin:0;gap:8px"><button class="big alt" id="shopHome">Home</button><button class="big alt" id="shopBook">Shop book</button><button class="big alt" id="shopFort">View fort</button><button class="big" id="shopGo">Start wave</button></div></div>
        <div class="dim" style="text-align:left;margin-top:6px">Coins: <b style="color:#3b2a1e">${G.coins}</b>. Next: ${lv}. ${wc.scen.note}</div>`;
      // new basic tools this wave: each adds a station to the shop
      const fresh = list.filter(u => u.opens && SD.stockNew && SD.stockNew(u));
      if (fresh.length) body.insertAdjacentHTML("beforeend", `<div class="daily"><b>New tools in stock</b> ${fresh.map(u => u.name).join(", ")}. Each one adds a station to your shop.</div>`);
      const dd = SD.Hook.daily();
      if (dd) body.insertAdjacentHTML("beforeend", `<div class="daily ${G.daily.done ? "done" : ""}"><b>Daily challenge</b> ${dd.text}: ${G.daily.done ? "done!" : Math.min(G.daily.n, dd.n) + " / " + dd.n + " (+" + SD.Hook.DAILY_COINS + " coins)"}${G.days.run > 1 ? '<span class="run">Day ' + G.days.run + " in a row</span>" : ""}</div>`);
      for (const sec of SD.SECTIONS) {
        const items = list.filter(u => u.sec === sec);
        if (!items.length) continue;
        const h = document.createElement("h3"); h.className = "shelf"; h.textContent = sec; body.appendChild(h);
        const cards = document.createElement("div"); cards.className = "cards shelfCards";
        items.forEach(u => {
          const st = status(u), isNew = (u.round === next || (SD.stockNew && SD.stockNew(u))) && !G.has(u.id);
          const extra = `<span class="tag ${u.tag}">${u.tag}</span>${isNew ? '<span class="tag new">new</span>' : ""}<div class="price${typeof st.price === "string" ? " skill" : ""}">${st.price}</div>`;
          const b = card("", upgPic(u), u.name, u.note, extra, "small " + st.cls);
          b.onclick = () => buy(u); cards.appendChild(b);
        });
        body.appendChild(cards);
      }
      // Looks shelf
      const h = document.createElement("h3"); h.className = "shelf"; h.textContent = "Looks"; body.appendChild(h);
      const cards = document.createElement("div"); cards.className = "cards shelfCards";
      SD.Hook.LOOKS.forEach(l => {
        const own = G.looks.owned.includes(l.id), on = G.looks.on[l.kind] === l.id;
        const price = on ? "Wearing" : own ? "Wear" : l.price;
        const b = card("", lookPic(l), l.name, "", `<div class="price${typeof price === "string" ? " skill" : ""}">${price}</div>`, "small look" + (on ? " wearing" : !own && G.coins < l.price ? " poor" : ""));
        b.onclick = () => wear(l); cards.appendChild(b);
      });
      body.appendChild(cards);
      $("shopGo").onclick = go; $("shopBook").onclick = book; $("shopFort").onclick = fort; $("shopHome").onclick = () => SD.goHome ? SD.goHome() : location.reload();
      setKeys(e => { if (e.key === "Enter") { go(); return true; } if (e.key.toLowerCase() === "b") { book(); return true; } if (e.key.toLowerCase() === "v") { fort(); return true; } if (e.key.toLowerCase() === "f") { SD.UI.fullscreen(); return true; } return false; });
    }
    // View fort: hide the store, look at the fort (the game draws it and its Back button), then come back here
    function fort() { if (!SD.viewFort) return; show("ovShop", false); setKeys(null); SD.viewFort(() => { render(); show("ovShop", true); }); }
    function book() { SD.Book.open(G, () => { const top = body.scrollTop; render(); body.scrollTop = top; }); }
    function wear(l) {
      if (G.looks.on[l.kind] === l.id) return;
      if (!G.looks.owned.includes(l.id)) {
        if (G.coins < l.price) { SD.FX.S.bad(); return; }
        G.coins -= l.price; G.looks.owned.push(l.id); SD.FX.S.coin();
      } else SD.FX.S.pick();
      G.looks.on[l.kind] = l.id; SD.save && SD.save(); const top = body.scrollTop; render(); body.scrollTop = top;
    }
    function buy(u) {
      if (!status(u).ok || G.coins < u.price) { SD.FX.S.bad(); return; }
      G.coins -= u.price; G.upgrades.push(u.id); SD.FX.S.coin(); SD.Hook.ev("buy", { id: u.id }); const top = body.scrollTop; render(); body.scrollTop = top;
    }
    function go() { show("ovShop", false); setKeys(null); onStart(); }
    render(); show("ovShop", true);
  }

  const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Class panel: join a class, leaderboard, play together online ----------
  let lbSort = "best", coopMsg = "";
  function classPanel(G, onClose, onStart) {
    const body = $("classBody"), prev = keyHandler;
    function close() { show("ovClass", false); setKeys(prev); SD.Coop.setStatus(null); onClose && onClose(); }
    function render() {
      const ses = SD.Net.session();
      const demo = SD.Net.online ? "" : `<div class="note">Demo mode: the class list is kept in this browser only. Your teacher can connect a class server.</div>`;
      let h = `<div class="row" style="justify-content:space-between;margin:0"><h2>${ses ? esc(ses.className) : "Join your class"}</h2><button class="big" id="classClose">Close</button></div>`;
      if (!ses) {
        h += `<div class="form">
          <label>Class code<input id="jCode" maxlength="6" autocomplete="off" spellcheck="false" placeholder="K7MPQ2"></label>
          <label>First name<input id="jName" maxlength="20" autocomplete="off" spellcheck="false"></label>
          <label>PIN (4 numbers)<input id="jPin" maxlength="4" inputmode="numeric" type="password" autocomplete="off"></label>
          <button class="big" id="jGo">Join</button></div>
          <div class="dim">The class code is 6 letters and numbers from your teacher. Make up a PIN and remember it.</div><div class="err" id="jErr"></div>${demo}`;
      } else {
        h += `<div class="dim" style="text-align:left">Signed in as <b>${esc(ses.name)}</b>. <a href="#" id="signOut">Sign out</a></div>
          <div class="tabs">${[["best", "Furthest"], ["clean", "Clean boards"], ["stopped", "Enemies stopped"], ["badges", "Badges"]].map(([k, t]) => `<button data-s="${k}" class="${lbSort === k ? "on" : ""}">${t}</button>`).join("")}</div>
          <div id="lb" class="lb dim">Loading...</div>
          <h3 class="shelf">Play together</h3>
          <div class="coop"><div><button class="big alt" id="cHost">Host a game</button></div>
            <div><input id="cCode" maxlength="4" placeholder="Room code" autocomplete="off" spellcheck="false"><button class="big alt" id="cJoin">Join</button></div></div>
          <div class="dim" id="cStatus">${esc(coopMsg || (SD.Net.online ? "One player hosts, the other types the room code." : "Demo mode: works between two tabs of this browser."))}</div>
          <div class="row">${onStart ? '<button class="big" id="cStart" style="display:none">Start the game</button>' : ""}${SD.Coop.role() ? '<button class="big alt" id="cLeave">Stop playing together</button>' : ""}</div>${demo}`;
      }
      body.innerHTML = h;
      $("classClose").onclick = close;
      if (!ses) {
        const go = async () => {
          $("jErr").textContent = "";
          try {
            const r = await SD.Net.join($("jCode").value, $("jName").value, $("jPin").value);
            if (r.save) { localStorage.setItem("sd_save_v1", JSON.stringify(r.save)); location.reload(); return; }
            SD.applyClass && SD.applyClass(); SD.save && SD.save(); SD.FX.S.clean(); render();
          } catch (e) { $("jErr").textContent = e.message; SD.FX.S.bad(); }
        };
        $("jGo").onclick = go; setTimeout(() => $("jCode").focus(), 50);
        body.querySelectorAll("input").forEach(i => i.onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") go(); });
      } else {
        $("signOut").onclick = e => {
          e.preventDefault();
          if (!confirm("Sign out? This computer will start a new game. Your progress stays saved in the class.")) return;
          SD.Net.flush(); setTimeout(() => { SD.Net.signOut(); localStorage.removeItem("sd_save_v1"); location.reload(); }, 600);
        };
        body.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { lbSort = b.dataset.s; render(); });
        SD.Net.leaderboard().then(list => drawBoard(list)).catch(e => { const lb = $("lb"); if (lb) lb.textContent = e.message; });
        const showStart = () => { const b = $("cStart"); if (b) b.style.display = SD.Coop.role() === "host" && SD.Coop.friend() ? "" : "none"; };
        const st = t => { coopMsg = t; const el = $("cStatus"); if (el) el.textContent = t; showStart(); };
        showStart();
        if ($("cStart")) $("cStart").onclick = () => { show("ovClass", false); setKeys(prev); SD.Coop.setStatus(null); onStart(); };
        SD.Coop.setStatus(st);
        $("cHost").onclick = () => { SD.Coop.host(st); render(); };
        $("cJoin").onclick = () => { SD.Coop.join($("cCode").value, st); render(); };
        $("cCode").onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") $("cJoin").click(); };
        if ($("cLeave")) $("cLeave").onclick = () => { SD.Coop.leave(); coopMsg = ""; render(); };
      }
    }
    function drawBoard(list) {
      const lb = $("lb"); if (!lb) return;
      const k = lbSort, val = s => k === "best" ? SD.Net.bestWords(s.best) : s[k];
      list.sort((a, b) => (b[k] || 0) - (a[k] || 0) || (a.name < b.name ? -1 : 1));
      const rows = list.map((s, i) => ({ s, i })).filter(({ s, i }) => i < 15 || s.me);
      lb.className = "lb";
      lb.innerHTML = rows.length ? `<table>${rows.map(({ s, i }) => `<tr class="${s.me ? "me" : ""}"><td>${i + 1}</td><td>${esc(s.name)}</td><td>${esc(val(s))}</td></tr>`).join("")}</table>` : "No one yet.";
    }
    render(); show("ovClass", true);
    setKeys(e => { if (e.key === "Escape") { close(); return true; } return e.target && e.target.tagName === "INPUT" ? false : true; });
  }
  // ---------- Leaderboard: you (your rank in each list) and your class as a team (totals and a shared goal) ----------
  // Team goals step up as the class reaches them, so there is always a next one.
  const TEAM_STEPS = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
  const nextStep = n => TEAM_STEPS.find(x => x > n) || Math.ceil((n + 1) / 100000) * 100000;
  function board(G, onClose) {
    const body = $("boardBody"), prev = keyHandler;
    function close() { show("ovBoard", false); setKeys(prev); onClose && onClose(); }
    const ses = SD.Net.session();
    const head = t => `<div class="row" style="justify-content:space-between;margin:0"><h2 style="margin:0">${t}</h2><button class="big" id="bClose">Close</button></div>`;
    if (!ses) {
      body.innerHTML = head("Leaderboard") + `<div class="dim" style="margin:18px 0">Join your class to see the leaderboard: how you are doing, and how your class is doing as a team.</div>
        <button class="big" id="bJoin">Join my class</button>`;
      $("bClose").onclick = close;
      $("bJoin").onclick = () => { show("ovBoard", false); setKeys(prev); classPanel(G, onClose); };
    } else {
      body.innerHTML = head(esc(ses.className) + " leaderboard") + `<div id="bMain" class="dim" style="margin:18px 0">Loading...</div>`;
      $("bClose").onclick = close;
      SD.Net.leaderboard().then(list => draw(list)).catch(e => { const m = $("bMain"); if (m) m.textContent = e.message; });
    }
    const LISTS = [["best", "Furthest"], ["clean", "Clean boards"], ["stopped", "Enemies stopped"], ["badges", "Badges"]];
    function draw(list) {
      const m = $("bMain"); if (!m) return;
      const me = list.find(s => s.me) || { name: ses.name, best: 0, clean: 0, stopped: 0, badges: 0 };
      const rank = k => 1 + list.filter(s => (s[k] || 0) > (me[k] || 0)).length;
      const val = (s, k) => k === "best" ? SD.Net.bestWords(s[k]) : (s[k] || 0);
      const sum = k => list.reduce((a, s) => a + (s[k] || 0), 0);
      const tStop = sum("stopped"), tClean = sum("clean"), gStop = nextStep(tStop), gClean = nextStep(tClean);
      const bar = (n, g) => `<div class="bBar"><i style="width:${Math.min(100, n / g * 100)}%"></i></div>`;
      let tab = lbSort === "best" || !LISTS.some(l => l[0] === lbSort) ? "best" : lbSort;
      m.className = ""; m.innerHTML = `<div class="bCards">
          <div class="bCard"><h3>You: ${esc(me.name)}</h3>
            ${LISTS.map(([k, t]) => `<div class="bStat"><span>${t}</span><span><b>${esc(val(me, k))}</b> &nbsp;#${rank(k)} of ${list.length}</span></div>`).join("")}</div>
          <div class="bCard"><h3>Our class: ${list.length} players</h3>
            <div class="bStat"><span>Enemies stopped together</span><b>${tStop}</b></div>${bar(tStop, gStop)}
            <div class="bGoal">Team goal: ${gStop}. Your part: ${me.stopped || 0}.</div>
            <div class="bStat" style="margin-top:6px"><span>Clean boards together</span><b>${tClean}</b></div>${bar(tClean, gClean)}
            <div class="bGoal">Team goal: ${gClean}. Your part: ${me.clean || 0}.</div></div>
        </div>
        <div class="tabs">${LISTS.map(([k, t]) => `<button data-s="${k}" class="${tab === k ? "on" : ""}">${t}</button>`).join("")}</div>
        <div id="bList" class="lb"></div>`;
      const fill = () => {
        const k = tab, rows = list.slice().sort((a, b) => (b[k] || 0) - (a[k] || 0) || (a.name < b.name ? -1 : 1)).map((s, i) => ({ s, i })).filter(({ s, i }) => i < 10 || s.me);
        $("bList").innerHTML = `<table>${rows.map(({ s, i }) => `<tr class="${s.me ? "me" : ""}"><td>${i + 1}</td><td>${esc(s.name)}</td><td>${esc(val(s, k))}</td></tr>`).join("")}</table>`;
        body.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.s === tab));
      };
      body.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { tab = lbSort = b.dataset.s; fill(); });
      fill();
    }
    show("ovBoard", true);
    setKeys(e => { const k = e.key.toLowerCase(); if (k === "escape" || k === "l") { close(); return true; } return true; });
  }
  // ---------- Start screen: pick how to play. Class, book and full screen below. ----------
  // o: { next (words for where you're up to), onPlay(mode) }
  function title(G, o) {
    const body = $("titleBody");
    const P = SD.Art.person;
    const kid = (c, x, y, k, look) => { c.save(); c.translate(x, y); c.scale(k, k); P(c, 0, 0, Object.assign({ face: 1 }, look)); c.restore(); };
    const L = SD.Hook.look, me = { shirt: L("shirt").col, apron: L("apron").col, hat: L("hat").id, hatCol: L("hat").col };
    const p2 = { shirt: "#8e44ad", apron: "#4a6a9a", hat: "hatCap", hatCol: "#3c8dd6" };
    const pics = {
      one: () => pic(150, 92, c => { kid(c, 75, 86, 1, me); }),
      online: () => pic(150, 92, c => {
        kid(c, 34, 86, 0.85, me); kid(c, 118, 86, 0.85, p2);
        c.strokeStyle = "#3c8dd6"; c.lineWidth = 3; c.lineCap = "round";
        for (const r of [8, 15, 22]) { c.beginPath(); c.arc(76, 52, r, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); }
        c.fillStyle = "#3c8dd6"; c.beginPath(); c.arc(76, 52, 3, 0, 7); c.fill();
      })
    };
    // Two ways to play: Career (alone, your saved levels) and Quick game (endless waves, alone or online,
    // starting at any level reached in Career). quick = showing the Quick game choices.
    let quick = false, qLevel = Math.min(o.maxLevel || 1, 6);
    function render() {
      const ses = SD.Net.session(), host = SD.Coop.role() === "host", friend = SD.Coop.friend();
      const who = ses ? `In class <b>${esc(ses.className)}</b> as <b>${esc(ses.name)}</b>` : "Not in a class yet";
      if (host || friend) quick = true;
      if (quick) return renderQuick(ses, host, friend, who);
      body.innerHTML = `<h1>Shop Defense</h1>
        <div class="tag1">Mill the wood. Build the defenses. Hold the fort.</div>
        <div class="who">${esc(o.next)}<span>${who}</span></div>
        <div class="modes">
          <button class="mode last" id="tOne"><span class="key">1</span><b>Career</b><small>Your own saved levels</small></button>
          <button class="mode" id="tQuick"><span class="key">2</span><b>Quick game</b><small>Endless waves. Alone or with a friend</small></button>
        </div>
        <div class="row tRow">
          <button class="big alt" id="tClass">My class</button>
          <button class="big alt" id="tBook">Shop book</button>
          <button class="big alt" id="tGfx" title="Lite runs faster on slow computers">Graphics: ${SD.Gfx.lite ? "Lite" : "Full"}</button>
        </div>
        ${fsBtn("tFull")}
        <div class="tFoot">Teacher? <a href="teacher.html">Open the teacher page</a> · <a href="demo.html">Try the demo</a></div>`;
      [["tOne", "one"], ["tQuick", "online"]].forEach(([id, k]) => $(id).insertBefore(pics[k](), $(id).querySelector("b")));
      $("tOne").onclick = () => play("career");
      $("tQuick").onclick = () => { quick = true; SD.FX.S.tick(); render(); };
      $("tClass").onclick = () => SD.UI.classPanel(G, render, () => play("quick"));
      $("tBook").onclick = () => SD.Book.open(G, () => { setKeys(keys); render(); });
      $("tFull").onclick = () => { fullscreen(); setTimeout(render, 300); };
      $("tGfx").onclick = () => { SD.Gfx.set(!SD.Gfx.lite); location.reload(); }; // reload so the drawing size changes too
      setKeys(keys);
      setTimeout(() => { const b = $("tOne"); b && b.focus(); }, 30);
    }
    function renderQuick(ses, host, friend, who) {
      const max = o.maxLevel || 1, lv = [];
      for (let l = 1; l <= Math.min(5, max); l++) lv.push([l, "Level " + l]);
      if (max > 5) lv.push([6, "Endless"]);
      const onl = host && friend ? ["Start with your friend", "Your friend is here"] : host ? ["With a friend online", "Room " + esc(SD.Coop.room()) + ": waiting"] : ["With a friend online", ses ? "Two computers, a room code" : "Join your class first"];
      body.innerHTML = `<h1>Quick game</h1>
        <div class="tag1">Endless waves, no level goals. Your Career stays where it is.</div>
        <div class="who">Start at<span>${who}</span></div>
        <div class="row qLevels">${lv.map(([l, t]) => `<button class="big ${l === qLevel ? "" : "alt"}" data-l="${l}">${t}</button>`).join("")}</div>
        ${max < 5 ? `<div class="dim" style="font-size:13px">Reach more levels in Career to start further on.</div>` : ""}
        <div class="modes">
          <button class="mode${host ? "" : " last"}" id="tAlone"><span class="key">1</span><b>Play alone</b><small>Just you</small></button>
          <button class="mode${host ? " last" : ""}" id="tOnline"><span class="key">2</span><b>${onl[0]}</b><small>${onl[1]}</small></button>
        </div>
        <div class="row tRow"><button class="big alt" id="tBack">Back</button></div>`;
      $("tAlone").insertBefore(pics.one(), $("tAlone").querySelector("b"));
      $("tOnline").insertBefore(pics.online(), $("tOnline").querySelector("b"));
      body.querySelectorAll("[data-l]").forEach(b => b.onclick = () => { qLevel = +b.dataset.l; SD.FX.S.tick(); render(); });
      $("tAlone").onclick = () => play("quick");
      $("tOnline").onclick = () => host && friend ? play("quick") : SD.UI.classPanel(G, render, () => play("quick"));
      $("tBack").onclick = () => { quick = false; render(); };
      setKeys(keys);
      setTimeout(() => { const b = $("tAlone"); b && b.focus(); }, 30);
    }
    function keys(e) {
      const k = e.key.toLowerCase();
      if (quick) {
        if (k === "1") { $("tAlone").click(); return true; }
        if (k === "2") { $("tOnline").click(); return true; }
        if (k === "escape" || k === "backspace") { $("tBack").click(); return true; }
        return false;
      }
      if (k === "1") { play("career"); return true; }
      if (k === "2") { $("tQuick").click(); return true; }
      if (k === "c") { $("tClass").click(); return true; }
      if (k === "b") { $("tBook").click(); return true; }
      if (k === "f") { { const b = $("tFull"); if (b) b.click(); else fullscreen(); return true; } }
      return false;
    }
    function play(mode) { show("ovTitle", false); setKeys(null); SD.FX.S.pick(); o.onPlay(mode, qLevel); }
    render(); show("ovTitle", true);
  }

  // ---------- Full screen ----------
  function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  // Full screen. A browser can block it (inside another page such as a Google Site or a preview, or by school
  // settings): then the game opens in its own tab if it is inside another page, or says which key to press.
  function fullscreen() {
    const d = document, el = d.documentElement;
    if (isFull()) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) { } return; }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    let r = null;
    try { if (req && (d.fullscreenEnabled !== false || d.webkitFullscreenEnabled)) r = req.call(el, { navigationUI: "hide" }); } catch (e) { r = null; }
    const failed = () => {
      if (isFull()) return;
      let framed = false; try { framed = window.top !== window.self; } catch (e) { framed = true; }
      if (framed) {
        const w = window.open(location.href.split("#")[0], "_blank");
        if (w) SD.Hook.toast("Opened in its own tab", "Press Full screen there", "daily");
        else SD.Hook.toast("Full screen is blocked here", "Open the game in its own tab", "streak");
      } else SD.Hook.toast("Full screen is blocked", "Press the full screen key (top row) or F11", "streak");
    };
    if (r && r.then) r.then(() => setTimeout(failed, 400), failed); else setTimeout(failed, 400);
  }

  // ---------- Menu (Esc or the Menu button): pauses the game, unless you play online ----------
  // o: { online, onClose, guide() , toggleGuide() }
  // Line icons for menu buttons (white, drawn with the button's text colour)
  const ICON = {
    play: '<path d="M8 5l12 7-12 7z" fill="currentColor"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    exitFull: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>',
    sndOn: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/>',
    gfx: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4M7 13l3-3 3 2 4-4"/>',
    sndOff: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6"/>',
    arrow: '<path d="M12 21V8M6 13l6-7 6 7"/>',
    book: '<path d="M4 5c3-1 6-1 8 1v14c-2-2-5-2-8-1zM20 5c-3-1-6-1-8 1v14c2-2 5-2 8-1z"/>',
    two: '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="8" r="3"/><path d="M3 20c0-4 2.5-6 5-6s5 2 5 6M11.5 20c0-4 2.5-6 5-6s5 2 5 6"/>',
    one: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21c0-5 3-7 7-7s7 2 7 7"/>',
    cls: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5V16c3 2.5 7 2.5 10 0v-4.5"/><path d="M21 9v6"/>',
    home: '<path d="M3 11l9-7 9 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-6h4v6"/>',
    tools: '<path d="M14.5 6.5a4 4 0 005 5L13 18a2.1 2.1 0 01-3-3z"/><path d="M14.5 6.5L17 4l3 3-2.5 2.5"/><path d="M4 20l5-5"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    yes: '<path d="M4 12l5 5L20 6"/>', no: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  const ic = k => `<svg class="mi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
  const mb = (id, alt, icon, text, key) => `<button class="big${alt ? " alt" : ""}" id="${id}">${ic(icon)}<span class="ml">${text}</span>${key ? "<small>" + key + "</small>" : ""}</button>`;
  // Full screen: a small square icon in the corner of the start screen and the pause menu (or F)
  const fsBtn = id => `<button class="fsBtn" id="${id}" title="${isFull() ? "Leave full screen" : "Full screen"} (F)" aria-label="Full screen">${ic(isFull() ? "exitFull" : "full")}</button>`;
  function menu(o) {
    const body = $("menuBody"), prev = keyHandler;
    function close() { show("ovMenu", false); setKeys(prev); o.onClose && o.onClose(); }
    function render() {
      const snd = SD.FX.isMuted() ? "off" : "on";
      body.innerHTML = `${fsBtn("mFull")}<h2>${o.online ? "Menu" : "Paused"}</h2>
        ${o.online ? '<div class="dim" style="margin-top:-4px">Playing online: the game keeps going.</div>' : ""}
        <div class="menuList">
          ${mb("mGo", 0, "play", "Back to the game", "Esc")}
          ${mb("mSnd", 1, snd === "on" ? "sndOn" : "sndOff", "Sound: " + snd, "M")}
          ${mb("mArrow", 1, "arrow", "Helper arrow: " + (o.guide() ? "on" : "off"), "H")}
          ${mb("mGfx", 1, "gfx", "Graphics: " + (SD.Gfx.lite ? "Lite" : "Full"), "G")}
          ${mb("mBook", 1, "book", "Shop book", "B")}
          ${mb("mClass", 1, "cls", "My class", "C")}
          ${o.home ? mb("mHome", 1, "home", "Home screen", "Q") : ""}
          ${o.tools ? mb("mTools", 1, toolsOk() ? "tools" : "lock", "Teacher tools", "T") : ""}
        </div>
        <div class="note">${o.keys}</div>`;
      $("mGo").onclick = close;
      $("mFull").onclick = () => { fullscreen(); setTimeout(render, 300); };
      $("mSnd").onclick = () => { SD.FX.toggleMute(); render(); };
      $("mArrow").onclick = () => { o.toggleGuide(); render(); };
      // Lite: faster now; the drawing size changes the next time the game loads
      $("mGfx").onclick = () => { SD.Gfx.set(!SD.Gfx.lite); render(); };
      $("mBook").onclick = () => SD.Book.open(SD.G, () => { setKeys(handler); render(); });
      $("mClass").onclick = () => { show("ovMenu", false); classPanel(o.G || SD.G, () => { show("ovMenu", true); setKeys(handler); render(); }); };
      if ($("mHome")) $("mHome").onclick = confirmHome;
      if ($("mTools")) $("mTools").onclick = () => toolsOk() ? tools() : unlock();
      setTimeout(() => $("mGo") && $("mGo").focus(), 30);
    }
    // Teacher tools: the class code and teacher password (same as the teacher page) unlock them for this browser session
    function unlock(err) {
      const ses = SD.Net.session();
      body.innerHTML = `<h2>Teacher tools</h2>
        <div class="dim">For teachers: give coins, skip waves and levels, unlock tools.</div>
        <div class="form" style="display:flex;gap:10px;justify-content:center;margin-top:14px">
          <input id="tCode" placeholder="Class code" value="${ses && ses.code ? ses.code : ""}" autocomplete="off">
          <input id="tPw" type="password" placeholder="Teacher password" autocomplete="off" style="width:190px">
        </div>
        <div class="err" id="tErr" style="color:#d9483b;min-height:20px;margin-top:6px">${err || ""}</div>
        <div class="menuList">${mb("tGo", 0, "lock", "Unlock", "Enter")}${mb("tBack", 1, "play", "Back", "Esc")}</div>`;
      $("tGo").onclick = async () => {
        const code = $("tCode").value.trim().toUpperCase(), pw = $("tPw").value;
        if (!code || !pw) return unlock("Type the class code and the teacher password.");
        $("tErr").textContent = "Checking...";
        try { await SD.Net.rpc("sd_teacher_view", { p_code: code, p_password: pw }); sessionStorage.setItem("sd_tools", "1"); tools(); }
        catch (e) { unlock(/No class/.test(e.message) ? "No class with that code." : "That password does not match."); }
      };
      $("tBack").onclick = render;
      setTimeout(() => { const i = $(ses && ses.code ? "tPw" : "tCode"); i && i.focus(); }, 30);
    }
    function tools(note) {
      const t = o.tools, w = o.where(), ph = o.phase();
      let lv = ""; for (let l = 1; l <= 6; l++) lv += `<option value="${l}"${l === w.level ? " selected" : ""}>${l <= 5 ? "Level " + l : "Endless"}</option>`;
      let wv = ""; for (let n = 1; n <= 3; n++) wv += `<option value="${n}"${n === w.wave ? " selected" : ""}>Wave ${n}</option>`;
      body.innerHTML = `<h2>Teacher tools</h2>
        <div class="dim">Now: ${w.level <= 5 ? "Level " + w.level : "Endless"}, Wave ${w.wave}. ${note || ""}</div>
        <div class="toolGrid">
          <button class="big alt" data-t="c100">+100 coins</button><button class="big alt" data-t="c1000">+1000 coins</button>
          <button class="big alt" data-t="nextWave">Next wave</button><button class="big alt" data-t="nextLevel">Next level</button>
          <button class="big alt" data-t="win"${ph === "defend" ? "" : " disabled"}>Win this raid</button><button class="big alt" data-t="time"${ph === "build" ? "" : " disabled"}>+60 s build time</button>
          <button class="big alt" data-t="walls">3 strong walls</button><button class="big alt" data-t="hearts"${ph === "defend" ? "" : " disabled"}>Full shields</button>
          <button class="big alt" data-t="unlock">Unlock all tools</button><button class="big alt" data-t="reset">Start over</button>
        </div>
        <div class="row" style="justify-content:center;gap:8px;margin:4px 0 8px"><select id="tLv">${lv}</select><select id="tWv">${wv}</select><button class="big alt" id="tJump">Go there</button></div>
        <div class="menuList">${mb("tBack", 0, "play", "Back to the game", "Esc")}</div>`;
      const run = {
        c100: () => { t.coins(100); tools("Coins added."); }, c1000: () => { t.coins(1000); tools("Coins added."); },
        nextWave: () => { t.nextWave(); close(); }, nextLevel: () => { t.nextLevel(); close(); },
        win: () => { t.win(); close(); }, time: () => { t.time(60); tools("60 s added."); },
        walls: () => { t.walls(); tools(ph === "defend" ? "Walls go up where there is room." : "3 walls are ready to place."); },
        hearts: () => { t.hearts(); tools("Shields are full."); },
        unlock: () => { t.unlock(); tools("Every tool is unlocked. Stations still open by level."); },
        reset: () => { body.innerHTML = `<h2>Start over?</h2><div class="dim">This clears the saved game on this computer.</div><div class="menuList">${mb("rYes", 0, "yes", "Yes, start over")}${mb("rNo", 1, "no", "No")}</div>`; $("rYes").onclick = t.reset; $("rNo").onclick = () => tools(); }
      };
      body.querySelectorAll("[data-t]").forEach(b => b.onclick = () => run[b.dataset.t]());
      $("tJump").onclick = () => { t.jump(+$("tLv").value, +$("tWv").value); close(); };
      $("tBack").onclick = close;
    }
    const toolsOk = () => sessionStorage.getItem("sd_tools") === "1";
    // leaving mid-wave: ask first
    function confirmHome() {
      body.innerHTML = `<h2>Go to the home screen?</h2>
        <div class="dim">${o.inWave ? "This wave starts again next time. Your coins and tools are saved." : "Your coins and tools are saved."}</div>
        <div class="menuList">${mb("hYes", 0, "home", "Yes, go home", "Y")}${mb("hNo", 1, "no", "Stay here", "N")}</div>`;
      $("hYes").onclick = () => o.home();
      $("hNo").onclick = render;
      setTimeout(() => $("hNo") && $("hNo").focus(), 30);
    }
    function handler(e) {
      const k = e.key.toLowerCase();
      // typing in a box: let it type (Enter unlocks, Esc goes back)
      if (e.target && /INPUT|SELECT/.test(e.target.tagName)) { if (k === "enter" && $("tGo")) $("tGo").click(); if (k === "escape") render(); return true; }
      if ($("tBack")) { if (k === "escape") { $("tBack").click(); } return true; }
      if ($("hYes")) { if (k === "enter" || k === "y") { o.home(); return true; } if (k === "escape" || k === "n") { render(); return true; } return false; }
      if (k === "escape" || k === "p") { close(); return true; }
      if (k === "c") { $("mClass").click(); return true; }
      if (k === "q" && $("mHome")) { $("mHome").click(); return true; }
      if (k === "t" && $("mTools")) { $("mTools").click(); return true; }
      if (k === "f") { $("mFull").click(); return true; }
      if (k === "m") { $("mSnd").click(); return true; }
      if (k === "h") { $("mArrow").click(); return true; }
      if (k === "g") { $("mGfx").click(); return true; }
      if (k === "b") { $("mBook").click(); return true; }
      return false;
    }
    render(); show("ovMenu", true); setKeys(handler);
  }

  function closeAll() { ["ovShop", "ovSum", "ovClass", "ovBook", "ovMenu", "ovTitle"].forEach(id => show(id, false)); setKeys(null); }

  SD.UI = { board, title, menu, fullscreen, isFull, fastener, summary, shop, onKey, busy: () => !!keyHandler, setKeys, getKeys: () => keyHandler, upgPic, spritePic, classPanel, closeAll };
})();
