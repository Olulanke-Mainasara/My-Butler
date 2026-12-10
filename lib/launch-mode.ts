/**
 * Launch mode: while Drape is still bringing brands on, the homepage and the
 * catalog pages (shop, collections, brands, events, news) don't query the
 * catalog at all. They show designed launch sections straight away instead
 * of loading, finding nothing, and then swapping in a placeholder.
 *
 * Set NEXT_PUBLIC_LAUNCH_MODE=true to turn it on. Leave it unset or set it
 * to anything else once there are enough brands, and the pages fetch and
 * show the real catalog (each homepage section still falls back to its
 * launch version on its own if it has too few items).
 *
 * NEXT_PUBLIC_ values are baked in when the app is built, so restart
 * `next dev` or redeploy after changing it.
 */
export const LAUNCH_MODE = process.env.NEXT_PUBLIC_LAUNCH_MODE === "true";
