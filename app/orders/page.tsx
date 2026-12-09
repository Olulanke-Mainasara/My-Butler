"use client";

import { Link } from "next-view-transitions";
import { ChevronRight } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import { Skeleton } from "@/components/Shad-UI/skeleton";
import { Button } from "@/components/Shad-UI/button";
import { getCustomerOrders } from "@/lib/fetches";
import { summarizeLineStatuses } from "@/lib/orders";
import { convertRawPriceToReadablePrice } from "@/lib/utils";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });

export default function OrdersPage() {
  const customerProfile = useCustomerProfile();
  const { data: orders, isLoading } = useQuery(getCustomerOrders(customerProfile?.id ?? ""), {
    enabled: !!customerProfile?.id,
  });

  return (
    <div className="pt-16 flex flex-col h-full">
      <h1 className="px-3 text-4xl">Your orders</h1>
      <hr className="mx-4 xl:mx-3 mt-3" />

      <section className="px-4 xl:px-3 py-4 max-w-[--breakpoint-md] w-full">
        {!customerProfile ? (
          <ProfileStatusFallback info="your orders" />
        ) : isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : !orders || orders.length === 0 ? (
          <div className="flex flex-col items-start gap-4 py-8">
            <p className="text-xl">You haven&apos;t ordered anything yet.</p>
            <Link href="/shop">
              <Button>Browse the shop</Button>
            </Link>
          </div>
        ) : (
          <ul className="divide-y rounded-xl border">
            {orders.map((order) => {
              const lines = order.order_items ?? [];
              const items = lines.reduce((sum, line) => sum + line.quantity, 0);
              return (
                <li key={order.id}>
                  <Link
                    href={`/orders/${order.id}`}
                    className="flex items-center gap-4 p-4 hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-medium">
                        {formatDate(order.paid_at ?? order.created_at)}
                        <span className="opacity-70 font-normal">
                          {" "}
                          · #{order.id.slice(0, 8).toUpperCase()}
                        </span>
                      </p>
                      <p className="truncate text-sm opacity-70">
                        {items} {items === 1 ? "item" : "items"} · {summarizeLineStatuses(lines)}
                      </p>
                    </div>
                    <p className="shrink-0">{convertRawPriceToReadablePrice(order.total_amount)}</p>
                    <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
