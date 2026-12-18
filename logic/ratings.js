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

/* Today's MVP (the one player with the most wins) and best pair, or null if no game had a winner.
   Ties are settled by win rate, then by roster order. */
function sessionMvps() {
  const decided = decidedGames("today");
  if (!decided.length) return null;
  const t = tally(decided);
  return { player: t.pl[0], pair: t.pa[0], games: decided.length };
}

/* Player strength, worked out fresh each time from every decided game, in
   order: past sessions, then today. A simple team Elo (everyone starts at
   1500, a win over a stronger side moves you more). Keyed by name, so it
   survives roster changes, undo, and restore. Returns whole numbers by roster
   position, or null when balancing is off or there is nothing to go on. */
function rat() {
  if (st.settings.balance === false || !st.roster.length) return null;
  const m = new Map(), get = (k) => (m.has(k) ? m.get(k) : 1500);
  const apply = (a, b, w) => {
    const ra = (get(lc(a[0])) + get(lc(a[1]))) / 2, rb = (get(lc(b[0])) + get(lc(b[1]))) / 2;
    const d = 24 * ((w === "a" ? 1 : 0) - 1 / (1 + Math.pow(10, (rb - ra) / 400)));
    a.forEach((q) => m.set(lc(q), get(lc(q)) + d));
    b.forEach((q) => m.set(lc(q), get(lc(q)) - d));
  };
  const feed = (events, label) => events.forEach((e) => { if (e.t === "game" && (e.w === "a" || e.w === "b")) apply(e.a.map(label), e.b.map(label), e.w); });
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
