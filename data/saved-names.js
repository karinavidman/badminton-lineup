"use strict";
// Job: Remembers every player name ever typed, and tidies the saved lists at start.
function rememberName(nm) {
  nm = (nm || "").trim();
  if (nm && !st.saved.some((x) => lc(x) === lc(nm))) { st.saved.push(nm); save(); }
}
if (!Array.isArray(st.saved)) st.saved = [];
if (!Array.isArray(st.history)) st.history = [];   // finished sessions, kept by name
if (!st.session) st.roster = st.roster.filter((r) => r.name && r.name.trim());
st.roster.forEach((r) => rememberName(r.name));
