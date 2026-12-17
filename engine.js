/* Badminton doubles lineup engine (one court). Port of engine/lineup_engine.py:
   keep the two in step; engine/check_js.js verifies they give identical lineups.

   A session is a list of events, replayed to get the current state:
     {t:"arrive", p}            player p is present (before game 1 = on time)
     {t:"leave", p}             player p has gone
     {t:"game", a:[p,q], b:[r,s]}
     {t:"sitout", p} / {t:"sitin", p}   rest the next game only / cancel that
   A player sitting out still counts as present, so their fair share keeps
   building and they get the game back later.
   Players are roster indexes; lower index = higher priority.
   Fairness maths is in integers (1 game = U units). */
(function (root) {
  "use strict";
  const U = 2520;
  const LOOKAHEAD = 6;
  const W = {
    new_partner: 100, repeat_partner: 20, new_opponent: 40, repeat_opponent: 5,
    repeat_match: 30, b2b_partner: 1000, same_four: 500, play_streak: 10,
    rest_streak: 3, arrival_guard: 200, balance_num: 3, balance_den: 20,
  };

  const pk = (p, q) => (p < q ? p + "-" + q : q + "-" + p);
  const mk = (a, b) => {
    const x = pk(a[0], a[1]), y = pk(b[0], b[1]);
    return x < y ? x + "|" + y : y + "|" + x;
  };
  // Python compares pair tuples numerically; string keys are only used for
  // lookups, never for ordering, so the order difference does not matter.
  const fdiv = (a, b) => Math.floor(a / b);

  function replay(n, events, mode) {
    mode = mode || "off";
    const s = {
      n, status: Array(n).fill("out"), played: Array(n).fill(0), earned: Array(n).fill(0),
      late: Array(n).fill(false), since: Array(n).fill(0), playStreak: Array(n).fill(0),
      restStreak: Array(n).fill(0), rested: Array(n).fill(0), partner: {}, opp: {}, match: {},
      games: 0, last: null, sitout: new Set(),
    };
    for (const e of events) {
      const p = e.p;
      if (e.t === "arrive") {
        if (s.status[p] === "in") continue;
        s.since[p] = 0; s.playStreak[p] = 0; s.restStreak[p] = 0;
        if (s.games > 0) {
          s.late[p] = true;
          let credit = 0;
          if (s.status[p] === "out" && (mode === "partial" || mode === "full")) {
            const others = [];
            for (let q = 0; q < n; q++) if (s.status[q] === "in") others.push(s.earned[q]);
            const ref = others.length ? Math.max(...others) : 0;
            const m = others.length + 1;
            credit = mode === "full" ? ref
              : Math.min(fdiv(ref, 2), 2 * U, 4 * (U - fdiv(4 * U, m)));
          }
          s.earned[p] = s.played[p] * U + credit;
        }
        s.status[p] = "in";
      } else if (e.t === "leave") {
        s.status[p] = "left";
        s.sitout.delete(p);
      } else if (e.t === "sitout") {
        if (s.status[p] === "in") s.sitout.add(p);
      } else if (e.t === "sitin") {
        s.sitout.delete(p);
      } else if (e.t === "game") {
        const a = e.a, b = e.b, four = new Set([...a, ...b]);
        const present = [];
        for (let q = 0; q < n; q++) if (s.status[q] === "in") present.push(q);
        const share = fdiv(4 * U, present.length);
        for (const q of present) {
          s.earned[q] += share;
          if (four.has(q)) {
            s.played[q]++; s.since[q]++; s.playStreak[q]++; s.restStreak[q] = 0;
          } else {
            s.restStreak[q]++; s.playStreak[q] = 0; s.rested[q]++;
          }
        }
        for (const k of [pk(a[0], a[1]), pk(b[0], b[1])]) s.partner[k] = (s.partner[k] || 0) + 1;
        for (const x of a) for (const y of b) { const k = pk(x, y); s.opp[k] = (s.opp[k] || 0) + 1; }
        const m = mk(a, b);
        s.match[m] = (s.match[m] || 0) + 1;
        s.games++;
        s.last = [a.slice(), b.slice()];
        s.sitout = new Set();
      }
    }
    s.present = [];
    for (let q = 0; q < n; q++) if (s.status[q] === "in") s.present.push(q);
    s.avail = s.present.filter((q) => !s.sitout.has(q));
    s.owed = s.earned.map((v, q) => v - s.played[q] * U);
    return s;
  }

  function* combos(arr, k, start = 0, acc = []) {
    if (acc.length === k) { yield acc.slice(); return; }
    for (let i = start; i < arr.length; i++) { acc.push(arr[i]); yield* combos(arr, k, i + 1, acc); acc.pop(); }
  }

  function splits(g) {
    const [w, x, y, z] = g;
    return [[[w, x], [y, z]], [[w, y], [x, z]], [[w, z], [x, y]]];
  }

  function score(s, a, b, wt, forced, ratings) {
    let sc = 0;
    if (ratings) {
      const gap = Math.abs(ratings[a[0]] + ratings[a[1]] - ratings[b[0]] - ratings[b[1]]);
      sc -= fdiv(gap * wt.balance_num, wt.balance_den);
    }
    const lastPairs = s.last ? new Set([pk(s.last[0][0], s.last[0][1]), pk(s.last[1][0], s.last[1][1])]) : new Set();
    for (const k of [pk(a[0], a[1]), pk(b[0], b[1])]) {
      const c = s.partner[k] || 0;
      sc += c === 0 ? wt.new_partner : -wt.repeat_partner * c;
      if (lastPairs.has(k)) sc -= wt.b2b_partner;
    }
    for (const x of a) for (const y of b) {
      const c = s.opp[pk(x, y)] || 0;
      sc += c === 0 ? wt.new_opponent : -wt.repeat_opponent * c;
    }
    sc -= wt.repeat_match * (s.match[mk(a, b)] || 0);
    const four = [...a, ...b];
    if (s.last && s.present.length >= 5) {
      const lf = new Set([...s.last[0], ...s.last[1]]);
      if (four.every((q) => lf.has(q))) sc -= wt.same_four;
    }
    for (const q of four) {
      sc -= wt.play_streak * Math.max(0, s.playStreak[q] - 2);
      sc += wt.rest_streak * s.restStreak[q];
      if (forced.length && !forced.includes(q) && s.restStreak[q] > 0) sc += wt.arrival_guard;
    }
    return sc;
  }

  const gcd = (a, b) => (b ? gcd(b, a % b) : a);

  function endgame(s, planned) {
    if (!planned) return false;
    const m = s.present.length;
    return planned - s.games <= m / gcd(m, 4);
  }

  function cmpKey(x, y) { // descending lexicographic
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i];
    return 0;
  }

  function candidates(s, planned, wt, ratings) {
    if (s.avail.length < 4) return [];
    const forced = s.avail.filter((p) => s.late[p] && s.since[p] === 0).slice(0, 4);
    const others = s.avail.filter((p) => !forced.includes(p));
    others.sort((p, q) => (s.owed[q] - s.owed[p]) || (p - q));
    const k = 4 - forced.length;
    let groups;
    if (k > 0) {
      const t = s.owed[others[k - 1]];
      const must = others.filter((p) => s.owed[p] > t);
      const tie = others.filter((p) => s.owed[p] === t);
      groups = [...combos(tie, k - must.length)].map((c) => [...forced, ...must, ...c]);
    } else groups = [forced];
    const strict = endgame(s, planned);
    const out = [];
    groups.forEach((g, gi) => {
      const sorted = g.slice().sort((x, y) => x - y);
      splits(sorted).forEach(([a, b], si) => {
        const sc = score(s, a, b, wt, forced, ratings);
        out.push({ key: strict ? [-gi, sc, -si] : [sc, -gi, -si], sc, a: a.slice(), b: b.slice() });
      });
    });
    out.sort((x, y) => cmpKey(x.key, y.key));
    return out;
  }

  function nextGame(n, events, mode, planned, wt, ratings) {
    wt = wt || W;
    const s = replay(n, events, mode);
    if (s.avail.length < 4) return null;
    const ranked = candidates(s, planned, wt, ratings);
    if (endgame(s, planned) || LOOKAHEAD <= 1) return { a: ranked[0].a, b: ranked[0].b };
    let best = null;
    ranked.slice(0, LOOKAHEAD).forEach((c, i) => {
      const s2 = replay(n, events.concat([{ t: "game", a: c.a, b: c.b }]), mode);
      const nxt = candidates(s2, planned, wt, ratings);
      const total = c.sc * 2 + (nxt.length ? Math.max(...nxt.map((x) => x.sc)) : 0);
      const k2 = [total, -i];
      if (!best || cmpKey(k2, best.k) < 0) best = { k: k2, a: c.a, b: c.b };
    });
    return { a: best.a, b: best.b };
  }

  /* "Left mid-game, replace now": the last game loses `leaver`, the most owed
     resting player takes their exact spot. Returns a new event list or null. */
  /* kind "leave": left mid-game. kind "sitout": rests this game by request,
     stays present and gets the game back later. */
  function replaceInfo(n, events, leaver, mode, kind) {
    let gi = -1, pg = -1;
    events.forEach((e, i) => { if (e.t === "game") { pg = gi; gi = i; } });
    if (gi < 0) return null;
    const g = events[gi];
    /* Rests already chosen for this game are lifted, so those players can be swapped back in. */
    const rested = new Set(), mid = [];
    for (let i = pg + 1; i < gi; i++) {
      const e = events[i];
      if (e.t === "sitout") rested.add(e.p); else if (e.t === "sitin") rested.delete(e.p); else mid.push(e);
    }
    const head = events.slice(0, pg + 1).concat(mid);
    /* People who arrived or came back after this game started can be swapped in too. */
    const after = events.slice(gi + 1).filter((e) => e.t === "arrive" || e.t === "leave");
    const s = replay(n, head.concat([{ t: kind || "leave", p: leaver }], after), mode);
    const onc = new Set([...g.a, ...g.b]); onc.delete(leaver);
    const cands = s.avail.filter((p) => !onc.has(p));
    if (!cands.length) return null;
    const fresh = (p) => (s.late[p] && s.since[p] === 0 ? 1 : 0);
    const req = (p) => (rested.has(p) ? 1 : 0);
    cands.sort((p, q) => (fresh(q) - fresh(p)) || (req(p) - req(q)) || (s.owed[q] - s.owed[p]) || (p - q));
    return { gi, g, head, rested, cands, kind: kind || "leave", leaver, after };
  }
  /* Players who could replace `leaver` in the current game, best suggestion first.
     Anyone resting this game by request is included, after the others. */
  function replaceCandidates(n, events, leaver, mode, kind) {
    const r = replaceInfo(n, events, leaver, mode, kind);
    return r ? r.cands : [];
  }
  /* `chosen` (optional) picks the substitute instead of the suggestion. */
  function replacePlayer(n, events, leaver, mode, kind, chosen) {
    const r = replaceInfo(n, events, leaver, mode, kind);
    if (!r) return null;
    const sub = chosen != null && r.cands.includes(chosen) ? chosen : r.cands[0];
    const sw = (x) => (x === leaver ? sub : x);
    const rest = new Set(r.rested); rest.delete(sub);
    const mark = r.kind === "leave" ? [{ t: "leave", p: leaver }] : (rest.add(leaver), []);
    const outs = [...rest].map((p) => ({ t: "sitout", p }));
    /* a sub who arrived after the game began has that arrival moved to before it */
    const moved = r.after.filter((e) => e.p === sub), tail = events.slice(r.gi + 1);
    const keep = moved.length ? tail.filter((e) => !((e.t === "arrive" || e.t === "leave") && e.p === sub)) : tail;
    return r.head.concat(moved, mark, outs, [Object.assign({}, r.g, { a: r.g.a.map(sw), b: r.g.b.map(sw) })], keep);
  }

  /* Coverage among a set of players */
  function coverage(s, people) {
    let pairs = 0, partnered = 0, faced = 0;
    for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) {
      const k = pk(people[i], people[j]);
      pairs++;
      if (s.partner[k]) partnered++;
      if (s.opp[k]) faced++;
    }
    return { pairs, partnered, faced };
  }

  /* Good stop: everyone present within less than one game of their fair share
     and every partner and opponent pair among them covered. */
  function isGoodStop(s) {
    if (s.games === 0 || s.present.length < 4) return false;
    const ow = s.present.map((q) => s.owed[q]);
    if (Math.max(...ow) - Math.min(...ow) >= U) return false;
    const c = coverage(s, s.present);
    return c.partnered === c.pairs && c.faced === c.pairs;
  }

  function forecastGoodStop(n, events, mode, planned, limit, ratings) {
    let ev = events.slice();
    for (let i = 0; i < (limit || 40); i++) {
      const s = replay(n, ev, mode);
      if (isGoodStop(s)) return s.games;
      const g = nextGame(n, ev, mode, planned, null, ratings);
      if (!g) return null;
      ev = ev.concat([{ t: "game", a: g.a, b: g.b }]);
    }
    return null;
  }

  const api = { U, W, replay, candidates, nextGame, replacePlayer, replaceCandidates, coverage, isGoodStop, forecastGoodStop, pk };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LineupEngine = api;
})(typeof self !== "undefined" ? self : this);
