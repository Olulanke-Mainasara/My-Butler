"use client";

import { useEffect } from "react";

/**
 * Registers public/sw.js in production builds. The ?v= is the build's version
 * (SW_VERSION, set in next.config.mjs), so each deploy installs a fresh worker.
 *
 * In `next dev` it does the opposite: it removes any worker and caches left on
 * localhost by a production run, so they can't serve stale files during development.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker
        .getRegistrations()
        .then((all) => all.forEach((r) => r.unregister()));
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
      return;
    }

    navigator.serviceWorker
      .register(`/sw.js?v=${process.env.SW_VERSION}`, {
        scope: "/",
        updateViaCache: "none",
      })
      .catch(() => {});
  }, []);

  return null;
}
