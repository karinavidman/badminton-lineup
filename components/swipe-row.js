"use strict";
// Job: A row you swipe left to reveal a red remove button.
/* A row you can swipe left to show a red remove button. Only starts once the finger has clearly
   moved sideways, so taps and scrolling are not affected. One row is open at a time. */
let OPENSW = null;

function swipeRow(row, onRemove, label) {
  const W = 76;
  let open = false, x0 = null, y0 = 0, base = 0, dx = 0, mode = 0, id = null, t0 = 0, swallow = false;
  let wrapEl = null;
  const btn = h("button", { class: "swdel", "aria-label": label, title: label, tabindex: "-1", onclick: () => { onRemove(wrapEl); } }, ic("trash"));
  const setX = (x, anim) => { row.style.transition = anim ? "" : "none"; row.style.transform = x ? "translateX(" + x + "px)" : ""; };
  const api = { close: () => setOpen(false) };
  const setOpen = (o) => {
    open = o; btn.tabIndex = o ? 0 : -1;
    if (o) { if (OPENSW && OPENSW !== api) OPENSW.close(); OPENSW = api; } else if (OPENSW === api) OPENSW = null;
    setX(o ? -W : 0, true);
  };
  row.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button !== 0) return; x0 = e.clientX; y0 = e.clientY; base = open ? -W : 0; dx = 0; mode = 0; id = e.pointerId; t0 = performance.now(); });
  row.addEventListener("pointermove", (e) => {
    if (x0 == null || e.pointerId !== id) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (!mode) { if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my) * 1.2) { mode = 1; try { row.setPointerCapture(id); } catch (_) { /* fine */ } } else if (Math.abs(my) > 8) mode = 2; }
    if (mode !== 1) return;
    dx = mx; let x = base + dx;
    if (x < -W) x = -W + (x + W) * 0.25; else if (x > 0) x *= 0.25;
    setX(x, false);
  });
  const end = (e) => {
    if (x0 == null || e.pointerId !== id) return;
    const was = mode; x0 = null;
    if (was !== 1) return;
    const v = dx / Math.max(1, performance.now() - t0), x = base + dx;
    swallow = true; setTimeout(() => { swallow = false; }, 0);
    setOpen(base === 0 ? (x < -W * 0.4 || v < -0.4) : !(x > -W * 0.6 || v > 0.4));
  };
  row.addEventListener("pointerup", end); row.addEventListener("pointercancel", end);
  row.addEventListener("click", (e) => { if (swallow || open) { e.stopPropagation(); e.preventDefault(); if (open && !swallow) setOpen(false); } }, true);
  wrapEl = h("div", { class: "swrap" }, btn, row);
  return wrapEl;
}

/* Slides a row off to the left, then folds its space away so the rows below move up. Calls done() at the end.
   With no row, or reduced motion, it just calls done(). */
function slideOut(el, done) {
  if (!el || !el.isConnected || calm()) { done(); return; }
  const row = el.querySelector(".prow"), del = el.querySelector(".swdel"), h0 = el.offsetHeight, from = getComputedStyle(row).transform;
  el.style.overflow = "hidden";
  row.animate([{ transform: from }, { transform: "translateX(-105%)" }], { duration: 200, easing: EASE, fill: "forwards" });
  del.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: EASE, fill: "forwards" });
  el.animate([{ height: h0 + "px" }, { height: "0px", borderBottomWidth: "0px" }], { duration: 220, delay: 150, easing: EASE, fill: "both" }).finished.then(done, done);
}
document.addEventListener("pointerdown", (e) => { if (OPENSW && !e.target.closest(".swrap")) OPENSW.close(); });
