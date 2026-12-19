"use strict";
// Job: Games tab: played, now and coming-up games, change a winner, show more or fewer.
/* Fix a past game's winner (or clear it). Goes through commit, so Undo works. */
function editWinner(i) {
  const g = ev()[i];
  const set = (w) => {
    closeSheet();
    const evs = ev().slice(), ne = Object.assign({}, g);
    if (w) ne.w = w; else delete ne.w;
    evs[i] = ne; commit(evs);
  };
  const opt = (w, label) => h("button", { class: "btn opt", onclick: () => set(w) }, h("span", { style: "display:flex;align-items:center;gap:8px" }, g.w === w ? ic("check") : null, label));
  openSheet(h("div", {}, h("h2", {}, "Who won this game?"),
    opt("a", pairName(g.a)), opt("b", pairName(g.b)), opt(null, "No winner"),
    h("button", { class: "btn opt", onclick: closeSheet }, "Cancel")));
}

/* All games: played, now, and the coming games worked out from the current
   state. Rebuilt on every change, so it always matches what will happen. */
function gamesView() {
  if (!st.session) return h("div", { class: "card empty" }, h("p", { class: "muted" }, "Games appear once a session starts"));
  const wrap = h("div", {}), evs = ev(), mode = st.settings.mode;
  const list = h("ol", { class: "hist" });
  const side = (g, k) => (g.w === k ? h("div", {}, h("span", { class: "pill" }, ic("trophy"), pairName(g[k]))) : h("div", {}, pairName(g[k])));   // the winners get a pill with a trophy
  const line = (g) => h("div", { class: "vsb" }, side(g, "a"), h("div", { class: "vs" }, "vs"), side(g, "b"));
  const restLine = (r, sat) => r.length ? h("div", { class: "rest muted" }, "Rest: " + r.map(name).join(", ") +
    (sat.length ? " (by request: " + sat.map(name).join(", ") + ")" : "")) : null;
  const total = games().length;
  let gi = 0, cycleSeen = false;
  const cycleTag = () => h("div", { class: "gs cyc" }, ic("rotate"), "Last game of the cycle. Every pair has played, so the next game repeats one.");
  list.append(h("li", { class: "sect" }, "Played"));
  /* Between two games a player may switch on and off many times. Only where they ended up is shown, once. */
  let mark = 0;
  const flushEv = (upto, seen) => {
    const before = E.replay(n(), evs.slice(0, mark), mode).status, after = E.replay(n(), evs.slice(0, upto), mode).status;
    const touched = [...new Set(evs.slice(mark, upto).filter((x) => x.t === "arrive" || x.t === "leave").map((x) => x.p))];
    touched.forEach((p) => {
      if (after[p] === "in" && before[p] !== "in" && seen) list.append(h("li", { class: "ev" }, ic("in"), name(p) + " arrived"));
      else if (after[p] === "left" && before[p] === "in") list.append(h("li", { class: "ev" }, ic("out"), name(p) + " left"));
    });
    mark = upto;
  };
  evs.forEach((e, i) => {
    if (e.t === "game") {
      flushEv(i, gi > 0);
      gi++;
      const sp = E.replay(n(), evs.slice(0, i + 1), mode), sb = E.replay(n(), evs.slice(0, i), mode);
      const sat = [...sb.sitout];
      if (isCycleEnd(sb, sp)) cycleSeen = true;
      const now = gi === total;
      if (now) list.append(h("li", { class: "sect" }, "Now"));
      list.append(h("li", { class: "g" + (now ? " now" : "") }, h("b", { class: "gn" }, gi + "."), h("div", { class: "gb" }, line(e), restLine(resting(e, sp), sat),
        h("div", { class: "wrow" },
          winnerOf(e) ? null : h("span", { class: "small muted" }, "No winner recorded"),
          h("button", { class: "toggle", onclick: () => editWinner(i) }, winnerOf(e) ? "Change" : "Set winner")),
        isCycleEnd(sb, sp) ? cycleTag() : null,
        E.isGoodStop(sp) ? h("div", { class: "gs" }, ic("check"), "Good stop") : null)));
    }
  });
  flushEv(evs.length, gi > 0);
  // coming games
  const p = planned();
  const upto = Math.max(p || 0, total + (p ? 3 : 10)) + (st.more || 0);
  let fut = evs.slice(), s = E.replay(n(), fut, mode);
  if (upto > total) list.append(h("li", { class: "sect" }, "Coming up (changes if someone arrives, leaves or sits out)"));
  let stopped = null;
  for (let k = total + 1; k <= upto; k++) {
    const g = E.nextGame(n(), fut, mode, p, null, rat());
    if (!g) { stopped = s.present.length < 4 ? "Not enough players for more games" : "Too many sitting out for the next game"; break; }
    const sat = [...s.sitout];
    const sb = s;
    fut = fut.concat([{ t: "game", a: g.a, b: g.b }]);
    s = E.replay(n(), fut, mode);
    const cyc = isCycleEnd(sb, s);
    if (cyc) cycleSeen = true;
    list.append(h("li", { class: "plan g", "data-k": k }, h("b", { class: "gn" }, k + "."), h("div", { class: "gb" }, line(g), restLine(resting(g, s), sat),
      cyc ? cycleTag() : null,
      E.isGoodStop(s) ? h("div", { class: "gs" }, ic("check"), "Good stop") : null)));
    if (p && k === p) list.append(h("li", { class: "ev" }, "Planned end of session, about " + plural(p, "game")));
  }
  if (stopped) list.append(h("li", { class: "ev", style: "color:var(--neg)" }, stopped));
  const sAll = s;
  const ce = cycleSeen ? null : nextCycleEnd();   // the cycle ends beyond the games shown: say when
  wrap.append(h("div", { class: "card" }, h("h2", {}, "All games"),
    h("p", { class: "small muted", style: "margin-top:-4px" },
      "By the end of game " + upto + ": " + sAll.present.map((q) => name(q) + " " + sAll.played[q]).join(", ")),
    ce ? h("p", { class: "small", style: "margin:0 0 8px" }, ic("rotate"), " A full cycle ends at game " + ce + ", about " + mins((ce - total) * mpg()) + " away. After it, matches start to repeat." + (p && ce > p ? " That is past the planned end of the session." : "")) : null,
    list,
    h("div", { class: "row2", style: "margin-top:12px" },
      h("button", { class: "btn", onclick: () => { const prev = upto; POST = () => growIn(prev); st.more = (st.more || 0) + 5; render(); } }, ic("plus"), "Show 5 more"),
      h("button", { class: "btn", disabled: !st.more, onclick: (e) => shrinkList(list, upto - (st.more || 0), e.currentTarget) }, "Show fewer"))));
  return wrap;
}

/* Scrolls the Games tab so the current game (the green card) is in the middle of the screen. */
function scrollToCurrentGame() {
  const el = document.querySelector("#view li.g.now");
  if (el) el.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
}
/* New coming games rise in one after another. Show fewer folds the extra ones away, last first. */
function growIn(prev) {
  [...document.querySelectorAll("#view li.plan")].filter((li) => +li.dataset.k > prev).forEach((li, i) =>
    li.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 280, delay: Math.min(i, 8) * 45, easing: EASE, fill: "backwards" }));
}

function shrinkList(list, keep, btn) {
  const extra = [...list.querySelectorAll("li.plan")].filter((li) => +li.dataset.k > keep);
  const finish = () => { st.more = 0; render(); };
  if (calm() || !extra.length) { finish(); return; }
  btn.disabled = true;
  let left = extra.length;
  extra.slice().reverse().forEach((li, i) => {
    li.style.overflow = "hidden";
    li.animate([{ opacity: 1, height: li.offsetHeight + "px" }, { opacity: 0, height: "0px", paddingTop: "0px", paddingBottom: "0px", borderBottomWidth: "0px" }],
      { duration: 220, delay: Math.min(i, 6) * 25, easing: EASE, fill: "both" }).finished.then(() => { if (--left === 0) finish(); }, () => { if (--left === 0) finish(); });
  });
}
