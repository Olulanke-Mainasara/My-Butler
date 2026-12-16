import type { MetadataRoute } from "next";

/**
 * /manifest.webmanifest: makes Drape installable. Long-pressing the installed
 * icon (Android, desktop) offers the shortcuts below, Butler first.
 * proxy.ts lets this file through for every visitor, signed in or not.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Drape",
    short_name: "Drape",
    description:
      "Discover and shop independent Nigerian fashion brands, collections and events, with Butler, your AI shopping assistant.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f5f5",
    theme_color: "#f5f5f5",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Ask Butler",
        short_name: "Butler",
        description: "Ask your AI shopping assistant to find something",
        url: "/butler",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      { name: "Shop", url: "/shop" },
      { name: "Cart", url: "/cart" },
    ],
  };
}
