import type { Metadata } from "next";
import { TryAgain } from "./TryAgain";

export const metadata: Metadata = {
  title: "You're offline",
  robots: { index: false, follow: false },
};

/**
 * Shown by the service worker (public/sw.js) when a page is opened with no
 * connection. Saved on the device when the worker installs, so keep it free of
 * anything fetched at request time.
 */
export default function OfflinePage() {
  return (
    <section className="flex min-h-[80svh] flex-col items-center justify-center px-6 text-center animate-rise-in">
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
        You&apos;re offline
      </h1>
      <p className="mt-2 max-w-xs text-neutral-500">
        Drape and Butler need a connection to show the latest pieces. Check your
        data or Wi-Fi, then try again.
      </p>
      <TryAgain />
    </section>
  );
}
