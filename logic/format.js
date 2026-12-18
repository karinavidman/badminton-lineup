"use strict";
// Job: Small text helpers: lowercase compare, plurals, minutes, dates, signed numbers.
/* Saved players: every name ever keyed in, kept on the phone. */
const lc = (x) => x.trim().toLowerCase();

const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");

const fmt1 = (x) => (x > 0 ? "+" : "") + x.toFixed(1);

function mins(m) { m = Math.round(m); return m >= 60 ? Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m" : m + " min"; }

const dayLong = (d) => new Date(d).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short", year: "numeric" });

const dayShort = (d) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" });
