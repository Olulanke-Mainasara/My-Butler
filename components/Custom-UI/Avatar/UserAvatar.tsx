import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * A person's or brand's picture, with a designed stand-in when they
 * haven't uploaded one:
 * - people get a head-and-shoulders portrait: near-black in light mode,
 *   white in dark mode;
 * - brands get their initial, set in the display face, as a monogram.
 * The stand-ins are inline SVG/text so they follow the theme.
 */
export default function UserAvatar({
  src,
  name,
  kind = "person",
  size = 40,
  className,
  priority,
}: {
  src?: string | null;
  /** Used for alt text and the brand monogram. */
  name?: string | null;
  kind?: "person" | "brand";
  /** Rendered size in px; also sets the requested image width. */
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  const base = cn(
    "relative shrink-0 overflow-hidden rounded-full aspect-square",
    className,
  );

  if (src) {
    return (
      <Image
        src={src}
        alt={name ? `${name}'s picture` : "Profile picture"}
        width={size * 2}
        height={size * 2}
        priority={priority}
        style={{ width: size, height: size }}
        className={cn(base, "object-cover")}
      />
    );
  }

  if (kind === "brand") {
    const initial = name?.trim().charAt(0).toUpperCase() || "D";
    return (
      <span
        role="img"
        aria-label={name ? `${name} logo` : "Brand logo"}
        style={{ width: size, height: size, fontSize: size * 0.46 }}
        className={cn(
          base,
          "flex items-center justify-center bg-neutral-900 text-white dark:bg-white dark:text-black font-display font-semibold leading-none",
        )}
      >
        {initial}
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={name ? `${name} has no picture yet` : "No picture yet"}
      style={{ width: size, height: size }}
      className={cn(base, "block bg-neutral-900 dark:bg-white")}
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 size-full" aria-hidden="true">
        {/* Shoulders, then the neck and head over them. */}
        <path
          d="M8 66c1-13 10.5-21 24-21s23 8 24 21z"
          className="fill-neutral-600 dark:fill-neutral-300"
        />
        <path
          d="M27 37h10v9.5c-1.4 1.6-3.2 2.5-5 2.5s-3.6-.9-5-2.5z"
          className="fill-neutral-400"
        />
        <ellipse
          cx="32"
          cy="26"
          rx="10.5"
          ry="12"
          className="fill-neutral-400"
        />
      </svg>
    </span>
  );
}
