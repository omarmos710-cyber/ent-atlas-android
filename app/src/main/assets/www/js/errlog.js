/* Problems log. Errors the app deliberately survives (a damaged saved value, a blocked storage, a failed
   download…) used to vanish in empty catch blocks; they are now kept here, last 50, on this device only.
   Code reports one with  globalThis.logErr?.(e)  (safe even if this file did not load).
   See it on the More page (Problems log: Send / Clear), or run errLog() in the browser console. */
(function () {
  const KEY = "ent.errlog", MAX = 50;
  let L = [], timer = 0;
  try { const a = JSON.parse(localStorage.getItem(KEY) || "[]"); if (Array.isArray(a)) L = a } catch (e) { L = [] }
  const save = () => { timer = 0; try { localStorage.setItem(KEY, JSON.stringify(L.slice(-MAX))) } catch (e) { /* storage full or blocked */ } };
  const text = e => {
    try {
      if (e && e.stack) {
        /* Safari's stack has no message line, so put "Name: message" in front when it is missing */
        const st = String(e.stack).split("\n").slice(0, 3).join(" | "), head = (e.name ? e.name + ": " : "") + (e.message || "");
        return e.message && st.indexOf(e.message) < 0 ? head + " | " + st : st;
      }
      if (e && e.message) return (e.name ? e.name + ": " : "") + e.message;
      return String(e);
    } catch (x) { return "(unreadable error)" }
  };
  /* the same problem again only raises its count, so one failing loop cannot flood the log */
  self.logErr = function (e, where) {
    try {
      const msg = String(text(e)).slice(0, 500), w = String(where || "").slice(0, 40), last = L[L.length - 1];
      if (last && last.m === msg && last.w === w) { last.n = (last.n || 1) + 1; last.t = Date.now() }
      else { L.push({ t: Date.now(), w, m: msg, n: 1 }); if (L.length > MAX) L = L.slice(-MAX) }
      if (!timer) timer = setTimeout(save, 1000);
    } catch (x) { /* the log itself must never throw */ }
  };
  self.errLogList = () => L.slice();
  self.errLog = () => L.map(r => new Date(r.t).toISOString() + (r.w ? " [" + r.w + "]" : "") + (r.n > 1 ? " ×" + r.n : "") + "  " + r.m).join("\n");
  self.errLogClear = () => { L = []; try { localStorage.removeItem(KEY) } catch (e) { } };
  addEventListener("error", ev => { if (ev && (ev.error || ev.message)) self.logErr(ev.error || ev.message, "uncaught") });
  addEventListener("unhandledrejection", ev => self.logErr(ev && ev.reason, "promise"));

  /* the More page card */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  self.errLogHTML = function () {
    const n = L.length;
    return `<section><h2 class="msec">Problems log</h2><div class="card set" id="errlog"><p class="lede small">${n
      ? `${n} problem${n > 1 ? "s" : ""} the app recovered from, newest: ${esc(new Date(L[n - 1].t).toLocaleString())}. Saved on this phone only; send it when reporting a bug.`
      : "No problems recorded on this phone."}</p>${n ? `<div class="two"><button class="btn" id="el-send">Send the log</button><button class="btn" id="el-clr">Clear</button></div>` : ""}</div></section>`;
  };
  document.addEventListener("click", async e => {
    const b = e.target.closest && e.target.closest("#el-send,#el-clr");
    if (!b) return;
    const say = t => { try { typeof toast === "function" && toast(t) } catch (x) { } };
    if (b.id === "el-clr") {
      if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = "Tap again to clear"; setTimeout(() => { b.dataset.arm = ""; b.textContent = "Clear" }, 3000); return }
      self.errLogClear(); b.closest(".card").innerHTML = `<p class="lede small">Problems log cleared.</p>`; say("Problems log cleared"); return;
    }
    const txt = "ENT Companion · problems log\n" + navigator.userAgent + "\n\n" + self.errLog();
    try { if (navigator.share) { await navigator.share({ title: "Problems log", text: txt }); return } } catch (err) { if (err && err.name === "AbortError") return }
    if (window.Android && Android.saveBackup) { Android.saveBackup("ent-problems-log.json", JSON.stringify({ note: "ENT Companion problems log", agent: navigator.userAgent, items: L }, null, 1)); return }
    try { await navigator.clipboard.writeText(txt); say("Log copied. Paste it in a message"); return } catch (err) { }
    const u = URL.createObjectURL(new Blob([txt], { type: "text/plain" })), a = document.createElement("a");
    a.href = u; a.download = "ent-problems-log.txt"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  });
})();
