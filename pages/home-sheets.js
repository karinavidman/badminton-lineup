"use strict";
// Job: Sheets opened from Home and Players: who arrived, who left, who rests, remove a player, walk-ins, pick a substitute.
/* Someone leaving who is on court: finish the game first, or remove them now and
   choose who takes their place (the app's suggestion is listed first). */
function doLeave(p) {
  const cur = current();
  const onCourt = cur && [...cur.a, ...cur.b].includes(p);
  const fin = () => { closeSheet(); commit(ev().concat([{ t: "leave", p }])); };
  if (!onCourt) return fin();
  openSheet(h("div", {}, h("h2", {}, name(p) + " is on court now"),
    h("button", { class: "btn opt", onclick: fin }, "Finish this game first", h("div", { class: "small muted" }, "They leave after this game")),
    h("button", { class: "btn opt", onclick: () => chooseSub(p, "leave") }, "Remove now",
      h("div", { class: "small muted" }, "They leave straight away and someone takes their place")),
    h("button", { class: "btn opt", onclick: closeSheet }, "Cancel")));
}

/* Take a player off today completely: they leave the games and their name disappears from the
   Players list, which frees a place on the roster. Their past games and results stay. Undo brings them back. */
function doRemove(p, el) {
  const s = S(), cur = current();
  const onCourt = cur && s.status[p] === "in" && [...cur.a, ...cur.b].includes(p);
  const mark = () => { st.roster[p].gone = true; };
  const nm = name(p);
  const fin = () => { closeSheet(); slideOut(el, () => { commit(s.status[p] === "in" ? ev().concat([{ t: "leave", p }]) : ev().slice(), mark); toast(nm + " is removed from today. Undo brings them back."); }); };
  if (!onCourt) return fin();
  openSheet(h("div", {}, h("h2", {}, nm + " is on court now"),
    h("button", { class: "btn opt", onclick: fin }, "Finish this game first", h("div", { class: "small muted" }, "They are removed after this game")),
    h("button", { class: "btn opt", onclick: () => chooseSub(p, "leave", () => { mark(); toast(nm + " is removed from today. Undo brings them back."); }, el) }, "Remove now",
      h("div", { class: "small muted" }, "They go straight away and someone takes their place")),
    h("button", { class: "btn opt", onclick: closeSheet }, "Cancel")));
}

function walkIn() {
  const input = h("input", { type: "text", placeholder: "Name", maxlength: 20 });
  openSheet(h("div", {}, h("h2", {}, "Add walk-in player"),
    h("p", { class: "small muted" }, "They go to the bottom of the priority list and join the next game"), input,
    h("div", { class: "row2", style: "margin-top:16px" },
      h("button", { class: "btn", onclick: closeSheet }, "Cancel"),
      h("button", { class: "btn", style: "background:var(--sel);border-color:var(--sel);color:var(--sel-ink)", onclick: () => {
        const nm = input.value.trim();
        if (!nm || rosterIdx(nm) >= 0) { input.focus(); input.style.borderColor = "var(--neg)"; return; }
        addWalkIn(nm); closeSheet();
      } }, "Add"))));
  setTimeout(() => input.focus(), 50);
}

function arrivedSheet() {
  const s = S();
  const waiting = st.roster.map((r, p) => p).filter((p) => s.status[p] !== "in" && !st.roster[p].gone);
  openSheet(h("div", {}, h("h2", {}, "Who arrived?"),
    h("p", { class: "small muted" }, "They play in the very next game"),
    waiting.length ? waiting.map((p) => h("button", { class: "btn opt", onclick: () => doArrive(p) },
      name(p), h("span", { class: "small muted" }, s.status[p] === "left" ? "  (coming back)" : ""))) : h("p", { class: "muted" }, "Everyone on the roster is here"),
    rosterCount() < MAXP ? h("button", { class: "btn opt", onclick: () => { closeSheet(); walkIn(); } }, "Someone not on the roster") : null,
    h("button", { class: "btn opt", onclick: closeSheet }, "Cancel")));
}

/* Rest a player from the game on screen: they come off, the fairest resting
   player takes their exact spot, the other three stay. They remain present,
   so they get the game back later. */
/* Choose who rests: tap a player on court and they are replaced. Whether the app picks
   the replacement or you do is the "Resting" switch in Settings. */
function restSheet() {
  const cur = current();
  if (!cur) return;
  openSheet(h("div", {},
    h("h2", {}, "Who is resting?"),
    h("p", { class: "small muted" }, "Tap the player who wants to rest this game. They get the game back later."),
    [...cur.a, ...cur.b].map((p) => h("button", { class: "btn opt", onclick: () => { closeSheet(); restNow(p); } }, name(p))),
    h("button", { class: "btn opt", onclick: closeSheet }, "Cancel")));
}

function restNow(p) { chooseSub(p, "sitout"); }

/* Pick who takes `p`'s place in the current game. kind "sitout": p rests and returns
   later. kind "leave": p goes home. The first choice is the app's suggestion. */
function chooseSub(p, kind, after, el) {
  const leaving = kind === "leave";
  const cands = E.replaceCandidates(n(), ev(), p, st.settings.mode, kind);
  if (!cands.length) {
    if (leaving) { closeSheet(); slideOut(el, () => commit(ev().concat([{ t: "leave", p }]), after)); return; }
    openSheet(h("div", {}, h("h2", {}, "Nobody free to swap in"),
      h("p", { class: "muted" }, "Everyone here is already in this game, so " + name(p) + " can't rest it. Use Left if they're going home."),
      h("button", { class: "btn opt", onclick: closeSheet }, "OK")));
    return;
  }
  const pickSub = (q) => { closeSheet(); slideOut(el, () => commit(E.replacePlayer(n(), ev(), p, st.settings.mode, kind, q), after)); };
  if (!leaving && st.settings.autoSub !== false) { pickSub(cands[0]); toast(name(cands[0]) + " takes " + name(p) + "'s place. Undo reverses it."); return; }
  openSheet(h("div", {}, h("h2", {}, leaving ? "Who takes " + name(p) + "'s place?" : "Rest " + name(p) + " this game?"),
    h("p", { class: "muted" }, (leaving ? name(p) + " leaves now. " : name(p) + " gets the game back later. ") + "Choose who comes in. The first one is the app's suggestion, which keeps games and partners balanced."),
    cands.map((q, i) => h("button", { class: "btn opt", onclick: () => pickSub(q) }, name(q) + (i === 0 ? " (suggested)" : ""))),
    h("button", { class: "btn opt", onclick: closeSheet }, "Cancel")));
}

function leftSheet() {
  const s = S();
  openSheet(h("div", {}, h("h2", {}, "Who left?"),
    h("p", { class: "small muted" }, "Following games are rebuilt without them, still fair"),
    s.present.map((p) => h("button", { class: "btn opt", onclick: () => { closeSheet(); doLeave(p); } }, name(p))),
    h("button", { class: "btn opt", onclick: closeSheet }, "Cancel")));
}
