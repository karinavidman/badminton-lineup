"use strict";
// Job: Changing who is on the roster: find, count, add, drop, reorder, walk-ins, batch changes.
function move(i, d) { const r = st.roster; [r[i], r[i + d]] = [r[i + d], r[i]]; save(); render(); }

const rosterIdx = (nm) => st.roster.findIndex((r) => !r.gone && lc(r.name) === lc(nm));

const rosterCount = () => st.roster.filter((r) => r.name.trim() && !r.gone).length;

/* Setup only: switch a player here or not here. Not here goes to the very bottom of the order,
   and coming back puts them just below the players who are here. */
function toggleHere(i) {
  const r = st.roster[i];
  r.here = !r.here;
  st.roster.splice(i, 1);
  st.roster.splice(r.here ? st.roster.filter((x) => x.here).length : st.roster.length, 0, r);
  save(); render();
}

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
