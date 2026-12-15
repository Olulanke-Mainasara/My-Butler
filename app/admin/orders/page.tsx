"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { Receipt } from "lucide-react";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import { Sheet, SheetContent } from "@/components/Shad-UI/sheet";
import { OrderStatusPill } from "@/components/Custom-UI/Dashboard/OrderStatusPill";
import {
  EmptyState,
  PageHeader,
  Pill,
  RowsSkeleton,
  SearchField,
  SegmentedTabs,
  longDate,
  naira,
  orderRef,
  shortDate,
} from "@/components/Custom-UI/Dashboard/kit";
import { getAdminOrders, getBrands } from "@/lib/data/fetches";
import { NeedsAttention } from "../needs-attention";

type Order = NonNullable<ReturnType<typeof useOrders>["data"]>[number];
const useOrders = () => useQuery(getAdminOrders());

type Tab = "paid" | "review" | "unfinished" | "all";

const LINE_TONE: Record<string, { label: string; tone: "warn" | "info" | "good" | "neutral" }> = {
  pending: { label: "Preparing", tone: "warn" },
  shipped: { label: "Shipped", tone: "info" },
  delivered: { label: "Delivered", tone: "good" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

function OrdersPage() {
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>("paid");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(params.get("order"));
  const [now] = useState(() => Date.now());

  const { data: orders, isLoading } = useOrders();
  const { data: brands } = useQuery(getBrands());
  const brandBy = new Map((brands ?? []).map((b) => [b.id, b]));

  const needsReview = (o: Order) => !!o.review_reason && !o.reviewed_at;
  const all = orders ?? [];
  const counts = {
    paid: all.filter((o) => o.status === "paid").length,
    review: all.filter(needsReview).length,
    unfinished: all.filter((o) => o.status !== "paid" && !needsReview(o)).length,
    all: all.length,
  };
  const q = search.trim().toLowerCase();
  const shown = all
    .filter((o) =>
      tab === "all"
        ? true
        : tab === "paid"
          ? o.status === "paid"
          : tab === "review"
            ? needsReview(o)
            : o.status !== "paid" && !needsReview(o),
    )
    .filter(
      (o) =>
        !q ||
        orderRef(o.id).toLowerCase().includes(q) ||
        (o.customers?.display_name ?? "").toLowerCase().includes(q) ||
        (o.customers?.email ?? "").toLowerCase().includes(q),
    );
  const paidTotal = all
    .filter((o) => o.status === "paid")
    .reduce((sum, o) => sum + Number(o.amount_paid ?? o.total_amount), 0);
  const open = all.find((o) => o.id === openId) ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders."
        aside={orders ? `${counts.paid.toLocaleString("en-NG")} paid, ${naira(paidTotal, { compact: paidTotal >= 1_000_000 })} in all.` : null}
        description="Every checkout on Drape. Unfinished ones were started but never paid."
      />

      <NeedsAttention include={["refunds", "reviews"]} hideWhenEmpty title="Waiting on you" />

      {isLoading ? (
        <RowsSkeleton rows={6} />
      ) : all.length === 0 ? (
        <EmptyState icon={Receipt} title="No orders yet">
          Orders show up here from the first checkout.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <SegmentedTabs
              label="Order status"
              value={tab}
              onChange={setTab}
              options={[
                { value: "paid", label: "Paid", count: counts.paid },
                { value: "review", label: "Needs review", count: counts.review },
                { value: "unfinished", label: "Unfinished", count: counts.unfinished },
                { value: "all", label: "All", count: counts.all },
              ]}
            />
            <SearchField value={search} onChange={setSearch} placeholder="Order #, name or email" />
          </div>

          {shown.length === 0 ? (
            <p className="rounded-2xl border border-dashed py-12 text-center text-neutral-500">No orders here.</p>
          ) : (
            <div className="overflow-hidden rounded-2xl border bg-lightSurface dark:bg-darkSurface">
              <table className="w-full text-left">
                <thead className="hidden border-b text-sm text-neutral-500 md:table-header-group">
                  <tr>
                    <th className="py-3 pr-3 pl-5 font-medium">Customer</th>
                    <th className="hidden px-3 py-3 font-medium lg:table-cell">Brands</th>
                    <th className="px-3 py-3 text-right font-medium">Total</th>
                    <th className="py-3 pr-5 pl-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {shown.map((order) => {
                    const brandIds = [...new Set((order.order_items ?? []).map((l) => l.brand_id))];
                    return (
                      <tr
                        key={order.id}
                        onClick={() => setOpenId(order.id)}
                        className="group cursor-pointer transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-900/60"
                      >
                        <td className="py-3 pr-3 pl-4 md:pl-5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenId(order.id);
                            }}
                            className="flex items-center gap-3 text-left"
                          >
                            <UserAvatar
                              src={order.customers?.profile_picture}
                              name={order.customers?.display_name}
                              size={36}
                            />
                            <span className="min-w-0">
                              <span className="block truncate font-medium group-hover:underline group-hover:underline-offset-4">
                                {order.customers?.display_name ?? "Unknown customer"}
                              </span>
                              <span className="block truncate text-sm text-neutral-500">
                                {orderRef(order.id)} · {shortDate(order.created_at)}
                              </span>
                            </span>
                          </button>
                        </td>
                        <td className="hidden px-3 py-3 lg:table-cell">
                          <div className="flex items-center">
                            {brandIds.slice(0, 4).map((id, i) => (
                              <UserAvatar
                                key={id}
                                src={brandBy.get(id)?.profile_picture}
                                name={brandBy.get(id)?.name}
                                kind="brand"
                                size={28}
                                className={i > 0 ? "-ml-2 ring-2 ring-white dark:ring-neutral-950" : "ring-2 ring-white dark:ring-neutral-950"}
                              />
                            ))}
                            {brandIds.length > 4 ? (
                              <span className="ml-2 text-sm text-neutral-500">+{brandIds.length - 4}</span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-medium tabular-nums">
                          {naira(Number(order.total_amount))}
                        </td>
                        <td className="py-3 pr-5 pl-3">
                          <OrderStatusPill order={order} now={now} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <Sheet open={!!open} onOpenChange={(next) => !next && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {open ? <OrderDetail order={open} brandName={(id) => brandBy.get(id)?.name} now={now} /> : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function OrderDetail({
  order,
  brandName,
  now,
}: {
  order: Order;
  brandName: (id: string) => string | undefined;
  now: number;
}) {
  const lines = order.order_items ?? [];
  const byBrand = new Map<string, typeof lines>();
  for (const line of lines) byBrand.set(line.brand_id, [...(byBrand.get(line.brand_id) ?? []), line]);
  const commission = lines
    .filter((l) => l.status !== "cancelled")
    .reduce((sum, l) => sum + Number(l.commission_amount ?? 0), 0);

  const rows: [string, string][] = [
    ["Items", naira(Number(order.subtotal_amount ?? 0))],
    ["Delivery", naira(Number(order.delivery_amount ?? 0))],
    ["Total", naira(Number(order.total_amount))],
  ];
  if (order.amount_paid !== null) rows.push(["Paystack received", naira(Number(order.amount_paid))]);

  return (
    <div className="space-y-8 pb-8">
      <div className="space-y-2 pr-8">
        <p className="text-sm text-neutral-500">Order {orderRef(order.id)}</p>
        <h2 className="text-2xl font-semibold tracking-tight">{naira(Number(order.total_amount))}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusPill order={order} now={now} />
          <span className="text-sm text-neutral-500">
            {order.paid_at ? `Paid ${longDate(order.paid_at)}` : `Started ${longDate(order.created_at)}`}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-2xl border p-4">
        <UserAvatar src={order.customers?.profile_picture} name={order.customers?.display_name} size={44} />
        <div className="min-w-0">
          <p className="truncate font-medium">{order.customers?.display_name ?? "Unknown customer"}</p>
          <p className="truncate text-sm text-neutral-500">{order.customers?.email}</p>
        </div>
      </div>

      <section className="space-y-4">
        <h3 className="font-semibold">What was bought</h3>
        {[...byBrand.entries()].map(([brandId, brandLines]) => (
          <div key={brandId} className="space-y-2">
            <p className="text-sm font-medium text-neutral-500">{brandName(brandId) ?? "A brand"}</p>
            <ul className="divide-y rounded-xl border">
              {brandLines.map((line) => {
                const state = LINE_TONE[line.status] ?? { label: line.status, tone: "neutral" as const };
                return (
                  <li key={line.id} className="flex items-start justify-between gap-3 p-3">
                    <div className="min-w-0">
                      <p className="font-medium">{line.product_name}</p>
                      <p className="text-sm text-neutral-500">
                        {line.variant_label ? `${line.variant_label} · ` : ""}
                        {line.quantity} × {naira(Number(line.unit_price))}
                      </p>
                    </div>
                    {order.status === "paid" ? <Pill tone={state.tone}>{state.label}</Pill> : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold">Money</h3>
        <dl className="divide-y rounded-xl border text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between p-3">
              <dt className="text-neutral-500">{label}</dt>
              <dd className="font-medium tabular-nums">{value}</dd>
            </div>
          ))}
          {order.status === "paid" ? (
            <div className="flex justify-between p-3">
              <dt className="text-neutral-500">Drape&apos;s commission</dt>
              <dd className="font-medium tabular-nums">{naira(commission)}</dd>
            </div>
          ) : null}
        </dl>
      </section>
    </div>
  );
}

export default function AdminOrdersPage() {
  // ?order=<id> opens that order's panel (the overview links here).
  return (
    <Suspense fallback={<RowsSkeleton rows={6} />}>
      <OrdersPage />
    </Suspense>
  );
}
