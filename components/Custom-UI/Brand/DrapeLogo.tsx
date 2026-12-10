import { cn } from "@/lib/utils";
import DrapeMark from "./DrapeMark";
import { WORDMARK_PATH, WORDMARK_VIEWBOX } from "./wordmark-path";

const [, , WORDMARK_WIDTH, WORDMARK_HEIGHT] = WORDMARK_VIEWBOX.split(" ").map(
  Number,
);

// In the approved lockup the wordmark is set at ~0.83x the mark's height,
// so its cap-to-descender box is ~0.78x the mark.
const WORDMARK_SCALE = 0.78;

export type DrapeLogoProps = {
  /** Height of the mark in px; the wordmark scales with it. */
  size?: number;
  className?: string;
  threadClassName?: string;
};

const DrapeLogo = ({ size = 28, className, threadClassName }: DrapeLogoProps) => {
  const wordmarkHeight = size * WORDMARK_SCALE;
  return (
    <span
      role="img"
      aria-label="Drape"
      className={cn("inline-flex items-center", className)}
      style={{ gap: size * 0.2 }}
    >
      <DrapeMark size={size} threadClassName={threadClassName} />
      <svg
        viewBox={WORDMARK_VIEWBOX}
        height={wordmarkHeight}
        width={(wordmarkHeight * WORDMARK_WIDTH) / WORDMARK_HEIGHT}
        aria-hidden="true"
        className="shrink-0 fill-current"
      >
        <path d={WORDMARK_PATH} />
      </svg>
    </span>
  );
};

export default DrapeLogo;
