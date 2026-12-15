import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The browser's own <select>, dressed to match Input: phones get their
 * native picker, and it works with react-hook-form's field props as is.
 */
export const NativeSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { wrapperClassName?: string }
>(({ className, wrapperClassName, children, ...props }, ref) => (
  <div className={cn("relative", wrapperClassName)}>
    <select
      ref={ref}
      className={cn(
        "flex h-10 w-full appearance-none rounded-md border border-neutral-300 bg-transparent py-2 pr-10 pl-3 ring-offset-white transition-[border-color,box-shadow] duration-150 hover:border-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-transparent dark:ring-offset-neutral-950 dark:hover:border-neutral-600 dark:focus-visible:ring-neutral-300 [&>option]:bg-lightSurface dark:[&>option]:bg-darkSurface",
        className,
      )}
      {...props}
    >
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-neutral-500" />
  </div>
));
NativeSelect.displayName = "NativeSelect";
