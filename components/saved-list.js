"use strict";
// Job: The saved players list with rename, forget and add. Used on the saved players page only.
/* Saved players in Settings: always available, with no roster limit involved. */
function savedManager(redraw) {
  const names = st.saved.slice().sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  const input = h("input", { id: "setNew", type: "text", placeholder: "Add a name", maxlength: 20, enterkeyhint: "done", autocapitalize: "words" });
  const msg = h("p", { class: "small", style: "color:var(--neg);margin:4px 0 0", hidden: true });
  const add = () => {
    const nm = input.value.trim();
    if (!nm) { input.focus(); return; }
    if (st.saved.some((x) => lc(x) === lc(nm))) { msg.textContent = nm + " is already saved."; msg.hidden = false; return; }
    rememberName(nm); redraw();
    const ni = document.getElementById("setNew"); if (ni) ni.focus();
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
  return h("div", {}, names.length ? names.map((nm) => {
      if (RENAMING === nm) return renameRow(nm, redraw);
      const on = rosterIdx(nm) >= 0;
      return h("div", { class: "srow" }, h("span", { class: "pnm", style: "flex:1;min-width:0;padding:0 4px" }, nm), editBtn(nm, redraw),
        h("button", { class: "icon forget", title: on ? nm + " is on today's roster" : "Forget " + nm, "aria-label": "Forget " + nm, style: on ? "visibility:hidden" : "",
          onclick: () => { st.saved = st.saved.filter((x) => x !== nm); save(); redraw(); } }, ic("x")));
    }) : h("p", { class: "muted" }, "No saved players yet."),
    h("div", { class: "row2", style: "margin-top:12px;grid-template-columns:1fr auto" }, input, h("button", { class: "btn", onclick: add }, ic("plus"), "Add")), msg);
}
