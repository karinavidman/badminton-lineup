"use strict";
// Job: Every player's strength score now, and how it changed (this session, last session, last game).
/* Replays every game that had a winner, oldest first, keeping snapshots so the changes can be read off.
   Same maths as rat(), but keyed by name for everyone who has ever played. */
function ratingTable() {
  const m = new Map(), labels = new Map();
  const srcs = st.history.map((x) => ({ events: x.events, label: (p) => x.names[p] || "#" + (p + 1) }));
  if (st.session) srcs.push({ events: ev(), label: (p) => name(p) });
  let lastBefore = null, lastKeys = [];
  srcs.forEach((s) => {
    s.start = new Map(m);
    s.events.forEach((e) => {
      if (e.t !== "game" || (e.w !== "a" && e.w !== "b")) return;
      const a = e.a.map(s.label), b = e.b.map(s.label);
      [...a, ...b].forEach((q) => labels.set(lc(q), q));
      lastBefore = new Map(m); lastKeys = [...a, ...b].map(lc);
      eloGame(m, a, b, e.w, e.sc);
    });
    s.end = new Map(m);
  });
  st.roster.forEach((r) => { if (!r.gone && r.name.trim()) labels.set(lc(r.name), r.name.trim()); });
  const val = (map, k) => Math.round(map.has(k) ? map.get(k) : 1500);
  const change = (before, after, k) => val(after, k) - val(before, k);
  const live = st.session ? srcs[srcs.length - 1] : null, done = st.history.length ? srcs[st.history.length - 1] : null;
  const rows = [...labels.keys()].map((k) => ({
    key: k, label: labels.get(k), rating: val(m, k), isNew: !m.has(k),
    d: {
      session: live ? change(live.start, m, k) : null,
      lastSession: done ? change(done.start, done.end, k) : null,
      lastGame: lastBefore && lastKeys.includes(k) ? change(lastBefore, m, k) : null,
    },
  }));
  return { rows, windows: { session: !!live, lastSession: !!done, lastGame: !!lastBefore } };
}
