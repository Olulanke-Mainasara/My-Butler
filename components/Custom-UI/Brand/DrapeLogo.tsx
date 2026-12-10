import { cn } from "@/lib/utils";
import DrapeMark from "./DrapeMark";
import { WORDMARK_CAP_VIEWBOX, WORDMARK_PATH } from "./wordmark-path";

const [, , WORDMARK_WIDTH, CAP_HEIGHT] = WORDMARK_CAP_VIEWBOX.split(" ").map(
  Number,
);

// In the approved lockup the wordmark is set at ~0.83x the mark's height,
// which makes the D's cap height ~0.585x the mark.
const CAP_SCALE = 0.585;

export type DrapeLogoProps = {
  /** Height of the mark in px; the wordmark scales with it. */
  size?: number;
  className?: string;
  threadClassName?: string;
};

const DrapeLogo = ({ size = 28, className, threadClassName }: DrapeLogoProps) => {
  const capHeight = size * CAP_SCALE;
  return (
    <span
      role="img"
      aria-label="Drape"
      className={cn("inline-flex items-center", className)}
      style={{ gap: size * 0.2 }}
    >
      <DrapeMark size={size} threadClassName={threadClassName} />
      {/* The box stops at the baseline so the letters centre on the mark;
          overflow-visible lets the p's descender hang below it. */}
      <svg
        viewBox={WORDMARK_CAP_VIEWBOX}
        height={capHeight}
        width={(capHeight * WORDMARK_WIDTH) / CAP_HEIGHT}
        aria-hidden="true"
        className="shrink-0 fill-current overflow-visible"
      >
        <path d={WORDMARK_PATH} />
      </svg>
    </span>
  );
};

export default DrapeLogo;
