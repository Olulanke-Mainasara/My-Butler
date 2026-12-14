import { cn } from "@/lib/utils";

/**
 * Butler's mark: a bow tie whose knot is a four-point spark. The wings take
 * the text colour; the spark is the brand blue. With `thinking`, the spark
 * turns and the wings draw in, which reads as "working on it" without a
 * spinner (see .butler-knot in globals.css).
 */
export function ButlerMark({
  size = 24,
  thinking = false,
  title,
  className,
  knotClassName,
}: {
  size?: number;
  thinking?: boolean;
  /** Give the mark a name when it stands alone; otherwise it's decorative. */
  title?: string;
  className?: string;
  /** Overrides the spark's colour, e.g. the light brand blue on a photo. */
  knotClassName?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      data-thinking={thinking || undefined}
      className={cn("shrink-0", className)}
    >
      {title && <title>{title}</title>}
      <g className="butler-wings" fill="currentColor">
        <path d="M11 16 3.4 10.6C2.7 10.1 2 10.5 2 11.3v9.4c0 .8.7 1.2 1.4.7L11 16Z" />
        <path d="M21 16l7.6-5.4c.7-.5 1.4-.1 1.4.7v9.4c0 .8-.7 1.2-1.4.7L21 16Z" />
      </g>
      <path
        className={cn("butler-knot fill-brandLight dark:fill-brandDark", knotClassName)}
        d="M16 10.5c.5 3.5 2 5 5.5 5.5-3.5.5-5 2-5.5 5.5-.5-3.5-2-5-5.5-5.5 3.5-.5 5-2 5.5-5.5Z"
      />
    </svg>
  );
}
