"use strict";
// Job: Full screen landscape scoreboard: tap to score, who serves from which court, game timer, record the result.
let SB = null;   // while the scoreboard is open: { root, timer, lock, fs }

/* The scoring set up for the game on screen. It is kept on the session and starts fresh for every new game.
   Someone swapped in mid game takes the same spot, so the score carries on. */
function sbData() {
  const cur = current(), gi = games().length;
  let d = st.session.score;
  if (!d || d.gi !== gi) d = st.session.score = { gi, sides: { a: cur.a.slice(), b: cur.b.slice() }, srv: null, rcv: null, log: [], opened: Date.now() };
  ["a", "b"].forEach((k) => cur[k].forEach((p, i) => {
    const old = d.sides[k][i];
    if (old === p) return;
    if (d.srv === old) d.srv = p;
    if (d.rcv === old) d.rcv = p;
    d.sides[k][i] = p;
  }));
  return d;
}

const fmtClock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60);
  return s >= 3600 ? Math.floor(s / 3600) + ":" + pad2(m % 60) + ":" + pad2(s % 60) : m + ":" + pad2(s % 60);
};

/* Open: a full screen layer over the app. Asks the phone for full screen, landscape and a screen that stays awake (each is optional). */
function openScoreboard() {
  if (SB || !current() || S().present.length < 4) return;
  const root = h("div", { id: "sb", role: "dialog", "aria-label": "Scoreboard" });
  document.body.append(root); document.body.style.overflow = "hidden";
  SB = { root, timer: setInterval(sbTick, 1000), lock: null, fs: false };
  sbDraw(); sbEnter();
}

async function sbEnter() {
  try { const de = document.documentElement;   // the whole page goes full screen, so the board can still turn itself sideways
    if (de.requestFullscreen) { await de.requestFullscreen({ navigationUI: "hide" }); if (SB) SB.fs = true; } } catch (e) { /* stays a normal layer */ }
  try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock("landscape"); } catch (e) { /* the layout turns itself in portrait */ }
  try { if (navigator.wakeLock && SB) SB.lock = await navigator.wakeLock.request("screen"); } catch (e) { /* screen may sleep */ }
}

function closeScoreboard() {
  if (!SB) return;
  clearInterval(SB.timer);
  if (SB.lock) SB.lock.release().catch(() => {});
  const wasFs = !!document.fullscreenElement;
  SB.root.remove(); SB = null; document.body.style.overflow = "";
  try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* ignore */ }
  if (wasFs && document.exitFullscreen) document.exitFullscreen().catch(() => {});
}

document.addEventListener("fullscreenchange", () => { if (SB && SB.fs && !document.fullscreenElement) closeScoreboard(); });   // phone back gesture leaves full screen
document.addEventListener("visibilitychange", async () => {
  if (SB && document.visibilityState === "visible" && navigator.wakeLock) { try { SB.lock = await navigator.wakeLock.request("screen"); } catch (e) { /* ignore */ } }
});

/* The timer counts from when the game started on Home, so it matches the real game length. */
function sbTick() {
  const el = document.getElementById("sbTime"), cur = current();
  if (el && cur) el.textContent = fmtClock(Date.now() - (cur.ts || sbData().opened));
}

function sbPoint(side) {
  const d = sbData();
  if (d.srv == null || d.rcv == null || scoreState(d, d.log).over) return;
  d.log.push(side); save(); sbDraw();
  if (navigator.vibrate) navigator.vibrate(12);
}

function sbUndo() {
  const d = sbData();
  if (d.log.length) d.log.pop(); else { d.srv = null; d.rcv = null; }
  save(); sbDraw();
}

/* Tap a name to say who serves, then someone on the other side to say who receives. */
function sbPick(p) {
  const d = sbData(), sideOf = (q) => (d.sides.a.includes(q) ? "a" : "b");
  if (d.srv == null || sideOf(p) === sideOf(d.srv)) { d.srv = p; d.rcv = null; } else d.rcv = p;
  save(); sbDraw();
}

function sbRecord() {
  const d = sbData(), s = scoreState(d, d.log);
  if (!s.over) return;
  closeScoreboard(); finishGame(s.over, [s.a, s.b]);
  toast("Game recorded: " + s.a + " - " + s.b);
}

function sbDraw() {
  const cur = current();
  if (!SB || !cur) { closeScoreboard(); return; }
  const d = sbData(), ready = d.srv != null && d.rcv != null, s = ready ? scoreState(d, d.log) : null;
  const pairN = (k) => d.sides[k].map(name).join(" & ");
  const role = (p) => (s ? (p === s.server ? "srv" : p === s.receiver ? "rcv" : "") : p === d.srv ? "srv" : "");
  const chip = (p, c) => { const r = role(p);
    return h("button", { class: "sbp " + r, disabled: ready, "aria-label": name(p), onclick: () => sbPick(p) },
      h("span", { class: "lr" }, c === "R" ? "Right" : "Left"), h("span", { class: "nm" }, name(p)),
      r ? h("span", { class: "tag" }, r === "srv" ? "Serving" : "Receiving") : null); };
  /* each side faces the net: the left half's right hand is the bottom, the right half's right hand is the top */
  const half = (k) => { const sp = s ? s.pos[k] : { R: d.sides[k][0], L: d.sides[k][1] };
    return h("div", { class: "sbhalf " + k }, (k === "a" ? ["L", "R"] : ["R", "L"]).map((c) => h("div", { class: "svc" }, chip(sp[c], c)))); };
  const scoreBtn = (k) => h("button", { class: "sbscore " + k, disabled: !ready || !!s.over, "aria-label": "Point for " + pairN(k), onclick: () => sbPoint(k) },
    h("span", { class: "num" }, s ? s[k] : 0), h("span", { class: "cap" }, pairN(k)));
  let info;
  if (!ready) info = [h("div", { class: "line" }, d.srv == null ? "Who serves first?" : "Who receives?"),
    h("div", { class: "sub" }, d.srv == null ? "Tap the server's name" : name(d.srv) + " serves. Tap who receives, on the other side")];
  else if (s.over) info = [h("div", { class: "line" }, pairN(s.over) + " win " + s[s.over] + " - " + s[otherSide(s.over)]),
    h("button", { class: "btn primary", onclick: sbRecord }, "Record result")];
  else {
    const gp = ["a", "b"].filter((k) => scoreWinner(s.a + (k === "a" ? 1 : 0), s.b + (k === "b" ? 1 : 0)));
    info = [h("div", { class: "line" }, s[s.serving] + " - " + s[otherSide(s.serving)]),
      h("div", { class: "sub" }, name(s.server) + " serves from the " + (s.court === "R" ? "right" : "left") + " court to " + name(s.receiver)),
      gp.length ? h("div", { class: "gp" }, "Game point: " + gp.map(pairN).join(" and ")) : null];
  }
  SB.root.replaceChildren(
    h("div", { class: "sbtop" },
      h("button", { class: "sbbtn", onclick: closeScoreboard }, ic("x"), "Close"),
      h("div", { id: "sbTime", class: "sbtime" }, fmtClock(Date.now() - (cur.ts || d.opened))),
      h("button", { class: "sbbtn", disabled: d.srv == null && !d.log.length, onclick: sbUndo }, ic("undo"), ready && !d.log.length ? "Change server" : "Undo")),
    h("div", { class: "sbcourt" }, half("a"), half("b")),
    h("div", { class: "sbstrip" }, scoreBtn("a"), h("div", { class: "sbinfo" }, info), scoreBtn("b")));
}
