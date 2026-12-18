"use strict";
// Job: Leaderboard "Weekly MVP" view: the winning player and pair of every week.
function weekView() {
  const rows = weeklyMvps(), wrap = h("div", {});
  if (!rows.length) return h("div", { class: "card empty" }, h("h2", {}, "No winners yet"), h("p", { class: "muted" }, "Tap Won on the Home tab. Each week's MVP appears here"));
  const now = new Date(), thisMon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)).getTime();
  wrap.append(h("p", { class: "small muted", style: "margin:0 0 12px" }, "The player and pair with the most wins each week (Monday to Sunday). Sessions in the same week add together."));
  rows.forEach((r) => {
    const card = (label, who) => h("div", { class: "card" }, ic("trophy"), h("div", {}, h("div", { class: "l" }, label), h("div", { class: "v" }, who.label), h("div", { class: "l" }, plural(who.won, "win") + " from " + plural(who.played, "game"))));
    wrap.append(h("p", { class: "label", style: "margin:16px 0 8px" }, "Week of " + dayShort(r.start) + (r.start === thisMon ? " (this week)" : "")),
      h("div", { class: "best" }, card("MVP", r.player), card("MVP Pair", r.pair)));
  });
  return wrap;
}
