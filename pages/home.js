"use strict";
// Job: Home tab: the court, Won buttons, arrived, left, rest, undo, end session.
function courtView() {
  if (!st.session) {
    return h("div", { class: "card empty" }, h("h2", {}, "No session yet"),
      h("p", { class: "muted" }, "Pick who is coming today, then tap Start matchups"),
      h("button", { class: "btn primary", onclick: () => { st.tab = "players"; render(); } }, "Choose players"));
  }
  const s = S(), cur = current(), wrap = h("div", {});
  const sAfter = s; // the current game is already in the event list
  let stopHint = null;
  if (s.present.length < 4) {
    wrap.append(h("div", { class: "banner warn" }, "Only " + s.present.length + " players here. Mark an arrival to continue (4 needed)."));
  } else if (s.avail.length < 4) {
    wrap.append(h("div", { class: "banner warn" }, "Too many sitting out: only " + s.avail.length + " can play the next game. Cancel a sit-out to continue."));
  } else if (E.isGoodStop(sAfter)) {
    stopHint = (h("p", { class: "hint ok" }, ic("check"), "Good place to finish after this game"));
  } else {
    const f = E.forecastGoodStop(n(), ev(), st.settings.mode, planned(), 40, rat());
    if (f) stopHint = (h("p", { class: "hint" }, "Next good stop: game " + f + ", about " + mins((f - games().length) * mpg()) + " away"));
  }
  if (cur) {
    const r = resting(cur, s);
    wrap.append(h("div", { class: "now" },
      h("p", { class: "label" }, "Now playing, game " + games().length),
      h("div", { class: "courtrow" }, courtEl(cur, restNow),
        h("div", { class: "winside" },
          h("button", { class: "win a", "aria-label": name(cur.a[0]) + " and " + name(cur.a[1]) + " won", onclick: () => finishGame("a") }, h("span", { class: "dot" }), ic("trophy"), "Won"),
          h("div", { class: "gap" }),
          h("button", { class: "win b", "aria-label": name(cur.b[0]) + " and " + name(cur.b[1]) + " won", onclick: () => finishGame("b") }, h("span", { class: "dot" }), ic("trophy"), "Won"))),
      h("p", { class: "small muted", style: "margin:8px 0 0" }, "Tap Won beside the winning side. Tap a name to rest them from this game"),
      s.sitout.size ? h("div", { class: "sitnote" }, ic("pause"), "Sitting out by request: " + [...s.sitout].map(name).join(", ")) : null,
      r.length ? h("div", { style: "margin-top:16px" }, h("p", { class: "label" }, "Resting"),
        h("div", { class: "chips" }, r.map((p) => h("span", { class: "chip", "data-p": p }, name(p))))) : null));
  }
  const nxt = E.nextGame(n(), ev(), st.settings.mode, planned(), null, rat());
  wrap.append(h("button", { class: "btn block", style: "margin-bottom:12px", disabled: !nxt, onclick: () => finishGame(null) },
    "Game done, no winner"));
  if (stopHint) wrap.append(stopHint);
  wrap.append(h("div", { class: "row2" },
    h("button", { class: "btn", onclick: arrivedSheet }, ic("plus"), "Arrived"),
    h("button", { class: "btn", onclick: leftSheet }, ic("out"), "Left"),
    h("button", { class: "btn", onclick: restSheet }, ic("pause"), "Choose who rests"),
    h("button", { class: "btn", disabled: !st.session.undo.length, onclick: undo }, ic("undo"), "Undo")));
  wrap.append(h("button", { class: "btn block", style: "margin-top:8px", onclick: () => { st.tab = "games"; save(); render(); } }, "See all games", ic("right")));
  wrap.append(h("button", { class: "btn danger block", style: "margin-top:8px", onclick: () => confirmSheet(
    "End this session?", "The games and winners are saved to your history under today's date, and a backup file downloads to this phone. The roster clears, so you can pick the next players.",
    "End session", endSession) }, "End session"));
  return wrap;
}
