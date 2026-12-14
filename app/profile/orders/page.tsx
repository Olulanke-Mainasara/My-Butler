"use client";

import { ProfilePageHeader } from "@/components/Custom-UI/Profile/ProfilePageHeader";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowRight, Package } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import { StageBar, StatusPill, orderStage } from "@/components/Custom-UI/Orders/OrderStatus";
import { Button } from "@/components/Shad-UI/button";
import { getBrandsByIds, getCustomerOrders, getProductsByIds } from "@/lib/data/fetches";
import { convertRawPriceToReadablePrice } from "@/lib/utils";

const THUMBS = 4;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });

function OrdersSkeleton() {
  return (
    <div className="space-y-4">
      {[0, 1].map((i) => (
        <div key={i} className="h-44 animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-900" />
      ))}
    </div>
  );
}

/** A customer's paid orders, newest first, as cards that open the order. */
export default function ProfileOrdersPage() {
  const customerProfile = useCustomerProfile();
  const { data: orders, isLoading } = useQuery(getCustomerOrders(customerProfile?.id ?? ""), {
    enabled: !!customerProfile?.id,
  });

  const lines = (orders ?? []).flatMap((order) => order.order_items ?? []);
  const productIds = [...new Set(lines.map((line) => line.product_id))];
  const brandIds = [...new Set(lines.map((line) => line.brand_id))];
  // Photos and brand names only; everything else comes from the order.
  const { data: products } = useQuery(getProductsByIds(productIds), {
    enabled: productIds.length > 0,
  });
  const { data: brands } = useQuery(getBrandsByIds(brandIds), {
    enabled: brandIds.length > 0,
  });
  const photoById = new Map((products ?? []).map((p) => [p.id, p.product_images?.[0]]));
  const brandName = new Map((brands ?? []).map((b) => [b.id, b.name]));
  // Orders still to arrive: confirmed, preparing or shipped. Fully delivered
  // and fully cancelled orders (stages 3 and 0) don't count.
  const inProgress = (orders ?? []).filter((order) => {
    const stage = orderStage(order.order_items ?? []);
    return stage === 1 || stage === 2;
  }).length;

  if (!customerProfile) return <ProfileStatusFallback info="your orders" />;

  return (
    <div className="space-y-6 pb-6">
      <ProfilePageHeader
        title="Orders"
        description="Everything you've bought, and where each delivery is."
        action={
          inProgress > 0 ? (
            <p className="text-sm text-neutral-500">
              {inProgress} {inProgress === 1 ? "order" : "orders"} in progress
            </p>
          ) : undefined
        }
      />

      {isLoading ? (
        <OrdersSkeleton />
      ) : !orders || orders.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-16 text-center animate-rise-in">
          <Package className="size-10 text-neutral-400" />
          <div className="space-y-1">
            <p className="text-xl font-semibold">No orders yet</p>
            <p className="max-w-sm text-neutral-500">
              When you buy something, it shows up here so you can follow every delivery.
            </p>
          </div>
          <Button className="group mt-2 rounded-full" asChild>
            <Link href="/shop">
              Browse the shop
              <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-4">
          {orders.map((order, index) => {
            const items = order.order_items ?? [];
            const pieces = items.reduce((sum, line) => sum + line.quantity, 0);
            const stage = orderStage(items);
            const names = [...new Set(items.map((line) => brandName.get(line.brand_id)))].filter(
              Boolean,
            );
            const shown = items.slice(0, THUMBS);
            const extra = items.length - shown.length;
            const allCancelled = items.length > 0 && items.every((l) => l.status === "cancelled");
            return (
              <li
                key={order.id}
                className="animate-rise-in"
                style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
              >
                <Link
                  href={`/orders/${order.id}`}
                  className="group block space-y-5 rounded-2xl border p-5 transition-colors duration-200 hover:border-neutral-400 dark:hover:border-neutral-600"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-0.5">
                      <p className="font-semibold">#{order.id.slice(0, 8).toUpperCase()}</p>
                      <p className="text-sm text-neutral-500">
                        {formatDate(order.paid_at ?? order.created_at)}
                      </p>
                    </div>
                    <p className="text-lg font-semibold tabular-nums">
                      {convertRawPriceToReadablePrice(order.total_amount)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex -space-x-3">
                      {shown.map((line) => {
                        const photo = photoById.get(line.product_id);
                        return (
                          <div
                            key={line.id}
                            className="relative size-14 overflow-hidden rounded-xl bg-neutral-100 ring-2 ring-lightBackground transition-transform duration-300 ease-out group-hover:translate-x-1 first:group-hover:translate-x-0 dark:bg-neutral-900 dark:ring-darkBackground"
                          >
                            {photo ? (
                              <Image
                                src={photo}
                                alt={line.product_name}
                                fill
                                sizes="56px"
                                className="object-cover"
                              />
                            ) : (
                              <ProductImageFallback compact />
                            )}
                          </div>
                        );
                      })}
                      {extra > 0 && (
                        <div className="relative flex size-14 items-center justify-center rounded-xl bg-neutral-100 text-sm font-medium ring-2 ring-lightBackground dark:bg-neutral-900 dark:ring-darkBackground">
                          +{extra}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 text-sm">
                      <p className="truncate font-medium">
                        {items.length === 1 ? items[0].product_name : `${pieces} pieces`}
                      </p>
                      {names.length > 0 && (
                        <p className="truncate text-neutral-500">From {names.join(", ")}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {allCancelled ? (
                      <StatusPill status="cancelled" />
                    ) : (
                      <StageBar stage={stage} compact />
                    )}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-500">
                        {allCancelled
                          ? "Cancelled"
                          : ["Confirmed", "Being prepared", "On its way", "Delivered"][stage]}
                      </span>
                      <span className="flex items-center gap-1 font-medium">
                        View order
                        <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
