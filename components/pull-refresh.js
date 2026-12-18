"use strict";
// Job: Pull down from the top of the page to refresh.
/* Pull down from the top of the page to refresh. Needs a clear downward pull, so scrolling and swipes are unaffected. */
(function pullToRefresh() {
  const el = h("div", { id: "ptr", "aria-hidden": "true" }, ic("rotate")), icon = el.firstChild, TH = 64;
  document.body.append(el);
  let x0 = null, y0 = null, pull = 0, busy = false;
  const show = (p, anim) => { el.style.transition = anim ? "transform 220ms var(--ease), opacity 160ms var(--ease)" : "none"; el.style.opacity = Math.min(1, p / 32); el.style.transform = "translate(-50%," + (p - 64) + "px)"; if (!busy) icon.style.transform = "rotate(" + p * 4 + "deg)"; };
  document.addEventListener("touchstart", (e) => {
    if (busy || e.touches.length !== 1 || window.scrollY > 0 || document.querySelector("#sheet .scrim") || e.target.closest(".grip, nav, input, textarea")) { y0 = null; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; pull = 0;
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (y0 == null) return;
    const dy = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
    if (window.scrollY > 0 || dy < 0 || (dy < 12 && Math.abs(dx) > dy)) { if (pull) show(0, true); if (dy < 0 || window.scrollY > 0) y0 = null; pull = 0; return; }
    if (Math.abs(dx) > dy) return;
    pull = Math.min(dy * 0.5, 88); show(pull, false);
  }, { passive: true });
  const end = () => {
    if (y0 == null) return;
    y0 = null;
    if (pull >= TH) {
      busy = true; icon.style.transform = ""; el.classList.add("spin"); show(TH * 0.75, true);
      setTimeout(() => { if (navigator.onLine) checkForUpdate(); else location.reload(); }, 350);
    } else if (pull) show(0, true);
    pull = 0;
  };
  document.addEventListener("touchend", end, { passive: true }); document.addEventListener("touchcancel", end, { passive: true });
})();
