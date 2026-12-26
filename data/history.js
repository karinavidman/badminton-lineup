"use strict";
// Job: Ending a session, backup file, restore, and wiping everything.
const lastEnded = () => st.history.reduce((m, x) => Math.max(m, x.ended || 0), 0);

const needsBackup = () => st.history.length > 0 && (!st.lastBackup || st.lastBackup < lastEnded());

function endSession() {
  const s = st.session, mvps = sessionMvps();   // worked out before the session is cleared
  GAMESPOS = null;
  if (games().length) {
    st.history.push({ id: s.startedAt, date: new Date(s.startedAt).toISOString(), ended: Date.now(),
      names: st.roster.map((r, i) => r.name.trim() || "#" + (i + 1)), events: s.events });
  }
  PICK = 0; st.session = null; st.roster = []; st.tab = "players"; save(); render();
  if (mvps) celebrate(mvps);
  if (st.history.length && st.settings.autoBackup !== false) backup(true);   // file saved automatically when a session ends (Settings can turn this off)
}

/* Throw the live session away: nothing is added to history, the leaderboard or the ratings.
   A session that was continued from the past goes back into history exactly as it was. */
function scrapSession() {
  const orig = st.session.orig;
  if (orig) { st.history.push(orig); st.history.sort((a, b) => (a.ended || 0) - (b.ended || 0)); }
  GAMESPOS = null; PICK = 0; st.session = null; st.roster = []; st.tab = "players"; save(); render(); window.scrollTo(0, 0);
  toast(orig ? "Scrapped. The original session is back in your history" : "Session scrapped. Nothing was saved");
}

/* Open a past session again as the live one, so it carries on from its last game. It leaves
   history while it runs (so nothing counts twice) and goes back when it ends. */
function resumeSession(x) {
  if (st.session) return;
  st.history = st.history.filter((y) => y !== x);
  st.roster = x.names.map((nm) => ({ name: nm, here: true }));
  st.session = { events: JSON.parse(JSON.stringify(x.events)), undo: [], startedAt: x.id, orig: x };
  PREV = false; PICK = 0; LSESS = null; GAMESPOS = null; st.tab = "court"; ENTER = true; save(); render(); window.scrollTo(0, 0);
  toast("Continuing " + dayShort(x.date));
}

async function backup(auto) {
  st.lastBackup = Date.now(); save();
  const text = JSON.stringify({ app: "badminton-lineup", format: 1, saved: new Date().toISOString(), data: st });
  const fname = "lineup-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  const file = new File([text], fname, { type: "application/json" });
  try {
    if (!auto && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Badminton lineup backup" }); render(); if (SETDRAW) SETDRAW(); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file); a.download = fname; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  render(); if (SETDRAW) SETDRAW();
}

function restorePick() {
  const inp = h("input", { type: "file", accept: "application/json,.json" });
  inp.addEventListener("change", async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    let d;
    try { d = JSON.parse(await f.text()); } catch (e) { d = null; }
    const x = d && d.app === "badminton-lineup" && d.data;
    if (!x || !Array.isArray(x.roster) || !x.roster.every((r) => r && typeof r.name === "string") || !x.settings || typeof x.settings !== "object"
      || (x.saved && !Array.isArray(x.saved)) || (x.history && !(Array.isArray(x.history) && x.history.every((e) => e && Array.isArray(e.events) && Array.isArray(e.names))))) {
      openSheet(h("div", {}, h("h2", {}, "That file can't be restored"), h("p", { class: "muted" }, "Choose a backup file made by this app."),
        h("button", { class: "btn block", onclick: closeSheet }, "OK")));
      return;
    }
    const nh = (x.history || []).length, ns = (x.saved || []).length;
    confirmSheet("Replace everything with this backup?", "From " + dayLong(d.saved) + ". It has " + plural(ns, "saved player") + " and " + plural(nh, "past session") + ". What is on this phone now will be replaced.",
      "Restore", () => { localStorage.setItem(KEY, JSON.stringify(x)); location.reload(); });
  });
  inp.click();
}

/* Wipe everything this app stored on the phone and start from a blank app. */
async function clearAll() {
  try {
    localStorage.removeItem(KEY);
    if ("serviceWorker" in navigator) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
  } catch (e) { /* reload anyway */ }
  location.replace(location.pathname + "?v=" + Date.now());
}
