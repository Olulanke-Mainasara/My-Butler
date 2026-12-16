/*
 * Drape's service worker (registered by components/ServiceWorker.tsx).
 *
 * Deliberately small. Pages are never cached: they depend on who is signed in, and a
 * cached copy could outlive a sign-out on a shared phone. What it does:
 * - Pages always come from the network. With no connection, /offline is shown instead.
 * - /offline and the scripts, styles and fonts it needs are saved when the worker
 *   installs, so it renders with no connection.
 * - Navigation preload is on, so having a worker never slows a page load down.
 *
 * It's registered as /sw.js?v=<build>, so every deploy installs a fresh copy that
 * clears the previous build's cache.
 */

const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const PREFIX = "drape-";
const SHELL = `${PREFIX}shell-${VERSION}`;
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(precacheOfflinePage().finally(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(PREFIX) && key !== SHELL) await caches.delete(key);
      }
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(page(event));
  } else if (url.pathname.startsWith("/_next/static/")) {
    // Only the offline page's files are in the cache; everything else goes to the network
    event.respondWith(
      caches.match(request, { cacheName: SHELL }).then((hit) => hit || fetch(request)),
    );
  }
});

async function page(event) {
  try {
    return (await event.preloadResponse) || (await fetch(event.request));
  } catch {
    return (await caches.match(OFFLINE_URL, { cacheName: SHELL })) || Response.error();
  }
}

async function precacheOfflinePage() {
  try {
    const response = await fetch(OFFLINE_URL, { cache: "reload" });
    if (!response.ok || response.redirected) return;
    const html = await response.clone().text();
    const cache = await caches.open(SHELL);
    await cache.put(OFFLINE_URL, response);

    const assets = new Set(html.match(/\/_next\/static\/[^"'\s)\\<>]+/g) || []);
    await Promise.all([...assets].map((asset) => cache.add(asset).catch(() => {})));
  } catch {
    // Offline or the page failed: the worker still installs, and tries again on the next deploy
  }
}
