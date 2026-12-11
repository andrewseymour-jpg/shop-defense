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
  function upgPic(u) {
    const A = SD.Art.STATIONS;
    const map = { j6: () => A.jointer("j6"), j8: () => A.jointer("j8"), bplaner: () => A.planer("bench"), helical: () => A.planer("benchH"),
      fplaner: () => A.planer("floor"), jig: () => A.assembly("handJ"),
      circ: () => A.rip("circ"), tablesaw: () => A.tablesaw(""), riving: () => A.tablesaw("g"), feeder: () => A.tablesaw("gf"),
      mitre: () => A.mitre(""), stop: () => A.mitre("S"), infeed: () => A.planer("benchQ"),
      backsaw: () => A.cross("hand"), jigsaw: () => A.curve("jig"), scroll: () => A.curve("scroll"), bandsaw: () => A.curve("band"),
      press: () => A.drill("press"), router: () => A.router("router"), rtable: () => A.router("table"), cnc: () => A.router("cnc"),
      vac: () => A.dust("vac"), dc: () => A.dust("dc"), cyclone: () => A.dust("cyclone"), dry: () => A.dry() };
    return pic(150, 96, (c) => {
      c.fillStyle = "#eef3f6"; c.fillRect(0, 0, 150, 96);
      if (map[u.id]) { const s = map[u.id](); const k = Math.min(140 / s.cv.width, 90 / s.cv.height); c.drawImage(s.cv, 75 - s.cv.width * k / 2, 48 - s.cv.height * k / 2, s.cv.width * k, s.cv.height * k); }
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
      else if (u.id === "clamps") { c.fillStyle = "#d9483b"; c.fillRect(30, 20, 8, 56); c.fillRect(30, 20, 40, 8); c.fillRect(30, 68, 40, 8); c.fillStyle = "#333"; c.fillRect(62, 28, 4, 40); c.fillStyle = "#f2f2f2"; SD.Art.rr(c, 92, 30, 28, 42, 6); c.fillStyle = "#f2b632"; c.fillRect(100, 20, 12, 11); }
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
    const stars = "★".repeat(d.stars) + '<span style="color:#d8c7a6">' + "★".repeat(3 - d.stars) + "</span>";
    const goal = d.goal ? `<div class="goal ${d.goal.pass ? "pass" : "fail"}"><b>Level goal</b>
        <div><span>Average stars</span><b>${d.goal.avgS} / ${d.goal.needS}</b></div>
        <div><span>Average board quality</span><b>${d.goal.avgQ} / ${d.goal.needQ}</b></div></div>` : "";
    s.innerHTML = `<h2>${d.title}</h2>
      <div class="stars">${stars}</div>
      <div class="lines">${d.lines.map(l => `<div><span>${l[0]}</span><b>${l[1]}</b></div>`).join("")}</div>
      ${goal}<div class="dim">${d.note || ""}</div>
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
      const list = SD.UPGRADES.filter(u => u.round <= next);
      const lv = G.level <= 5 ? "Level " + G.level + ": " + wc.scen.name + ", wave " + G.wave : "Endless: " + wc.scen.name + ", wave " + G.wave;
      body.innerHTML = `<div class="row" style="justify-content:space-between;margin:0"><div style="text-align:left"><h2>Tool store</h2><div class="dim">Coins: <b style="color:#3b2a1e">${G.coins}</b>. Next: ${lv}. ${wc.scen.note}</div></div><button class="big" id="shopGo">Start</button></div>`;
      for (const sec of SD.SECTIONS) {
        const items = list.filter(u => u.sec === sec);
        if (!items.length) continue;
        const h = document.createElement("h3"); h.className = "shelf"; h.textContent = sec; body.appendChild(h);
        const cards = document.createElement("div"); cards.className = "cards shelfCards";
        items.forEach(u => {
          const st = status(u), isNew = u.round === next && !G.has(u.id);
          const extra = `<span class="tag ${u.tag}">${u.tag}</span>${isNew ? '<span class="tag new">new</span>' : ""}<div class="price${typeof st.price === "string" ? " skill" : ""}">${st.price}</div>`;
          const b = card("", upgPic(u), u.name, u.note, extra, "small " + st.cls);
          b.onclick = () => buy(u); cards.appendChild(b);
        });
        body.appendChild(cards);
      }
      $("shopGo").onclick = go;
      setKeys(e => { if (e.key === "Enter") { go(); return true; } return false; });
    }
    function buy(u) {
      if (!status(u).ok || G.coins < u.price) { SD.FX.S.bad(); return; }
      G.coins -= u.price; G.upgrades.push(u.id); SD.FX.S.coin(); const top = body.scrollTop; render(); body.scrollTop = top;
    }
    function go() { show("ovShop", false); setKeys(null); onStart(); }
    render(); show("ovShop", true);
  }

  SD.UI = { fastener, summary, shop, onKey, busy: () => !!keyHandler };
})();
