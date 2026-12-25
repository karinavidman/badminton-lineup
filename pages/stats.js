"use strict";
// Job: Stats tab: games played and rested, coverage grid, downloads, and the list of sessions.
function statsView() {
  if (LSESS) return sessionPage();
  if (!st.session) return h("div", {}, h("button", { class: "btn block", style: "margin-bottom:12px", onclick: () => { PREV = false; render(); window.scrollTo(0, 0); } }, "Back"),
    sessionsCard() || h("div", { class: "card empty" }, h("p", { class: "muted" }, "No past sessions yet")));
  const s = S(), wrap = h("div", {});
  const tbl = h("table", {}, h("tr", {}, h("th", {}, "Player"), h("th", {}, "Played"), h("th", {}, "Rested"), h("th", {}, "Won"), h("th", {}, "Due"), h("th", {}, "")));
  st.roster.forEach((r, p) => {
    if (s.status[p] === "out" || r.gone) return;
    tbl.append(h("tr", {}, h("td", {}, (p + 1) + ". " + name(p)), h("td", {}, s.played[p]), h("td", {}, s.rested[p]), h("td", {}, games().filter((g) => (winnerOf(g) || []).includes(p)).length),
      h("td", {}, s.status[p] === "in" ? fmt1(s.owed[p] / E.U) : "-"),
      h("td", {}, h("span", { class: "status " + s.status[p] }, s.status[p] === "in" ? "Here" : "Left"))));
  });
  wrap.append(h("div", { class: "card" }, h("h2", {}, "Games"), tbl,
    h("p", { class: "small muted", style: "margin:8px 0 0" }, "Due is games owed against a fair share since arrival. Within 1 either way is fair, and a higher number plays sooner.")));

  const c = E.coverage(s, s.present);
  const pct = (x) => (c.pairs ? Math.round((100 * x) / c.pairs) : 0);
  const which = st.grid || "partner";
  const grid = h("table", {});
  grid.append(h("tr", {}, h("th", {}, ""), s.present.map((q) => h("th", {}, name(q).slice(0, 4)))));
  for (const p of s.present) {
    grid.append(h("tr", {}, h("th", { style: "text-align:left" }, name(p).slice(0, 6)), s.present.map((q) => {
      if (p === q) return h("td", { class: "self" }, "");
      const v = (which === "partner" ? s.partner : s.opp)[E.pk(p, q)] || 0;
      return h("td", { class: v ? "y" : "z", style: v ? "--k:" + Math.min(v, 4) : null }, v);
    })));
  }
  wrap.append(h("div", { class: "card" }, h("h2", {}, "Coverage (players here)"),
    h("div", { class: "small muted" }, "Partners: " + c.partnered + " of " + plural(c.pairs, "pair")), h("div", { class: "bar" }, h("div", { style: "width:" + pct(c.partnered) + "%" })),
    h("div", { class: "small muted" }, "Opponents: " + c.faced + " of " + plural(c.pairs, "pair")), h("div", { class: "bar" }, h("div", { style: "width:" + pct(c.faced) + "%" })),
    segCtl("grid", [["partner", "Partnered"], ["opp", "Faced"]], which, (k) => { st.grid = k; render(); }, "grid-template-columns:1fr 1fr;margin-bottom:10px"),
    h("div", { class: "grid" }, grid),
    h("p", { class: "small muted", style: "margin:8px 0 0" }, "Times each pair " + (which === "partner" ? "partnered" : "played against each other") + ". Red means not yet.")));

  wrap.append(h("button", { class: "btn block", style: "margin-bottom:8px", onclick: () => { st.tab = "games"; save(); render(); } }, "See all games", ic("right")));
  wrap.append(h("div", { class: "row2" },
    h("button", { class: "btn", onclick: exportCsv }, ic("download"), "Download CSV"),
    h("button", { class: "btn", onclick: shareSummary }, ic("share"), "Share summary")));
  const past = sessionsCard();
  if (past) { past.style.marginTop = "12px"; wrap.append(past); }
  return wrap;
}
