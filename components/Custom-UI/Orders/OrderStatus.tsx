"use client";

import { motion } from "framer-motion";
import { LINE_STATUS_LABEL } from "@/lib/commerce/orders";
import { cn } from "@/lib/utils";

export const ORDER_STAGES = ["Confirmed", "Preparing", "Shipped", "Delivered"] as const;

const EASE = [0.23, 1, 0.32, 1] as const;

// Colour of each line status's dot.
const STATUS_DOT: Record<string, string> = {
  pending: "bg-amber-500",
  shipped: "bg-brandLight dark:bg-brandDark",
  delivered: "bg-emerald-500",
  cancelled: "bg-neutral-400",
};

/**
 * How far a paid order has got, as an index into ORDER_STAGES: the least
 * advanced line that's still live. Cancelled lines don't hold it back.
 */
export function orderStage(lines: { status: string }[]): number {
  const live = lines.filter((line) => line.status !== "cancelled");
  if (live.length === 0) return 0;
  if (live.every((line) => line.status === "delivered")) return 3;
  if (live.every((line) => line.status === "shipped" || line.status === "delivered")) return 2;
  return 1;
}

/** A line's status as a small pill with a coloured dot. */
export function StatusPill({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", STATUS_DOT[status] ?? "bg-neutral-400")} />
      {LINE_STATUS_LABEL[status] ?? status}
    </span>
  );
}

/**
 * Confirmed → Preparing → Shipped → Delivered as four bars that fill in
 * turn. `compact` drops the labels, for order lists.
 */
export function StageBar({ stage, compact = false }: { stage: number; compact?: boolean }) {
  return (
    <ol
      className={cn("grid grid-cols-4", compact ? "gap-1" : "gap-2")}
      aria-label={`Order progress: ${ORDER_STAGES[stage]}`}
    >
      {ORDER_STAGES.map((label, i) => {
        const reached = i <= stage;
        return (
          <li key={label} className={compact ? "" : "space-y-2.5"}>
            <div
              className={cn(
                "relative overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800",
                compact ? "h-0.5" : "h-1",
              )}
            >
              <motion.div
                className="absolute inset-0 origin-left rounded-full bg-black dark:bg-white"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: reached ? 1 : 0 }}
                transition={{ duration: 0.5, delay: 0.2 + i * 0.12, ease: EASE }}
              />
            </div>
            {!compact && (
              <p
                aria-current={i === stage ? "step" : undefined}
                className={cn("text-sm", reached ? "font-medium" : "text-neutral-500")}
              >
                {label}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
