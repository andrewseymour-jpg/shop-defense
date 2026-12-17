window.SD = window.SD || {};

/* Demo mode for people trying the game before buying it: open index.html?demo (or demo.html).
   Loaded right after config.js, before net.js reads the server settings and game.js reads the save.
   - No class server: SD.CONFIG is emptied, so nothing is sent anywhere.
   - Nothing saved: the game's own keys (sd_save_v1, sd_session_v1, sd_demo_server_v1 ...) live in memory only, so a demo
     never reads or overwrites a real save on the same computer. Every visit starts fresh. Graphics choice (sd_gfx) stays real.
   - Start screen: no My class, no teacher link, no online play; Quick game can start at any level.
   - The pause menu's Teacher tools are open (as "Demo tools"): coins, next wave or level, any level, unlock all tools.
   Without ?demo this file does nothing. */
SD.DEMO = /[?&]demo\b/.test(location.search);
(function () {
  if (!SD.DEMO) return;
  if (SD.CONFIG) { SD.CONFIG.supabaseUrl = ""; SD.CONFIG.supabaseKey = ""; }

  // ---- storage: the game's keys go to memory ----
  const mem = { sd_tools: "1" };
  const ours = (k) => /^sd_/.test(String(k)) && k !== "sd_gfx";
  const P = Storage.prototype, get = P.getItem, set = P.setItem, del = P.removeItem;
  P.getItem = function (k) { return ours(k) ? (k in mem ? mem[k] : null) : get.call(this, k); };
  P.setItem = function (k, v) { if (ours(k)) mem[k] = String(v); else set.call(this, k, v); };
  P.removeItem = function (k) { if (ours(k)) delete mem[k]; else del.call(this, k); };

  // ---- the start screen and the menu ----
  const $ = (id) => document.getElementById(id);
  const hide = (id) => { const e = $(id); if (e) e.style.display = "none"; };
  let quickSet = false;
  function fixTitle() {
    const body = $("titleBody"); if (!body) return;
    // hidden, and their keys (C, and 2 on the Quick game screen) do nothing
    ["tClass", "tOnline"].forEach((id) => { hide(id); const e = $(id); if (e) e.onclick = null; });
    const q = $("tQuick"), qs = q && q.querySelector("small");
    if (qs && qs.textContent !== "Endless waves. Start at any level") qs.textContent = "Endless waves. Start at any level";
    // Quick game: start on Level 1 (the list opens on the furthest level, here Endless)
    const l1 = body.querySelector('[data-l="1"]');
    if (l1 && !quickSet) { quickSet = true; l1.click(); }
    if (!l1) quickSet = false;
    const foot = body.querySelector(".tFoot");
    if (foot && !foot.dataset.demo) { foot.dataset.demo = "1"; foot.innerHTML = "<b>Demo version.</b> No sign-in. Nothing is saved: reload to start over.<br>In the game, press Esc and pick <b>Demo tools</b> (T) to jump to any level, add coins or unlock every tool."; }
    const who = body.querySelector(".who span"); if (who && who.textContent !== "Demo") who.textContent = "Demo";
    const h1 = body.querySelector("h1"); if (h1 && !/Demo/.test(h1.textContent)) h1.textContent += " (Demo)";
  }
  function fixMenu() {
    const body = $("menuBody"); if (!body) return;
    hide("mClass"); const mc = $("mClass"); if (mc) mc.onclick = null;
    body.querySelectorAll("button, h2, .dim").forEach((e) => {
      if (e.children.length > 3) return;
      e.childNodes.forEach((n) => { if (n.nodeType !== 3) return; const t = n.textContent.replace("Teacher tools", "Demo tools").replace("For teachers: ", "Try it: "); if (t !== n.textContent) n.textContent = t; });
    });
  }
  function watch() {
    [["titleBody", fixTitle], ["menuBody", fixMenu]].forEach(([id, fn]) => {
      const e = $(id); if (!e) return;
      new MutationObserver(fn).observe(e, { childList: true, subtree: true }); fn();
    });
    document.title = "Shop Defense (Demo)";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch();

  // Quick game can start at any level: wrap SD.UI.title when ui.js sets SD.UI
  let ui;
  Object.defineProperty(SD, "UI", {
    configurable: true,
    get: () => ui,
    set: (v) => {
      const title = v.title;
      v.title = (G, o) => { const r = title(G, Object.assign({}, o, { maxLevel: Math.max(6, o.maxLevel || 1) })); fixTitle(); return r; };
      ui = v;
    }
  });
})();
