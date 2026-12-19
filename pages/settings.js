"use strict";
// Job: Settings sheet and the saved players page.
/* Settings live in a sheet behind the top right button. It redraws itself on
   every change, because the page underneath does not own its controls. */
let SETDRAW = null;

function settingsSheet() {
  const set = st.settings, body = h("div", {});
  const draw = () => body.replaceChildren(
    h("h2", {}, "Settings"),
    h("label", { class: "field" }, h("span", {}, "Session length (minutes)"),
      h("input", { type: "number", min: 0, max: 600, value: set.len, inputmode: "numeric", onchange: (e) => { set.len = Math.max(0, +e.target.value || 0); save(); render(); draw(); } })),
    h("p", { class: "small muted", style: "margin:-4px 0 16px" }, (planned()
      ? "About " + plural(planned(), "game") + " at " + plural(Math.round(mpg()), "minute") + " each. In the last few, any extra game goes to the top of the roster."
      : "No end time set: extra games go to the top of the roster only when tied.") + " Game length is worked out from when you tap Won."),
    h("p", { class: "label" }, "Late arrival catch-up"),
    segCtl("mode", ["off", "partial", "full"].map((m) => [m, m[0].toUpperCase() + m.slice(1)]), set.mode, (m) => { set.mode = m; save(); render(); draw(); }),
    h("p", { class: "small muted", style: "margin:8px 0 0" }, {
      off: "Off: a late player joins the very next game, then gets a fair share from when they arrived.",
      partial: "Partial: a late player also gets a small head start (about 4 games of catch-up at most). Works best with 6+ players here.",
      full: "Full: a late player plays until level with everyone. With few players this can mean many games in a row.",
    }[set.mode]),
    h("p", { class: "label", style: "margin-top:24px" }, "Saved players"),
    h("button", { class: "btn block", style: "justify-content:space-between", onclick: savedPage },
      h("span", { style: "display:flex;align-items:center;gap:8px" }, ic("players"), "Manage saved players (" + st.saved.length + ")"), ic("right")),
    h("p", { class: "small muted", style: "margin:8px 0 0" }, "Rename or forget names on that page only. A renamed player keeps their past results."),
    h("p", { class: "label", style: "margin-top:24px" }, "Team balance"),
    h("div", { class: "pact", style: "justify-content:space-between" }, h("span", { class: "small muted", style: "flex:1" },
      "Uses past winners to avoid always putting the strongest players on one side. Fair games and partner coverage still come first."),
      sw(set.balance !== false, () => { set.balance = set.balance === false; save(); render(); draw(); }, "On", "Off")),
    h("p", { class: "label", style: "margin-top:24px" }, "Resting"),
    h("div", { class: "pact", style: "justify-content:space-between" }, h("span", { class: "small muted", style: "flex:1" },
      "On swaps in the app's suggestion the moment you tap a player to rest. Off asks first and shows the suggested player, so you tap Yes."),
      sw(set.autoSub === true, () => { set.autoSub = set.autoSub !== true; save(); draw(); }, "On", "Off")),
    h("p", { class: "label", style: "margin-top:24px" }, "Backup"),
    h("div", { class: "row2" },
      h("button", { class: "btn", onclick: backup }, ic("download"), "Back up"),
      h("button", { class: "btn", onclick: restorePick }, ic("upload"), "Restore")),
    h("div", { class: "pact", style: "justify-content:space-between;margin-top:12px" }, h("span", { class: "small", style: "flex:1" }, "Download a backup file when a session ends"),
      sw(set.autoBackup !== false, () => { set.autoBackup = set.autoBackup === false; save(); draw(); }, "On", "Off")),
    h("p", { class: "small muted", style: "margin:8px 0 0" }, (st.lastBackup ? "Last backup: " + dayShort(st.lastBackup) + ". " : "Not backed up yet. ")
      + "Saves players, sessions and results in one file. Keep it in Drive or send it to yourself."),
    h("p", { class: "label", style: "margin-top:24px" }, "App"),
    h("div", { class: "row2", style: "align-items:center" },
      h("span", { class: "small muted" }, "Version " + APP_VERSION),
      h("button", { class: "btn", onclick: checkForUpdate }, ic("rotate"), "Check for update")),
    h("p", { class: "small muted", style: "margin:8px 0 0" }, "Loads the newest version. Your players and session are kept."),
    h("p", { class: "label", style: "margin-top:24px" }, "Start fresh"),
    h("button", { class: "btn danger block", onclick: () => confirmSheet("Clear everything?",
      "This deletes every saved player, all past sessions and results, your settings and any session in progress, then reloads the app as new. Back up first if you may want it back.",
      "Delete everything", clearAll) }, "Clear cache and all history"),
    h("button", { class: "btn primary block", style: "margin-top:16px", onclick: closeSheet }, "Done"));
  draw(); SETDRAW = () => { if (body.isConnected) draw(); };
  openSheet(body);
}

/* The saved players page: the only place names are renamed or forgotten. */
function savedPage() {
  RENAMING = null;
  const body = h("div", {});
  const draw = () => body.replaceChildren(
    h("h2", {}, "Saved players (" + st.saved.length + ")"),
    h("p", { class: "small muted", style: "margin-top:-4px" }, "Rename a name and their past results follow it. A name on today's roster cannot be forgotten."),
    savedManager(() => { render(); draw(); }),
    h("button", { class: "btn block", style: "margin-top:16px", onclick: () => { RENAMING = null; settingsSheet(); } }, "Back to settings"));
  draw(); openSheet(body);
}
