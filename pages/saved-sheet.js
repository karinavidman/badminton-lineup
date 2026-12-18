"use strict";
// Job: The saved players sheet: tick and untick who is playing, then confirm once (live session).
/* Names stay free to tick and untick. Nothing changes until Confirm. Never more than MAXP ticked. */
function savedSheet() {
  RENAMING = null;
  const start = st.roster.filter((r) => !r.gone && r.name.trim()).map((r) => r.name);
  const picked = new Set(start.map(lc));
  const body = h("div", {});
  const count = h("p", { class: "small muted", style: "margin:12px 0 0" });
  const ok = h("button", { class: "btn primary block", style: "margin-top:16px" }, "Confirm");
  const boxes = [];
  const adds = () => [...picked].filter((k) => !start.some((n) => lc(n) === k));
  const removes = () => start.filter((n) => !picked.has(lc(n)));
  const sync = () => {
    boxes.forEach(({ cb, nm }) => { cb.checked = picked.has(lc(nm)); });
    const a = adds().length, r = removes().length;
    count.textContent = picked.size + " of " + MAXP + " selected" + (a || r ? " (" + (a ? a + " to add" : "") + (a && r ? ", " : "") + (r ? r + " to remove" : "") + ")" : "");
    ok.disabled = !(a || r);
  };
  const full = () => toast("Only " + MAXP + " players can play. Untick someone first.", 3600);
  const tick = (nm, on) => {
    if (on && picked.size >= MAXP && !picked.has(lc(nm))) { full(); return sync(); }
    if (on) picked.add(lc(nm)); else picked.delete(lc(nm));
    sync();
  };
  const names = () => { const m = new Map(); st.roster.filter((r) => !r.gone && r.name.trim()).forEach((r) => m.set(lc(r.name), r.name)); st.saved.forEach((n) => { if (!m.has(lc(n))) m.set(lc(n), n); }); return [...m.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })); };
  ok.onclick = () => {
    const a = adds().map((k) => names().find((n) => lc(n) === k));
    const rm = removes().map((n) => rosterIdx(n));
    closeSheet();
    applyRosterChanges(a, rm);
    toast((a.length ? a.length + " added" : "") + (a.length && rm.length ? ", " : "") + (rm.length ? rm.length + " removed" : "") + ". Undo reverses it.");
  };
  const draw = () => {
    boxes.length = 0;
    const list = names();
    const input = h("input", { type: "text", placeholder: "New player name", maxlength: 20, enterkeyhint: "done" });
    const add = () => {
      const nm = input.value.trim();
      if (!nm) { input.focus(); return; }
      const have = st.saved.find((x) => lc(x) === lc(nm));
      if (!have) rememberName(nm);
      tick(have || nm, true);
      draw();
      const ni = body.querySelector("input[type=text]"); if (ni) ni.focus();
    };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
    body.replaceChildren(
      h("h2", {}, "Saved players"),
      h("p", { class: "small muted", style: "margin-top:-4px" }, "Tick who is playing today. Nothing changes until you tap Confirm. Players on court finish their game first."),
      list.length ? h("div", {}, list.map((nm) => {
        const cb = h("input", { type: "checkbox", onchange: (e) => tick(nm, e.target.checked) });
        boxes.push({ cb, nm });
        return h("div", { class: "srow" }, h("label", {}, cb, h("span", {}, nm)));
      })) : h("p", { class: "muted" }, "No saved players yet. Add a name below."),
      h("div", { class: "row2", style: "margin-top:12px;grid-template-columns:1fr auto" }, input,
        h("button", { class: "btn", onclick: add }, ic("plus"), "Add")),
      count, ok,
      h("button", { class: "btn block", style: "margin-top:8px", onclick: closeSheet }, "Cancel"));
    sync();
  };
  draw();
  openSheet(body);
}
