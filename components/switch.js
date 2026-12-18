"use strict";
// Job: The on/off switch with its slide animation.
/* On/off switch. On means here. */
const sw = (on, onclick, yes, no) => {
  let cur = on, t = 0;
  const word = (v) => (v ? (yes || "Here") : (no || "Not here"));
  const lb = h("span", { class: "lb" }, word(on));
  const el = h("button", { class: "sw", role: "switch", "aria-checked": on ? "true" : "false", onclick: () => {
    cur = !cur; el.setAttribute("aria-checked", cur ? "true" : "false"); lb.textContent = word(cur);
    clearTimeout(t);
    if (cur !== on) t = setTimeout(() => { on = cur; onclick(); }, calm() ? 0 : 160);   // the page redraws after the slide has played
  } }, h("span", { class: "tr" }), lb);
  return el;
};
