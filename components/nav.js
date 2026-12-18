"use strict";
// Job: The tab bar: slides the green highlight to the active tab.
/* The green box slides to the selected tab. */
function placePill() {
  const pill = document.getElementById("pill"), on = document.querySelector("nav button.on");
  if (!pill || !on || !on.offsetWidth) return;
  const first = !pill.style.width || pill.style.width === "0px";
  pill.classList.toggle("init", first || calm());
  pill.style.top = on.offsetTop + "px"; pill.style.height = on.offsetHeight + "px";
  pill.style.width = on.offsetWidth + "px"; pill.style.transform = "translateX(" + on.offsetLeft + "px)";
}
window.addEventListener("resize", () => { const p = document.getElementById("pill"); if (p) p.classList.add("init"); placePill(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const p = document.getElementById("pill"); if (p) p.classList.add("init"); placePill(); });
