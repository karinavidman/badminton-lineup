"use strict";
// Job: Bottom sheets and centered pop ups: open, drag down to close, close, and the yes/no confirm sheet.
function confirmSheet(title, body, okText, fn) {
  openSheet(h("div", {}, h("h2", {}, title), h("p", { class: "muted" }, body),
    h("div", { class: "row2" }, h("button", { class: "btn", onclick: closeSheet }, "Cancel"),
      h("button", { class: "btn danger", onclick: () => { closeSheet(); fn(); } }, okText))));
}

/* `center` shows a pop up in the middle of the screen instead of a sheet from the bottom. */
function openSheet(content, center) {
  const sheet = h("div", { class: "sheet" }, h("div", { class: "grab", "aria-hidden": "true" }, h("span", {})), content);
  const scrim = h("div", { class: "scrim" + (center ? " center" : ""), onclick: (e) => { if (e.target === scrim) closeSheet(); } }, sheet);
  if (!center) dragSheet(sheet);
  document.getElementById("sheet").replaceChildren(scrim);
}

/* Drag the handle down to close. It follows the finger, and a quick flick is enough. */
function dragSheet(sheet) {
  const grab = sheet.firstChild; let y0 = null, t0 = 0, dy = 0, id = null;
  grab.addEventListener("pointerdown", (e) => { y0 = e.clientY; t0 = performance.now(); dy = 0; id = e.pointerId; grab.setPointerCapture(id); sheet.style.transition = "none"; });
  grab.addEventListener("pointermove", (e) => { if (y0 == null || e.pointerId !== id) return; dy = e.clientY - y0; sheet.style.transform = "translateY(" + (dy > 0 ? dy : dy * 0.15) + "px)"; });
  const end = (e) => {
    if (y0 == null || e.pointerId !== id) return;
    const v = dy / Math.max(1, performance.now() - t0); y0 = null;
    sheet.style.transition = "transform 220ms var(--ease)";
    if (dy > 90 || v > 0.5) { sheet.style.transform = "translateY(100%)"; closeSheet(); } else sheet.style.transform = "";
  };
  grab.addEventListener("pointerup", end); grab.addEventListener("pointercancel", end);
}

function closeSheet() {
  RENAMING = null;
  const sc = document.querySelector("#sheet .scrim");
  if (!sc) return;
  if (calm()) { sc.remove(); return; }
  sc.classList.add("closing");
  setTimeout(() => sc.remove(), 170);
}
