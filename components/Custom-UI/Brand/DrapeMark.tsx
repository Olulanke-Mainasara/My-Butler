import { cn } from "@/lib/utils";

// Logo C: a needle forms the stem of the D and the thread from its eye
// curves round to make the bowl. The needle takes the current text colour;
// the thread defaults to the brand blue for light surfaces. Pass
// threadClassName for surfaces that are dark in light mode (e.g. the footer).
const NEEDLE =
  "M30 20 C30 13 40 13 40 20 L37.5 100 L35 110 L32.5 100 Z M33.4 20 C33.4 17.5 36.6 17.5 36.6 20 L36.2 31 C36.2 33.4 33.8 33.4 33.8 31 Z";
const THREAD =
  "M37 25 C53 14 76 16 90 30 C104 46 102 76 86 92 C72 105 52 104 42 96";

export type DrapeMarkProps = {
  size?: number;
  className?: string;
  threadClassName?: string;
  title?: string;
};

const DrapeMark = ({
  size = 32,
  className,
  threadClassName = "stroke-brandLight dark:stroke-brandDark",
  title,
}: DrapeMarkProps) => (
  <svg
    viewBox="12 6 110 110"
    width={size}
    height={size}
    className={cn("shrink-0", className)}
    role={title ? "img" : undefined}
    aria-hidden={title ? undefined : true}
  >
    {title ? <title>{title}</title> : null}
    <path d={NEEDLE} fillRule="evenodd" className="fill-current" />
    <path
      d={THREAD}
      fill="none"
      strokeWidth={8}
      strokeLinecap="round"
      className={threadClassName}
    />
  </svg>
);

export default DrapeMark;
