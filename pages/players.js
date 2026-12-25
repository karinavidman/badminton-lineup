"use strict";
// Job: Players tab: landing page, playing order before a session, switches and swipe-to-remove during one.
function playersView() {
  if (RATINGS) return ratingsView();
  const wrap = h("div", {});
  const live = !!st.session;
  const s = live ? S() : null;
  if (!live && !PICK) {
    const last = st.history.length ? st.history.reduce((m, x) => ((x.ended || 0) > (m.ended || 0) ? x : m), st.history[0]) : null;
    const lg = last ? last.events.filter((e) => e.t === "game").length : 0;
    return h("div", { class: "landing-box" }, h("h1", {}, "Badminton Lineup"), h("p", { class: "sub" }, dayLong(Date.now())),
      last ? h("div", { class: "lastcard" }, h("div", { class: "l" }, "Last session"), h("div", { class: "v" }, dayLong(last.date)), h("div", { class: "s" }, plural(lg, "game") + ", " + plural(last.names.length, "player"))) : null,
      h("button", { class: "btn primary pill", onclick: () => { PICK = 1; render(); window.scrollTo(0, 0); } }, "Start Now"),
      st.history.length ? h("button", { class: "btn pill", onclick: () => { PREV = true; render(); window.scrollTo(0, 0); } }, "Previous sessions") : null);
  }
  if (!live && PICK === 1) return startCard();
  if (live || st.roster.length) {
    const list = h("div", { class: "card" },
      h("h2", {}, live ? "Players" : "Playing order"),
      h("p", { class: "small muted", style: "margin-top:-4px" }, live
        ? "Switch a player on when they arrive and off when they leave. Swipe a name left to remove them from today completely. Order is locked during a session."
        : "Drag the handle to reorder. The top has the most priority: they start first and get any extra game. Switch off anyone who is coming but has not arrived yet. They move to the bottom."));
    let shown = 0;
    st.roster.forEach((r, i) => {
      if (live && r.gone) return;
      shown++;
      let act;
      if (!live) {
        act = [h("button", { class: "icon grip", title: "Drag to reorder", "aria-label": "Reorder " + r.name + ". Drag, or use the up and down arrow keys",
              onpointerdown: (e) => dragRow(e, i), onkeydown: (e) => {
                const d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
                if (!d || i + d < 0 || i + d >= st.roster.length) return;
                e.preventDefault(); move(i, d);
                const g = document.querySelectorAll(".grip")[i + d]; if (g) g.focus();
              } }, ic("grip")),
          h("div", { class: "pact" }, sw(r.here, () => toggleHere(i))),
          h("button", { class: "icon rm", title: "Remove", "aria-label": "Remove " + r.name, onclick: () => rosterDrop(r.name) }, ic("x"))];
      } else {
        const stt = s.status[i];
        act = h("div", { class: "pact" }, sw(stt === "in", () => (stt === "in" ? doLeave(i) : doArrive(i))));
      }
      if (live) {
        const row = h("div", { class: "prow" }, h("div", { class: "pnum" }, shown), h("div", { class: "pnm" }, name(i)), act);
        list.append(swipeRow(row, (el) => doRemove(i, el), "Remove " + name(i) + " from today"));
      }
      else list.append(h("div", { class: "prow edit" }, act[0], h("div", { class: "pnum" }, i + 1), h("div", { class: "pnm" }, name(i)), act[2], act[1]));
    });
    if (live) list.append(h("button", { class: "btn block", style: "margin-top:8px", onclick: savedSheet }, ic("userplus"), "Saved players and walk-ins"));
    list.append(h("button", { class: "btn block", style: "margin-top:8px", onclick: () => { RATINGS = true; render(); window.scrollTo(0, 0); } }, ic("trophy"), "Player ratings"));
    wrap.append(list);
  }
  if (!live) {
    wrap.append(h("button", { id: "startBtn", class: "btn primary", onclick: startSession }));
    wrap.append(h("button", { class: "btn block", style: "margin-top:8px", onclick: () => { PICK = 1; render(); window.scrollTo(0, 0); } }, "Back"));
  }

  return wrap;
}
