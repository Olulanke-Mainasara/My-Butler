import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// shadcn/ui `bubble` (new-york-v4), with the semantic tokens swapped for
// the Drape palette since this project doesn't use CSS-variable theming.
// The oklch "tinted" variant became a flat brand tint.

function BubbleGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="bubble-group"
      className={cn("flex min-w-0 flex-col gap-2", className)}
      {...props}
    />
  );
}

const bubbleVariants = cva(
  "group/bubble relative flex w-fit max-w-[85%] min-w-0 flex-col gap-1 group-data-[align=end]/message:self-end data-[align=end]:self-end data-[variant=ghost]:max-w-full",
  {
    variants: {
      variant: {
        default:
          "*:data-[slot=bubble-content]:bg-neutral-900 *:data-[slot=bubble-content]:text-neutral-50 dark:*:data-[slot=bubble-content]:bg-neutral-800",
        secondary:
          "*:data-[slot=bubble-content]:border-lightLine *:data-[slot=bubble-content]:bg-lightSurface *:data-[slot=bubble-content]:text-neutral-900 dark:*:data-[slot=bubble-content]:border-darkLine dark:*:data-[slot=bubble-content]:bg-darkSurface dark:*:data-[slot=bubble-content]:text-neutral-100",
        muted:
          "*:data-[slot=bubble-content]:bg-neutral-200/70 dark:*:data-[slot=bubble-content]:bg-neutral-900",
        tinted:
          "*:data-[slot=bubble-content]:bg-brandLight/10 *:data-[slot=bubble-content]:text-neutral-900 dark:*:data-[slot=bubble-content]:bg-brandDark/15 dark:*:data-[slot=bubble-content]:text-neutral-50",
        outline:
          "*:data-[slot=bubble-content]:border-neutral-300 *:data-[slot=bubble-content]:bg-transparent dark:*:data-[slot=bubble-content]:border-neutral-700",
        ghost:
          "border-none *:data-[slot=bubble-content]:rounded-none *:data-[slot=bubble-content]:bg-transparent *:data-[slot=bubble-content]:p-0",
        destructive:
          "*:data-[slot=bubble-content]:bg-red-500/10 *:data-[slot=bubble-content]:text-red-700 dark:*:data-[slot=bubble-content]:bg-red-500/15 dark:*:data-[slot=bubble-content]:text-red-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Bubble({
  variant = "default",
  align = "start",
  className,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof bubbleVariants> & {
    align?: "start" | "end";
  }) {
  return (
    <div
      data-slot="bubble"
      data-variant={variant}
      data-align={align}
      className={cn(bubbleVariants({ variant }), className)}
      {...props}
    />
  );
}

function BubbleContent({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot : "div";

  return (
    <Comp
      data-slot="bubble-content"
      className={cn(
        "w-fit max-w-full min-w-0 overflow-hidden rounded-2xl border border-transparent px-4 py-2.5 text-[15px] leading-relaxed wrap-break-word group-data-[align=end]/bubble:self-end",
        className,
      )}
      {...props}
    />
  );
}

export { BubbleGroup, Bubble, BubbleContent };
