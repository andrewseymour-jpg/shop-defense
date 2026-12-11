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
  function fastPic(id) {
    return pic(150, 96, (c) => {
      c.fillStyle = "#f6ead2"; c.fillRect(0, 0, 150, 96);
      const metal = id === "drywall" ? "#2b2b2b" : id === "screw" ? "#c9a227" : "#8c959b";
      const len = id === "nail1" ? 26 : 62, x0 = 75 - len / 2 - 8;
      for (let k = 0; k < 3; k++) {
        const y = 26 + k * 22;
        c.fillStyle = metal; c.fillRect(x0, y - 6, 5, 12);
        c.fillRect(x0 + 5, y - 2, len, 4);
        c.beginPath(); c.moveTo(x0 + 5 + len, y - 2); c.lineTo(x0 + 13 + len, y); c.lineTo(x0 + 5 + len, y + 2); c.fill();
        if (id === "screw" || id === "drywall") { c.strokeStyle = metal; c.lineWidth = 1.5; for (let i = 8; i < len; i += 5) { c.beginPath(); c.moveTo(x0 + 5 + i, y - 4); c.lineTo(x0 + 8 + i, y + 4); c.stroke(); } }
      }
    });
  }
  function upgPic(u) {
    const A = SD.Art.STATIONS;
    const map = { j6: () => A.jointer("j6"), j8: () => A.jointer("j8"), bplaner: () => A.planer("bench"), helical: () => A.planer("helical"),
      fplaner: () => A.planer("floor"), drill: () => A.assembly("drill"), brad: () => A.assembly("brad") };
    return pic(150, 96, (c) => {
      c.fillStyle = "#eef3f6"; c.fillRect(0, 0, 150, 96);
      if (map[u.id]) { const s = map[u.id](); const k = Math.min(140 / s.cv.width, 90 / s.cv.height); c.drawImage(s.cv, 75 - s.cv.width * k / 2, 48 - s.cv.height * k / 2, s.cv.width * k, s.cv.height * k); }
      else if (u.id === "meter") { c.fillStyle = "#f2c400"; SD.Art.rr(c, 55, 16, 40, 64, 8); c.fillStyle = "#cfe8d5"; c.fillRect(62, 24, 26, 18); c.fillStyle = "#3c8dd6"; c.beginPath(); c.arc(75, 60, 7, 0, 7); c.fill(); c.fillStyle = "#333"; c.fillRect(66, 6, 3, 12); c.fillRect(81, 6, 3, 12); }
      else if (u.id === "cart") { c.fillStyle = "#c0392b"; c.fillRect(30, 50, 90, 10); c.fillStyle = "#8f7a5c"; for (let i = 0; i < 4; i++) c.fillRect(34, 26 + i * 6, 82, 5); c.fillStyle = "#333"; [42, 108].forEach(x => { c.beginPath(); c.arc(x, 66, 8, 0, 7); c.fill(); }); }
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
    SD.FASTENERS.forEach((f, i) => {
      const b = card(i + 1, fastPic(f.id), f.name, f.note);
      b.onclick = () => done(i); box.appendChild(b);
    });
    show("ovFast", true);
    function done(i) { show("ovFast", false); setKeys(null); onPick(SD.FASTENERS[i]); }
    setKeys(e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= 4) { done(n - 1); return true; } return false; });
  }

  function summary(d, onNext) {
    const s = $("sumBody");
    const stars = "★".repeat(d.stars) + '<span style="color:#d8c7a6">' + "★".repeat(3 - d.stars) + "</span>";
    s.innerHTML = `<h2>${d.lost ? "They got in!" : "Round " + d.round + " held!"}</h2>
      <div class="stars">${stars}</div>
      <div class="lines">${d.lines.map(l => `<div><span>${l[0]}</span><b>${l[1]}</b></div>`).join("")}</div>
      <div class="dim">${d.note || ""}</div>
      <div class="row"><button class="big" id="sumNext">${d.lost ? "Try again" : "To the shop"}</button></div>`;
    show("ovSum", true);
    const go = () => { show("ovSum", false); setKeys(null); onNext(); };
    $("sumNext").onclick = go; setKeys(e => { if (e.key === "Enter" || e.key === " ") { go(); return true; } return false; });
    setTimeout(() => $("sumNext") && $("sumNext").focus(), 50);
  }

  function shop(G, onStart) {
    const body = $("shopBody");
    function render() {
      const list = SD.UPGRADES.filter(u => u.round <= G.round + 1);
      body.innerHTML = `<div class="row" style="justify-content:space-between;margin:0"><div style="text-align:left"><h2>Tool store</h2><div class="dim">Coins: <b style="color:#3b2a1e">${G.coins}</b>. Next: round ${G.round + 1}. ${SD.roundCfg(G.round + 1).news}.</div></div><button class="big" id="shopGo">Start round ${G.round + 1}</button></div>`;
      const cards = document.createElement("div"); cards.className = "cards";
      list.forEach((u, i) => {
        const own = G.has(u.id), locked = u.need && !G.has(u.need), poor = G.coins < u.price;
        const extra = `<span class="tag ${u.tag}">${u.tag}</span><div class="price">${own ? "Owned" : locked ? "Needs " + SD.UPGRADES.find(x => x.id === u.need).name : u.price}</div>`;
        const b = card(i + 1, upgPic(u), u.name, u.note, extra, own || locked ? "own" : poor ? "poor" : "");
        b.onclick = () => buy(u); cards.appendChild(b);
      });
      body.appendChild(cards);
      $("shopGo").onclick = go;
      setKeys(e => {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= list.length) { buy(list[n - 1]); return true; }
        if (e.key === "Enter") { go(); return true; }
        return false;
      });
    }
    function buy(u) {
      if (G.has(u.id) || (u.need && !G.has(u.need)) || G.coins < u.price) { SD.FX.S.bad(); return; }
      G.coins -= u.price; G.upgrades.push(u.id); SD.FX.S.coin(); render();
    }
    function go() { show("ovShop", false); setKeys(null); onStart(); }
    render(); show("ovShop", true);
  }

  SD.UI = { fastener, summary, shop, onKey, busy: () => !!keyHandler };
})();
