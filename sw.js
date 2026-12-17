// Offline cache for the app shell. Bump VERSION (and APP_VERSION in index.html) on every update.
const VERSION = "lineup-v17";
const FILES = ["./", "index.html", "engine.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "geist.woff2"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network first, so a new version shows up as soon as you're online.
// No signal (or slower than 3 s): use the saved copy, so it still works at the court.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const net = fetch(e.request, { cache: "no-cache" }).then((r) => {
      if (r.ok) cache.put(e.request, r.clone());
      return r;
    });
    const timeout = new Promise((res) => setTimeout(res, 3000));
    try {
      const r = await Promise.race([net, timeout]);
      if (r) return r;
    } catch (err) { /* offline */ }
    const hit = await cache.match(e.request, { ignoreSearch: true });
    return hit || net;
  })());
});
