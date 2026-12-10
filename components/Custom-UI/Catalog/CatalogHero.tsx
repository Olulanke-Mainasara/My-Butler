import type { ReactNode } from "react";

/** The featured item's frame at the top of a catalog page. */
export const HERO_FRAME =
  "group relative block w-full h-[28rem] md:h-[36rem] xl:h-[40rem] rounded-2xl overflow-hidden bg-neutral-900";

/** Shade rising from the bottom so the featured item's copy reads on its photo. */
export const HERO_SHADE =
  "absolute inset-0 bg-linear-to-t from-black/85 via-black/30 to-transparent";

/** A small solid label above the featured item's title. */
export function FeaturedChip({ children }: { children: ReactNode }) {
  return (
    <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-medium text-black">
      {children}
    </span>
  );
}

export function HeroSkeleton() {
  return (
    <div className="w-full h-[28rem] md:h-[36rem] xl:h-[40rem] rounded-2xl bg-neutral-200 dark:bg-neutral-900 animate-pulse" />
  );
}
