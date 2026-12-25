"use strict";
// Job: Leaderboard tab: rankings, best pair and player, weekly MVP.
function resultsView() {
  const hasAll = st.history.length > 0;
  if (!st.session && !hasAll) return h("div", { class: "card empty" }, h("p", { class: "muted" }, "Results appear once a session starts"));
  const opts = (st.session ? [["today", "Today"]] : []).concat([["week", "Weekly MVP"], ["all", "All time"]]);
  const scope = opts.some(([k]) => k === st.rscope) ? st.rscope : (st.session ? "today" : "all");
  const wrap = h("div", {});
  if (st.session || hasAll) wrap.append(segCtl("scope", opts, scope, (k) => { st.rscope = k; save(); render(); }, "margin-bottom:12px"));
  if (scope === "week") { wrap.append(weekView()); return wrap; }
  const decided = decidedGames(scope);
  if (!decided.length) { wrap.append(h("div", { class: "card empty" }, h("h2", {}, "No winners yet"),
    h("p", { class: "muted" }, "On the Home tab, tap Won beside the side that won. Rankings appear here"))); return wrap; }
  const { pl, pa } = tally(decided);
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
  return wrap;
}
