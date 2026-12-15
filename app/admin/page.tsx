"use client";

import { useState } from "react";
import { Link } from "next-view-transitions";
import { TrendingUp } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { useAuth } from "@/components/Providers/AllProviders";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import { DailyChart } from "@/components/Custom-UI/Dashboard/DailyChart";
import { adminDisplayName } from "@/components/Custom-UI/Dashboard/admin-name";
import { OrderStatusPill } from "@/components/Custom-UI/Dashboard/OrderStatusPill";
import {
  EmptyState,
  PageHeader,
  Panel,
  PanelLink,
  StatTile,
  dailyTotals,
  inWindow,
  naira,
  orderRef,
  percentChange,
  shortDate,
} from "@/components/Custom-UI/Dashboard/kit";
import {
  getAdminOrders,
  getAdminProfile,
  getAllCustomers,
  getBrands,
  getOrdersNeedingReview,
  getPaymentSplits,
  getPendingBrands,
  getRefundsToApprove,
} from "@/lib/data/fetches";
import { NeedsAttention } from "./needs-attention";

function greeting(now: number) {
  const hour = new Date(now).getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default function AdminOverviewPage() {
  const user = useAuth();
  const [now] = useState(() => Date.now());

  const { data: admin } = useQuery(getAdminProfile(user?.id ?? ""), { enabled: !!user?.id });
  const { data: orders, isLoading: ordersLoading } = useQuery(getAdminOrders());
  const { data: splits, isLoading: splitsLoading } = useQuery(getPaymentSplits());
  const { data: brands, isLoading: brandsLoading } = useQuery(getBrands());
  const { data: customers, isLoading: customersLoading } = useQuery(getAllCustomers());
  const { data: pendingBrands } = useQuery(getPendingBrands());
  const { data: refunds } = useQuery(getRefundsToApprove());
  const { data: reviews } = useQuery(getOrdersNeedingReview());

  const paid = (orders ?? []).filter((o) => o.status === "paid");
  const paidAt = (o: { paid_at: string | null; created_at: string }) => o.paid_at ?? o.created_at;
  const takings = (o: { amount_paid: number | null; total_amount: number }) =>
    Number(o.amount_paid ?? o.total_amount);

  const sales = (which: "current" | "previous") =>
    paid.filter((o) => inWindow(paidAt(o), 30, which, now)).reduce((sum, o) => sum + takings(o), 0);
  const orderCount = (which: "current" | "previous") =>
    paid.filter((o) => inWindow(paidAt(o), 30, which, now)).length;
  const commission = (which: "current" | "previous") =>
    (splits ?? [])
      .filter((s) => s.created_at && inWindow(s.created_at, 30, which, now))
      .reduce((sum, s) => sum + Number(s.commission_amount), 0);

  const salesNow = sales("current");
  const commissionNow = commission("current");
  const ordersNow = orderCount("current");
  const series = dailyTotals(paid, paidAt, takings, 30, now);

  const live = (brands ?? []).filter((b) => b.status === "approved").length;
  const newCustomers = (customers ?? []).filter(
    (c) => c.created_at && inWindow(c.created_at, 30, "current", now),
  ).length;

  // Brands by what shoppers paid them in the last 30 days.
  const brandName = new Map((brands ?? []).map((b) => [b.id, b]));
  const byBrand = new Map<string, number>();
  for (const s of splits ?? []) {
    if (!s.created_at || !inWindow(s.created_at, 30, "current", now)) continue;
    byBrand.set(s.brand_id, (byBrand.get(s.brand_id) ?? 0) + Number(s.gross_amount));
  }
  const topBrands = [...byBrand.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topMax = topBrands[0]?.[1] ?? 0;

  const waiting = (pendingBrands?.length ?? 0) + (refunds?.length ?? 0) + (reviews?.length ?? 0);
  const delta = (nowValue: number, before: number) => {
    const change = percentChange(nowValue, before);
    return change === null ? null : { value: change, period: "the 30 days before" };
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title={`${greeting(now)}, ${adminDisplayName(admin, user?.email).split(" ")[0]}.`}
        aside={
          pendingBrands && refunds && reviews
            ? waiting === 0
              ? "Nothing needs you right now."
              : `${waiting} ${waiting === 1 ? "thing needs" : "things need"} you.`
            : null
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Sales, last 30 days"
          loading={ordersLoading}
          value={naira(salesNow, { compact: salesNow >= 1_000_000 })}
          delta={delta(salesNow, sales("previous"))}
          href="/admin/orders"
        />
        <StatTile
          label="Drape's commission, last 30 days"
          loading={splitsLoading}
          value={naira(commissionNow, { compact: commissionNow >= 1_000_000 })}
          delta={delta(commissionNow, commission("previous"))}
          hint="Before Paystack's fees"
        />
        <StatTile
          label="Paid orders, last 30 days"
          loading={ordersLoading}
          value={ordersNow}
          delta={delta(ordersNow, orderCount("previous"))}
          href="/admin/orders"
        />
        <StatTile
          label="Brands live"
          loading={brandsLoading}
          value={live}
          href="/admin/brands"
          attention={(pendingBrands?.length ?? 0) > 0}
          hint={
            (pendingBrands?.length ?? 0) > 0
              ? `${pendingBrands!.length} waiting for approval`
              : `${customersLoading ? "…" : (customers?.length ?? 0).toLocaleString("en-NG")} customers, ${newCustomers} new this month`
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel className="xl:col-span-3" title="Sales" description="What shoppers paid each day, last 30 days">
          {ordersLoading ? (
            <div className="h-56 animate-pulse rounded-xl bg-neutral-200/70 md:h-64 dark:bg-neutral-900" />
          ) : paid.length === 0 ? (
            <EmptyState icon={TrendingUp} title="No sales yet" className="h-56 border-0 md:h-64">
              Paid orders show up here day by day.
            </EmptyState>
          ) : (
            <DailyChart data={series} label="Sales" />
          )}
        </Panel>
        <NeedsAttention className="xl:col-span-2" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Panel
          className="xl:col-span-3"
          title="Latest orders"
          action={<PanelLink href="/admin/orders">All orders</PanelLink>}
        >
          {ordersLoading ? (
            <div className="h-64 animate-pulse rounded-xl bg-neutral-200/70 dark:bg-neutral-900" />
          ) : (orders ?? []).length === 0 ? (
            <p className="py-8 text-center text-neutral-500">No orders yet.</p>
          ) : (
            <ul className="-mx-2">
              {(orders ?? []).slice(0, 6).map((order) => {
                const items = order.order_items ?? [];
                const brandCount = new Set(items.map((i) => i.brand_id)).size;
                return (
                  <li key={order.id}>
                    <Link
                      href={`/admin/orders?order=${order.id}`}
                      className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-900"
                    >
                      <UserAvatar
                        src={order.customers?.profile_picture}
                        name={order.customers?.display_name}
                        size={36}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{order.customers?.display_name ?? "Customer"}</p>
                        <p className="truncate text-sm text-neutral-500">
                          {orderRef(order.id)} · {shortDate(order.created_at)} · {brandCount}{" "}
                          {brandCount === 1 ? "brand" : "brands"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="font-semibold tabular-nums">{naira(Number(order.total_amount))}</span>
                        <OrderStatusPill order={order} now={now} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel
          className="xl:col-span-2"
          title="Top brands"
          description="By sales, last 30 days"
          action={<PanelLink href="/admin/brands">All brands</PanelLink>}
        >
          {splitsLoading || brandsLoading ? (
            <div className="h-64 animate-pulse rounded-xl bg-neutral-200/70 dark:bg-neutral-900" />
          ) : topBrands.length === 0 ? (
            <p className="py-8 text-center text-neutral-500">No sales in the last 30 days.</p>
          ) : (
            <ol className="space-y-4">
              {topBrands.map(([brandId, total]) => {
                const brand = brandName.get(brandId);
                return (
                  <li key={brandId} className="space-y-2">
                    <div className="flex items-center gap-3">
                      <UserAvatar src={brand?.profile_picture} name={brand?.name} kind="brand" size={32} />
                      <p className="min-w-0 flex-1 truncate font-medium">{brand?.name ?? "A brand"}</p>
                      <span className="text-sm font-semibold tabular-nums">{naira(total)}</span>
                    </div>
                    {/* A thin meter: share of the top brand's sales. */}
                    <div className="h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800" aria-hidden="true">
                      <div
                        className="h-full rounded-full bg-[var(--chart-series)]"
                        style={{ width: `${topMax ? Math.max(4, (total / topMax) * 100) : 0}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  );
}
