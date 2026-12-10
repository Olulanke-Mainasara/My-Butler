import { SearchX } from "lucide-react";
import { Link } from "next-view-transitions";
import { Button } from "@/components/Shad-UI/button";

/**
 * Rendered by detail and edit pages when the item can't be shown: the link
 * is malformed, the row doesn't exist (or RLS hides it), or the fetch
 * failed. Rendering this instead of calling toast()/router.push() during
 * render avoids side effects in render and never leaves a page spinning.
 */
export function ItemUnavailable({
  title,
  description = "It may have been removed, or the link might be wrong.",
  backHref,
  backLabel,
}: {
  title: string;
  description?: string;
  backHref: string;
  backLabel: string;
}) {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 px-4 text-center">
      <SearchX size={32} className="opacity-60" />
      <p className="text-2xl md:text-3xl">{title}</p>
      <p className="opacity-60 max-w-sm">{description}</p>
      <Button asChild variant="outline" className="mt-2">
        <Link href={backHref}>{backLabel}</Link>
      </Button>
    </div>
  );
}
