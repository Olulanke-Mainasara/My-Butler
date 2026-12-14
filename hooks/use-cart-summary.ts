"use client";

import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { useCart } from "@/components/Providers/AllProviders";
import { getBrandsByIds, getProductsByIds, getVariantsByIds } from "@/lib/data/fetches";
import type { CartItem } from "@/types/system-types/CartItem";
import type { Product } from "@/types/system-types/Product";
import type { ProductVariant } from "@/types/system-types/ProductVariant";

export type CartLine = {
  cartItem: CartItem;
  product: Product;
  variant: ProductVariant | null;
  unitPrice: number;
};

export type BrandGroup = {
  brandId: string;
  brandName: string;
  takingOrders: boolean;
  lines: CartLine[];
  itemsTotal: number;
  /** Naira, or "free" when every line from this brand ships free. */
  delivery: number | "free";
};

/**
 * The cart priced and grouped by brand, with the same rules as
 * create_checkout_order. Shared by the cart dialog, the cart page and
 * checkout so they never disagree. These totals are for show: the server
 * prices the order again when checkout starts.
 *
 * Rows whose product or brand can't be loaded any more (deleted, or the
 * brand is no longer approved, so RLS hides it) come back in
 * `unavailableIds` so the customer can clear them: checkout would refuse them.
 */
export function useCartSummary() {
  const cart = useCart();

  const productRows = (cart ?? []).filter(
    (item) => item.item_type === "product" && item.item_id,
  );
  const productIds = productRows.map((item) => item.item_id as string);
  const variantIds = productRows.flatMap((item) =>
    item.variant_id ? [item.variant_id] : [],
  );

  const productsQuery = useQuery(getProductsByIds(productIds), {
    enabled: productIds.length > 0,
  });
  const variantsQuery = useQuery(getVariantsByIds(variantIds), {
    enabled: variantIds.length > 0,
  });
  const products = productsQuery.data;
  const brandIds = [...new Set((products ?? []).map((p) => p.brand_id))];
  const brandsQuery = useQuery(getBrandsByIds(brandIds), {
    enabled: brandIds.length > 0,
  });
  const brands = brandsQuery.data;

  const productsById = new Map((products ?? []).map((p) => [p.id, p]));
  const variantsById = new Map((variantsQuery.data ?? []).map((v) => [v.id, v]));
  const brandsById = new Map((brands ?? []).map((b) => [b.id, b]));

  const groups = new Map<string, BrandGroup>();
  const unavailableIds: string[] = [];
  for (const cartItem of productRows) {
    const product = productsById.get(cartItem.item_id ?? "");
    const brand = product && brandsById.get(product.brand_id);
    if (products && !product) {
      unavailableIds.push(cartItem.id);
      continue;
    }
    if (product && brands && !brand) {
      unavailableIds.push(cartItem.id);
      continue;
    }
    if (!product || !brand) continue;

    const variant = variantsById.get(cartItem.variant_id ?? "") ?? null;
    const unitPrice = variant?.price_override ?? product.price;

    const group = groups.get(brand.id) ?? {
      brandId: brand.id,
      brandName: brand.name,
      takingOrders: brand.payouts_ready,
      lines: [],
      itemsTotal: 0,
      delivery: "free" as const,
    };
    group.lines.push({ cartItem, product, variant, unitPrice });
    group.itemsTotal += unitPrice * cartItem.quantity;
    if (!product.free_shipping) group.delivery = brand.delivery_fee;
    groups.set(brand.id, group);
  }

  const allGroups = [...groups.values()];
  const payable = allGroups.filter((g) => g.takingOrders);
  const subtotal = payable.reduce((sum, g) => sum + g.itemsTotal, 0);
  const delivery = payable.reduce(
    (sum, g) => sum + (g.delivery === "free" ? 0 : g.delivery),
    0,
  );
  const itemCount = payable.reduce(
    (sum, g) => sum + g.lines.reduce((n, l) => n + l.cartItem.quantity, 0),
    0,
  );
  const blockedBrands = allGroups
    .filter((g) => !g.takingOrders)
    .map((g) => g.brandName);

  const isLoading =
    cart === undefined ||
    (productIds.length > 0 && productsQuery.isLoading) ||
    (brandIds.length > 0 && brandsQuery.isLoading);

  /** Why checkout can't go ahead right now, or null when it can. */
  const blockedReason =
    unavailableIds.length > 0
      ? "Remove the items that are no longer available to continue."
      : blockedBrands.length > 0
        ? `${blockedBrands.join(", ")} ${blockedBrands.length === 1 ? "isn't" : "aren't"} taking orders yet. Remove their items to continue.`
        : null;

  return {
    isEmpty: productRows.length === 0,
    isLoading,
    groups: allGroups,
    payable,
    unavailableIds,
    blockedBrands,
    blockedReason,
    subtotal,
    delivery,
    total: subtotal + delivery,
    itemCount,
    canCheckout: payable.length > 0 && !blockedReason,
  };
}
