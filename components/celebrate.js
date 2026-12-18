"use strict";
// Job: The end of session pop up: confetti, the MVP and the best pair.
/* Shown after End session. `m` is a row from weeklyMvps(). */
function celebrate(m) {
  const colors = ["var(--accent)", "var(--a)", "var(--b)", "#f472b6", "#60a5fa"];
  const bits = [];
  for (let i = 0; i < 34; i++) {
    bits.push(h("i", { style: "left:" + Math.round(Math.random() * 100) + "%;background:" + colors[i % colors.length] + ";animation-delay:" + Math.round(Math.random() * 700) + "ms;animation-duration:" + (1800 + Math.round(Math.random() * 1400)) + "ms;--spin:" + Math.round(Math.random() * 720 - 360) + "deg" }));
  }
  const card = (label, who, won) => h("div", { class: "mvp" }, ic("trophy"), h("div", {},
    h("div", { class: "l" }, label), h("div", { class: "v" }, who), h("div", { class: "l" }, plural(won, "win"))));
  openSheet(h("div", { class: "celebrate" },
    h("div", { class: "confetti", "aria-hidden": "true" }, bits),
    h("h2", {}, "Great session"),
    h("p", { class: "muted", style: "margin-top:-4px" }, "Your games and winners are saved."),
    card("MVP of the week", m.player.label, m.player.won),
    card("MVP Pair of the week", m.pair.label, m.pair.won),
    h("button", { class: "btn primary block", style: "margin-top:16px", onclick: closeSheet }, "Done")), true);
}
