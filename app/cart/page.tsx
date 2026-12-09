"use client";

import { CartPlaceholder } from "@/components/Custom-UI/Placeholders/CartPlaceholder";
import { useCart } from "@/components/Providers/AllProviders";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import CartItemCard from "@/components/Custom-UI/Cards/CartItemCard";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import { getProductsByIds, getVariantsByIds } from "@/lib/fetches";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { Button } from "@/components/Shad-UI/button";
import { convertRawPriceToReadablePrice } from "@/lib/utils";

const Cart = () => {
  const customerProfile = useCustomerProfile();
  const cart = useCart();

  const productIds = (cart ?? [])
    .filter((item) => item.item_type === "product" && item.item_id)
    .map((item) => item.item_id as string);

  const { data: products } = useQuery(getProductsByIds(productIds), {
    enabled: productIds.length > 0,
  });

  const productsById = new Map((products ?? []).map((p) => [p.id, p]));

  const variantIds = (cart ?? []).flatMap((item) =>
    item.item_type === "product" && item.variant_id ? [item.variant_id] : [],
  );
  const { data: variants } = useQuery(getVariantsByIds(variantIds), {
    enabled: variantIds.length > 0,
  });
  const variantsById = new Map((variants ?? []).map((v) => [v.id, v]));

  const subtotal = (cart ?? []).reduce((sum, item) => {
    const product = productsById.get(item.item_id ?? "");
    if (!product) return sum;
    const variant = variantsById.get(item.variant_id ?? "");
    return sum + (variant?.price_override ?? product.price) * item.quantity;
  }, 0);

  return (
    <div className="pt-16 flex flex-col h-full">
      <h1 className="px-3 text-4xl">Your cart</h1>

      <hr className="mx-4 xl:mx-3 mt-3" />

      <section className="px-4 xl:px-3 h-full">
        {!customerProfile ? (
          <ProfileStatusFallback info="the items in your cart" />
        ) : (
          <section className="px-4 py-4 h-full overflow-y-scroll">
            {!cart || cart.length === 0 ? (
              <CartPlaceholder />
            ) : (
              <div className="flex flex-col xl:flex-row gap-8 max-w-[--breakpoint-lg] mx-auto">
                <div className="flex-1">
                  {cart.map((item) => {
                    const product = productsById.get(item.item_id ?? "");
                    if (!product) return null;
                    return (
                      <CartItemCard
                        key={item.id}
                        cartItem={item}
                        product={product}
                        variant={variantsById.get(item.variant_id ?? "")}
                      />
                    );
                  })}
                </div>

                <div className="xl:w-80 shrink-0 space-y-4 border rounded-xl p-6 h-fit">
                  <div className="flex justify-between text-lg">
                    <span>Subtotal</span>
                    <span>{convertRawPriceToReadablePrice(subtotal)}</span>
                  </div>
                  {/* There's no checkout backend yet (no /api/checkout or
                      Paystack integration), so the button used to fail with
                      a generic error. Disabled until payments are built. */}
                  <Button className="w-full py-6 text-lg" disabled>
                    Checkout coming soon
                  </Button>
                  <p className="text-sm opacity-70">
                    Online payment isn&apos;t available yet. Your cart is saved,
                    so everything will still be here when it is.
                  </p>
                </div>
              </div>
            )}
          </section>
        )}
      </section>
    </div>
  );
};

export default Cart;
