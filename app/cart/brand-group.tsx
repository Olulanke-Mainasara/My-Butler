"use client";

import CartItemCard from "@/components/Custom-UI/Cards/CartItemCard";
import { cn, convertRawPriceToReadablePrice } from "@/lib/utils";
import type { CartItem } from "@/types/system-types/CartItem";
import type { Product } from "@/types/system-types/Product";
import type { ProductVariant } from "@/types/system-types/ProductVariant";

export type CartLine = {
  cartItem: CartItem;
  product: Product;
  variant: ProductVariant | null;
};

/**
 * One brand's lines in the cart, with its delivery fee. A brand that isn't
 * taking orders is dimmed and left out of the totals.
 */
export function BrandGroup({
  brandName,
  lines,
  delivery,
  takingOrders,
}: {
  brandName: string;
  lines: CartLine[];
  /** Naira, or "free" when every line here ships free. */
  delivery: number | "free";
  takingOrders: boolean;
}) {
  return (
    <section
      aria-label={brandName}
      className={cn("rounded-xl border px-4 pt-4", !takingOrders && "opacity-60")}
    >
      <header className="flex items-baseline justify-between gap-4 pb-4">
        <h2 className="text-lg font-medium">{brandName}</h2>
        {!takingOrders && <p className="text-sm">Not taking orders yet</p>}
      </header>

      {lines.map((line) => (
        <CartItemCard
          key={line.cartItem.id}
          cartItem={line.cartItem}
          product={line.product}
          variant={line.variant}
        />
      ))}

      <div className="flex justify-between border-t py-3 text-sm">
        <span className="opacity-70">Delivery from {brandName}</span>
        {delivery === "free" ? (
          <span>
            {convertRawPriceToReadablePrice(0)} <span className="opacity-70">Free</span>
          </span>
        ) : (
          <span>{convertRawPriceToReadablePrice(delivery)}</span>
        )}
      </div>
    </section>
  );
}
