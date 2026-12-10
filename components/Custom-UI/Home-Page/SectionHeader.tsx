import { Link } from "next-view-transitions";
import { ArrowRight } from "lucide-react";

/** A homepage section's heading, with an optional link to the full page. */
export default function SectionHeader({
  title,
  href,
  linkLabel = "View all",
}: {
  title: string;
  /** Hidden while the section shows its launch version. */
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-5">
      <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
        {title}
      </h2>
      {href && (
        <Link
          href={href}
          className="group flex shrink-0 items-center gap-1.5 pb-1 text-sm font-medium md:text-base"
        >
          {linkLabel}
          <ArrowRight className="size-4 text-brandLight transition-transform duration-200 ease-out group-hover:translate-x-1 dark:text-brandDark" />
        </Link>
      )}
    </div>
  );
}
