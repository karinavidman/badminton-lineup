"use strict";
// Job: Segmented control: a green box that slides to the chosen option.
/* Segmented control with a green box that slides to the chosen option. It remembers
   where it was last time (per key), so it travels even though the page redraws. */
const SEGEL = {};

function segCtl(key, items, cur, pick, style) {
  const pill = h("span", { class: "segpill" });
  const btns = items.map(([k, l]) => h("button", { class: k === cur ? "on" : "", onclick: () => pick(k) }, l));
  const el = h("div", { class: "seg", style: style || "" }, pill, ...btns);
  const idx = items.findIndex(([k]) => k === cur);
  /* If the old box is still on screen (even mid-slide), start from exactly where it is now. */
  const old = SEGEL[key]; let live = null;
  if (old && old.isConnected && old.offsetWidth) { const cs = getComputedStyle(old), m = new DOMMatrixReadOnly(cs.transform); live = { x: m.m41, y: m.m42, w: parseFloat(cs.width), h: parseFloat(cs.height) }; }
  SEGEL[key] = pill;
  const put = (r, anim) => { pill.style.transition = anim ? "" : "none"; pill.style.width = r.w + "px"; pill.style.height = r.h + "px"; pill.style.transform = "translate(" + r.x + "px," + r.y + "px)"; };
  requestAnimationFrame(() => {
    const b = btns[idx]; if (!b || !b.offsetWidth) return;
    const tgt = { x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight };
    if (live && !calm()) { put(live, false); requestAnimationFrame(() => put(tgt, true)); } else put(tgt, false);
  });
  return el;
}
