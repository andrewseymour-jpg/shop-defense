// The hook: badges, the daily challenge, the day streak, looks (cosmetics) and pop-up notices.
(function () {
  const FX = SD.FX;

  // Badges: earned once. test(st, e) gets the lifetime stats and the event that just happened.
  const BADGES = [
    { id: "first", name: "First build", how: "Build your first defense.", test: st => st.built >= 1 },
    { id: "clean10", name: "Smooth operator", how: "Make 10 clean boards.", test: st => st.clean >= 10 },
    { id: "clean50", name: "Master miller", how: "Make 50 clean boards.", test: st => st.clean >= 50 },
    { id: "streak5", name: "On a roll", how: "5 clean boards in a row.", test: (st, e) => e.name === "clean" && e.streak >= 5 },
    { id: "streak10", name: "Unstoppable", how: "10 clean boards in a row.", test: (st, e) => e.name === "clean" && e.streak >= 10 },
    { id: "safety", name: "Safety first", how: "Gear on in the first 10 seconds, 10 times.", test: st => st.quickGear >= 10 },
    { id: "sweep", name: "Clean shop", how: "Sweep up 15 times.", test: st => st.sweep >= 15 },
    { id: "hand", name: "The hard way", how: "Hold a wave with hand tools only.", test: (st, e) => e.name === "wave" && !e.power },
    { id: "perfect", name: "Not a scratch", how: "Get 3 stars on a wave.", test: st => st.perfect >= 1 },
    { id: "perfect5", name: "Fortress", how: "Get 3 stars on 5 waves.", test: st => st.perfect >= 5 },
    { id: "rams", name: "Ram stopper", how: "Stop 5 rams.", test: st => (st.stop_ram || 0) >= 5 },
    { id: "tower", name: "Tower toppler", how: "Stop a siege tower.", test: st => (st.stop_siege || 0) >= 1 },
    { id: "patch", name: "Quick fix", how: "Repair 10 walls.", test: st => st.patch >= 10 },
    { id: "glue", name: "Glue it", how: "Build 5 defenses with glue.", test: st => st.glue >= 5 },
    { id: "strong", name: "Built right", how: "Build a defense with strength 95 or more.", test: (st, e) => e.name === "built" && e.str >= 95 },
    { id: "level3", name: "Moat crosser", how: "Finish Level 3.", test: st => st.levels >= 3 },
    { id: "siege", name: "Siege beaten", how: "Finish Level 5.", test: st => st.levels >= 5 },
    { id: "endless10", name: "Still standing", how: "Reach Endless, Wave 10.", test: (st, e) => e.name === "wave" && e.level > 5 && e.wave >= 10 },
    { id: "daily3", name: "Daily doer", how: "Finish 3 daily challenges.", test: st => st.dailies >= 3 },
    { id: "days3", name: "Back again", how: "Play 3 days in a row.", test: st => st.dayRun >= 3 },
    { id: "tools15", name: "Tool collector", how: "Own 15 tools.", test: st => st.tools >= 15 },
    { id: "auto", name: "Robot helper", how: "Earn an automation tool.", test: st => st.auto >= 1 }
  ];

  // Daily challenge: one a day, the same for the whole class (picked from the date)
  const DAILY = [
    { id: "clean", text: "Make 6 clean boards", stat: "clean", n: 6 },
    { id: "stop", text: "Stop 20 enemies", stat: "stop", n: 20 },
    { id: "waves", text: "Hold 2 waves", stat: "wave", n: 2 },
    { id: "perfect", text: "Get 3 stars on a wave", stat: "perfect", n: 1 },
    { id: "patch", text: "Repair 3 walls", stat: "patch", n: 3 },
    { id: "screws", text: "Build 2 defenses with screws", stat: "screwBuilt", n: 2 },
    { id: "sweep", text: "Sweep up 5 times", stat: "sweep", n: 5, from: 3, st: "dust" },
    { id: "gear", text: "Gear on fast, 3 rounds", stat: "quickGear", n: 3, from: 4 }
  ];
  const DAILY_COINS = 15;

  // Looks: bought with coins in the store's Looks shelf, then worn
  const LOOKS = [
    { id: "shirtGreen", kind: "shirt", name: "Green shirt", col: "#2f8f6b", price: 0 },
    { id: "shirtRed", kind: "shirt", name: "Red shirt", col: "#d9483b", price: 20 },
    { id: "shirtBlue", kind: "shirt", name: "Blue shirt", col: "#3c6fd6", price: 20 },
    { id: "shirtPurple", kind: "shirt", name: "Purple shirt", col: "#8e44ad", price: 30 },
    { id: "shirtBlack", kind: "shirt", name: "Black shirt", col: "#333a40", price: 30 },
    { id: "apronOrange", kind: "apron", name: "Canvas apron", col: "#c9862b", price: 0 },
    { id: "apronDenim", kind: "apron", name: "Denim apron", col: "#4a6a9a", price: 25 },
    { id: "apronLeather", kind: "apron", name: "Leather apron", col: "#7a4a24", price: 40 },
    { id: "hatNone", kind: "hat", name: "No hat", col: "", price: 0 },
    { id: "hatHard", kind: "hat", name: "Hard hat", col: "#f2c400", price: 35 },
    { id: "hatCap", kind: "hat", name: "Ball cap", col: "#d9483b", price: 25 },
    { id: "hatBand", kind: "hat", name: "Bandana", col: "#3c8dd6", price: 25 },
    { id: "flagRed", kind: "flag", name: "Red flags", col: "#d9483b", price: 0 },
    { id: "flagBlue", kind: "flag", name: "Blue flags", col: "#3c6fd6", price: 30 },
    { id: "flagGold", kind: "flag", name: "Gold flags", col: "#f2b632", price: 50 },
    { id: "flagGreen", kind: "flag", name: "Green flags", col: "#3aa55a", price: 30 }
  ];
  const LOOK_DEFAULT = { shirt: "shirtGreen", apron: "apronOrange", hat: "hatNone", flag: "flagRed" };

  function today(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dayNum(s) { const [y, m, d] = s.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); }

  let G = null;
  // Set up the saved fields (call after load)
  function init(g) {
    G = g;
    G.stats = Object.assign({ built: 0, clean: 0, quickGear: 0, sweep: 0, perfect: 0, patch: 0, glue: 0, levels: 0, dailies: 0, dayRun: 0, tools: 0, auto: 0, stop: 0, wave: 0, screwBuilt: 0, boards: 0, qSum: 0 }, G.stats);
    G.badges = G.badges || [];
    G.looks = Object.assign({ owned: Object.values(LOOK_DEFAULT), on: Object.assign({}, LOOK_DEFAULT) }, G.looks);
    G.days = G.days || { last: "", run: 0 };
    const t = today();
    if (G.days.last !== t) {
      const gap = G.days.last ? dayNum(t) - dayNum(G.days.last) : 99;
      G.days.run = gap === 1 ? G.days.run + 1 : 1; G.days.last = t;
      G.stats.dayRun = G.days.run;
      if (G.days.run > 1) { const bonus = Math.min(G.days.run, 7) * 2; G.coins += bonus; toast("Day " + G.days.run + " in a row!", "+" + bonus + " coins", "streak"); }
    }
    if (!G.daily || G.daily.date !== t) {
      const pickN = dayNum(t) % DAILY.length;
      G.daily = { date: t, id: DAILY[pickN].id, n: 0, done: false };
    }
    check({ name: "load" });
  }
  // today's challenge; if it needs a station you don't have yet (from: stage), you get the next one that you can do
  function daily() {
    if (!G) return null;
    const st = SD.Siege.stageOf(G.level, G.wave), i = DAILY.findIndex(d => d.id === G.daily.id);
    for (let k = 0; k < DAILY.length; k++) { const d = DAILY[(i + k) % DAILY.length]; if ((!d.from || st >= d.from) && (!d.st || !SD.hasStation || SD.hasStation(d.st))) return d; }
    return DAILY[0];
  }

  // Game events: name plus data. Updates stats, the daily challenge and badges.
  function ev(name, e) {
    if (!G) return;
    e = Object.assign({ name }, e || {});
    const st = G.stats;
    const inc = (k, n) => { st[k] = (st[k] || 0) + (n || 1); dailyInc(k, n || 1); };
    if (name === "board") { st.boards = (st.boards || 0) + 1; st.qSum = (st.qSum || 0) + e.q; }
    if (name === "clean") inc("clean");
    if (name === "built") { inc("built"); if (e.glue) inc("glue"); if (e.screw) inc("screwBuilt"); }
    if (name === "gear" && e.t <= 10) inc("quickGear");
    if (name === "sweep") inc("sweep");
    if (name === "patch") inc("patch");
    if (name === "stop") { inc("stop"); st["stop_" + e.type] = (st["stop_" + e.type] || 0) + 1; }
    if (name === "wave") { inc("wave"); if (e.stars === 3) inc("perfect"); }
    if (name === "level") st.levels = Math.max(st.levels, e.level);
    if (name === "buy") { st.tools = G.upgrades.length; if (SD.UPGRADES.find(u => u.id === e.id && u.skill)) st.auto++; }
    check(e);
  }
  function dailyInc(stat, n) {
    const d = daily(); if (!d || G.daily.done || d.stat !== stat) return;
    G.daily.n += n;
    if (G.daily.n >= d.n) {
      G.daily.done = true; G.coins += DAILY_COINS; G.stats.dailies++;
      toast("Daily challenge done!", "+" + DAILY_COINS + " coins", "daily");
    }
  }
  function check(e) {
    for (const b of BADGES) if (!G.badges.includes(b.id) && b.test(G.stats, e)) {
      G.badges.push(b.id); toast("Badge: " + b.name, b.how, "badge");
    }
  }

  // ---------- Toasts: drawn on the canvas, top centre, one at a time ----------
  const toasts = [];
  let cur = null;
  function toast(title, sub, kind) { toasts.push({ title, sub, kind, t: 0 }); }
  // Drawn on their own canvas above the store and summary panels
  let tctx = null, dirty = false;
  function drawToasts(dt) {
    if (!tctx) { const cv = document.getElementById("toastCv"); if (!cv) return; cv.width = 960 * SD.Iso.RES; cv.height = 540 * SD.Iso.RES; tctx = cv.getContext("2d"); tctx.scale(SD.Iso.RES, SD.Iso.RES); }
    if (dirty) { tctx.clearRect(0, 0, 960, 540); dirty = false; }
    if (!cur && !toasts.length) return;
    dirty = true; drawToast(tctx, dt);
  }
  function drawToast(ctx, dt) {
    if (!cur && toasts.length) { cur = toasts.shift(); FX.S[cur.kind === "badge" ? "badge" : cur.kind === "info" ? "tick" : "fanfare"](); }
    if (!cur) return;
    cur.t += dt;
    const T = 2.8, k = Math.min(1, cur.t * 5, (T - cur.t) * 5);
    if (cur.t > T) { cur = null; return; }
    const y = 46 + (k - 1) * 30, x = 480;
    ctx.save(); ctx.globalAlpha = Math.max(0, k);
    ctx.font = '20px "Lilita One", sans-serif'; const w1 = ctx.measureText(cur.title).width;
    ctx.font = "800 12px Nunito, sans-serif"; const w2 = ctx.measureText(cur.sub).width;
    const w = Math.max(w1, w2) + 76;
    ctx.fillStyle = "#fff7e6"; SD.Art.rr(ctx, x - w / 2, y, w, 50, 12);
    ctx.strokeStyle = cur.kind === "badge" ? "#f2b632" : cur.kind === "daily" ? "#3aa55a" : "#d9483b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, 50, 12); ctx.stroke();
    medal(ctx, x - w / 2 + 28, y + 25, cur.kind);
    ctx.textAlign = "left"; ctx.fillStyle = "#3b2a1e"; ctx.font = '20px "Lilita One", sans-serif'; ctx.fillText(cur.title, x - w / 2 + 54, y + 23);
    ctx.fillStyle = "#7a5a3a"; ctx.font = "800 12px Nunito, sans-serif"; ctx.fillText(cur.sub, x - w / 2 + 54, y + 41);
    ctx.restore();
  }
  function medal(ctx, x, y, kind, dim) {
    const col = dim ? "#cdbfa8" : kind === "daily" ? "#3aa55a" : kind === "streak" ? "#d9483b" : "#f2b632";
    ctx.fillStyle = dim ? "#b9ab94" : "#3c8dd6"; ctx.beginPath(); ctx.moveTo(x - 8, y - 18); ctx.lineTo(x - 2, y - 4); ctx.lineTo(x + 2, y - 4); ctx.lineTo(x + 8, y - 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col; ctx.strokeStyle = SD.Iso.OL; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y + 3, 12, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 3 : 7, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * r, y + 3 + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
  }

  function look(kind) { const id = G ? G.looks.on[kind] : LOOK_DEFAULT[kind]; return LOOKS.find(l => l.id === id) || LOOKS.find(l => l.id === LOOK_DEFAULT[kind]); }

  SD.Hook = { BADGES, DAILY, DAILY_COINS, LOOKS, init, ev, daily, toast, drawToasts, medal, look, today };
})();
