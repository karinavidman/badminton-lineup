"use strict";
// Job: Player strength scores and win rankings, built from decided games across sessions.
/* Rankings from the games that have a winner. Ties share a rank. */
function rankRows(map) {
  const rows = [...map.values()].map((r) => Object.assign(r, { pct: r.played ? r.won / r.played : 0 }));
  rows.sort((x, y) => y.won - x.won || y.pct - x.pct || x.order - y.order);
  let rank = 0, prev = null;
  rows.forEach((r, i) => { if (!prev || prev.won !== r.won || prev.pct !== r.pct) rank = i + 1; r.rank = rank; prev = r; });
  return rows;
}

/* Count wins for every player and every pair across a list of decided games. Best first. */
function tally(decided) {
  const players = new Map(), pairs = new Map();
  const bump = (map, key, label, won) => {
    const r = map.get(key) || { label, order: map.size, won: 0, played: 0 };
    r.played++; if (won) r.won++; map.set(key, r);
  };
  decided.forEach((g) => ["a", "b"].forEach((side) => {
    const pr = g[side], won = g.w === side;
    pr.forEach((q) => bump(players, lc(q), q, won));
    const srt = pr.slice().sort((x, y) => lc(x).localeCompare(lc(y)));
    bump(pairs, srt.map(lc).join("|"), srt[0] + " & " + srt[1], won);
  }));
  return { pl: rankRows(players), pa: rankRows(pairs) };
}

/* Everyone sharing first place: the same wins and the same win rate. Often one, sometimes several. */
const leaders = (rows) => rows.filter((r) => r.rank === 1);

/* This session's MVP players and best pairs (all of them when there is a tie), or null if no game had a winner. */
function sessionMvps() {
  const decided = decidedGames("today");
  if (!decided.length) return null;
  const t = tally(decided);
  return { players: leaders(t.pl), pairs: leaders(t.pa) };
}

/* One row per calendar week (Monday to Sunday) that had a game with a winner, newest first.
   Every session that starts in that week counts, today's included. Each row has the MVP
   players and the best pairs (everyone tied on wins and win rate is listed). */
function weeklyMvps() {
  const weeks = new Map();
  const add = (date, events, label) => {
    const d = new Date(date), mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
    const list = weeks.get(mon) || [];
    events.forEach((e) => { if (e.t === "game" && (e.w === "a" || e.w === "b")) list.push({ a: e.a.map(label), b: e.b.map(label), w: e.w }); });
    weeks.set(mon, list);
  };
  st.history.forEach((x) => add(x.date, x.events, (p) => x.names[p] || "#" + (p + 1)));
  if (st.session) add(st.session.startedAt, ev(), (p) => name(p));
  return [...weeks.entries()].filter(([, l]) => l.length).sort((x, y) => y[0] - x[0])
    .map(([k, l]) => { const t = tally(l); return { start: k, players: leaders(t.pl), pairs: leaders(t.pa), games: l.length }; });
}

/* One game's effect on the strength scores in map m (keys are lowercase names, everyone starts at 1500).
   a and b are the two pairs of names, w is the winning side. A win over a stronger pair moves you more.
   sc is the recorded score [a, b] when the scoreboard was used: a big win (21-5) moves scores more than a close one (21-19). */
function eloGame(m, a, b, w, sc) {
  const get = (k) => (m.has(k) ? m.get(k) : 1500);
  const ra = (get(lc(a[0])) + get(lc(a[1]))) / 2, rb = (get(lc(b[0])) + get(lc(b[1]))) / 2;
  const mult = sc && sc.length === 2 ? 0.8 + 0.8 * Math.abs(sc[0] - sc[1]) / Math.max(sc[0], sc[1], 1) : 1;   // 1 when no score was recorded
  const d = 24 * mult * ((w === "a" ? 1 : 0) - 1 / (1 + Math.pow(10, (rb - ra) / 400)));
  a.forEach((q) => m.set(lc(q), get(lc(q)) + d));
  b.forEach((q) => m.set(lc(q), get(lc(q)) - d));
}

/* Player strength, worked out fresh each time from every decided game, in
   order: past sessions, then today. A simple team Elo (everyone starts at
   1500, a win over a stronger side moves you more). Keyed by name, so it
   survives roster changes, undo, and restore. Returns whole numbers by roster
   position, or null when balancing is off or there is nothing to go on. */
function rat() {
  if (st.settings.balance === false || !st.roster.length) return null;
  const m = new Map(), get = (k) => (m.has(k) ? m.get(k) : 1500);
  const feed = (events, label) => events.forEach((e) => { if (e.t === "game" && (e.w === "a" || e.w === "b")) eloGame(m, e.a.map(label), e.b.map(label), e.w, e.sc); });
  st.history.forEach((x) => feed(x.events, (p) => x.names[p] || "#" + (p + 1)));
  if (st.session) feed(ev(), (p) => name(p));
  if (!m.size) return null;
  return st.roster.map((r, i) => Math.round(get(lc(name(i)))));
}

/* Decided games as names, so results can span sessions. Roster order changes
   from night to night, so history is keyed by name, never by roster number. */
function decidedGames(scope) {
  const out = [];
  const add = (events, label, tag) => {
    let gn = 0;
    events.forEach((e) => { if (e.t !== "game") return; gn++;
      if (e.w === "a" || e.w === "b") out.push({ a: e.a.map(label), b: e.b.map(label), w: e.w, tag: tag(gn) }); });
  };
  if (scope === "all") st.history.forEach((x) => add(x.events, (p) => x.names[p] || "#" + (p + 1), (g) => dayShort(x.date) + " G" + g));
  if (st.session) add(ev(), (p) => name(p), (g) => (scope === "all" ? dayShort(st.session.startedAt) + " G" + g : "" + g));
  return out;
}
