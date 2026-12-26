"use strict";
// Job: The one saved object (st): version, limits, load from and save to the phone.
const E = window.LineupEngine;

const KEY = "badmintonLineup.v1";

const MAXP = 10;

const APP_VERSION = "v30.1"; // keep in step with VERSION in sw.js

let st = load() || {
  roster: [],
  settings: { len: 120, mode: "off" },
  session: null,           // { events: [], undo: [], startedAt }
  tab: "players",
};

function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }

let SAVEWARN = false;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(st)); }
  catch (e) { if (!SAVEWARN) { SAVEWARN = true; toast("This phone's storage is full. Open Settings and tap Back up.", 5000); } }
}
