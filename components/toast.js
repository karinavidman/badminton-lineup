"use strict";
// Job: The small message that appears near the bottom.
let TOASTT = 0;

function toast(msg, ms) {
  let t = document.getElementById("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = msg; void t.offsetWidth; t.classList.add("show");
  clearTimeout(TOASTT); TOASTT = setTimeout(() => t.classList.remove("show"), ms || 2400);
}
