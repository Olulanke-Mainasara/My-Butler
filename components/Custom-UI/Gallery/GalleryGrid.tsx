"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/Shad-UI/skeleton";
import type { GalleryPhoto } from "@/hooks/use-gallery-photos";

export const takenOn = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** Square tiles that open a photo. The first dozen stagger in. */
export function GalleryGrid({
  photos,
  onOpen,
  className,
}: {
  photos: GalleryPhoto[];
  onOpen: (index: number) => void;
  className?: string;
}) {
  return (
    <ul className={cn("grid grid-cols-3 gap-1 sm:gap-1.5", className)}>
      {photos.map((photo, index) => (
        <li key={photo.id}>
          <button
            type="button"
            onClick={() => onOpen(index)}
            aria-label={`Open photo taken ${takenOn(photo.created_at)}`}
            style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}
            className="group/photo animate-card-in relative block aspect-square w-full overflow-hidden rounded-md bg-neutral-200 transition-transform duration-150 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brandLight focus-visible:ring-offset-2 dark:bg-neutral-900 dark:focus-visible:ring-brandDark dark:focus-visible:ring-offset-black"
          >
            <Image
              src={photo.image_url}
              alt=""
              fill
              sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 220px"
              className="object-cover transition-transform duration-500 ease-out [@media(hover:hover)]:group-hover/photo:scale-[1.04]"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function GallerySkeleton({
  count = 9,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      aria-label="Loading photos"
      className={cn("grid grid-cols-3 gap-1 sm:gap-1.5", className)}
    >
      {Array.from({ length: count }).map((_, index) => (
        <Skeleton key={index} className="aspect-square w-full rounded-md" />
      ))}
    </div>
  );
}
