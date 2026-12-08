import { CircleAlert, PackageOpen } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Shown once a list has finished loading and has nothing to show. Loading
 * itself should render a skeleton instead, so an empty result never looks
 * like it's still loading.
 */
export function ListPlaceholder({
  label,
  isError = false,
  className,
}: {
  /** Plural noun for what's missing, e.g. "collections". */
  label: string;
  isError?: boolean;
  className?: string;
}) {
  const Icon = isError ? CircleAlert : PackageOpen;

  return (
    <div
      className={cn(
        "w-full min-h-60 flex flex-col items-center justify-center gap-2 text-center opacity-60",
        className,
      )}
    >
      <Icon size={28} />
      <p className="text-base md:text-lg">
        {isError
          ? `We couldn't load ${label}. Try refreshing the page.`
          : `No ${label} yet. Check back soon.`}
      </p>
    </div>
  );
}
