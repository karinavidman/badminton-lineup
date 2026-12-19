"use strict";
// Job: Finds the last game of a cycle: the game after which every pair has partnered and faced, so the next game repeats.
/* sBefore and sAfter are the replayed states just before and just after one game. The game ends a cycle when,
   among the players present after it, every pair has now partnered and faced, and that was not already true before it. */
function isCycleEnd(sBefore, sAfter) {
  if (sAfter.present.length < 4) return false;
  const done = (s) => { const c = E.coverage(s, sAfter.present); return c.partnered === c.pairs && c.faced === c.pairs; };
  return done(sAfter) && !done(sBefore);
}

/* The game number where a full cycle ends if play simply goes on, or null if none in 40 games. Looks ahead without the
   planned session end, because near that end the engine switches to equal games first and stops chasing new pairs. */
function nextCycleEnd() {
  let fut = ev().slice(), s = S();
  const rt = rat();
  for (let k = games().length + 1; k <= games().length + 40; k++) {
    const g = E.nextGame(n(), fut, st.settings.mode, null, null, rt);
    if (!g) return null;
    const before = s;
    fut = fut.concat([{ t: "game", a: g.a, b: g.b }]);
    s = E.replay(n(), fut, st.settings.mode);
    if (isCycleEnd(before, s)) return k;
  }
  return null;
}
