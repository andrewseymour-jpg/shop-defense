// Online co-op: two Chromebooks, one fort. The host makes a room code, the friend types it in.
// Messages go through Supabase Realtime (broadcast) when js/config.js is set,
// otherwise through a BroadcastChannel (two tabs of the same browser: demo and tests).
(function () {
  const $ = id => document.getElementById(id);
  const me = Math.random().toString(36).slice(2, 10);
  let ch = null, role = null, room = null, friend = null, helloT = null, lastSnap = 0, watchT = null, onStatus = null;

  // ---------- Transport ----------
  function openChannel(name, onMsg) {
    const C = SD.CONFIG || {};
    if (SD.Net.online) return realtime(C, name, onMsg);
    const bc = new BroadcastChannel("sd-coop-" + name);
    bc.onmessage = e => onMsg(e.data.ev, e.data.p);
    return { send: (ev, p) => bc.postMessage({ ev, p }), close: () => bc.close() };
  }
  // Supabase Realtime speaks the Phoenix channel protocol over a WebSocket
  function realtime(C, name, onMsg) {
    const url = C.supabaseUrl.replace(/^http/, "ws").replace(/\/$/, "") + "/realtime/v1/websocket?apikey=" + encodeURIComponent(C.supabaseKey) + "&vsn=1.0.0";
    const topic = "realtime:sd-coop-" + name;
    let ws, ref = 0, joined = false, hb = null, closed = false;
    const queue = [];
    function connect() {
      ws = new WebSocket(url);
      ws.onopen = () => {
        ws.send(JSON.stringify({ topic, event: "phx_join", ref: String(++ref), join_ref: "1",
          payload: Object.assign({ config: { broadcast: { self: false, ack: false }, presence: { key: "" }, private: false } }, /^eyJ/.test(C.supabaseKey) ? { access_token: C.supabaseKey } : {}) }));
        hb = setInterval(() => { if (ws.readyState === 1) ws.send(JSON.stringify({ topic: "phoenix", event: "heartbeat", payload: {}, ref: String(++ref) })); }, 25000);
      };
      ws.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.topic !== topic) return;
        if (m.event === "phx_reply" && m.payload && m.payload.status === "ok" && !joined) { joined = true; queue.splice(0).forEach(x => ws.send(x)); }
        else if (m.event === "broadcast" && m.payload) onMsg(m.payload.event, m.payload.payload);
      };
      ws.onclose = () => { clearInterval(hb); joined = false; if (!closed) setTimeout(connect, 1500); };
    }
    connect();
    return {
      send(ev, p) {
        const x = JSON.stringify({ topic, event: "broadcast", ref: String(++ref), join_ref: "1", payload: { type: "broadcast", event: ev, payload: p } });
        if (joined && ws.readyState === 1) ws.send(x); else if (ev !== "snap" && queue.length < 50) queue.push(x);
      },
      close() { closed = true; try { ws.close(); } catch (e) { } }
    };
  }

  // Every message carries who sent it, so a third person in the room is ignored
  function send(ev, p) { if (ch) ch.send(ev, { from: me, to: friend, d: p }); }
  function status(text) { if (onStatus) onStatus(text); }
  const myName = () => (SD.Net.session() && SD.Net.session().name) || "Friend";

  // ---------- Host ----------
  function host(cb) {
    leave(true);
    onStatus = cb; role = "host";
    room = Array.from({ length: 4 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ"[Math.floor(Math.random() * 23)]).join("");
    ch = openChannel(room, (ev, m) => {
      if (!m || m.from === me || (m.to && m.to !== me)) return;
      if (ev === "hello" && (!friend || friend === m.from)) {
        const first = !friend; friend = m.from;
        if (first) { SD.Game.startHost(m.d); wrapFx(); SD.Hook.toast(m.d.name + " joined!", "Room " + room, "daily"); status(m.d.name + " joined! Press Start the game."); }
        send("welcome", { name: myName(), look: SD.Game.myLook() });
      }
      if (m.from !== friend) return;
      if (ev === "in") SD.Game.remoteIn(m.d);
      if (ev === "bye") { SD.Hook.toast(m.d.name + " left", "Back to one player", "streak"); friend = null; SD.Game.stopHost(); status("Your friend left."); }
    });
    status("Room code: " + room + ". Waiting for a friend...");
    return room;
  }

  // ---------- Guest ----------
  function join(code, cb) {
    leave(true);
    onStatus = cb; role = "guest"; room = String(code || "").trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(room)) { status("Room codes are 4 letters."); role = null; return; }
    ch = openChannel(room, (ev, m) => {
      if (!m || m.from === me || (m.to && m.to !== me)) return;
      if (ev === "welcome" && !friend) {
        friend = m.from; clearInterval(helloT);
        SD.Game.startGuest(); lastSnap = performance.now();
        SD.UI.closeAll && SD.UI.closeAll();
        status("Joined " + m.d.name + "!");
        watchT = setInterval(watch, 500);
      }
      if (m.from !== friend) return;
      if (ev === "snap") { lastSnap = performance.now(); SD.Game.applySnap(m.d); }
      if (ev === "hook") SD.Hook.ev(m.d[0], m.d[1]);
      if (ev === "result") { SD.Game.guestResult(m.d); showResult(m.d); }
      if (ev === "bye") { friend = null; showWait("The host left the game.", true); }
    });
    const hello = () => send("hello", { name: myName(), look: SD.Game.myLook(), boosts: SD.Game.myBoosts() });
    hello(); helloT = setInterval(hello, 1000);
    status("Looking for room " + room + "...");
    setTimeout(() => { if (role === "guest" && !friend) status("No game found with code " + room + ". Check the code."); }, 8000);
  }
  // Guest: waiting screens while the host is in the store or the summary
  let resultUntil = 0;
  let pingT = 0;
  function watch() {
    if (role !== "guest" || !friend) return;
    if (performance.now() - pingT > 2000) { pingT = performance.now(); send("in", { hb: 1 }); } // still here
    if (performance.now() - lastSnap > 8000) return showWait("Lost the host. Check the internet.", true);
    const c = SD.Game.coop();
    if (performance.now() < resultUntil) return;
    if (c.phase === "shop" || c.phase === "summary") showWait("The host is in the tool store. Get ready!");
    else if (c.busy) hideWait(), banner("The host is picking a fastener");
    else hideWait(), banner("");
  }
  function showResult(r) {
    resultUntil = performance.now() + 3500;
    showWait(r.lost ? "They got in! The host will try again." : "Wave held! " + "★".repeat(r.stars) + "  +" + r.coins + " coins for you");
  }
  function showWait(text, end) {
    $("coopText").textContent = text; $("ovCoop").classList.add("on");
    $("coopLeave").textContent = end ? "OK" : "Leave";
  }
  function hideWait() { $("ovCoop").classList.remove("on"); }
  function banner(t) { const b = $("coopBanner"); b.textContent = t; b.style.display = t ? "block" : "none"; }

  // Leave: the guest saves and reloads its own game
  function leave(quiet) {
    if (ch) { send("bye", { name: myName() }); const c = ch; setTimeout(() => c.close(), 300); }
    clearInterval(helloT); clearInterval(watchT); unwrapFx();
    const wasGuest = role === "guest" && friend;
    ch = null; friend = null;
    if (role === "host") SD.Game.stopHost();
    role = null; room = null;
    if (!quiet) status("");
    if (wasGuest) { SD.save(); setTimeout(() => location.reload(), 350); }
  }

  // ---------- Effects: the host records floating words, particles, shakes and sounds for the guest ----------
  let fx = [], orig = null;
  function wrapFx() {
    if (orig) return;
    const FX = SD.FX; orig = { float: FX.float, emit: FX.emit, addShake: FX.addShake, S: Object.assign({}, FX.S) };
    FX.float = (...a) => { rec(["f", a]); return orig.float(...a); };
    FX.emit = (...a) => { if (a[0] !== "coin" || Math.random() < 0.5) rec(["e", a]); return orig.emit(...a); };
    FX.addShake = n => { rec(["k", [n]]); return orig.addShake(n); };
    for (const k in orig.S) FX.S[k] = (...a) => { if (k !== "tick") rec(["s", [k]]); return orig.S[k](...a); };
  }
  function unwrapFx() { if (!orig) return; const FX = SD.FX; FX.float = orig.float; FX.emit = orig.emit; FX.addShake = orig.addShake; Object.assign(FX.S, orig.S); orig = null; fx = []; }
  function rec(e) { if (fx.length < 60) fx.push(e); }
  function takeFx() { const f = fx; fx = []; return f; }
  function playFx(list) {
    for (const [t, a] of list || []) {
      if (t === "f") SD.FX.float(...a); else if (t === "e") SD.FX.emit(...a); else if (t === "k") SD.FX.addShake(a[0]);
      else if (t === "s" && SD.FX.S[a[0]]) SD.FX.S[a[0]]();
    }
  }

  addEventListener("beforeunload", () => { if (ch) send("bye", { name: myName() }); });
  document.addEventListener("DOMContentLoaded", () => { const b = $("coopLeave"); if (b) b.onclick = () => leave(); });

  SD.Coop = { host, join, leave, send, takeFx, playFx, role: () => role, room: () => room, friend: () => !!friend, setStatus: cb => { onStatus = cb; } };
})();
