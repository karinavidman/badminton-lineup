// Offline cache for the app shell. Bump VERSION (and APP_VERSION in index.html) on every update.
const VERSION = "lineup-v33.1";
const FILES = [
  "./",
  "index.html",
  "main.js",
  "engine.js",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "geist.woff2",
  "css/base.css",
  "css/celebrate.css",
  "css/controls.css",
  "css/court.css",
  "css/feedback.css",
  "css/games.css",
  "css/landing.css",
  "css/leaderboard.css",
  "css/nav.css",
  "css/ratings.css",
  "css/refresh.css",
  "css/roster.css",
  "css/saved-list.css",
  "css/scoreboard.css",
  "css/segmented.css",
  "css/sheet.css",
  "css/swipe.css",
  "css/switch.css",
  "css/tables.css",
  "css/toast.css",
  "logic/app-update.js",
  "logic/cycle.js",
  "logic/export.js",
  "logic/format.js",
  "logic/rating-table.js",
  "logic/ratings.js",
  "logic/scoring.js",
  "logic/session-actions.js",
  "data/history.js",
  "data/rename.js",
  "data/roster.js",
  "data/saved-names.js",
  "data/session.js",
  "data/state.js",
  "components/celebrate.js",
  "components/chips.js",
  "components/court.js",
  "components/dom.js",
  "components/drag-row.js",
  "components/icons.js",
  "components/motion.js",
  "components/nav.js",
  "components/pull-refresh.js",
  "components/rename-row.js",
  "components/saved-list.js",
  "components/segmented.js",
  "components/sheet.js",
  "components/swipe-row.js",
  "components/switch.js",
  "components/toast.js",
  "pages/games.js",
  "pages/home-sheets.js",
  "pages/home.js",
  "pages/leaderboard-week.js",
  "pages/leaderboard.js",
  "pages/players.js",
  "pages/ratings.js",
  "pages/router.js",
  "pages/saved-sheet.js",
  "pages/scoreboard.js",
  "pages/sessions.js",
  "pages/settings.js",
  "pages/start.js",
  "pages/stats.js",
];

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
