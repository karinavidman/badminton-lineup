"use strict";
// Job: Leaderboard tab: rankings, best pair and player, sessions and each session's game results.
function resultsView() {
  if (LSESS) return sessionPage();
  const hasAll = st.history.length > 0;
  const scope = st.session ? (hasAll ? (st.rscope || "today") : "today") : "all";
  if (!st.session && !hasAll) return h("div", { class: "card empty" }, h("p", { class: "muted" }, "Results appear once a session starts"));
  const wrap = h("div", {});
  if (st.session && hasAll) wrap.append(segCtl("scope", [["today", "Today"], ["all", "All time"]], scope, (k) => { st.rscope = k; save(); render(); }, "grid-template-columns:1fr 1fr;margin-bottom:12px"));
  const decided = decidedGames(scope);
  if (!decided.length) { wrap.append(h("div", { class: "card empty" }, h("h2", {}, "No winners yet"),
    h("p", { class: "muted" }, "On the Home tab, tap Won beside the side that won. Rankings appear here"))); return wrap; }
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
  const pl = rankRows(players), pa = rankRows(pairs);
  const table = (rows, head) => h("table", { class: "rank" },
    h("tr", {}, h("th", {}, "#"), h("th", {}, head), h("th", {}, "Won"), h("th", {}, "Played"), h("th", {}, "Win %")),
    rows.map((r) => h("tr", { class: r.rank === 1 ? "top" : "" }, h("td", {}, r.rank), h("td", { class: "nm2" }, r.label),
      h("td", {}, r.won), h("td", {}, r.played), h("td", {}, Math.round(r.pct * 100) + "%"))));
  const top = (rows) => { const t = rows.filter((r) => r.rank === 1); return { names: t.map((r) => r.label), won: t[0].won }; };
  const bp = top(pa), bq = top(pl);
  wrap.append(h("div", { class: "best" },
    h("div", { class: "card" }, ic("trophy"), h("div", {}, h("div", { class: "l" }, "Most wins as a pair"), bp.names.map((x) => h("div", { class: "v" }, x)), h("div", { class: "l" }, plural(bp.won, "win")))),
    h("div", { class: "card" }, ic("trophy"), h("div", {}, h("div", { class: "l" }, "Most wins as a player"), bq.names.map((x) => h("div", { class: "v" }, x)), h("div", { class: "l" }, plural(bq.won, "win"))))));
  const total = scope === "all" ? st.history.reduce((n2, x) => n2 + x.events.filter((e) => e.t === "game").length, 0) + (st.session ? games().length : 0) : games().length;
  wrap.append(h("div", { class: "card" }, h("h2", {}, "Players"), table(pl, "Player"),
    h("p", { class: "small muted", style: "margin:8px 0 0" }, "Counts only games with a winner (" + decided.length + " of " + total + "). Every game a player was in counts for them, so players who played more games can rank higher on wins.")));
  wrap.append(h("div", { class: "card" }, h("h2", {}, "Pairs"), table(pa, "Pair")));
  const sess = scope === "all" ? st.history.map((x) => ({ id: x.id, date: x.date, g: x.events.filter((e) => e.t === "game").length, n: x.names.length })) : [];
  if (st.session) sess.push({ id: "now", date: new Date(st.session.startedAt).toISOString(), g: games().length, n: rosterCount(), now: true });
  wrap.append(h("div", { class: "card" }, h("h2", {}, "Sessions"),
    h("p", { class: "small muted", style: "margin-top:-4px" }, "Tap a session to see its game results."),
    sess.slice().reverse().map((x) => h("button", { class: "past go", onclick: () => { LSESS = x.id; render(); window.scrollTo(0, 0); } },
      h("span", {}, h("div", {}, dayLong(x.date) + (x.now ? " (today)" : "")), h("div", { class: "small muted" }, plural(x.g, "game") + ", " + plural(x.n, "player"))), ic("right")))));
  return wrap;
}

/* One session's game results, in the order they were played. */
function sessionPage() {
  const x = LSESS === "now" ? (st.session ? { date: new Date(st.session.startedAt).toISOString(), events: ev(), names: st.roster.map((r, i) => name(i)), now: true } : null)
    : st.history.find((y) => String(y.id) === String(LSESS));
  if (!x) { LSESS = null; return resultsView(); }
  const lab = (p) => x.names[p] || "#" + (p + 1);
  const gs = x.events.filter((e) => e.t === "game");
  const log = h("table", { class: "log" }, h("tr", {}, h("th", {}, "Game"), h("th", {}, "Winners"), h("th", {}, "Beat")));
  gs.forEach((g, i) => {
    if (g.w === "a" || g.w === "b") {
      const w = g.w === "a" ? g.a : g.b, l = g.w === "a" ? g.b : g.a;
      log.append(h("tr", {}, h("td", {}, i + 1), h("td", { class: "nm2" }, w.map(lab).join(" & ")), h("td", { class: "nm2 muted" }, l.map(lab).join(" & "))));
    } else log.append(h("tr", {}, h("td", {}, i + 1), h("td", { class: "nm2 muted", colspan: 2 }, "No winner recorded")));
  });
  const decided = gs.filter((g) => g.w).length;
  return h("div", {},
    h("button", { class: "btn block", style: "margin-bottom:12px", onclick: () => { LSESS = null; render(); window.scrollTo(0, 0); } }, "Back to Leaderboard"),
    h("div", { class: "card" }, h("h2", {}, dayLong(x.date) + (x.now ? " (today)" : "")),
      h("p", { class: "small muted", style: "margin-top:-4px" }, plural(gs.length, "game") + ", " + plural(decided, "winner") + " recorded"),
      gs.length ? log : h("p", { class: "muted" }, "No games were played in this session.")));
}
