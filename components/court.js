"use strict";
// Job: Draws the badminton court with the four players on it.
/* The game on screen, drawn as a court seen from above: team A on one side
   of the net, team B on the other. Tapping a name rests that player. */
const courtEl = (cur, tap) => h("div", { class: "court" },
  ...[["a", cur.a], ["net"], ["b", cur.b]].map(([cls, pair]) => cls === "net" ? h("div", { class: "net" }) :
    h("div", { class: "half team " + cls }, pair.map((p) => h("button", { class: "pname", "data-p": p, onclick: () => tap(p) },
      h("span", { class: "dot" }), h("span", { class: "nm" + (name(p).length > 13 ? " xxl" : name(p).length > 10 ? " xl" : name(p).length > 6 ? " lg" : name(p).length > 5 ? " md" : "") }, name(p)))))));
