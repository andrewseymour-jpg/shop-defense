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
      const lv = G.level <= 5 ? "Level " + G.level + ": " + wc.scen.name + ", wave " + G.wave : "Endless: " + wc.scen.name + ", wave " + G.wave;
      body.innerHTML = `<div class="row" style="justify-content:space-between;margin:0"><h2 style="margin:0">Tool store</h2><div class="row shopBtns" style="margin:0;gap:8px"><button class="big alt" id="shopHome">Home</button><button class="big alt" id="shopFull">Full screen</button><button class="big alt" id="shopBook">Shop book</button><button class="big" id="shopGo">Start wave</button></div></div>
        <div class="dim" style="text-align:left;margin-top:6px">Coins: <b style="color:#3b2a1e">${G.coins}</b>. Next: ${lv}. ${wc.scen.note}</div>`;
      const dd = SD.Hook.daily();
      if (dd) body.insertAdjacentHTML("beforeend", `<div class="daily ${G.daily.done ? "done" : ""}"><b>Daily challenge</b> ${dd.text}: ${G.daily.done ? "done!" : Math.min(G.daily.n, dd.n) + " / " + dd.n + " (+" + SD.Hook.DAILY_COINS + " coins)"}${G.days.run > 1 ? '<span class="run">Day ' + G.days.run + " in a row</span>" : ""}</div>`);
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
      $("shopGo").onclick = go; $("shopBook").onclick = book; $("shopHome").onclick = () => SD.goHome ? SD.goHome() : location.reload(); $("shopFull").onclick = () => { fullscreen(); setTimeout(() => { const b = $("shopFull"); if (b) b.textContent = isFull() ? "Leave full screen" : "Full screen"; }, 300); };
      $("shopFull").textContent = isFull() ? "Leave full screen" : "Full screen";
      setKeys(e => { if (e.key === "Enter") { go(); return true; } if (e.key.toLowerCase() === "b") { book(); return true; } if (e.key.toLowerCase() === "f") { SD.UI.fullscreen(); return true; } return false; });
    }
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
  // ---------- Start screen: pick how to play. Class, book and full screen below. ----------
  // o: { next (words for where you're up to), mode ("one" | "two"), onPlay(mode) }
  function title(G, o) {
    const body = $("titleBody");
    const P = SD.Art.person;
    const kid = (c, x, y, k, look) => { c.save(); c.translate(x, y); c.scale(k, k); P(c, 0, 0, Object.assign({ face: 1 }, look)); c.restore(); };
    const L = SD.Hook.look, me = { shirt: L("shirt").col, apron: L("apron").col, hat: L("hat").id, hatCol: L("hat").col };
    const p2 = { shirt: "#8e44ad", apron: "#4a6a9a", hat: "hatCap", hatCol: "#3c8dd6" };
    const pics = {
      one: () => pic(150, 92, c => { kid(c, 75, 86, 1, me); }),
      two: () => pic(150, 92, c => { kid(c, 50, 86, 0.95, me); kid(c, 102, 86, 0.95, p2); }),
      online: () => pic(150, 92, c => {
        kid(c, 34, 86, 0.85, me); kid(c, 118, 86, 0.85, p2);
        c.strokeStyle = "#3c8dd6"; c.lineWidth = 3; c.lineCap = "round";
        for (const r of [8, 15, 22]) { c.beginPath(); c.arc(76, 52, r, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); }
        c.fillStyle = "#3c8dd6"; c.beginPath(); c.arc(76, 52, 3, 0, 7); c.fill();
      })
    };
    function render() {
      const ses = SD.Net.session(), host = SD.Coop.role() === "host", friend = SD.Coop.friend();
      const who = ses ? `In class <b>${esc(ses.className)}</b> as <b>${esc(ses.name)}</b>` : "Not in a class yet";
      const onl = host && friend ? ["Start online game", "Your friend is here"] : host ? ["Online with a friend", "Room " + esc(SD.Coop.room()) + ": waiting"] : ["Online with a friend", ses ? "Two computers, a room code" : "Join your class first"];
      body.innerHTML = `<h1>Shop Defense</h1>
        <div class="tag1">Mill the wood. Build the defenses. Hold the fort.</div>
        <div class="who">${esc(o.next)}<span>${who}</span></div>
        <div class="modes">
          <button class="mode${o.mode === "one" ? " last" : ""}" id="tOne"><span class="key">1</span><b>Play alone</b><small>Arrow keys to move</small></button>
          <button class="mode${o.mode === "two" ? " last" : ""}" id="tTwo"><span class="key">2</span><b>Two players</b><small>One keyboard: WASD and arrows</small></button>
          <button class="mode${host ? " last" : ""}" id="tOnline"><span class="key">3</span><b>${onl[0]}</b><small>${onl[1]}</small></button>
        </div>
        <div class="row tRow">
          <button class="big alt" id="tClass">My class</button>
          <button class="big alt" id="tBook">Shop book</button>
          <button class="big alt" id="tFull">${isFull() ? "Leave full screen" : "Full screen"}</button>
        </div>
        <div class="tFoot">Teacher? <a href="teacher.html">Open the teacher page</a></div>`;
      [["tOne", "one"], ["tTwo", "two"], ["tOnline", "online"]].forEach(([id, k]) => $(id).insertBefore(pics[k](), $(id).querySelector("b")));
      $("tOne").onclick = () => play("one");
      $("tTwo").onclick = () => play("two");
      $("tOnline").onclick = () => host && friend ? play("one") : SD.UI.classPanel(G, render, () => play("one"));
      $("tClass").onclick = () => SD.UI.classPanel(G, render, () => play("one"));
      $("tBook").onclick = () => SD.Book.open(G, () => { setKeys(keys); render(); });
      $("tFull").onclick = () => { fullscreen(); setTimeout(render, 300); };
      setKeys(keys);
      setTimeout(() => { const b = $(o.mode === "two" ? "tTwo" : "tOne"); b && b.focus(); }, 30);
    }
    function keys(e) {
      const k = e.key.toLowerCase();
      if (k === "1") { play("one"); return true; }
      if (k === "2") { play("two"); return true; }
      if (k === "3") { $("tOnline").click(); return true; }
      if (k === "c") { $("tClass").click(); return true; }
      if (k === "b") { $("tBook").click(); return true; }
      if (k === "f") { $("tFull").click(); return true; }
      return false;
    }
    function play(mode) { show("ovTitle", false); setKeys(null); SD.FX.S.pick(); o.onPlay(mode); }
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
  function menu(o) {
    const body = $("menuBody"), prev = keyHandler;
    function close() { show("ovMenu", false); setKeys(prev); o.onClose && o.onClose(); }
    function render() {
      const snd = SD.FX.isMuted() ? "off" : "on";
      body.innerHTML = `<h2>${o.online ? "Menu" : "Paused"}</h2>
        ${o.online ? '<div class="dim" style="margin-top:-4px">Playing online: the game keeps going.</div>' : ""}
        <div class="menuList">
          <button class="big" id="mGo">Back to the game <small>Esc</small></button>
          <button class="big alt" id="mFull">${isFull() ? "Leave full screen" : "Full screen"} <small>F</small></button>
          <button class="big alt" id="mSnd">Sound: ${snd} <small>M</small></button>
          <button class="big alt" id="mArrow">Helper arrow: ${o.guide() ? "on" : "off"} <small>H</small></button>
          <button class="big alt" id="mBook">Shop book <small>B</small></button>
          ${o.inWave && !o.online ? `<button class="big alt" id="mTwo">${o.two() ? "Back to 1 player" : "Add player 2"} <small>2</small></button>` : ""}
          <button class="big alt" id="mClass">My class <small>C</small></button>
          ${o.home ? '<button class="big alt" id="mHome">Home screen <small>Q</small></button>' : ""}
        </div>
        ${o.inWave && !o.online && !o.two() ? '<div class="dim" style="margin-top:6px">Player 1 uses WASD + E. Player 2 uses the arrows + /.</div>' : ""}
        <div class="note">${o.keys}</div>`;
      $("mGo").onclick = close;
      $("mFull").onclick = () => { fullscreen(); setTimeout(render, 300); };
      $("mSnd").onclick = () => { SD.FX.toggleMute(); render(); };
      $("mArrow").onclick = () => { o.toggleGuide(); render(); };
      $("mBook").onclick = () => SD.Book.open(SD.G, () => { setKeys(handler); render(); });
      if ($("mTwo")) $("mTwo").onclick = () => { o.setTwo(!o.two()); render(); };
      $("mClass").onclick = () => { show("ovMenu", false); classPanel(o.G || SD.G, () => { show("ovMenu", true); setKeys(handler); render(); }); };
      if ($("mHome")) $("mHome").onclick = confirmHome;
      setTimeout(() => $("mGo") && $("mGo").focus(), 30);
    }
    // leaving mid-wave: ask first
    function confirmHome() {
      body.innerHTML = `<h2>Go to the home screen?</h2>
        <div class="dim">${o.inWave ? "This wave starts again next time. Your coins and tools are saved." : "Your coins and tools are saved."}</div>
        <div class="menuList"><button class="big" id="hYes">Yes, go home</button><button class="big alt" id="hNo">Stay here</button></div>`;
      $("hYes").onclick = () => o.home();
      $("hNo").onclick = render;
      setTimeout(() => $("hNo") && $("hNo").focus(), 30);
    }
    function handler(e) {
      const k = e.key.toLowerCase();
      if ($("hYes")) { if (k === "enter" || k === "y") { o.home(); return true; } if (k === "escape" || k === "n") { render(); return true; } return false; }
      if (k === "escape" || k === "p") { close(); return true; }
      if (k === "2" && $("mTwo")) { $("mTwo").click(); return true; }
      if (k === "c") { $("mClass").click(); return true; }
      if (k === "q" && $("mHome")) { $("mHome").click(); return true; }
      if (k === "f") { $("mFull").click(); return true; }
      if (k === "m") { $("mSnd").click(); return true; }
      if (k === "h") { $("mArrow").click(); return true; }
      if (k === "b") { $("mBook").click(); return true; }
      return false;
    }
    render(); show("ovMenu", true); setKeys(handler);
  }

  function closeAll() { ["ovShop", "ovSum", "ovClass", "ovBook", "ovMenu", "ovTitle"].forEach(id => show(id, false)); setKeys(null); }

  SD.UI = { title, menu, fullscreen, isFull, fastener, summary, shop, onKey, busy: () => !!keyHandler, setKeys, getKeys: () => keyHandler, upgPic, spritePic, classPanel, closeAll };
})();
