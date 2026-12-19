"use strict";
// Job: Draws the badminton court with the four players on it.
/* The game on screen, drawn as a court seen from above: team A on one side
   of the net, team B on the other. Tapping a name rests that player. */
/* On the court a name is shortened to its first 3 letters (Desmond shows as Des). Everywhere else the full name is used. */
const short = (nm) => [...nm.trim()].slice(0, 3).join("");
const courtEl = (cur, tap) => h("div", { class: "court" },
  ...[["a", cur.a], ["net"], ["b", cur.b]].map(([cls, pair]) => cls === "net" ? h("div", { class: "net" }) :
    h("div", { class: "half team " + cls }, pair.map((p) => h("button", { class: "pname", "data-p": p, "aria-label": name(p), onclick: () => tap(p) },
      h("span", { class: "dot" }), h("span", { class: "nm" }, short(name(p))))))));
