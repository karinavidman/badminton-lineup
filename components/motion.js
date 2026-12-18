"use strict";
// Job: Animation helpers: easing, reduced-motion check, sliding players between spots when a game changes.
/* Motion. When the game changes, each player slides from where they were to
   where they are now (court or bench), so you can see who swapped. */
let FLIP = false, ENTER = false, lastTab = null, POST = null;

const EASE = "cubic-bezier(.23,1,.32,1)";

const SWAP = "cubic-bezier(.65,0,.25,1)";   // gentle start and finish for players moving between court and bench

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function snap() {
  const court = document.querySelector("#view .court");
  const cr = court ? court.getBoundingClientRect() : null;
  const slots = court ? [...court.querySelectorAll(".pname")].map((e) => {
    const r = e.getBoundingClientRect(), node = e.cloneNode(true); node.removeAttribute("data-p");
    return { p: e.dataset.p, node, left: r.left - cr.left - court.clientLeft, top: r.top - cr.top - court.clientTop, w: r.width, h: r.height };
  }) : [];
  const chips = new Set([...document.querySelectorAll("#view .chip[data-p]")].map((e) => e.dataset.p));
  return { slots, chips };
}

/* A new game changes names in place. A name that stays in its spot does not move at all.
   Where the name changes, the old one lifts away and fades while the new one rises in, with a
   touch of blur so the two read as one change. Short stagger, and nothing waits on it. */
function flip(before) {
  if (calm()) return;
  const court = document.querySelector("#view .court");
  const rise = (e, i) => e.animate([{ opacity: 0, transform: "translateY(10px)", filter: "blur(3px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
    { duration: 340, delay: 70 + 35 * i, easing: EASE, fill: "backwards" });
  let k = 0;
  if (court) {
    const wrap = h("div", { class: "team ghostwrap" });
    court.querySelectorAll(".pname").forEach((e, i) => {
      const o = before.slots[i];
      if (o && o.p === e.dataset.p) return;
      rise(e, k++);
      if (!o) return;
      const g = o.node;
      g.style.cssText += ";top:" + o.top + "px;left:" + o.left + "px;width:" + o.w + "px;height:" + o.h + "px;bottom:auto;right:auto;margin:0;pointer-events:none";
      wrap.append(g);
      g.animate([{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0, transform: "translateY(-10px)", filter: "blur(3px)" }], { duration: 180, easing: EASE, fill: "forwards" });
    });
    if (wrap.childNodes.length) { court.append(wrap); setTimeout(() => wrap.remove(), 260); }
  }
  document.querySelectorAll("#view .chip[data-p]").forEach((e) => { if (!before.chips.has(e.dataset.p)) rise(e, k++); });
}
