"use strict";
// Job: Reads the current session: roster size, names, events, games, current game, commit a change.
const n = () => st.roster.length;

const name = (p) => (st.roster[p] && st.roster[p].name.trim()) || "#" + (p + 1);

/* Minutes per game is not asked: it is the typical (median) gap between one
   game starting and the next, taken from the times games were started, across
   recent sessions. 12 until there are enough games to judge. */
function mpg() {
  const gaps = [];
  const add = (events) => { const t = events.filter((e) => e.t === "game" && e.ts).map((e) => e.ts); for (let i = 1; i < t.length; i++) gaps.push((t[i] - t[i - 1]) / 60000); };
  st.history.slice(-6).forEach((x) => add(x.events));
  if (st.session) add(ev());
  const ok = gaps.filter((g) => g >= 3 && g <= 40).sort((a, b) => a - b);
  if (ok.length < 3) return 12;
  const m = ok.length >> 1;
  return ok.length % 2 ? ok[m] : (ok[m - 1] + ok[m]) / 2;
}

/* Is now a good place to finish, and if not, when is the next one? null when the game cannot go on. */
function goodStop() {
  const s = S();
  if (s.present.length < 4 || s.avail.length < 4) return null;
  if (E.isGoodStop(s)) return { now: true };
  const f = E.forecastGoodStop(n(), ev(), st.settings.mode, planned(), 40, rat());
  return f ? { game: f, away: mins((f - games().length) * mpg()) } : null;
}

const planned = () => { const g = Math.floor((+st.settings.len || 0) / mpg()); return g > 0 ? g : null; };

const ev = () => (st.session ? st.session.events : []);

const S = () => E.replay(n(), ev(), st.settings.mode);

const games = () => ev().filter((e) => e.t === "game");

const current = () => { const g = games(); return g.length ? g[g.length - 1] : null; };

function commit(newEvents, mutate) {
  st.session.undo.push(JSON.stringify({ events: st.session.events, roster: st.roster }));
  if (mutate) mutate();
  if (st.session.undo.length > 60) st.session.undo.shift();
  st.session.events = newEvents;
  FLIP = true; save(); render();
}

function resting(g, s) { const on = new Set([...g.a, ...g.b]); return s.present.filter((p) => !on.has(p)); }

const pairName = (pr) => name(pr[0]) + " & " + name(pr[1]);

const winnerOf = (g) => (g.w === "a" ? g.a : g.w === "b" ? g.b : null);
