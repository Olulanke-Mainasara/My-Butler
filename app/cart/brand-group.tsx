"use client";

import CartItemCard from "@/components/Custom-UI/Cards/CartItemCard";
import { cn, convertRawPriceToReadablePrice } from "@/lib/utils";
import type { BrandGroup as Group } from "@/hooks/use-cart-summary";

/**
 * One brand's lines in the cart, with its delivery fee. A brand that isn't
 * taking orders is dimmed and left out of the totals.
 */
export function BrandGroup({ group }: { group: Group }) {
  const { brandName, lines, delivery, takingOrders } = group;
  return (
    <section
      aria-label={brandName}
      className={cn("rounded-2xl border p-5 animate-rise-in", !takingOrders && "opacity-60")}
    >
      <header className="flex items-baseline justify-between gap-4 pb-4">
        <h2 className="text-lg font-semibold">{brandName}</h2>
        {!takingOrders && (
          <p className="text-sm text-neutral-500">Not taking orders yet</p>
        )}
      </header>

      <div className="divide-y">
        {lines.map((line) => (
          <CartItemCard
            key={line.cartItem.id}
            cartItem={line.cartItem}
            product={line.product}
            variant={line.variant}
          />
        ))}
      </div>

      <div className="mt-4 flex justify-between border-t pt-3 text-sm">
        <span className="text-neutral-500">Delivery from {brandName}</span>
        <span className="tabular-nums">
          {delivery === "free" ? "Free" : convertRawPriceToReadablePrice(delivery)}
        </span>
      </div>
    </section>
  );
}
