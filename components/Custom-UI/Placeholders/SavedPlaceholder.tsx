import { ArrowRight, CircleAlert, type LucideIcon } from "lucide-react";
import { Link } from "next-view-transitions";
import { Button } from "@/components/Shad-UI/button";

type Variant = "empty" | "unavailable" | "error";

/**
 * Shown on a profile page for saved (bookmarked) items when there's nothing
 * to list: nothing saved yet, saved items that have since been removed, or a
 * failed load.
 */
export function SavedPlaceholder({
  icon: Icon,
  noun,
  singular,
  browseHref,
  browseLabel,
  variant = "empty",
}: {
  icon: LucideIcon;
  /** Plural, e.g. "products". */
  noun: string;
  /** Singular, e.g. "product". */
  singular: string;
  browseHref: string;
  browseLabel: string;
  variant?: Variant;
}) {
  const copy = {
    empty: {
      title: `No saved ${noun} yet`,
      body: `Tap the bookmark on any ${singular} to keep it here for later.`,
    },
    unavailable: {
      title: `Your saved ${noun} aren't available`,
      body: `The ${noun} you saved are no longer on Drape.`,
    },
    error: {
      title: `Couldn't load your saved ${noun}`,
      body: "Check your connection, then refresh the page.",
    },
  }[variant];

  const ShownIcon = variant === "error" ? CircleAlert : Icon;

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-16 text-center animate-rise-in">
      <ShownIcon
        className={variant === "error" ? "size-10 text-red-500" : "size-10 text-neutral-400"}
      />
      <div className="space-y-1">
        <p className="text-xl font-semibold">{copy.title}</p>
        <p className="max-w-sm text-neutral-500">{copy.body}</p>
      </div>
      {variant !== "error" && (
        <Button className="group mt-2 rounded-full" asChild>
          <Link href={browseHref}>
            {browseLabel}
            <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
          </Link>
        </Button>
      )}
    </div>
  );
}
