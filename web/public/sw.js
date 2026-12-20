/* QuizMocha service worker.
 *
 * Scope of offline support: app shell assets, fonts, icons and a static
 * offline fallback page. Live multiplayer (WebSocket) and accounts/leaderboard
 * data are never cached and still require a connection — the app must not
 * claim otherwise.
 *
 * Update flow: a new worker installs and waits; the page shows an update
 * notice and only sends SKIP_WAITING when the user chooses Refresh.
 */
const VERSION = "quizmocha-v1";
const STATIC_CACHE = `${VERSION}-static`;
const PRECACHE = [
  "/offline.html",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/fonts/chillax-500.woff2",
  "/fonts/chillax-600.woff2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      // addAll fails as a unit; add individually so one missing optional asset
      // never blocks installation.
      await Promise.all(
        PRECACHE.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => undefined)
        )
      );
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key.startsWith("quizmocha-"))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function isCacheableAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/fonts/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/offline.html"
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Page navigations: always try the network first so Next.js serves fresh
  // RSC/HTML; fall back to the static offline page only when truly offline.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          const cache = await caches.open(STATIC_CACHE);
          const offline = await cache.match("/offline.html");
          if (offline) return offline;
          return new Response(
            "<!doctype html><meta charset=utf-8><title>QuizMocha</title><p>Offline — live multiplayer needs a connection.</p>",
            { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 503 }
          );
        }
      })()
    );
    return;
  }

  // Never intercept Next.js data/RSC requests or API calls; only versioned
  // static assets are cache-first.
  if (url.searchParams.has("_rsc") || request.headers.get("RSC") === "1") return;
  if (!isCacheableAsset(url)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === "basic") {
          cache.put(request, response.clone()).catch(() => undefined);
        }
        return response;
      } catch {
        if (request.mode === "navigate") {
          const offline = await cache.match("/offline.html");
          if (offline) return offline;
        }
        throw new Error("offline");
      }
    })()
  );
});
