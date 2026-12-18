"use strict";
// Job: Check for update: clears the saved copy of the app and loads the newest one.
/* Clear the saved copy of the app and load it fresh. Players and the
   session live in local storage, which this does not touch. */
async function checkForUpdate() {
  if (!navigator.onLine) { toast("You're offline. Connect to the internet and try again."); return; }
  try {
    if ("serviceWorker" in navigator) {
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    }
    if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
  } catch (e) { /* reload anyway */ }
  location.replace(location.pathname + "?v=" + Date.now());
}
