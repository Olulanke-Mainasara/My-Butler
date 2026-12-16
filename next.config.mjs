/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    // Names this build's service-worker cache (see public/sw.js). Vercel's
    // commit hash when deployed there, otherwise the build time.
    SW_VERSION:
      process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? Date.now().toString(36),
  },
  headers() {
    return [
      {
        // Browsers always check for a new service worker instead of using a cached copy
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  // Settings moved under the profile; old links and bookmarks still land there.
  redirects() {
    return [
      { source: "/settings", destination: "/profile/settings", permanent: false },
      { source: "/settings/:path*", destination: "/profile/settings", permanent: false },
    ];
  },
  images: {
    // Next 16 blocks image optimization from private/local IPs by default
    // (SSRF protection) even when the host matches a remotePattern below -
    // needed to load avatars/logos from the local Supabase stack
    // (127.0.0.1:54321) in dev. Never enable this in production.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        port: "",
        search: "",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: "",
        search: "",
      },
      {
        protocol: "https",
        hostname: "lizntcmxpepbnqbmmfvk.supabase.co",
        port: "",
        search: "",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "54321",
        search: "",
      },
    ],
  },
};

export default nextConfig;
