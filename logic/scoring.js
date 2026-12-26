"use strict";
// Job: Badminton doubles scoring rules: the score, who serves from which court, and when a game is won.
const WIN_SCORE = 21, SCORE_CAP = 30;   // first to 21, win by 2, and the 30th point wins at 29-all

const otherSide = (k) => (k === "a" ? "b" : "a");

/* Who has won a game at this score: "a", "b", or null while it is still on. */
function scoreWinner(a, b) {
  const hi = Math.max(a, b);
  return hi >= SCORE_CAP || (hi >= WIN_SCORE && Math.abs(a - b) >= 2) ? (a > b ? "a" : "b") : null;
}

/* Replays a game from its start. setup = { sides: { a: [p, p], b: [p, p] }, srv, rcv }: who serves first and who receives
   (the server starts in the right court, the receiver in the diagonal one). log = who won each rally, "a" or "b".
   The rules: the serving side's score picks the court (even = right, odd = left). When the serving side wins a rally
   its two players swap courts and the same server serves again. When the receivers win, they serve next, nobody swaps,
   and whoever stands in the court matching their new score serves. The receiver is the opponent in the diagonal court. */
function scoreState(setup, log) {
  const sideOf = (p) => (setup.sides.a.includes(p) ? "a" : "b");
  const spots = (k, first) => { const [x, y] = setup.sides[k]; return { R: first, L: first === x ? y : x }; };
  let serving = sideOf(setup.srv);
  const pos = {}, sc = { a: 0, b: 0 };
  pos[serving] = spots(serving, setup.srv);
  pos[otherSide(serving)] = spots(otherSide(serving), setup.rcv);
  for (const w of log) {
    sc[w]++;
    if (w === serving) pos[w] = { R: pos[w].L, L: pos[w].R }; else serving = w;
  }
  const court = sc[serving] % 2 === 0 ? "R" : "L";
  return { a: sc.a, b: sc.b, serving, court, server: pos[serving][court], receiver: pos[otherSide(serving)][court], pos, over: scoreWinner(sc.a, sc.b) };
}
