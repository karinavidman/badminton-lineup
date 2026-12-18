"use strict";
// Job: The Player ratings page (opened from the Players tab): strength scores and how they changed.
let RATINGS = false;   // the ratings page is open
let RCHIP = null;   // which change is shown: session, lastSession or lastGame
let ROPEN = false;   // the "Not playing today" list is open

function ratingsView() {
  const t = ratingTable(), w = t.windows;
  const chips = [["session", "This session"], ["lastSession", "Last session"], ["lastGame", "Last game"]].filter(([k]) => w[k]);
  const pick = chips.some(([k]) => k === RCHIP) ? RCHIP : chips.length ? chips[0][0] : null;
  const today = new Map();
  st.roster.forEach((r, i) => { if (!r.gone && r.name.trim()) today.set(lc(r.name), i); });
  const playing = t.rows.filter((r) => today.has(r.key)).sort((x, y) => y.rating - x.rating || today.get(x.key) - today.get(y.key));
  const others = t.rows.filter((r) => !today.has(r.key)).sort((x, y) => y.rating - x.rating || x.label.localeCompare(y.label));
  const row = (r, rank) => {
    const d = pick ? r.d[pick] : null;
    const tag = d ? h("span", { class: "dtag " + (d > 0 ? "up" : "down") }, (d > 0 ? "+" : "-") + Math.abs(d)) : h("span", { class: "dtag flat" }, r.isNew ? "new" : "-");
    const fill = h("span", { class: "fill " + (r.rating >= 1500 ? "up" : "down"), style: "width:" + Math.min(Math.abs(r.rating - 1500) / 200, 1) * 50 + "%" });
    return h("div", { class: "rrow" + (rank ? "" : " nr") }, rank ? h("span", { class: "rk" }, rank) : null,
      h("div", { class: "rn" }, h("div", { class: "nm" }, r.label), h("div", { class: "rbar" }, fill)), h("span", { class: "rv" }, r.rating), tag);
  };
  const card = h("div", { class: "card" }, h("h2", {}, "Player ratings"),
    h("p", { class: "small muted", style: "margin-top:-4px" }, "Used to split teams evenly. Everyone starts at 1500. Beating a stronger side moves you up more."));
  if (chips.length) card.append(chipRow(chips, pick, (k) => { RCHIP = k; render(); }));
  if (!t.rows.length) card.append(h("p", { class: "muted" }, "Ratings appear once a game has a winner."));
  if (playing.length) card.append(h("div", { class: "rlist" }, playing.map((r, i) => row(r, i + 1))));
  if (others.length) {
    card.append(h("button", { class: "rmore", onclick: () => { ROPEN = !ROPEN; render(); } }, h("span", {}, "Not playing today (" + others.length + ")"), h("span", { class: "muted" }, ROPEN ? "Hide" : "Show")));
    if (ROPEN) card.append(h("div", { class: "rlist" }, others.map((r) => row(r, 0))));
  }
  card.append(h("p", { class: "small muted", style: "margin:12px 0 0" }, "Games with no winner are not counted. The bar shows how far above or below 1500."));
  return h("div", {}, card, h("button", { class: "btn block", onclick: () => { RATINGS = false; render(); window.scrollTo(0, 0); } }, "Back to Players"));
}
