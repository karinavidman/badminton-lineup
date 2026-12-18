"use strict";
// Job: One saved-player row in rename mode (name box, save, cancel, merge).
/* One saved-list row in edit mode: a name box with Save and Cancel. */
function renameRow(nm, redraw) {
  const err = h("p", { class: "small", style: "color:var(--neg);margin:0;flex-basis:100%", hidden: true });
  const input = h("input", { type: "text", value: nm, maxlength: 20, enterkeyhint: "done", autocapitalize: "words", "aria-label": "New name for " + nm });
  const say = (m) => { err.replaceChildren(...[].concat(m)); err.hidden = false; };
  const go = () => {
    const r = renamePlayer(nm, input.value);
    if (r.err) { say(r.err); input.focus(); }
    else if (r.dup) say([r.dup + " is already saved. ", h("button", { class: "link", onclick: () => { const m = mergePlayers(nm, r.dup); if (m) say(m); else redraw(); } }, "Merge records into " + r.dup)]);
    else redraw();
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); else if (e.key === "Escape") { RENAMING = null; redraw(); } });
  setTimeout(() => { input.focus(); input.select(); }, 30);
  return h("div", { class: "srow editing" }, input,
    h("button", { class: "icon", title: "Save name", "aria-label": "Save name", onclick: go }, ic("check")),
    h("button", { class: "icon", title: "Cancel", "aria-label": "Cancel", onclick: () => { RENAMING = null; redraw(); } }, ic("x")),
    err);
}

const editBtn = (nm, redraw) => h("button", { class: "icon", title: "Rename " + nm, "aria-label": "Rename " + nm, onclick: () => { RENAMING = nm; redraw(); } }, ic("edit"));
