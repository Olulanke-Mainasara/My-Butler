"use client";

import Image from "next/image";
import { Link } from "next-view-transitions";
import { Minus, Plus, X } from "lucide-react";
import { CartItem } from "@/types/system-types/CartItem";
import { Product } from "@/types/system-types/Product";
import type { ProductVariant } from "@/types/system-types/ProductVariant";
import { supabase } from "@/lib/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  buildItemSlugId,
  cn,
  convertRawPriceToReadablePrice,
  invalidateTable,
  variantLabel,
} from "@/lib/utils";
import { toast } from "sonner";
import ProductImageFallback from "../Placeholders/ProductImageFallback";

const STEP_BUTTON =
  "flex size-7 items-center justify-center rounded-full transition-[background-color,transform,scale] duration-150 ease-out hover:bg-neutral-200 active:scale-90 disabled:pointer-events-none disabled:opacity-30 dark:hover:bg-neutral-800";

const CartItemCard = ({
  cartItem,
  product,
  variant = null,
  readOnly = false,
}: {
  cartItem: CartItem;
  product: Product;
  /** The chosen size/colour, when the cart row has one. */
  variant?: ProductVariant | null;
  /** Review step: show the quantity, without the stepper or remove. */
  readOnly?: boolean;
}) => {
  const queryClient = useQueryClient();

  const { mutate: setQuantity, isPending: isUpdating } = useMutation({
    mutationFn: async (quantity: number) => {
      const { error } = await supabase
        .from("cart")
        .update({ quantity })
        .eq("id", cartItem.id);
      if (error) throw error;
    },
    onSuccess: () => invalidateTable(queryClient, "cart"),
    onError: () => toast.error("Couldn't change the quantity. Try again."),
  });

  const { mutate: removeItem, isPending: isRemoving } = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("cart")
        .delete()
        .eq("id", cartItem.id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateTable(queryClient, "cart");
      toast(`${product.name} removed from your cart`);
    },
    onError: () => toast.error("Couldn't remove that item. Try again."),
  });

  const isBusy = isUpdating || isRemoving;
  const unitPrice = variant?.price_override ?? product.price;
  const stock = variant ? variant.stock_quantity : product.stock_quantity;
  const itemLink = `/shop/${buildItemSlugId(product.slug, product.id)}`;
  const image = product.product_images?.[0];

  return (
    <div
      className={cn(
        // No border of its own: lists put lines between items (divide-y),
        // so the last item never doubles up with whatever follows the list.
        "flex gap-4 py-4 first:pt-0 last:pb-0 transition-opacity duration-200",
        isRemoving && "opacity-40",
      )}
    >
      <Link
        href={itemLink}
        className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-900"
      >
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            sizes="80px"
            className="object-cover transition-transform duration-300 ease-out hover:scale-105"
          />
        ) : (
          <ProductImageFallback name={product.name} compact />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={itemLink} className="block truncate font-medium hover:underline underline-offset-2">
              {product.name}
            </Link>
            <p className="text-sm text-neutral-500">
              {variant ? `${variantLabel(variant)} · ` : ""}
              {convertRawPriceToReadablePrice(unitPrice)}
            </p>
          </div>
          <p className="shrink-0 font-medium tabular-nums">
            {convertRawPriceToReadablePrice(unitPrice * cartItem.quantity)}
          </p>
        </div>

        {readOnly ? (
          <p className="text-sm text-neutral-500">Qty {cartItem.quantity}</p>
        ) : (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 rounded-full border p-1">
              <button
                type="button"
                aria-label="One fewer"
                className={STEP_BUTTON}
                disabled={isBusy || cartItem.quantity <= 1}
                onClick={() => setQuantity(cartItem.quantity - 1)}
              >
                <Minus className="size-3.5" />
              </button>
              <span
                key={cartItem.quantity}
                className="min-w-6 text-center text-sm tabular-nums animate-count-bump"
              >
                {cartItem.quantity}
              </span>
              <button
                type="button"
                aria-label="One more"
                className={STEP_BUTTON}
                disabled={isBusy || cartItem.quantity >= stock}
                onClick={() => setQuantity(cartItem.quantity + 1)}
              >
                <Plus className="size-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => removeItem()}
              className="flex items-center gap-1 text-sm text-neutral-500 transition-colors duration-150 hover:text-red-600 disabled:opacity-50"
            >
              <X className="size-3.5" />
              Remove
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartItemCard;
