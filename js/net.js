// Class connection: sign in to a class, cloud saves, leaderboard, teacher calls.
// Online through Supabase functions (supabase/schema.sql) when js/config.js has a URL and key,
// otherwise a demo server kept in this browser's localStorage, with the same calls.
(function () {
  const C = SD.CONFIG || {};
  if (C.supabaseUrl) C.supabaseUrl = C.supabaseUrl.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const online = !!(C.supabaseUrl && C.supabaseKey);
  // Older projects give an "anon" key (a JWT, starts with eyJ); newer ones a "publishable" key (sb_publishable_...), which goes only in the apikey header
  const jwt = /^eyJ/.test(C.supabaseKey || "");
  const SKEY = "sd_session_v1";

  async function rpc(fn, args) {
    if (!online) return Demo[fn](args);
    let r;
    try {
      r = await fetch(C.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
        method: "POST",
        headers: Object.assign({ apikey: C.supabaseKey, "Content-Type": "application/json" }, jwt ? { Authorization: "Bearer " + C.supabaseKey } : {}),
        body: JSON.stringify(args)
      });
    } catch (e) { throw new Error("Can't reach the class server"); }
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error((j && j.message) || "Server error");
    if (j && j.error) throw new Error(j.error);
    return j;
  }

  // ---------- Demo server: the same calls, kept in localStorage ----------
  const DKEY = "sd_demo_server_v1";
  const dread = () => { try { return JSON.parse(localStorage.getItem(DKEY)) || { classes: {} }; } catch (e) { return { classes: {} }; } };
  const dwrite = d => localStorage.setItem(DKEY, JSON.stringify(d));
  const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
  function dclass(d, code) { const c = d.classes[String(code || "").trim().toUpperCase()]; if (!c) throw new Error("No class with that code"); return c; }
  function dteach(d, code, pw) { const c = dclass(d, code); if (c.pw !== pw) throw new Error("Wrong password"); return c; }
  function dfind(d, token) { for (const k in d.classes) for (const s of Object.values(d.classes[k].students)) if (s.token === token) return [d.classes[k], s]; throw new Error("Signed out. Join your class again."); }
  const studentRow = s => ({ id: s.id, name: s.name, best: s.best, level: s.level, wave: s.wave, clean: s.clean, badges: s.badges, stopped: s.stopped, quality: s.quality,
    updated: s.updated, created: s.created, stats: s.save && s.save.stats, mastery: s.save && s.save.mastery, upgrades: s.save ? (s.save.upgrades || []).length : 0,
    days: s.save && s.save.days, badgeList: s.save && s.save.badges });
  const Demo = {
    sd_create_class({ p_name, p_password }) {
      if (!p_name || p_name.length > 40) throw new Error("Class name: 1 to 40 letters");
      if (!p_password || p_password.length < 6) throw new Error("Password: at least 6 letters");
      const d = dread(); let code;
      do { code = Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join(""); } while (d.classes[code]);
      d.classes[code] = { code, name: p_name.trim(), pw: p_password, settings: {}, students: {} }; dwrite(d); return code;
    },
    sd_join({ p_code, p_name, p_pin }) {
      const d = dread(), c = dclass(d, p_code), name = String(p_name || "").trim();
      if (!name || name.length > 20) throw new Error("Name: 1 to 20 letters");
      if (!/^[0-9]{4}$/.test(p_pin)) throw new Error("PIN: 4 numbers");
      let s = c.students[name.toLowerCase()];
      if (!s) { const now = new Date().toISOString(); s = c.students[name.toLowerCase()] = { id: uid(), name, pin: p_pin, token: uid(), save: null, best: 0, level: 1, wave: 1, clean: 0, badges: 0, stopped: 0, quality: 0, updated: now, created: now }; }
      else if (s.pin !== p_pin) throw new Error("Wrong PIN");
      dwrite(d);
      return { token: s.token, name: s.name, code: c.code, className: c.name, settings: c.settings, save: s.save };
    },
    sd_save({ p_token, p_save, p_best, p_level, p_wave, p_clean, p_badges, p_stopped, p_quality }) {
      const d = dread(), [c, s] = dfind(d, p_token);
      Object.assign(s, { save: p_save, best: p_best, level: p_level, wave: p_wave, clean: p_clean, badges: p_badges, stopped: p_stopped, quality: p_quality, updated: new Date().toISOString() });
      dwrite(d); return c.settings;
    },
    sd_leaderboard({ p_token }) {
      const d = dread(), [c] = dfind(d, p_token);
      return Object.values(c.students).map(s => ({ name: s.name, best: s.best, level: s.level, wave: s.wave, clean: s.clean, badges: s.badges, stopped: s.stopped, me: s.token === p_token }));
    },
    sd_teacher_view({ p_code, p_password }) {
      const d = dread(), c = dteach(d, p_code, p_password);
      return { code: c.code, name: c.name, settings: c.settings, students: Object.values(c.students).map(studentRow).sort((a, b) => a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1) };
    },
    sd_teacher_settings({ p_code, p_password, p_settings }) { const d = dread(), c = dteach(d, p_code, p_password); c.settings = p_settings; dwrite(d); return { ok: true }; },
    sd_teacher_reset_pin({ p_code, p_password, p_student, p_pin }) {
      if (!/^[0-9]{4}$/.test(p_pin)) throw new Error("PIN: 4 numbers");
      const d = dread(), c = dteach(d, p_code, p_password), s = Object.values(c.students).find(s => s.id === p_student);
      if (s) { s.pin = p_pin; s.token = uid(); } dwrite(d); return { ok: true };
    },
    sd_teacher_remove({ p_code, p_password, p_student }) {
      const d = dread(), c = dteach(d, p_code, p_password);
      for (const k in c.students) if (c.students[k].id === p_student) delete c.students[k];
      dwrite(d); return { ok: true };
    }
  };

  // ---------- Session (the signed-in student on this browser) ----------
  let session = null;
  try { session = JSON.parse(localStorage.getItem(SKEY)); } catch (e) { }
  function setSession(s) { session = s; if (s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY); }

  const NO_CLASS = "No class with that code. Use the 6-letter code from your teacher, not the class name.";
  async function join(code, name, pin) {
    if (String(code || "").trim().length !== 6) throw new Error(NO_CLASS);
    let r;
    try { r = await rpc("sd_join", { p_code: code, p_name: name, p_pin: pin }); }
    catch (e) { throw /No class/.test(e.message) ? new Error(NO_CLASS) : e; }
    setSession({ token: r.token, name: r.name, code: r.code, className: r.className, settings: r.settings || {} });
    return r;
  }
  function signOut() { setSession(null); }

  // Cloud save: at most one call every 4 seconds, always the newest data
  let pending = null, timer = null, lastErr = null;
  function push(data) {
    if (!session) return;
    pending = data;
    if (!timer) timer = setTimeout(flush, 400);
  }
  async function flush() {
    const data = pending; pending = null;
    if (!data || !session) { timer = null; return; }
    const st = data.stats || {};
    try {
      const settings = await rpc("sd_save", { p_token: session.token, p_save: data, p_best: data.best || 0, p_level: data.level || 1, p_wave: data.wave || 1,
        p_clean: st.clean || 0, p_badges: (data.badges || []).length, p_stopped: st.stop || 0, p_quality: st.boards ? Math.round(st.qSum / st.boards) : 0 });
      lastErr = null;
      if (settings && session) { session.settings = settings; setSession(session); if (SD.applyClass) SD.applyClass(); }
    } catch (e) {
      lastErr = e.message;
      if (/Signed out/.test(e.message)) setSession(null);
      else pending = pending || data; // try again later
    }
    timer = pending ? setTimeout(flush, 4000) : null;
  }
  const leaderboard = () => session ? rpc("sd_leaderboard", { p_token: session.token }) : Promise.resolve([]);

  // The furthest a student got, as a number (level * 1000 + wave) and as words
  const bestWords = b => !b ? "-" : Math.floor(b / 1000) > 5 ? "Endless, Wave " + (b % 1000) : "Level " + Math.floor(b / 1000) + ", Wave " + (b % 1000);

  SD.Net = { online, rpc, join, signOut, push, flush, leaderboard, bestWords, session: () => session, error: () => lastErr };
})();
