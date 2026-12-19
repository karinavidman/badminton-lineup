"use strict";
// Job: The last game of a cycle: the game after which every possible match has been played, so the next must repeat one.
/* A match is two pairs against each other: the same four players split the same way, whichever side is which.
   Among m players there are C(m,4) x 3 different matches. When all of them have been played, the cycle is over. */
function matchKey(g) {
  const side = (pr) => pr.slice().sort((x, y) => x - y).join("-");
  return [side(g.a), side(g.b)].sort().join(" vs ");
}

const matchTotal = (m) => (m * (m - 1) * (m - 2) * (m - 3)) / 8;

/* seen: the match keys played so far in this cycle. present: who is here now.
   True when every possible match among the players here has been played. */
function cycleDone(seen, present) {
  if (present.length < 4) return false;
  const here = new Set(present);
  let n = 0;
  seen.forEach((k) => { if (k.match(/\d+/g).every((x) => here.has(+x))) n++; });
  return n >= matchTotal(present.length);
}
