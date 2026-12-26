"use strict";
// Job: Turns the session into a CSV file and a shareable text summary.
function rows() {
  const out = [], evs = ev();
  let gi = 0, note = [];
  evs.forEach((e, i) => {
    if (e.t === "arrive" && evs.slice(0, i).some((x) => x.t === "game")) note.push(name(e.p) + " arrived");
    else if (e.t === "leave") note.push(name(e.p) + " left");
    else if (e.t === "game") {
      gi++;
      const sp = E.replay(n(), evs.slice(0, i + 1), st.settings.mode);
      for (const q of E.replay(n(), evs.slice(0, i), st.settings.mode).sitout) note.push(name(q) + " sat out by request");
      const nextG = evs.slice(i + 1).find((x) => x.t === "game");
      out.push({ game: gi, w: winnerOf(e) ? pairName(winnerOf(e)) : "", ts: e.ts, mins: e.ts && nextG && nextG.ts ? (nextG.ts - e.ts) / 60000 : null, sc: e.sc ? e.sc[0] + "-" + e.sc[1] : "", a: name(e.a[0]) + " & " + name(e.a[1]), b: name(e.b[0]) + " & " + name(e.b[1]),
        rest: resting(e, sp).map(name).join(", "), note: note.join("; "), good: E.isGoodStop(sp) });
      note = [];
    }
  });
  return out;
}

const pad2 = (x) => String(x).padStart(2, "0");

function fmtTs(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
}

function exportCsv() {
  const q = (x) => '"' + String(x).replace(/"/g, '""') + '"';
  const s = S();
  const lines = [["Game", "Started", "Minutes", "Team A", "Team B", "Winner", "Score (A-B)", "Resting", "Changes before game", "Good stop"].map(q).join(",")];
  rows().forEach((r) => lines.push([r.game, fmtTs(r.ts), r.mins == null ? "" : r.mins.toFixed(1), r.a, r.b, r.w, r.sc, r.rest, r.note, r.good ? "yes" : ""].map(q).join(",")));
  lines.push("", ["Player", "Played", "Rested", "Won", "Status"].map(q).join(","));
  st.roster.forEach((r, p) => { if (s.status[p] !== "out" && !r.gone) lines.push([name(p), s.played[p], s.rested[p], games().filter((g) => (winnerOf(g) || []).includes(p)).length, s.status[p] === "in" ? "Here" : "Left"].map(q).join(",")); });
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv" });
  const a = h("a", { href: URL.createObjectURL(blob), download: "badminton-" + new Date().toISOString().slice(0, 10) + ".csv" });
  document.body.append(a); a.click(); a.remove();
}

async function shareSummary() {
  const s = S();
  const d = new Date(st.session.startedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const ppl = st.roster.map((r, p) => p).filter((p) => s.status[p] !== "out" && !st.roster[p].gone).map((p) => name(p) + " " + s.played[p]).join(", ");
  const text = "Badminton " + d + ": " + plural(games().length, "game") + ".\nGames played: " + ppl + "\n\n" +
    rows().map((r) => r.game + ". " + r.a + " vs " + r.b + (r.w ? " (won: " + r.w + ")" : "")).join("\n");
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast("Summary copied"); }
  } catch (e) { /* share cancelled */ }
}
