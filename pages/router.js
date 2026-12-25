"use strict";
// Job: Draws the current tab, keeps the header text, tracks which screen or step is showing.
let GAMESPOS = null;   // Games tab: where you were when you left (null until the first visit is done)
let GAMESCLICK = false;   // the Games tab button was tapped (even when Games was already open)
let LSESS = null;   // Stats: the session page being viewed (a history id, or "now")

let PREV = false;   // before a session: the previous sessions list is showing
let PICK = 0;   // start flow: 0 = landing ("Start Now"), 1 = choosing players, 2 = playing order

let REFOCUS = false;

function render() {
  if (!st.session) st.tab = PREV ? "stats" : "players";   // before a session there is only the start page (or the previous sessions list)
  document.body.classList.toggle("start", !st.session);
  document.body.classList.toggle("landing", !st.session && !PICK && !PREV);
  document.querySelectorAll("nav button").forEach((b) => { const on = b.dataset.tab === st.tab; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  placePill();
  const v = document.getElementById("view");
  const before = FLIP && st.tab === "court" && lastTab === "court" ? snap() : null;
  const tabChanged = lastTab !== null && lastTab !== st.tab;
  if (tabChanged && lastTab === "games") GAMESPOS = { y: window.scrollY };
  FLIP = false; lastTab = st.tab;
  const restoreY = st.tab === "games" && tabChanged && GAMESPOS ? GAMESPOS.y : null;   // already scrolled here once: stay put
  v.replaceChildren(st.tab === "court" ? courtView() : st.tab === "games" ? gamesView() : st.tab === "results" ? resultsView() : st.tab === "stats" ? statsView() : playersView());
  if (before) flip(before);
  if (POST) { const f = POST; POST = null; if (!calm()) f(); }
  if (tabChanged && !calm() && v.firstChild) v.firstChild.classList.add("fadein");
  if (ENTER) { ENTER = false; const c = v.querySelector(".court"); if (c && !calm()) c.classList.add("enter"); }
  softUpdate();
  if (restoreY !== null) window.scrollTo(0, restoreY);   // straight away, so the page never shows the top first
  else if (st.tab === "games" && (tabChanged || GAMESCLICK)) requestAnimationFrame(scrollToCurrentGame);
  GAMESCLICK = false;
  if (REFOCUS) { REFOCUS = false; const ni = document.getElementById("newName"); if (ni) ni.focus(); }
  const ub = document.getElementById("undoBtn");   // Undo lives in the header, in front of Settings, while a session is on
  if (ub) { ub.hidden = !st.session; ub.disabled = !(st.session && st.session.undo.length); }
  const p = planned();
  const sub = document.getElementById("hsub");
  if (!st.session) { sub.textContent = PREV ? "Previous sessions" : PICK ? (PICK === 2 ? "Set the playing order" : "Pick who is coming") : ""; return; }
  const gs = goodStop(), lines = [h("div", {}, "Game " + games().length + (p ? " of about " + p : ""))];
  if (gs && gs.now) lines.push(h("div", {}, h("span", { class: "stoptag" }, "Good time to stop here")));
  else if (gs) lines.push(h("div", {}, "Next good stop: game " + gs.game + ", " + gs.away));
  sub.replaceChildren(...lines);
}

/* The Start button text follows how many players are switched on. */
function softUpdate() {
  const b = document.getElementById("startBtn");
  if (b) {
    const here = st.roster.filter((r) => r.here).length;
    b.disabled = here < 4;
    b.textContent = here >= 4 ? "Start matchups (" + here + " here)" : "Need 4 players here to start";
  }
}
