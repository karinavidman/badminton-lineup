"use strict";
// Job: Starts the app: labels the tabs, wires the nav and settings buttons, draws the first screen, registers the offline worker.
const TABS = { court: "Home", games: "Games", results: "Leaderboard", players: "Players", stats: "Stats" };
document.querySelectorAll("nav button").forEach((b) => {
  b.append(ic(b.dataset.tab === "court" ? "home" : b.dataset.tab), TABS[b.dataset.tab]);
});
{ const ub = document.getElementById("undoBtn"); ub.append(ic("undo")); ub.addEventListener("click", undo); }
{ const gb = document.getElementById("setBtn"); gb.append(ic("gear")); gb.addEventListener("click", settingsSheet); }
document.querySelectorAll("nav button").forEach((b) => b.addEventListener("click", () => { LSESS = null; RATINGS = false; GAMESCLICK = b.dataset.tab === "games"; st.tab = b.dataset.tab; save(); render(); }));
{ const hd = document.querySelector("header"), setH = () => document.documentElement.style.setProperty("--hh", hd.offsetHeight + "px");   // content starts below the fixed header
  setH(); new ResizeObserver(setH).observe(hd); }
render();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js");
