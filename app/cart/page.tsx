"use client";

import { Suspense } from "react";
import { CartPlaceholder } from "@/components/Custom-UI/Placeholders/CartPlaceholder";
import { useCart } from "@/components/Providers/AllProviders";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import {
  getBrandsByIds,
  getProductsByIds,
  getUnfinishedOrder,
  getVariantsByIds,
} from "@/lib/fetches";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { BrandGroup, type CartLine } from "./brand-group";
import { CheckoutPanel } from "./checkout-panel";
import { UnavailableItems } from "./unavailable-items";

type Group = {
  brandId: string;
  brandName: string;
  takingOrders: boolean;
  lines: CartLine[];
  itemsTotal: number;
  delivery: number | "free";
};

const Cart = () => {
  const customerProfile = useCustomerProfile();
  const cart = useCart();

  const productRows = (cart ?? []).filter(
    (item) => item.item_type === "product" && item.item_id,
  );
  const productIds = productRows.map((item) => item.item_id as string);
  const variantIds = productRows.flatMap((item) => (item.variant_id ? [item.variant_id] : []));

  const { data: products } = useQuery(getProductsByIds(productIds), {
    enabled: productIds.length > 0,
  });
  const { data: variants } = useQuery(getVariantsByIds(variantIds), {
    enabled: variantIds.length > 0,
  });
  const brandIds = [...new Set((products ?? []).map((p) => p.brand_id))];
  const { data: brands } = useQuery(getBrandsByIds(brandIds), {
    enabled: brandIds.length > 0,
  });
  const { data: unfinishedOrder } = useQuery(getUnfinishedOrder(customerProfile?.id ?? ""), {
    enabled: !!customerProfile?.id,
  });

  const productsById = new Map((products ?? []).map((p) => [p.id, p]));
  const variantsById = new Map((variants ?? []).map((v) => [v.id, v]));
  const brandsById = new Map((brands ?? []).map((b) => [b.id, b]));

  // The same grouping and money rules as create_checkout_order, for show.
  // Rows whose product or brand can't be loaded any more (deleted, or the
  // brand is no longer approved, so RLS hides it) are listed separately so
  // the customer can remove them: checkout would refuse them.
  const groups = new Map<string, Group>();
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
    group.lines.push({ cartItem, product, variant });
    group.itemsTotal += unitPrice * cartItem.quantity;
    if (!product.free_shipping) group.delivery = brand.delivery_fee;
    groups.set(brand.id, group);
  }

  const payable = [...groups.values()].filter((g) => g.takingOrders);
  const subtotal = payable.reduce((sum, g) => sum + g.itemsTotal, 0);
  const delivery = payable.reduce(
    (sum, g) => sum + (g.delivery === "free" ? 0 : g.delivery),
    0,
  );
  const blockedBrands = [...groups.values()]
    .filter((g) => !g.takingOrders)
    .map((g) => g.brandName);

  return (
    <div className="pt-16 flex flex-col h-full">
      <h1 className="px-3 text-4xl">Your cart</h1>

      <hr className="mx-4 xl:mx-3 mt-3" />

      <section className="px-4 xl:px-3 h-full">
        {!customerProfile ? (
          <ProfileStatusFallback info="the items in your cart" />
        ) : (
          <section className="px-4 py-4 h-full overflow-y-scroll">
            {productRows.length === 0 ? (
              <CartPlaceholder />
            ) : (
              <div className="flex flex-col xl:flex-row gap-8 max-w-[--breakpoint-lg] mx-auto">
                <div className="flex-1 space-y-6">
                  {unavailableIds.length > 0 && (
                    <UnavailableItems cartItemIds={unavailableIds} />
                  )}
                  {[...groups.values()].map((group) => (
                    <BrandGroup
                      key={group.brandId}
                      brandName={group.brandName}
                      lines={group.lines}
                      delivery={group.delivery}
                      takingOrders={group.takingOrders}
                    />
                  ))}
                </div>

                <Suspense fallback={null}>
                  <CheckoutPanel
                    subtotal={subtotal}
                    delivery={delivery}
                    blockedBrands={blockedBrands}
                    unavailableCount={unavailableIds.length}
                    hasPayableItems={payable.length > 0}
                    unfinishedOrderStartedAt={unfinishedOrder?.created_at ?? null}
                    defaultName={customerProfile.display_name ?? ""}
                    defaultPhone={customerProfile.phone_no ?? ""}
                  />
                </Suspense>
              </div>
            )}
          </section>
        )}
      </section>
    </div>
  );
};

export default Cart;
