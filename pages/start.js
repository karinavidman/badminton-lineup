"use strict";
// Job: Start flow step 1: tick who is coming today.
/* The start page: every saved player, tick who is coming. Tick order is the
   priority order for the night. */
function startCard() {
  const names = st.saved.slice().sort((x, y) => x.localeCompare(y, undefined, { sensitivity: "base" }));
  const full = rosterCount() >= MAXP;
  const input = h("input", { id: "newName", type: "text", placeholder: "New player name", maxlength: 20, enterkeyhint: "done", autocapitalize: "words" });
  const add = () => {
    const nm = input.value.trim();
    if (!nm) { input.focus(); return; }
    const have = st.saved.find((x) => lc(x) === lc(nm));
    rememberName(nm);
    if (rosterCount() >= MAXP && !have) { input.value = ""; toast(nm + " is saved. The roster is full (" + MAXP + "), so they are not ticked."); render(); return; }
    REFOCUS = true;
    if (!rosterAdd(have || nm)) { REFOCUS = false; input.style.borderColor = "var(--neg)"; }
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
  const card = h("div", { class: "card" }, h("h2", {}, "Who is coming today?"),
    h("p", { class: "small muted", style: "margin-top:-4px" }, dayLong(Date.now()) + ". Tick everyone coming today. The first one ticked gets priority."));
  if (needsBackup()) card.append(h("div", { class: "nudge" }, h("span", {}, "You have not backed up since your last session."), h("button", { class: "btn", onclick: backup }, ic("download"), "Back up")));
  if (!names.length) card.append(h("p", { class: "muted" }, "No saved players yet. Add a name below."));
  names.forEach((nm) => {
    const i = rosterIdx(nm), on = i >= 0;
    const cb = h("input", { type: "checkbox", checked: on, onchange: (e) => { const want = e.target.checked; if (want && full) { e.target.checked = false; toast("Only " + MAXP + " players can play. Untick someone first.", 3600); return; } setTimeout(() => (want ? rosterAdd(nm) : rosterDrop(nm)), calm() ? 0 : 140); } });
    card.append(h("div", { class: "srow" }, h("label", {}, cb, h("span", {}, nm)), on ? h("span", { class: "pri" }, "#" + (i + 1)) : null));
  });
  card.append(h("div", { class: "row2", style: "margin-top:12px;grid-template-columns:1fr auto" }, input, h("button", { class: "btn", onclick: add }, ic("plus"), "Add")),
    h("p", { class: "small muted", style: "margin:8px 0 0" }, rosterCount() + " ticked" + (full ? " (the most is " + MAXP + ")" : "")));
  const ok = rosterCount() >= 4;
  card.append(h("button", { class: "btn primary", style: "margin-top:12px", disabled: !ok, onclick: () => { RENAMING = null; PICK = 2; render(); window.scrollTo(0, 0); } },
    ok ? "Next" : "Tick at least 4 players"));
  card.append(h("button", { class: "btn block", style: "margin-top:8px", onclick: () => { RENAMING = null; PICK = 0; render(); } }, "Back"));
  return card;
}
