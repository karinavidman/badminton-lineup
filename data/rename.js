"use strict";
// Job: Renaming a saved player everywhere, and merging two spellings of one person.
/* Rename a saved player. Every record is kept by name, so the new name is written
   into the saved list, the roster, past sessions and the undo history. */
let RENAMING = null;

function swapName(old, nu) {
  const sw1 = (x) => (typeof x === "string" && lc(x) === lc(old) ? nu : x);
  st.saved = st.saved.map(sw1).filter((x, i, a) => a.findIndex((y) => lc(y) === lc(x)) === i);
  st.roster.forEach((r) => { if (lc(r.name) === lc(old)) r.name = nu; });
  st.history.forEach((x) => { x.names = x.names.map(sw1); });
  if (st.session) st.session.undo = st.session.undo.map((u) => {
    try { const o = JSON.parse(u); o.roster.forEach((r) => { if (lc(r.name) === lc(old)) r.name = nu; }); return JSON.stringify(o); } catch (e) { return u; }
  });
  RENAMING = null; save();
}

/* Returns {} when done, {err} for a message, or {dup} when the name belongs to another saved player. */
function renamePlayer(old, nu) {
  nu = (nu || "").trim();
  if (!nu) return { err: "Type a name." };
  const other = st.saved.find((x) => lc(x) === lc(nu) && lc(x) !== lc(old));
  if (other) return { dup: other };
  swapName(old, nu); return {};
}

/* Two spellings of one person: move every record of `old` onto `into`. Not allowed if they were
   ever in the same session, because then they are two different people. */
function mergePlayers(old, into) {
  const both = (names) => names.some((x) => lc(x) === lc(old)) && names.some((x) => lc(x) === lc(into));
  if (st.history.some((x) => both(x.names)) || both(st.roster.map((r) => r.name))) return "They have played in the same session, so they can't be the same person.";
  swapName(old, into); return "";
}
