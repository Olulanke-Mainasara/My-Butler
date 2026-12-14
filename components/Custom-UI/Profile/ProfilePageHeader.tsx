import { cn } from "@/lib/utils";

/**
 * Title, description and an optional action for a profile sub page. The
 * title and description only show from lg up: below that the sidebar tabs
 * already say where you are, and the action sits centred on its own. With
 * no action, the header isn't rendered below lg at all, so it leaves no gap.
 */
export function ProfilePageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex-col items-center gap-4 lg:flex lg:flex-row lg:justify-between",
        action ? "flex" : "hidden",
      )}
    >
      <div className="hidden space-y-1 lg:block">
        <h2 className="text-4xl font-semibold tracking-tight">{title}</h2>
        <p className="text-neutral-500">{description}</p>
      </div>
      {action && (
        <div className="flex w-full justify-center lg:w-auto lg:shrink-0 lg:justify-end">
          {action}
        </div>
      )}
    </div>
  );
}
