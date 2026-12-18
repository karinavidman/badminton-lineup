"use strict";
// Job: Changing who is on the roster: find, count, add, drop, reorder, walk-ins, batch changes.
function move(i, d) { const r = st.roster; [r[i], r[i + d]] = [r[i + d], r[i]]; save(); render(); }

/* A player who turns up mid-session: bottom of the priority list, next game. */
function addWalkIn(nm) {
  st.session.undo.push(JSON.stringify({ events: st.session.events, roster: st.roster }));
  st.roster = st.roster.concat([{ name: nm, here: true }]);
  st.session.events = ev().concat([{ t: "arrive", p: st.roster.length - 1 }]);
  rememberName(nm); FLIP = true; save(); render();
}

const rosterIdx = (nm) => st.roster.findIndex((r) => !r.gone && lc(r.name) === lc(nm));

const rosterCount = () => st.roster.filter((r) => r.name.trim() && !r.gone).length;

/* Setup only: put a saved player at the end of the roster (priority = tick order). */
function rosterAdd(nm) {
  if (rosterIdx(nm) >= 0 || rosterCount() >= MAXP) return false;
  st.roster.push({ name: nm, here: true });
  save(); render(); return true;
}

function rosterDrop(nm) {
  const i = rosterIdx(nm);
  if (i >= 0) { st.roster.splice(i, 1); save(); render(); }
}

/* Live session, one step: add several walk-ins and remove several players, one Undo brings it all back. */
function applyRosterChanges(adds, removes) {
  const s = S(), base = st.roster.length;
  let events = ev().slice();
  removes.forEach((p) => { if (s.status[p] === "in") events.push({ t: "leave", p }); });
  adds.forEach((_, i) => events.push({ t: "arrive", p: base + i }));
  commit(events, () => {
    removes.forEach((p) => { st.roster[p].gone = true; });
    adds.forEach((nm) => { st.roster.push({ name: nm, here: true }); rememberName(nm); });
  });
}
