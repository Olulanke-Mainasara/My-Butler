"use client";

import { useState } from "react";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { Check, PackageOpen, Plus, Receipt, TrendingUp } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { Button } from "@/components/Shad-UI/button";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import { DailyChart } from "@/components/Custom-UI/Dashboard/DailyChart";
import {
  EmptyState,
  PageHeader,
  Panel,
  PanelLink,
  Pill,
  StatTile,
  dailyTotals,
  inWindow,
  naira,
  orderRef,
  percentChange,
  shortDate,
} from "@/components/Custom-UI/Dashboard/kit";
import {
  getBrandOrderItems,
  getBrandPayout,
  getBrandProducts,
  getBrandVariantStock,
  getCollections,
} from "@/lib/data/fetches";
import { buildItemSlugId, cn, variantLabel } from "@/lib/utils";

const LOW_STOCK = 3;
const DEFAULT_COMMISSION_RATE = 10;

function greeting(now: number) {
  const hour = new Date(now).getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

type Address = { fullName?: string; recipient_name?: string };

export default function DashboardPage() {
  const brand = useBrandProfile();
  const brandId = brand?.id ?? "";
  // Read once per mount so "last 30 days" doesn't shift mid-render.
  const [now] = useState(() => Date.now());

  const { data: lines, isLoading: linesLoading } = useQuery(getBrandOrderItems(brandId), {
    enabled: !!brandId,
  });
  const { data: products, isLoading: productsLoading } = useQuery(getBrandProducts(brandId), {
    enabled: !!brandId,
  });
  const { data: variants } = useQuery(getBrandVariantStock(brandId), { enabled: !!brandId });
  const { data: collections } = useQuery(getCollections().eq("brand_id", brandId), {
    enabled: !!brandId,
  });
  const { data: payout } = useQuery(getBrandPayout(brandId), { enabled: !!brandId });

  const live = (lines ?? []).filter((line) => line.status !== "cancelled");
  const rate = payout?.commission_rate ?? DEFAULT_COMMISSION_RATE;

  // A brand's earnings are its share of each item plus its delivery fee,
  // once per order that still has something live in it.
  const deliveryFor = (order: { delivery_by_brand: unknown }) =>
    Number((order.delivery_by_brand as Record<string, number> | null)?.[brandId] ?? 0);
  const earningRows = [
    ...live.map((line) => ({ at: line.created_at, amount: Number(line.vendor_amount ?? 0) })),
    ...[...new Map(live.map((line) => [line.order_id, line.orders])).values()].map((order) => ({
      at: order.created_at,
      amount: deliveryFor(order),
    })),
  ];
  const earned = (which: "current" | "previous") =>
    earningRows
      .filter((row) => inWindow(row.at, 30, which, now))
      .reduce((sum, row) => sum + row.amount, 0);
  const earnedNow = earned("current");
  const earnedBefore = earned("previous");

  const sold = (which: "current" | "previous") =>
    live
      .filter((line) => inWindow(line.created_at, 30, which, now))
      .reduce((sum, line) => sum + line.quantity, 0);
  const soldNow = sold("current");
  const soldBefore = sold("previous");

  const series = dailyTotals(earningRows, (r) => r.at, (r) => r.amount, 30, now);

  // Orders with at least one item still to send, oldest first: the queue.
  const pending = (lines ?? []).filter((line) => line.status === "pending");
  const queue = [...new Map(pending.map((line) => [line.order_id, line.orders])).values()]
    .map((order) => ({
      order,
      items: pending.filter((line) => line.order_id === order.id),
    }))
    .sort((a, b) => a.order.created_at.localeCompare(b.order.created_at));

  // Best sellers over everything sold, by items sold.
  const byProduct = new Map<string, { units: number; earned: number; name: string }>();
  for (const line of live) {
    const entry = byProduct.get(line.product_id) ?? { units: 0, earned: 0, name: line.product_name };
    entry.units += line.quantity;
    entry.earned += Number(line.vendor_amount ?? 0);
    byProduct.set(line.product_id, entry);
  }
  const productById = new Map((products ?? []).map((p) => [p.id, p]));
  const best = [...byProduct.entries()].sort((a, b) => b[1].units - a[1].units).slice(0, 5);

  // What's about to run out: variants where a product has them, otherwise
  // the product's own stock.
  const withVariants = new Set((variants ?? []).map((v) => v.product_id));
  const low = [
    ...(variants ?? [])
      .filter((v) => v.stock_quantity <= LOW_STOCK)
      .map((v) => ({
        key: v.id,
        product: productById.get(v.product_id),
        detail: variantLabel(v),
        stock: v.stock_quantity,
      })),
    ...(products ?? [])
      .filter((p) => !withVariants.has(p.id) && p.stock_quantity <= LOW_STOCK)
      .map((p) => ({ key: p.id, product: p, detail: "", stock: p.stock_quantity })),
  ]
    .filter((row) => row.product)
    .sort((a, b) => a.stock - b.stock);

  const setup = [
    { done: !!brand?.profile_picture, label: "Add your logo", href: "/brand-dashboard/settings" },
    { done: !!brand?.payouts_ready, label: "Connect a bank account for payouts", href: "/brand-dashboard/settings#payments" },
    { done: (products?.length ?? 0) > 0, label: "Add your first product", href: "/brand-dashboard/products/new" },
    { done: (collections?.length ?? 0) > 0, label: "Group products into a collection", href: "/brand-dashboard/collections/new" },
  ];
  const setupLeft = setup.filter((step) => !step.done).length;

  const loading = !brand || linesLoading;

  return (
    <div className="space-y-8">
      <PageHeader
        title={brand ? `${greeting(now)}, ${brand.name}.` : "Overview"}
        aside={
          loading
            ? null
            : queue.length > 0
              ? `${queue.length} ${queue.length === 1 ? "order is" : "orders are"} waiting to be sent.`
              : "Everything's been sent."
        }
        actions={
          <>
            <Button asChild variant="outline" className="rounded-full">
              <Link href="/brand-dashboard/orders">
                <Receipt /> Orders
              </Link>
            </Button>
            <Button asChild className="rounded-full">
              <Link href="/brand-dashboard/products/new">
                <Plus /> Add product
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Earned, last 30 days"
          loading={loading}
          value={naira(earnedNow, { compact: earnedNow >= 1_000_000 })}
          delta={(() => {
            const change = percentChange(earnedNow, earnedBefore);
            return change === null ? null : { value: change, period: "the 30 days before" };
          })()}
          hint={`After Drape's ${rate}%`}
        />
        <StatTile
          label="To send"
          loading={loading}
          value={queue.length}
          attention={queue.length > 0}
          href="/brand-dashboard/orders"
          hint={
            queue.length === 0
              ? "Nothing waiting"
              : `${pending.reduce((n, l) => n + l.quantity, 0)} items across ${queue.length} ${queue.length === 1 ? "order" : "orders"}`
          }
        />
        <StatTile
          label="Items sold, last 30 days"
          loading={loading}
          value={soldNow}
          delta={(() => {
            const change = percentChange(soldNow, soldBefore);
            return change === null ? null : { value: change, period: "the 30 days before" };
          })()}
        />
        <StatTile
          label="Products"
          loading={productsLoading || !brand}
          value={products?.length ?? 0}
          href="/brand-dashboard/products"
          hint={low.length > 0 ? `${low.length} running low` : "Stock looks healthy"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Earnings"
          description="Your share each day, last 30 days"
        >
          {loading ? (
            <div className="h-56 animate-pulse rounded-xl bg-neutral-200/70 md:h-64 dark:bg-neutral-900" />
          ) : earningRows.length === 0 ? (
            <EmptyState icon={TrendingUp} title="No sales yet" className="h-56 border-0 md:h-64">
              Your earnings show up here from your first order.
            </EmptyState>
          ) : (
            <DailyChart data={series} label="Earned" />
          )}
        </Panel>

        <Panel
          title="Waiting to be sent"
          description="Oldest first"
          action={queue.length > 0 ? <PanelLink href="/brand-dashboard/orders">All orders</PanelLink> : null}
        >
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-neutral-200/70 dark:bg-neutral-900" />
              ))}
            </div>
          ) : queue.length === 0 ? (
            <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-center text-neutral-500">
              <Check className="size-6" />
              <p>You&apos;re all caught up.</p>
            </div>
          ) : (
            <ul className="-mx-2">
              {queue.slice(0, 6).map(({ order, items }) => {
                const address = (order.shipping_address ?? {}) as Address;
                const days = Math.floor((now - new Date(order.created_at).getTime()) / 86_400_000);
                return (
                  <li key={order.id}>
                    <Link
                      href={`/brand-dashboard/orders#${order.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-900"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {address.fullName ?? address.recipient_name ?? "Customer"}
                        </p>
                        <p className="truncate text-sm text-neutral-500">
                          {orderRef(order.id)} · {items.reduce((n, l) => n + l.quantity, 0)}{" "}
                          {items.length === 1 && items[0].quantity === 1 ? "item" : "items"}
                        </p>
                      </div>
                      <Pill tone={days >= 3 ? "warn" : "neutral"}>
                        {days === 0 ? "Today" : days === 1 ? "Yesterday" : `${days} days`}
                      </Pill>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <div className={cn("grid grid-cols-1 gap-4", setupLeft > 0 ? "xl:grid-cols-3" : "lg:grid-cols-2")}>
        <Panel title="Best sellers" description="By items sold, all time">
          {best.length === 0 ? (
            <p className="py-6 text-center text-neutral-500">Your best sellers will show here.</p>
          ) : (
            <ol className="space-y-3">
              {best.map(([productId, stats], index) => {
                const product = productById.get(productId);
                return (
                  <li key={productId} className="flex items-center gap-3">
                    <span className="w-4 text-sm text-neutral-400 tabular-nums">{index + 1}</span>
                    <Thumb src={product?.product_images?.[0]} alt={stats.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{stats.name}</p>
                      <p className="text-sm text-neutral-500">
                        {stats.units} sold · {naira(stats.earned)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>

        <Panel
          title="Running low"
          description={`${LOW_STOCK} or fewer left`}
          action={low.length > 0 ? <PanelLink href="/brand-dashboard/products?stock=low">See all</PanelLink> : null}
        >
          {productsLoading ? (
            <div className="h-40 animate-pulse rounded-xl bg-neutral-200/70 dark:bg-neutral-900" />
          ) : low.length === 0 ? (
            <div className="flex min-h-40 flex-col items-center justify-center gap-2 text-center text-neutral-500">
              <PackageOpen className="size-6" />
              <p>Nothing is about to sell out.</p>
            </div>
          ) : (
            <ul className="-mx-2">
              {low.slice(0, 5).map((row) => (
                <li key={row.key}>
                  <Link
                    href={`/brand-dashboard/products/${buildItemSlugId(row.product!.slug, row.product!.id)}`}
                    className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    <Thumb src={row.product!.product_images?.[0]} alt={row.product!.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{row.product!.name}</p>
                      {row.detail ? <p className="text-sm text-neutral-500">{row.detail}</p> : null}
                    </div>
                    <Pill tone={row.stock === 0 ? "bad" : "warn"}>
                      {row.stock === 0 ? "Sold out" : `${row.stock} left`}
                    </Pill>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {setupLeft > 0 && brand ? (
          <Panel
            title="Finish setting up"
            description={`${setup.length - setupLeft} of ${setup.length} done`}
          >
            <div className="mb-4 flex gap-1" aria-hidden="true">
              {setup.map((step) => (
                <span
                  key={step.label}
                  className={cn(
                    "h-1.5 flex-1 rounded-full",
                    step.done ? "bg-black dark:bg-white" : "bg-neutral-200 dark:bg-neutral-800",
                  )}
                />
              ))}
            </div>
            <ul className="space-y-1">
              {setup.map((step) => (
                <li key={step.label}>
                  <Link
                    href={step.href}
                    className={cn(
                      "-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-900",
                      step.done && "pointer-events-none text-neutral-400",
                    )}
                    aria-disabled={step.done}
                  >
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full border",
                        step.done && "border-transparent bg-black text-white dark:bg-white dark:text-black",
                      )}
                    >
                      {step.done ? <Check className="size-3.5" /> : null}
                    </span>
                    <span className={cn(step.done && "line-through")}>{step.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}
      </div>

      {(lines?.length ?? 0) > 0 && (
        <p className="text-sm text-neutral-500">
          Latest order {shortDate(lines![0].created_at)}. Figures count paid orders and leave out
          cancelled items.
        </p>
      )}
    </div>
  );
}

function Thumb({ src, alt }: { src?: string | null; alt: string }) {
  return (
    <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-neutral-200 dark:bg-neutral-800">
      {src ? (
        <Image src={src} alt={alt} fill sizes="44px" className="object-cover" />
      ) : (
        <ProductImageFallback />
      )}
    </div>
  );
}
