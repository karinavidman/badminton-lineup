"use strict";
// Job: The walk-in sheet: tick a saved player to add them to a live session.
/* The saved players sheet: tick who is joining today. */
function savedSheet() {
  RENAMING = null;
  const live = !!st.session;
  const body = h("div", {});
  const count = h("p", { class: "small muted", style: "margin:12px 0 0" });
  const note = h("p", { class: "small", style: "color:var(--neg);margin:8px 0 0", hidden: true });
  const boxes = [];
  const sync = () => {
    const full = rosterCount() >= MAXP;
    boxes.forEach(({ cb, nm, row }) => {
      const on = rosterIdx(nm) >= 0;
      cb.checked = on; cb.disabled = (live && on) || (!on && full);
      row.classList.toggle("locked", live && on);
    });
    count.textContent = rosterCount() + " on the roster" + (full ? " (full)" : "");
  };
  const tick = (nm, on) => {
    note.hidden = true;
    if (on) { if (live) addWalkIn(nm); else if (!rosterAdd(nm)) { note.textContent = "The roster is full (" + MAXP + " players)."; note.hidden = false; } }
    else if (!live) rosterDrop(nm);
    sync();
  };
  const draw = () => {
    boxes.length = 0;
    const names = st.saved.slice().sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
    const input = h("input", { type: "text", placeholder: "New player name", maxlength: 20, enterkeyhint: "done" });
    const add = () => {
      const nm = input.value.trim();
      if (!nm) { input.focus(); return; }
      RENAMING = null;
      const have = st.saved.find((x) => lc(x) === lc(nm));
      rememberName(nm);
      tick(have || nm, true);
      draw();
      const ni = body.querySelector("input[type=text]"); if (ni) ni.focus();
    };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
    body.replaceChildren(
      h("h2", {}, "Saved players"),
      h("p", { class: "small muted", style: "margin-top:-4px" }, live
        ? "Tick someone to add them as a walk-in. They join the next game."
        : "Tick who is joining today. They are added to the roster."),
      names.length ? h("div", {}, names.map((nm) => {
        const cb = h("input", { type: "checkbox", onchange: (e) => tick(nm, e.target.checked) });
        const row = h("div", { class: "srow" }, h("label", {}, cb, h("span", {}, nm)));
        boxes.push({ cb, nm, row });
        return row;
      })) : h("p", { class: "muted" }, "No saved players yet. Add a name below, or type names on the Players tab."),
      h("div", { class: "row2", style: "margin-top:12px;grid-template-columns:1fr auto" }, input,
        h("button", { class: "btn", onclick: add }, ic("plus"), "Add")),
      note, count,
      h("button", { class: "btn primary block", style: "margin-top:16px", onclick: closeSheet }, "Done"));
    sync();
  };
  draw();
  openSheet(body);
}
