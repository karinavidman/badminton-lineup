"use strict";
// Job: What happens to the session: start, finish a game, undo, mark an arrival.
/* The winning side is saved on the game that just finished, then the next
   game starts. With no next game (too few players) it only records the winner. */
function finishGame(w, sc) {
  const evs = ev().slice(), nxt = E.nextGame(n(), evs, st.settings.mode, planned(), null, rat());
  let li = -1; evs.forEach((e, i) => { if (e.t === "game") li = i; });
  if (w && li >= 0) evs[li] = Object.assign({}, evs[li], sc ? { w, sc } : { w });   // sc = final score [a, b] from the scoreboard
  if (nxt) evs.push({ t: "game", a: nxt.a, b: nxt.b, ts: Date.now() });
  else if (!w) return;
  commit(evs);
}

function startSession() {
  st.roster.forEach((r) => { r.name = r.name.trim(); rememberName(r.name); });
  const events = [];
  st.roster.forEach((r, p) => { if (r.here) events.push({ t: "arrive", p }); });
  const g = E.nextGame(n(), events, st.settings.mode, planned(), null, rat());
  events.push({ t: "game", a: g.a, b: g.b, ts: Date.now() });
  st.session = { events, undo: [], startedAt: Date.now() };
  PICK = 0; st.tab = "court"; ENTER = true; save(); render();
}

function undo() {
  const snap = st.session.undo.pop();
  if (!snap) return;
  const o = JSON.parse(snap);
  st.session.events = o.events; st.roster = o.roster;
  FLIP = true; save(); render();
}

function doArrive(p) { closeSheet(); commit(ev().concat([{ t: "arrive", p }])); }

function diffSub(cur, rep) {
  const g = rep.filter((e) => e.t === "game").pop();
  return [...g.a, ...g.b].find((x) => ![...cur.a, ...cur.b].includes(x));
}
