"use strict";
// Job: The end of session pop up: confetti, the MVP and the best pair.
/* Shown after End session. `m` comes from sessionMvps(). */
function celebrate(m) {
  const colors = ["var(--accent)", "var(--a)", "var(--b)", "#f472b6", "#60a5fa"];
  const bits = [];
  for (let i = 0; i < 34; i++) {
    bits.push(h("i", { style: "left:" + Math.round(Math.random() * 100) + "%;background:" + colors[i % colors.length] + ";animation-delay:" + Math.round(Math.random() * 700) + "ms;animation-duration:" + (1800 + Math.round(Math.random() * 1400)) + "ms;--spin:" + Math.round(Math.random() * 720 - 360) + "deg" }));
  }
  const card = (label, list) => h("div", { class: "mvp" }, ic("trophy"), h("div", {},   // everyone tied for first is listed
    h("div", { class: "l" }, label + (list.length > 1 ? "s" : "") + " of the week"), list.map((r) => h("div", { class: "v" }, r.label)), h("div", { class: "l" }, plural(list[0].won, "win"))));
  openSheet(h("div", { class: "celebrate" },
    h("div", { class: "confetti", "aria-hidden": "true" }, bits),
    h("h2", {}, "Great session"),
    h("p", { class: "muted", style: "margin-top:-4px" }, "Your games and winners are saved."),
    card("MVP", m.players),
    card("MVP Pair", m.pairs),
    h("button", { class: "btn primary block", style: "margin-top:16px", onclick: closeSheet }, "Done")), true);
}
