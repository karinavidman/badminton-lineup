"use strict";
// Job: Scoreboard page (portrait): square court, tap who serves, score points, next serve, game timer, record the result.
let SB = null;   // while the scoreboard is open: { root, timer, lock }

/* The scoring set up for the game on screen. It is kept on the session and starts fresh for every new game.
   Someone swapped in mid game takes the same spot, so the score carries on. */
function sbData() {
  const cur = current(), gi = games().length;
  let d = st.session.score;
  if (!d || d.gi !== gi || !d.r) d = st.session.score = { gi, sides: { a: cur.a.slice(), b: cur.b.slice() }, r: { a: cur.a[0], b: cur.b[0] }, first: null, log: [], opened: Date.now() };
  ["a", "b"].forEach((k) => cur[k].forEach((p, i) => {
    const old = d.sides[k][i];
    if (old === p) return;
    if (d.r[k] === old) d.r[k] = p;
    d.sides[k][i] = p;
  }));
  return d;
}

const fmtClock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60);
  return s >= 3600 ? Math.floor(s / 3600) + ":" + pad2(m % 60) + ":" + pad2(s % 60) : m + ":" + pad2(s % 60);
};

/* Open: a page over the app. It asks the phone to keep the screen awake while it is open (optional). */
function openScoreboard() {
  if (SB || !current() || S().present.length < 4) return;
  const root = h("div", { id: "sb", role: "dialog", "aria-label": "Scoreboard" });
  document.body.append(root); document.body.style.overflow = "hidden";
  SB = { root, timer: setInterval(sbTick, 1000), lock: null };
  sbDraw(); sbWake();
}

async function sbWake() {
  try { if (navigator.wakeLock && SB) SB.lock = await navigator.wakeLock.request("screen"); } catch (e) { /* screen may sleep */ }
}

function closeScoreboard() {
  if (!SB) return;
  clearInterval(SB.timer);
  if (SB.lock) SB.lock.release().catch(() => {});
  SB.root.remove(); SB = null; document.body.style.overflow = "";
}

document.addEventListener("visibilitychange", () => { if (SB && document.visibilityState === "visible") sbWake(); });   // the lock is dropped when the page is hidden

/* The timer counts from when the game started on Home, so it matches the real game length. */
function sbTick() {
  const el = document.getElementById("sbTime"), cur = current();
  if (el && cur) el.textContent = fmtClock(Date.now() - (cur.ts || sbData().opened));
}

function sbPoint(side) {
  const d = sbData();
  if (d.first == null || scoreState(d, d.log).over) return;
  d.log.push(side); save(); sbDraw();
  if (navigator.vibrate) navigator.vibrate(12);
}

function sbUndo() {
  const d = sbData();
  if (d.log.length) d.log.pop(); else d.first = null;
  save(); sbDraw();
}

/* Tap a name to say who serves first. The server stands in the right court, and whoever is diagonally across receives. */
function sbPick(p) {
  const d = sbData(), k = d.sides.a.includes(p) ? "a" : "b";
  d.first = k; d.r[k] = p; save(); sbDraw();
}

/* The two partners swap courts, to match where they really stand. Only before the first point. */
function sbSwapPair(k) {
  const d = sbData();
  if (d.log.length) return;
  d.r[k] = d.sides[k][0] === d.r[k] ? d.sides[k][1] : d.sides[k][0];
  save(); sbDraw();
}

/* For the referee: show the two teams the other way round, left and right. */
function sbFlip() { st.session.sbflip = !st.session.sbflip; save(); sbDraw(); }

function sbRecord() {
  const d = sbData(), s = scoreState(d, d.log);
  if (!s.over) return;
  closeScoreboard(); finishGame(s.over, [s.a, s.b]);
  toast("Game recorded: " + s.a + " - " + s.b);
}

function sbDraw() {
  const cur = current();
  if (!SB || !cur) { closeScoreboard(); return; }
  const d = sbData(), ready = d.first != null, s = scoreState(d, d.log), started = d.log.length > 0;
  const pairN = (k) => d.sides[k].map(name).join(" & ");
  const role = (p) => (ready ? (p === s.server ? "srv" : p === s.receiver ? "rcv" : "") : "");
  const chip = (p, c, k) => { const r = role(p);
    return h("div", { class: "svc" },
      h("button", { class: "sbp " + r, disabled: started, "aria-label": name(p) + (ready ? "" : ", tap if serving first"), onclick: () => sbPick(p) },
        h("span", { class: "nm" }, name(p)), r ? h("span", { class: "tag" }, r === "srv" ? "Serving" : "Receiving") : null),
      started ? null : h("button", { class: "sbrot", "aria-label": "Swap " + pairN(k) + " between left and right court", onclick: () => sbSwapPair(k) }, ic("rotate")),
      h("span", { class: "lr" }, c === "R" ? "Right" : "Left")); };
  /* each side faces the net: on the left half the right hand is the bottom, on the right half it is the top */
  const half = (k, where) => h("div", { class: "sbhalf " + where }, (where === "left" ? ["L", "R"] : ["R", "L"]).map((c) => chip(s.pos[k][c], c, k)));
  const scoreBtn = (k) => h("button", { class: "sbscore " + k, disabled: !ready || !!s.over, "aria-label": "Point for " + pairN(k), onclick: () => sbPoint(k) },
    h("span", { class: "num" }, s[k]), h("span", { class: "cap" }, pairN(k)));
  let info;
  if (!ready) info = [h("div", { class: "line" }, "Who serves first?"), h("div", { class: "sub" }, "Tap the server's name. Use the small turn arrows if the two partners stand the other way round.")];
  else if (s.over) info = [h("div", { class: "line" }, pairN(s.over) + " win " + s[s.over] + " - " + s[otherSide(s.over)]),
    h("button", { class: "btn primary", onclick: sbRecord }, "Record result")];
  else {
    const gp = ["a", "b"].filter((k) => scoreWinner(s.a + (k === "a" ? 1 : 0), s.b + (k === "b" ? 1 : 0)));
    info = [h("div", { class: "line" }, s[s.serving] + " - " + s[otherSide(s.serving)]),
      h("div", { class: "sub" }, name(s.server) + " serves from the " + (s.court === "R" ? "right" : "left") + " court to " + name(s.receiver)),
      gp.length ? h("div", { class: "gp" }, "Game point: " + gp.map(pairN).join(" and ")) : null];
  }
  const lk = st.session.sbflip ? "b" : "a", rk = otherSide(lk);
  SB.root.replaceChildren(
    h("div", { class: "sbtop" },
      h("button", { class: "sbbtn", onclick: closeScoreboard }, ic("x"), "Close"),
      h("div", { id: "sbTime", class: "sbtime" }, fmtClock(Date.now() - (cur.ts || d.opened))),
      h("button", { class: "sbbtn", disabled: !ready && !started, onclick: sbUndo }, ic("undo"), ready && !started ? "Change server" : "Undo")),
    h("div", { class: "sbcourt" }, half(lk, "left"), half(rk, "right")),
    h("div", { class: "sbinfo" }, info),
    h("div", { class: "sbscores" }, scoreBtn(lk), scoreBtn(rk)),
    h("button", { class: "sbbtn sbflip", onclick: sbFlip }, ic("rotate"), "Swap sides of the court"));
}
