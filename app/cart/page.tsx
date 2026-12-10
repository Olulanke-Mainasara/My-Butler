"use client";

import { ArrowRight } from "lucide-react";
import { Link } from "next-view-transitions";
import { CartPlaceholder } from "@/components/Custom-UI/Placeholders/CartPlaceholder";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import { Button } from "@/components/Shad-UI/button";
import { useCartSummary } from "@/hooks/use-cart-summary";
import { OrderSummary } from "../checkout/order-summary";
import { BrandGroup } from "./brand-group";
import { UnavailableItems } from "./unavailable-items";

const Cart = () => {
  const customerProfile = useCustomerProfile();
  const summary = useCartSummary();

  return (
    <div className="px-4 pt-24 pb-16 md:px-5">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Your cart</h1>

        {!customerProfile ? (
          <ProfileStatusFallback info="the items in your cart" />
        ) : summary.isEmpty ? (
          <CartPlaceholder />
        ) : (
          <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_340px]">
            <div className="min-w-0 space-y-4">
              {summary.unavailableIds.length > 0 && (
                <UnavailableItems cartItemIds={summary.unavailableIds} />
              )}
              {summary.groups.map((group) => (
                <BrandGroup key={group.brandId} group={group} />
              ))}
            </div>

            <div className="flex h-fit flex-col gap-3 lg:sticky lg:top-24">
              <OrderSummary
                itemCount={summary.itemCount}
                subtotal={summary.subtotal}
                delivery={summary.delivery}
                total={summary.total}
                isLoading={summary.isLoading}
                note="You'll add delivery details at checkout."
              />
              {summary.blockedReason && (
                <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                  {summary.blockedReason}
                </p>
              )}
              {summary.canCheckout ? (
                <Button size="lg" className="group h-12 w-full text-base" asChild>
                  <Link href="/checkout">
                    Checkout
                    <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
                  </Link>
                </Button>
              ) : (
                <Button size="lg" className="h-12 w-full text-base" disabled>
                  Checkout
                </Button>
              )}
              <Link
                href="/shop"
                className="text-center text-sm text-neutral-500 transition-colors hover:text-current"
              >
                Keep shopping
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;
