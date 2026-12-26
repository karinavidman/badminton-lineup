"use strict";
// Job: Past sessions (shown in the Stats tab): the list, one session's game results, continuing or deleting a session.
function sessionsCard() {
  const sess = st.history.map((x) => ({ id: x.id, date: x.date, g: x.events.filter((e) => e.t === "game").length, n: x.names.length }));
  if (st.session) sess.push({ id: "now", date: new Date(st.session.startedAt).toISOString(), g: games().length, n: rosterCount(), now: true });
  if (!sess.length) return null;
  return h("div", { class: "card" }, h("h2", {}, "Sessions"),
    h("p", { class: "small muted", style: "margin-top:-4px" }, "Tap a session to see its game results."),
    sess.slice().reverse().map((x) => h("button", { class: "past go", onclick: () => { LSESS = x.id; render(); window.scrollTo(0, 0); } },
      h("span", {}, h("div", {}, dayLong(x.date) + (x.now ? " (today)" : "")), h("div", { class: "small muted" }, plural(x.g, "game") + ", " + plural(x.n, "player"))), ic("right"))));
}

/* One session's game results, in the order they were played. */
function sessionPage() {
  const x = LSESS === "now" ? (st.session ? { date: new Date(st.session.startedAt).toISOString(), events: ev(), names: st.roster.map((r, i) => name(i)), now: true } : null)
    : st.history.find((y) => String(y.id) === String(LSESS));
  if (!x) { LSESS = null; return statsView(); }
  const lab = (p) => x.names[p] || "#" + (p + 1);
  const gs = x.events.filter((e) => e.t === "game");
  const log = h("table", { class: "log" }, h("tr", {}, h("th", {}, "Game"), h("th", {}, "Winners"), h("th", {}, "Beat")));
  gs.forEach((g, i) => {
    if (g.w === "a" || g.w === "b") {
      const w = g.w === "a" ? g.a : g.b, l = g.w === "a" ? g.b : g.a;
      log.append(h("tr", {}, h("td", {}, i + 1), h("td", { class: "nm2" }, w.map(lab).join(" & "), g.sc ? h("div", { class: "small muted" }, (g.w === "a" ? g.sc : [g.sc[1], g.sc[0]]).join(" - ")) : null), h("td", { class: "nm2 muted" }, l.map(lab).join(" & "))));
    } else log.append(h("tr", {}, h("td", {}, i + 1), h("td", { class: "nm2 muted", colspan: 2 }, "No winner recorded")));
  });
  const decided = gs.filter((g) => g.w).length;
  return h("div", {},
    h("button", { class: "btn block", style: "margin-bottom:12px", onclick: () => { LSESS = null; render(); window.scrollTo(0, 0); } }, st.session ? "Back to Stats" : "Back"),
    h("div", { class: "card" }, h("h2", {}, dayLong(x.date) + (x.now ? " (today)" : "")),
      h("p", { class: "small muted", style: "margin-top:-4px" }, plural(gs.length, "game") + ", " + plural(decided, "winner") + " recorded"),
      gs.length ? log : h("p", { class: "muted" }, "No games were played in this session.")),
    x.now ? null : st.session ? h("p", { class: "small muted" }, "To continue this session, end or scrap the one running now first.")
      : h("button", { class: "btn primary", onclick: () => resumeSession(x) }, "Continue this session"),
    x.now ? null : h("button", { class: "btn danger block", onclick: () => deleteSession(x) }, "Delete this session"));
}

function deleteSession(x) {
  confirmSheet("Delete this session?", dayLong(x.date) + " is removed for good: its games leave the leaderboard, the ratings and this list. A backup file from before still has it.",
    "Delete", () => { st.history = st.history.filter((y) => y !== x); LSESS = null; save(); render(); window.scrollTo(0, 0); toast("Session deleted"); });
}
