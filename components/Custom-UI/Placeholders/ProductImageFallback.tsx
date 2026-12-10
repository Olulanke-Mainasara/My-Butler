import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Stands in for a product, collection, event or story with no photo: a
 * flat sand field with a fine woven texture, and the item's name set in
 * the display face. Fills its (relatively positioned) parent.
 */
export default function ProductImageFallback({
  name,
  compact = false,
  className,
}: {
  name?: string | null;
  /** Thumbnails: texture only, no name. */
  compact?: boolean;
  className?: string;
}) {
  const patternId = useId();

  return (
    <div
      role="img"
      aria-label={name ? `${name}, no photo yet` : "No photo yet"}
      className={cn(
        "absolute inset-0 flex items-end bg-[#EDE8DF] text-[#6B5B45] dark:bg-[#141210] dark:text-[#B9A98F]",
        className,
      )}
    >
      <svg className="absolute inset-0 size-full opacity-60" aria-hidden="true">
        <defs>
          <pattern
            id={patternId}
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <path d="M0 2.5h10M0 7.5h10" stroke="currentColor" strokeOpacity="0.14" />
            <path d="M2.5 0v10" stroke="currentColor" strokeOpacity="0.08" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
      {!compact && name && (
        <p className="relative line-clamp-2 p-4 font-display text-xl leading-tight font-medium md:text-2xl">
          {name}
        </p>
      )}
    </div>
  );
}
