"use client";

import { useSyncExternalStore } from "react";

// Downloading and sharing photos. Sharing uses the Web Share API, which
// phones have (its sheet includes "Save image") but many desktop browsers
// don't, so the UI offers Share only where it works and Download always.

let canShareFilesCache: boolean | undefined;

function canShareFilesNow() {
  if (canShareFilesCache === undefined) {
    const probe = new File([new Uint8Array(1)], "photo.jpg", { type: "image/jpeg" });
    canShareFilesCache =
      typeof navigator !== "undefined" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [probe] });
  }
  return canShareFilesCache;
}

const noSubscribe = () => () => {};

/** Whether this browser can share image files. False during SSR. */
export function useCanShareFiles() {
  return useSyncExternalStore(noSubscribe, canShareFilesNow, () => false);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before letting go.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Opens the share sheet. Resolves false if the person closed it. */
export async function shareImage(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type || "image/jpeg" });
  try {
    await navigator.share({ files: [file], title: "Photo from Drape" });
    return true;
  } catch {
    return false;
  }
}

export async function fetchBlob(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not fetch ${url}`);
  return response.blob();
}

export function photoFilename(date = new Date()) {
  const stamp = date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace("T", "-")
    .slice(0, 15);
  return `Drape-${stamp}.jpg`;
}
