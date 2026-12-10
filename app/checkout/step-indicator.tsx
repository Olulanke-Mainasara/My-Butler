import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const CHECKOUT_STEPS = ["Delivery", "Review", "Payment"] as const;
export type CheckoutStep = 1 | 2 | 3;

/**
 * Where the customer is in checkout. Finished steps can be clicked to go
 * back; the line between steps fills as they move forward.
 */
export function StepIndicator({
  current,
  onSelect,
}: {
  current: CheckoutStep;
  onSelect: (step: CheckoutStep) => void;
}) {
  return (
    <ol className="flex items-center gap-2 sm:gap-3">
      {CHECKOUT_STEPS.map((label, i) => {
        const n = (i + 1) as CheckoutStep;
        const done = n < current;
        const active = n === current;
        return (
          <li key={label} className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              disabled={!done}
              onClick={() => onSelect(n)}
              aria-current={active ? "step" : undefined}
              className="group flex items-center gap-2 disabled:cursor-default"
            >
              <span
                className={cn(
                  "grid size-7 place-items-center rounded-full text-xs font-semibold transition-colors duration-300",
                  done && "bg-black text-white dark:bg-white dark:text-black",
                  active && "bg-brandLight text-white dark:bg-brandDark dark:text-black",
                  !done && !active && "bg-neutral-200 text-neutral-500 dark:bg-neutral-800",
                )}
              >
                {done ? <Check className="size-3.5 animate-rise-in" /> : n}
              </span>
              <span
                className={cn(
                  "text-sm font-medium transition-colors duration-300",
                  active ? "" : "text-neutral-500",
                  done && "group-hover:text-current",
                )}
              >
                {label}
              </span>
            </button>
            {n < CHECKOUT_STEPS.length && (
              <span className="relative hidden h-px w-10 overflow-hidden bg-neutral-200 sm:block dark:bg-neutral-800">
                <span
                  className={cn(
                    "absolute inset-0 origin-left bg-current transition-transform duration-500 ease-out",
                    done ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
