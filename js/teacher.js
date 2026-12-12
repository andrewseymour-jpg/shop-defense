// Teacher view: make a class, see each student's progress, set the level goal.
(function () {
  const $ = id => document.getElementById(id);
  const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const call = (fn, a) => SD.Net.rpc(fn, a);
  let cls = null, auth = null, sortK = "name", sortUp = true;

  $("mode").textContent = SD.Net.online ? "Connected to your class server." :
    "Demo mode: classes are kept in this browser only, so students must play in this same browser. To use it across Chromebooks, set up the class server (see supabase/schema.sql and js/config.js).";

  $("nGo").onclick = async () => {
    $("nErr").textContent = "";
    try {
      const code = await call("sd_create_class", { p_name: $("nName").value, p_password: $("nPw").value });
      $("nCode").textContent = code; $("nDone").classList.remove("hidden");
      $("oCode").value = code; $("oPw").value = $("nPw").value;
    } catch (e) { $("nErr").textContent = e.message; }
  };
  $("oGo").onclick = () => open($("oCode").value.trim().toUpperCase(), $("oPw").value);
  [$("oCode"), $("oPw")].forEach(i => i.onkeydown = e => { if (e.key === "Enter") $("oGo").click(); });

  async function open(code, pw) {
    $("oErr").textContent = "";
    try {
      cls = await call("sd_teacher_view", { p_code: code, p_password: pw });
      auth = { p_code: code, p_password: pw };
      sessionStorage.setItem("sd_teacher", JSON.stringify(auth));
      $("openCard").classList.add("hidden"); $("newCard").classList.add("hidden"); $("classView").classList.remove("hidden");
      draw();
    } catch (e) { $("oErr").textContent = /No class/.test(e.message) ? "No class with that code. Use the 6-letter code you got when you made the class, not its name." : e.message; }
  }
  $("refresh").onclick = () => open(auth.p_code, auth.p_password);
  $("close").onclick = () => { sessionStorage.removeItem("sd_teacher"); location.reload(); };

  // One row per student, worked out from the saved game
  function rows() {
    return cls.students.map(s => {
      const st = s.stats || {}, m = s.mastery || {};
      return {
        id: s.id, name: s.name, best: s.best || 0, furthest: SD.Net.bestWords(s.best), quality: st.boards ? Math.round(st.qSum / st.boards) : null,
        boards: st.boards || 0, clean: s.clean || 0, built: st.built || 0, stopped: s.stopped || 0, badges: s.badges || 0,
        hand: Object.values(m).reduce((a, b) => a + (b || 0), 0), safe: st.quickGear || 0, sweep: st.sweep || 0, waves: st.wave || 0,
        tools: s.upgrades || 0, days: s.days ? s.days.run : 0, updated: s.updated
      };
    });
  }
  const COLS = [
    ["name", "Name"], ["furthest", "Furthest", "best"], ["quality", "Board quality"], ["boards", "Boards"], ["clean", "Clean"], ["built", "Defenses"],
    ["waves", "Waves held"], ["hand", "Hand skills"], ["safe", "Safe starts"], ["badges", "Badges"], ["updated", "Last played"]
  ];
  function ago(t) {
    if (!t) return "-"; const m = (Date.now() - new Date(t)) / 60000;
    return m < 2 ? "just now" : m < 60 ? Math.round(m) + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : (Math.round(m / 1440) === 1 ? "1 day ago" : Math.round(m / 1440) + " days ago");
  }
  function draw() {
    $("cName").textContent = cls.name; $("cCode").textContent = cls.code;
    const R = rows();
    const played = R.filter(r => r.boards > 0), avg = k => played.length ? Math.round(played.reduce((a, r) => a + (r[k] || 0), 0) / played.length) : 0;
    $("sum").innerHTML = [["Students", R.length], ["Have played", played.length], ["Avg board quality", played.length ? avg("quality") : "-"], ["Clean boards", R.reduce((a, r) => a + r.clean, 0)], ["Waves held", R.reduce((a, r) => a + r.waves, 0)]]
      .map(([t, v]) => `<div class="stat"><span class="dim">${t}</span><b>${v}</b></div>`).join("");
    const key = (COLS.find(c => c[0] === sortK) || [])[2] || sortK;
    R.sort((a, b) => { const x = a[key], y = b[key]; const c = typeof x === "string" ? x.localeCompare(y) : (x == null ? -1 : x) - (y == null ? -1 : y); return sortUp ? c : -c; });
    $("tbl").innerHTML = `<tr>${COLS.map(([k, t]) => `<th data-k="${k}" class="${k === sortK ? "sorted" : ""}">${t}${k === sortK ? (sortUp ? " ▲" : " ▼") : ""}</th>`).join("")}<th></th></tr>` +
      (R.length ? R.map(r => `<tr><td><b>${esc(r.name)}</b></td><td style="white-space:nowrap">${esc(r.furthest)}</td>
        <td class="n">${r.quality == null ? "-" : `<span class="bar" style="width:${r.quality * 0.5}px;background:${r.quality >= 80 ? "#3aa55a" : r.quality >= 60 ? "#f2b632" : "#d9483b"}"></span>${r.quality}`}</td>
        ${["boards", "clean", "built", "waves", "hand", "safe", "badges"].map(k => `<td class="n">${r[k]}</td>`).join("")}
        <td class="dim">${ago(r.updated)}</td>
        <td style="white-space:nowrap"><button class="small" data-pin="${r.id}" data-n="${esc(r.name)}">New PIN</button> <button class="small del" data-del="${r.id}" data-n="${esc(r.name)}">Remove</button></td></tr>`).join("")
        : `<tr><td colspan="12" class="dim">No students yet. Share the class code.</td></tr>`);
    document.querySelectorAll("#tbl th[data-k]").forEach(th => th.onclick = () => { if (sortK === th.dataset.k) sortUp = !sortUp; else { sortK = th.dataset.k; sortUp = th.dataset.k === "name"; } draw(); });
    document.querySelectorAll("[data-pin]").forEach(b => b.onclick = async () => {
      const pin = prompt("New 4-number PIN for " + b.dataset.n + ":"); if (pin == null) return;
      try { await call("sd_teacher_reset_pin", Object.assign({ p_student: b.dataset.pin, p_pin: pin.trim() }, auth)); alert("Done. " + b.dataset.n + " signs in with the new PIN."); }
      catch (e) { alert(e.message); }
    });
    document.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
      if (!confirm("Remove " + b.dataset.n + " and all their progress? This can't be undone.")) return;
      try { await call("sd_teacher_remove", Object.assign({ p_student: b.dataset.del }, auth)); open(auth.p_code, auth.p_password); } catch (e) { alert(e.message); }
    });
    const se = cls.settings || {};
    $("gStars").value = se.goalStars || 2; $("gQual").value = se.goalQuality != null ? se.goalQuality : 60;
  }
  $("gSave").onclick = async () => {
    const st = Math.min(3, Math.max(1, +$("gStars").value || 2)), q = Math.min(100, Math.max(0, +$("gQual").value || 0));
    try { await call("sd_teacher_settings", Object.assign({ p_settings: { goalStars: st, goalQuality: q } }, auth)); cls.settings = { goalStars: st, goalQuality: q }; $("gMsg").style.color = "#2b8a4a"; $("gMsg").textContent = "Saved. Students get it the next time they save."; }
    catch (e) { $("gMsg").style.color = ""; $("gMsg").textContent = e.message; }
  };
  $("csv").onclick = () => {
    const R = rows(), q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const all = COLS.concat([["sweep", "Sweeps"], ["tools", "Tools owned"], ["days", "Days in a row"]]);
    const lines = [all.map(c => q(c[1])).join(",")].concat(R.map(r => all.map(([k]) => q(k === "updated" ? (r.updated || "") : r[k])).join(",")));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = "shop-defense-" + cls.code + ".csv"; a.click();
  };

  const saved = sessionStorage.getItem("sd_teacher");
  if (saved) { try { const a = JSON.parse(saved); open(a.p_code, a.p_password); } catch (e) { } }
})();
