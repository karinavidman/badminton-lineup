"use strict";
// Job: Drag a player row by its handle to change the playing order.
/* Drag a row by its handle. Rows share one height, so the target slot is the
   pointer offset divided by the row step. The roster is only reordered on release. */
function dragRow(e, i) {
  const rows = [...document.querySelectorAll(".prow.edit")];
  if (rows.length < 2 || !rows[i]) return;
  e.preventDefault();
  const handle = e.currentTarget, el = rows[i], y0 = e.clientY;
  const step = rows[1].getBoundingClientRect().top - rows[0].getBoundingClientRect().top;
  let to = i;
  try { handle.setPointerCapture(e.pointerId); } catch (_) { /* fine without */ }
  el.classList.add("dragging");
  const move_ = (ev) => {
    const dy = Math.max(-i * step, Math.min((rows.length - 1 - i) * step, ev.clientY - y0));
    el.style.transform = "translateY(" + dy + "px)";
    to = Math.max(0, Math.min(rows.length - 1, Math.round(i + dy / step)));
    rows.forEach((r, k) => { if (k !== i) r.style.transform = k > i && k <= to ? "translateY(" + -step + "px)" : k < i && k >= to ? "translateY(" + step + "px)" : ""; });
  };
  const end = () => {
    handle.removeEventListener("pointermove", move_); handle.removeEventListener("pointerup", end); handle.removeEventListener("pointercancel", end);
    if (to !== i) { const [r] = st.roster.splice(i, 1); st.roster.splice(to, 0, r); save(); }
    render();
  };
  handle.addEventListener("pointermove", move_); handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", end);
}
