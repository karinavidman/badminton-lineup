"use strict";
// Job: Badminton doubles scoring rules: the score, who serves from which court, and when a game is won.
const WIN_SCORE = 21, SCORE_CAP = 30;   // first to 21, win by 2, and the 30th point wins at 29-all

const otherSide = (k) => (k === "a" ? "b" : "a");

/* Who has won a game at this score: "a", "b", or null while it is still on. */
function scoreWinner(a, b) {
  const hi = Math.max(a, b);
  return hi >= SCORE_CAP || (hi >= WIN_SCORE && Math.abs(a - b) >= 2) ? (a > b ? "a" : "b") : null;
}

/* Replays a game from its start. setup = { sides: { a: [p, p], b: [p, p] }, r: { a: p, b: p }, first: "a" | "b" }:
   r is who stands in the right court on each side at the start, first is the side that serves first. The server is
   the one in the right court, and only the player diagonally across receives. log = who won each rally, "a" or "b".
   The rules: the serving side's score picks the court (even = right, odd = left). When the serving side wins a rally
   its two players swap courts and the same server serves again. When the receivers win, they serve next, nobody swaps,
   and whoever stands in the court matching their new score serves. */
function scoreState(setup, log) {
  const pos = {}, sc = { a: 0, b: 0 };
  ["a", "b"].forEach((k) => { const [x, y] = setup.sides[k]; pos[k] = { R: setup.r[k], L: setup.r[k] === x ? y : x }; });
  let serving = setup.first || "a";   // before anyone is picked the board just shows the starting spots
  for (const w of log) {
    sc[w]++;
    if (w === serving) pos[w] = { R: pos[w].L, L: pos[w].R }; else serving = w;
  }
  const court = sc[serving] % 2 === 0 ? "R" : "L";
  return { a: sc.a, b: sc.b, serving, court, server: pos[serving][court], receiver: pos[otherSide(serving)][court], pos, over: scoreWinner(sc.a, sc.b) };
}
