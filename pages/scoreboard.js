"use strict";
// Job: Scoreboard page (portrait): square court, tap the serving side, score points, next serve, game timer, record the result.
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

/* Open: a page that rises over the app. It asks the phone to keep the screen awake while it is open (optional). */
function openScoreboard() {
  if (SB || !current() || S().present.length < 4) return;
  const root = h("div", { id: "sb", role: "dialog", "aria-label": "Scoreboard" });
  document.body.append(root); document.body.style.overflow = "hidden";
  SB = { root, timer: setInterval(sbTick, 1000), lock: null };
  sbDraw(); sbWake();
  if (!calm()) root.animate([{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: EASE });
}

async function sbWake() {
  try { if (navigator.wakeLock && SB) SB.lock = await navigator.wakeLock.request("screen"); } catch (e) { /* screen may sleep */ }
}

function closeScoreboard() {
  if (!SB) return;
  const root = SB.root;
  clearInterval(SB.timer);
  if (SB.lock) SB.lock.release().catch(() => {});
  SB = null; document.body.style.overflow = "";
  if (calm()) root.remove();
  else root.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(20px)" }], { duration: 170, easing: EASE }).onfinish = () => root.remove();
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
  const num = SB && SB.root.querySelector(".sbscore." + side + " .num");
  if (num && !calm()) num.animate([{ transform: "scale(1.3)" }, { transform: "scale(1)" }], { duration: 260, easing: EASE });
  if (navigator.vibrate) navigator.vibrate(12);
}

function sbUndo() {
  const d = sbData();
  if (d.log.length) d.log.pop(); else d.first = null;
  save(); sbDraw();
}

/* Tap the side that serves first. Whoever stands in that side's right court is the server. */
function sbPick(k) { const d = sbData(); d.first = k; save(); sbDraw(); }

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

/* Things marked data-fk slide from where they were to where they are now (a player changing court, the teams swapping sides). */
const sbRects = () => new Map([...SB.root.querySelectorAll("[data-fk]")].map((e) => [e.dataset.fk, e.getBoundingClientRect()]));
function sbSlide(before) {
  if (calm()) return;
  SB.root.querySelectorAll("[data-fk]").forEach((e) => {
    const o = before.get(e.dataset.fk);
    if (!o) return;
    const n = e.getBoundingClientRect(), dx = o.left - n.left, dy = o.top - n.top;
    if (Math.abs(dx) + Math.abs(dy) > 1) e.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: 340, easing: SWAP });
  });
}

/* When the receiver changes (say from the right court player to the left), a white outline glides from the old receiver to the new one. */
function sbRing(before, was, now) {
  if (calm() || was == null || now == null || was === now) return;
  const o = before.get("p" + was), el = SB.root.querySelector('[data-fk="p' + now + '"]');
  if (!o || !el) return;
  const n = el.getBoundingClientRect(), ring = h("div", { class: "sbring" });
  ring.style.cssText = "left:" + n.left + "px;top:" + n.top + "px;width:" + n.width + "px;height:" + n.height + "px";
  SB.root.append(ring);
  ring.animate([{ transform: "translate(" + (o.left - n.left) + "px," + (o.top - n.top) + "px) scale(" + o.width / n.width + "," + o.height / n.height + ")" }, { transform: "none" }],
    { duration: 380, easing: SWAP }).onfinish = () => ring.remove();
}

function sbDraw() {
  const cur = current();
  if (!SB || !cur) { closeScoreboard(); return; }
  const before = sbRects(), d = sbData(), ready = d.first != null, s = scoreState(d, d.log), started = d.log.length > 0, was = SB.recv;
  const pairN = (k) => d.sides[k].map(name).join(" & ");
  const role = (p) => (ready ? (p === s.server ? "srv" : p === s.receiver ? "rcv" : "") : "");
  const chip = (p, c) => { const r = role(p);
    return h("div", { class: "svc" },
      h("div", { class: "sbp " + r + (r === "rcv" && was != null && p !== was ? " new" : ""), "data-fk": "p" + p }, h("span", { class: "nm" }, name(p)), r ? h("span", { class: "tag" }, r === "srv" ? "Serving" : "Receiving") : null),
      h("span", { class: "lr" }, c === "R" ? "Right" : "Left")); };
  /* each side faces the net: on the left half the right hand is the bottom, on the right half it is the top.
     Before play both halves blink as a dotted box to tap. After, the dotted box marks the side that serves. */
  const half = (k, where) => h("div", { class: "sbhalf " + where },
    (where === "left" ? ["L", "R"] : ["R", "L"]).map((c) => chip(s.pos[k][c], c)),
    !ready ? h("button", { class: "sbpick", "aria-label": "Serves first: " + pairN(k), onclick: () => sbPick(k) }, h("span", { class: "t" }, "Serves first?"), h("span", { class: "n" }, pairN(k)))
      : k === s.serving ? h("div", { class: "sbserve", "data-fk": "serve" }) : null);
  const scoreBtn = (k) => h("button", { class: "sbscore " + k, "data-fk": "s" + k, disabled: !ready || !!s.over, "aria-label": "Point for " + pairN(k), onclick: () => sbPoint(k) },
    h("span", { class: "num" }, s[k]), h("span", { class: "cap" }, pairN(k)));
  const swapBtn = (k) => h("button", { class: "sbbtn stack", disabled: started, "aria-label": "Swap " + pairN(k) + " between the left and right court", onclick: () => sbSwapPair(k) }, ic("rotate"), "Swap players");
  let info;
  if (!ready) info = [h("div", { class: "line" }, "Who serves first?"), h("div", { class: "sub" }, "Tap the blinking box on that side. The player in the right court serves.")];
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
    h("div", { class: "sbctl" }, swapBtn(lk),
      h("button", { class: "sbbtn stack", "aria-label": "Swap the sides of the court", onclick: sbFlip }, ic("refresh"), "Swap sides"), swapBtn(rk)),
    h("div", { class: "sbinfo" }, info),
    h("div", { class: "sbscores" }, scoreBtn(lk), scoreBtn(rk)));
  sbSlide(before); sbRing(before, was, ready ? s.receiver : null);
  SB.recv = ready ? s.receiver : null;
}
