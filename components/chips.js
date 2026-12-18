"use strict";
// Job: A row of small round buttons to pick one option (like All, Home, Away).
function chipRow(items, cur, pick) {
  return h("div", { class: "chipbar" }, items.map(([k, l]) => h("button", { class: "chipb" + (k === cur ? " on" : ""), onclick: () => pick(k) }, l)));
}
